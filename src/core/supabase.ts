import { createClient } from '@supabase/supabase-js';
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
