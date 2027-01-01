import { createClient, type Session } from '@supabase/supabase-js';
import type { BomLine, Product, ProductKind, ProductStatus, ProjectStatus } from './types';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const cloudEnabled = Boolean(url && key);
export const cloud = cloudEnabled ? createClient(url!, key!) : null;

export type CloudProject = {
  id: string;
  name: string;
  client: string;
  answers: unknown;
  lines: BomLine[];
  status: ProjectStatus;
  discount_pct: number;
  owner_id: string;
  created_at: string;
  updated_at: string;
};

export type CloudPayload = {
  name: string;
  client: string;
  answers: unknown;
  lines: BomLine[];
  status: ProjectStatus;
  discount_pct: number;
};

function requireClient() {
  if (!cloud) {
    throw new Error('Supabase non configuré : renseigne VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.');
  }
  return cloud;
}

/* ---------- Authentification ---------- */

export async function currentSession(): Promise<Session | null> {
  if (!cloud) return null;
  const { data } = await cloud.auth.getSession();
  return data.session;
}

export function onAuthChange(cb: (session: Session | null) => void): () => void {
  if (!cloud) return () => {};
  const { data } = cloud.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await requireClient().auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUp(
  email: string,
  password: string,
): Promise<{ needsConfirmation: boolean }> {
  // Le lien de confirmation renvoie vers l'adresse web de l'application.
  // En mode bureau (file://), on laisse Supabase utiliser l'URL configurée.
  const redirectTo = /^https?:/.test(window.location.protocol)
    ? window.location.origin
    : undefined;
  const { data, error } = await requireClient().auth.signUp({
    email,
    password,
    options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
  });
  if (error) throw error;
  return { needsConfirmation: !data.session };
}

export async function signOut(): Promise<void> {
  const { error } = await requireClient().auth.signOut();
  if (error) throw error;
}

/* ---------- Projets de l'utilisateur connecté ---------- */

export async function cloudList(): Promise<CloudProject[]> {
  const { data, error } = await requireClient()
    .from('projects')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CloudProject[];
}

export async function cloudSave(id: string | null, payload: CloudPayload): Promise<CloudProject> {
  const client = requireClient();
  if (id) {
    const { data, error } = await client
      .from('projects')
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as CloudProject;
  }
  const { data, error } = await client.from('projects').insert(payload).select().single();
  if (error) throw error;
  return data as CloudProject;
}

export async function cloudDelete(id: string): Promise<void> {
  const { error } = await requireClient().from('projects').delete().eq('id', id);
  if (error) throw error;
}

/* ---------- Catalogue et tarif ---------- */

type VariantRow = {
  code: string | null;
  reference: string;
  label: string | null;
  status: string;
  document_page: string | null;
  products:
    | {
        name: string;
        category: string;
        unit: string | null;
        characteristics: { texte?: string } | null;
        manufacturers: { name: string; slug: string } | null;
      }
    | null;
  documents: { title: string } | null;
};

export type CatalogData = {
  products: Product[];
  prices: Record<string, number | null>;
};

function digits(s: string): string {
  return s.replace(/\D/g, '');
}

/** Supabase limite chaque lecture à 1 000 lignes : on lit par pages. */
const PAGE_SIZE = 1000;

/** Charge les variantes Atlantic (products + documents) et les prix du dernier tarif. */
export async function loadCatalog(): Promise<CatalogData> {
  const client = requireClient();
  const variantData: VariantRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error: variantError } = await client
      .from('product_variants')
      .select(
        'code, reference, label, status, document_page, products!inner(name, category, unit, characteristics, manufacturers!inner(name, slug)), documents(title)',
      )
      .eq('products.manufacturers.slug', 'atlantic')
      .order('code', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (variantError) throw variantError;
    const rows = (data ?? []) as unknown as VariantRow[];
    variantData.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }

  const { data: tariffDocs, error: docError } = await client
    .from('documents')
    .select('id, title, published_on')
    .eq('doc_type', 'tarif')
    .order('published_on', { ascending: false })
    .limit(1);
  if (docError) throw docError;
  const tariffDoc = tariffDocs?.[0];

  const prices: Record<string, number | null> = {};
  const priceByReference: Record<string, number | null> = {};
  if (tariffDoc) {
    const { data: items, error: itemError } = await client
      .from('tariff_items')
      .select('reference_key, price_ht')
      .eq('document_id', tariffDoc.id);
    if (itemError) throw itemError;
    for (const item of (items ?? []) as { reference_key: string | null; price_ht: number | null }[]) {
      if (item.reference_key) priceByReference[item.reference_key] = item.price_ht;
    }
  }
  Object.assign(prices, priceByReference);

  const products: Product[] = [];
  for (const row of (variantData ?? []) as unknown as VariantRow[]) {
    if (!row.code || !row.products) continue;
    const category = row.products.category;
    const kind: ProductKind =
      category === 'chaudiere'
        ? 'equipement'
        : (category as ProductKind);
    const source: Product['source'] = {
      doc: row.documents?.title ?? tariffDoc?.title ?? 'Catalogue Atlantic 2026/2027',
      ref: row.document_page ? `p. ${row.document_page}` : tariffDoc?.title,
    };
    products.push({
      id: row.code,
      manufacturer: row.products.manufacturers?.name ?? 'Atlantic',
      designation: row.label ?? row.products.name,
      reference: row.reference,
      kind,
      unit: row.products.unit || 'U',
      characteristics: row.products.characteristics?.texte ?? undefined,
      status: (row.status === 'to_confirm' ? 'to_confirm' : 'confirmed') as ProductStatus,
      source,
      priceHt: priceByReference[digits(row.reference)] ?? null,
    });
  }

  return { products, prices };
}

export type TariffSearchItem = {
  reference: string;
  label: string | null;
  priceHt: number | null;
  page: number;
};

/** Recherche dans tariff_items par référence ou libellé (20 résultats maximum). */
export async function searchTariffItems(query: string): Promise<TariffSearchItem[]> {
  if (!cloud) return [];
  const term = query.trim();
  if (term.length < 2) return [];
  const safe = term.replace(/[%,()*]/g, ' ').replace(/'/g, '');
  const filters = [`reference.ilike.%${safe}%`, `label.ilike.%${safe}%`];
  const d = digits(term);
  if (d.length >= 3) filters.push(`reference_key.ilike.%${d}%`);
  const { data, error } = await cloud
    .from('tariff_items')
    .select('reference, label, price_ht, page')
    .or(filters.join(','))
    .limit(20);
  if (error) throw error;
  return ((data ?? []) as { reference: string; label: string | null; price_ht: number | null; page: number }[]).map(
    (r) => ({ reference: r.reference, label: r.label, priceHt: r.price_ht, page: r.page }),
  );
}
