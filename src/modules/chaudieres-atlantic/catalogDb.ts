import type { Product, ProductKind, ProductStatus, SourceRef } from '../../core/types';
import { cloud } from '../../core/supabase';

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
};

type VariantRow = {
  slug: string;
  reference: string;
  label: string | null;
  attributes: Record<string, unknown>;
  status: ProductStatus;
  notes: string | null;
  document_id: string | null;
};

type ProductRow = {
  name: string;
  kind: string;
  category: string;
  unit: string;
  characteristics: Record<string, unknown> | string | null;
  family_id: string | null;
  product_variants: VariantRow[];
};

type FamilyRow = { id: string; slug: string; name: string; description: string | null };
type DocumentRow = { id: string; title: string; reference: string | null };

function characteristicText(value: ProductRow['characteristics']): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value || undefined;
  const text = value.texte;
  return typeof text === 'string' && text ? text : undefined;
}

/** Lit le catalogue (produits, variantes, familles, documents) dans Supabase. */
export async function loadCatalog(): Promise<Catalog> {
  if (!cloud) {
    throw new Error('Supabase non configuré : le catalogue est indisponible.');
  }

  const [productsRes, familiesRes, documentsRes] = await Promise.all([
    cloud
      .from('products')
      .select(
        'name, kind, category, unit, characteristics, family_id, product_variants(slug, reference, label, attributes, status, notes, document_id)',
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

  const familySlugById = new Map(familyRows.map((f) => [f.id, f.slug]));
  const docsById = new Map(documentRows.map((d) => [d.id, d]));

  const products: Product[] = [];
  const boilerIndex: {
    familySlug: string;
    kW: number;
    piquages?: string;
    gas?: string;
    reference: string;
  }[] = [];

  for (const row of productRows) {
    const familySlug = row.family_id ? familySlugById.get(row.family_id) : undefined;
    const kind: ProductKind =
      row.category === 'chaudiere' || row.kind === 'equipement'
        ? 'equipement'
        : (row.category as ProductKind);
    const text = characteristicText(row.characteristics);

    for (const v of row.product_variants ?? []) {
      const doc = v.document_id ? docsById.get(v.document_id) : undefined;
      const source: SourceRef = {
        doc: doc?.title ?? 'Source non renseignée',
        ref: doc?.reference ?? undefined,
        note: v.notes ?? undefined,
      };
      products.push({
        id: v.slug,
        manufacturer: 'Atlantic',
        designation: v.label ? `${row.name} — ${v.label}` : row.name,
        reference: v.reference,
        kind,
        unit: row.unit,
        characteristics: text,
        status: v.status,
        source,
      });

      const kW = Number(v.attributes.kw);
      if (kind === 'equipement' && Number.isFinite(kW)) {
        boilerIndex.push({
          familySlug: familySlug ?? '',
          kW,
          piquages: typeof v.attributes.piquages === 'string' ? v.attributes.piquages : undefined,
          gas: typeof v.attributes.gas === 'string' ? v.attributes.gas : undefined,
          reference: v.reference,
        });
      }
    }
  }

  const byId = new Map(products.map((p) => [p.id, p]));

  return {
    products,
    families: familyRows.map((f) => ({ slug: f.slug, name: f.name, description: f.description })),
    getProduct: (id) => byId.get(id),
    powers: (family) => {
      const slug = FAMILY_SLUG[family];
      const set = new Set<number>();
      for (const b of boilerIndex) {
        if (b.familySlug === slug) set.add(b.kW);
      }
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
