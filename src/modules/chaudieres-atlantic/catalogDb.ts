import type { Product, ProductKind, ProductStatus, SourceRef } from '../../core/types';
import { cloud, cloudEnabled } from '../../core/supabase';
import { OFFLINE_PRODUCTS } from './catalog';
import { offlineBallons, offlineRubisProducts, offlineRubisVariants } from '../rubis-atlantic/offlineData';
import type { BallonAttributes, BallonVariant, RubisAttributes, RubisVariant } from '../rubis-atlantic/types';

/** Famille du configurateur → slug de product_families */
const FAMILY_SLUG: Record<'varmax' | 'varfree', string> = {
  varmax: 'varmax-2',
  varfree: 'varfree-evo',
};

export type CatalogFamily = {
  slug: string;
  name: string;
  description: string | null;
  menu: string | null;
  menuOrder: number;
};

export type Catalog = {
  products: Product[];
  families: CatalogFamily[];
  getProduct: (id: string) => Product | undefined;
  powers: (family: 'varmax' | 'varfree') => number[];
  boilerReference: (
    family: 'varmax' | 'varfree',
    kW: number,
    piquages?: '2/3' | '4',
    gas?: '20' | '300',
  ) => string | undefined;
  priceFor: (reference: string) => number | null;
  rubis: RubisVariant[];
  ballons: BallonVariant[];
  fromCloud: boolean;
};

type VariantRow = {
  code: string | null;
  slug: string | null;
  reference: string;
  label: string | null;
  attributes: Record<string, unknown> | null;
  status: ProductStatus;
  notes: string | null;
  document_id: string | null;
  document_page: string | null;
};

type ProductRow = {
  id: string;
  name: string;
  kind: string;
  category: string;
  unit: string;
  characteristics: Record<string, unknown> | string | null;
  family_id: string | null;
  manufacturers: { name: string; slug: string } | null;
  product_variants: VariantRow[] | null;
};

export type FamilyVariant = VariantRow & {
  product: {
    name: string;
    kind: string;
    category: string;
    unit: string;
    characteristics: Record<string, unknown> | string | null;
  };
};

type FamilyRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  menu: string | null;
  menu_order: number | null;
};
type DocumentRow = { id: string; title: string; reference: string | null };
type TariffDocRow = { id: string; title: string; published_on: string | null };
type TariffItemRow = { reference_key: string | null; price_ht: number | null };

type BoilerInfo = {
  familySlug: string;
  kW: number;
  piquages?: '2/3' | '4';
  gas?: '20' | '300';
};

function characteristicText(value: ProductRow['characteristics']): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value || undefined;
  const text = value.texte;
  return typeof text === 'string' && text ? text : undefined;
}

function digits(s: string): string {
  return s.replace(/\D/g, '');
}

/** Déduit la famille, la puissance et les options d'une chaudière depuis son code (ou ses attributs). */
function boilerInfo(code: string, attributes: Record<string, unknown> | null): BoilerInfo | null {
  let m = /^vm-(\d+)-p(23|4)-g(\d+)$/.exec(code);
  if (m) {
    return {
      familySlug: 'varmax-2',
      kW: Number(m[1]),
      piquages: m[2] === '4' ? '4' : '2/3',
      gas: m[3] === '300' ? '300' : '20',
    };
  }
  m = /^vf-(\d+)$/.exec(code);
  if (m) return { familySlug: 'varfree-evo', kW: Number(m[1]) };
  if (!attributes) return null;
  const kW = Number(attributes.kw);
  const family = attributes.family;
  if (Number.isFinite(kW) && (family === 'varmax' || family === 'varfree')) {
    return {
      familySlug: FAMILY_SLUG[family],
      kW,
      piquages:
        attributes.piquages === '4' ? '4' : attributes.piquages === '2/3' ? '2/3' : undefined,
      gas: attributes.gas === '300' ? '300' : attributes.gas === '20' ? '20' : undefined,
    };
  }
  return null;
}

/** Le type ProductKind garde « equipement » pour chaudiere, ecs et ballon. */
function kindFromCategory(category: string): ProductKind {
  if (category === 'chaudiere' || category === 'ecs' || category === 'ballon') return 'equipement';
  return category as ProductKind;
}

function isRubisAttributes(a: Record<string, unknown>): a is Record<string, unknown> & RubisAttributes {
  return (
    (a.type === 'i' || a.type === 'si') &&
    typeof a.modele === 'string' &&
    typeof a.kw_80 === 'number'
  );
}

function isBallonAttributes(a: Record<string, unknown>): a is Record<string, unknown> & BallonAttributes {
  return typeof a.gamme === 'string' && typeof a.litres === 'number' && typeof a.ouverture === 'string';
}

