import { memoryStore, resetMemoryStore } from './memory';
import { createSupabaseStore } from './supabase';
import type { Store } from './types';

let cached: Store | null = null;

/**
 * Store selection:
 *  - AAROGYA_STORE=memory or supabase picks explicitly
 *  - otherwise Supabase when both credentials are present, memory when they are not
 */
export function getStore(): Store {
  if (cached) return cached;
  const explicit = process.env.AAROGYA_STORE;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (explicit === 'supabase' || (!explicit && url && key)) {
    if (!url || !key) throw new Error('Supabase store selected but NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are missing');
    cached = createSupabaseStore(url, key);
  } else {
    cached = memoryStore;
  }
  return cached;
}

export function setStore(store: Store | null): void {
  cached = store;
}

export { memoryStore, resetMemoryStore };
export type { Store };
