import { createClient, type Session } from '@supabase/supabase-js';
import type { BomLine } from './types';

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
  owner_id: string;
  created_at: string;
  updated_at: string;
};

export type CloudPayload = {
  name: string;
  client: string;
  answers: unknown;
  lines: BomLine[];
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
  const { data, error } = await requireClient().auth.signUp({ email, password });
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