function makeCatalog(
  products: Product[],
  families: CatalogFamily[],
  boilerIndex: (BoilerInfo & { reference: string })[],
  prices: Map<string, number | null>,
  rubis: RubisVariant[],
  ballons: BallonVariant[],
  fromCloud: boolean,
): Catalog {
  const byId = new Map(products.map((p) => [p.id, p]));
  return {
    products,
    families,
    fromCloud,
    getProduct: (id) => byId.get(id),
    priceFor: (reference) => prices.get(digits(reference)) ?? null,
    powers: (family) => {
      const slug = FAMILY_SLUG[family];
      const set = new Set<number>();
      for (const b of boilerIndex) if (b.familySlug === slug) set.add(b.kW);
      return [...set].sort((a, b) => a - b);
    },
    boilerReference: (family, kW, piquages, gas) => {
      const slug = FAMILY_SLUG[family];
      const hit = boilerIndex.find(
        (b) =>
          b.familySlug === slug &&
          b.kW === kW &&
          (b.piquages === undefined || b.piquages === piquages) &&
          (b.gas === undefined || b.gas === gas),
      );
      return hit?.reference;
    },
    rubis,
    ballons,
  };
}

/** Catalogue de secours hors ligne (catalog.ts + Rubis, ballons et kits). */
export function offlineCatalog(): Catalog {
  const all = [...OFFLINE_PRODUCTS, ...offlineRubisProducts()];
  const boilerIndex: (BoilerInfo & { reference: string })[] = [];
  for (const p of OFFLINE_PRODUCTS) {
    const info = boilerInfo(p.id, null);
    if (info) boilerIndex.push({ ...info, reference: p.reference });
  }
  const withCategory = all.map((p) => ({
    ...p,
    category:
      p.category ??
      (p.kind === 'equipement' ? 'chaudiere' : p.kind),
  }));
  return makeCatalog(
    withCategory,
    [
      {
        slug: 'varmax-2',
        name: 'Varmax 2',
        description: '120 à 600 kW • 12 modèles • Navistem B4000',
        menu: 'chaudieres',
        menuOrder: 1,
      },
      {
        slug: 'varfree-evo',
        name: 'Varfree Evo',
        description: '35 à 150 kW • 8 modèles • Navistem B3100',
        menu: 'chaudieres',
        menuOrder: 2,
      },
      {
        slug: 'rubis-evo',
        name: 'Rubis Evo',
        description: '33 à 1 108 kW • producteur d’ECS • Navistem W3100',
        menu: 'chaudieres',
        menuOrder: 3,
      },
    ],
    boilerIndex,
    new Map(),
    offlineRubisVariants(),
    offlineBallons(),
    false,
  );
}

/** Supabase limite chaque lecture à 1 000 lignes : on lit par pages triées. */
const PAGE_SIZE = 1000;

