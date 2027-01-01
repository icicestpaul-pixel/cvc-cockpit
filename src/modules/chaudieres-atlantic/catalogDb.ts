import type { Product, ProductKind, ProductStatus, SourceRef } from '../../core/types';
import { cloud, cloudEnabled } from '../../core/supabase';
import { OFFLINE_PRODUCTS } from './catalog';

/** Famille du configurateur → slug de product_families */
const FAMILY_SLUG: Record<'varmax' | 'varfree', string> = {
  varmax: 'varmax-2',
  varfree: 'varfree-evo',
};

export type CatalogFamily = {
  slug: string;
  name: string;
  description: string | null;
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
  name: string;
  kind: string;
  category: string;
  unit: string;
  characteristics: Record<string, unknown> | string | null;
  family_id: string | null;
  product_variants: VariantRow[] | null;
};

type FamilyRow = { id: string; slug: string; name: string; description: string | null };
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

function makeCatalog(
  products: Product[],
  families: CatalogFamily[],
  boilerIndex: (BoilerInfo & { reference: string })[],
  prices: Map<string, number | null>,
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
  };
}

/** Catalogue de secours hors ligne (catalog.ts). */
export function offlineCatalog(): Catalog {
  const boilerIndex: (BoilerInfo & { reference: string })[] = [];
  for (const p of OFFLINE_PRODUCTS) {
    const info = boilerInfo(p.id, null);
    if (info) boilerIndex.push({ ...info, reference: p.reference });
  }
  return makeCatalog(
    OFFLINE_PRODUCTS.map((p) => ({ ...p, priceHt: null })),
    [
      { slug: 'varmax-2', name: 'Varmax 2', description: '120 à 600 kW • 12 modèles • Navistem B4000' },
      { slug: 'varfree-evo', name: 'Varfree Evo', description: '35 à 150 kW • 8 modèles • Navistem B3100' },
    ],
    boilerIndex,
    new Map(),
    false,
  );
}

/** Lit le catalogue (produits, variantes, familles, documents, tarif) dans Supabase. */
export async function loadCatalog(): Promise<Catalog> {
  if (!cloud || !cloudEnabled) return offlineCatalog();

  try {
    const [productsRes, familiesRes, documentsRes] = await Promise.all([
      cloud
        .from('products')
        .select(
          'name, kind, category, unit, characteristics, family_id, product_variants(code, slug, reference, label, attributes, status, notes, document_id, document_page)',
        )
        .eq('active', true),
      cloud.from('product_families').select('id, slug, name, description'),
      cloud.from('documents').select('id, title, reference'),
    ]);
    if (productsRes.error) throw productsRes.error;
    if (familiesRes.error) throw familiesRes.error;
    if (documentsRes.error) throw documentsRes.error;

    const productRows = (productsRes.data ?? []) as unknown as ProductRow[];
    const familyRows = (familiesRes.data ?? []) as FamilyRow[];
    const documentRows = (documentsRes.data ?? []) as DocumentRow[];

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

    for (const row of productRows) {
      const kind: ProductKind =
        row.category === 'chaudiere' ? 'equipement' : (row.category as ProductKind);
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
        products.push({
          id,
          manufacturer: 'Atlantic',
          designation: v.label ?? row.name,
          reference: v.reference,
          kind,
          unit: row.unit || 'U',
          characteristics: text,
          status: v.status,
          source,
          priceHt,
        });

        const info = boilerInfo(id, v.attributes);
        if (info) boilerIndex.push({ ...info, reference: v.reference });
      }
    }

    if (products.length === 0) return offlineCatalog();

    return makeCatalog(
      products,
      familyRows.map((f) => ({ slug: f.slug, name: f.name, description: f.description })),
      boilerIndex,
      prices,
      true,
    );
  } catch {
    // Supabase indisponible : on garde catalog.ts comme secours hors ligne.
    return offlineCatalog();
  }
}