/** Lit les familles d'un fabricant, par pages de 1 000 lignes. */
async function loadFamilies(manufacturerSlug: string): Promise<FamilyRow[]> {
  if (!cloud) return [];
  const rows: FamilyRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await cloud
      .from('product_families')
      .select('id, slug, name, description, menu, menu_order, manufacturers!inner(slug)')
      .eq('manufacturers.slug', manufacturerSlug)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const page = (data ?? []) as unknown as FamilyRow[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

/** Lit les produits d'un fabricant avec leurs variantes, par pages de 1 000 lignes. */
async function loadManufacturerProducts(manufacturerSlug: string): Promise<ProductRow[]> {
  if (!cloud) return [];
  const rows: ProductRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await cloud
      .from('products')
      .select(
        'id, name, kind, category, unit, characteristics, family_id, manufacturers!inner(name, slug), product_variants(code, slug, reference, label, attributes, status, notes, document_id, document_page)',
      )
      .eq('active', true)
      .eq('manufacturers.slug', manufacturerSlug)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const page = (data ?? []) as unknown as ProductRow[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

/** Lit les variantes d'une seule famille, à la demande, par pages de 1 000 lignes triées par code. */
export async function loadFamily(familySlug: string, manufacturerSlug = 'finimetal'): Promise<FamilyVariant[]> {
  if (!cloud || !cloudEnabled) return [];
  const { data: family, error: familyError } = await cloud
    .from('product_families')
    .select('id, manufacturers!inner(slug)')
    .eq('slug', familySlug)
    .eq('manufacturers.slug', manufacturerSlug)
    .maybeSingle();
  if (familyError) throw familyError;
  if (!family) return [];
  const familyId = (family as { id: string }).id;
  const rows: FamilyVariant[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await cloud
      .from('product_variants')
      .select(
        'code, slug, reference, label, attributes, status, notes, document_id, document_page, products!inner(name, kind, category, unit, characteristics, family_id)',
      )
      .eq('products.family_id', familyId)
      .order('code', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const raw = (data ?? []) as unknown as (VariantRow & {
      products: {
        name: string;
        kind: string;
        category: string;
        unit: string;
        characteristics: Record<string, unknown> | string | null;
      };
    })[];
    for (const r of raw) rows.push({ ...r, product: r.products });
    if (raw.length < PAGE_SIZE) break;
  }
  return rows;
}

/** Lit le catalogue Atlantic (produits, variantes, familles, documents, tarif) dans Supabase. */
export async function loadCatalog(): Promise<Catalog> {
  if (!cloud || !cloudEnabled) return offlineCatalog();

  try {
    const [productRows, familyRows, documentsRes] = await Promise.all([
      loadManufacturerProducts('atlantic'),
      loadFamilies('atlantic'),
      cloud.from('documents').select('id, title, reference'),
    ]);
    if (documentsRes.error) throw documentsRes.error;
    const documentRows = (documentsRes.data ?? []) as unknown as DocumentRow[];

    const docsById = new Map(documentRows.map((d) => [d.id, d]));

    // Dernier tarif publié (documents.doc_type = 'tarif')
    const { data: tariffDocs, error: tariffError } = await cloud
      .from('documents')
      .select('id, title, published_on')
      .eq('doc_type', 'tarif')
      .order('published_on', { ascending: false })
      .limit(1);
    if (tariffError) throw tariffError;
    const tariffDoc = ((tariffDocs ?? []) as TariffDocRow[])[0];

    const prices = new Map<string, number | null>();
    if (tariffDoc) {
      const { data: items, error: itemError } = await cloud
        .from('tariff_items')
        .select('reference_key, price_ht')
        .eq('document_id', tariffDoc.id);
      if (itemError) throw itemError;
      for (const item of (items ?? []) as TariffItemRow[]) {
        if (item.reference_key) prices.set(item.reference_key, item.price_ht);
      }
    }

    const products: Product[] = [];
    const boilerIndex: (BoilerInfo & { reference: string })[] = [];
    const rubis: RubisVariant[] = [];
    const ballons: BallonVariant[] = [];

    for (const row of productRows) {
      const kind = kindFromCategory(row.category);
      const text = characteristicText(row.characteristics);

      for (const v of row.product_variants ?? []) {
        const id = v.code ?? v.slug;
        if (!id) continue;
        const doc = v.document_id ? docsById.get(v.document_id) : undefined;
        const source: SourceRef = {
          doc: doc?.title ?? tariffDoc?.title ?? 'Catalogue Atlantic Systèmes 2026/2027',
          ref: v.document_page
            ? `p. ${v.document_page}`
            : doc?.reference ?? undefined,
          note: v.notes ?? undefined,
        };
        const priceHt = prices.get(digits(v.reference)) ?? null;
        const designation = v.label ?? row.name;
        products.push({
          id,
          manufacturer: row.manufacturers?.name ?? 'Atlantic',
          designation,
          reference: v.reference,
          kind,
          category: row.category,
          unit: row.unit || 'U',
          characteristics: text,
          status: v.status,
          source,
          priceHt,
        });

        const info = boilerInfo(id, v.attributes);
        if (info) boilerIndex.push({ ...info, reference: v.reference });

        if (row.category === 'ecs' && v.attributes && isRubisAttributes(v.attributes)) {
          rubis.push({
            code: id,
            reference: v.reference,
            designation,
            attributes: {
              type: v.attributes.type,
              modele: v.attributes.modele,
              serie: String(v.attributes.serie ?? ''),
              kw_80: Number(v.attributes.kw_80),
              kw_70: Number(v.attributes.kw_70),
              kw_65: Number(v.attributes.kw_65),
              m3h_80: Number(v.attributes.m3h_80),
              m3h_70: Number(v.attributes.m3h_70),
              m3h_65: Number(v.attributes.m3h_65),
              circulateurs_primaires: Number(v.attributes.circulateurs_primaires),
              circulateurs_secondaires: Number(v.attributes.circulateurs_secondaires),
            },
          });
        }
        if (row.category === 'ballon' && v.attributes && isBallonAttributes(v.attributes)) {
          ballons.push({
            code: id,
            reference: v.reference,
            designation,
            attributes: {
              gamme: v.attributes.gamme,
              litres: Number(v.attributes.litres),
              ouverture: v.attributes.ouverture as BallonAttributes['ouverture'],
              jaquette: v.attributes.jaquette as BallonAttributes['jaquette'],
            },
          });
        }
      }
    }

    if (products.length === 0) return offlineCatalog();

    return makeCatalog(
      products,
      familyRows.map((f) => ({
        slug: f.slug,
        name: f.name,
        description: f.description,
        menu: f.menu,
        menuOrder: f.menu_order ?? 100,
      })),
      boilerIndex,
      prices,
      rubis,
      ballons,
      true,
    );
  } catch {
    // Supabase indisponible : on garde le catalogue hors ligne.
    return offlineCatalog();
  }
}
