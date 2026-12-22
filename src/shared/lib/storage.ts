import { clean, emptyState } from './clean';
import type { State } from './types';

export const KEY = 'fucim:state';
const DB = 'FucimDB', STORE = 'kv', STATE = 'state';
export interface Boot { state: State; /** something was saved but could not be read: its original text, kept aside */ unreadable: string | null; /** not even a copy could be kept: nothing may be written over it */ locked: boolean }

let db: IDBDatabase | null = null;
const openDb = () => new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error ?? new Error('indexedDB'));
  r.onblocked = () => reject(new Error('indexedDB blocked'));
});
/** Resolves when the transaction is committed, so a later failure is never reported as saved. */
const put = (key: string, value: unknown) => new Promise<void>((resolve, reject) => {
  if (!db) { reject(new Error('no db')); return; }
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put(value, key);
  tx.oncomplete = () => resolve();
  tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('indexedDB write'));
});

/** What is saved now. `null` when nothing was ever saved. Falls back to localStorage where IndexedDB is not available. */
export async function read(): Promise<unknown> {
  if (db) {
    const store = db.transaction(STORE).objectStore(STORE);
    return new Promise((resolve, reject) => { const r = store.get(STATE); r.onsuccess = () => resolve(r.result ?? null); r.onerror = () => reject(r.error ?? new Error('indexedDB read')); });
  }
  const saved = localStorage.getItem(KEY);
  try { return JSON.parse(saved ?? 'null') as unknown; } catch { return saved; }
}
export async function write(value: unknown, suffix = ''): Promise<void> {
  if (db) return put(STATE + suffix, value);
  localStorage.setItem(KEY + suffix, JSON.stringify(value));
}

/** Reads the saved state before the first render. */
export async function boot(): Promise<Boot> {
  let raw: unknown;
  try { db = await openDb(); } catch { db = null; }
  try { raw = await read(); } catch { db = null; try { raw = await read(); } catch { raw = null; } }
  const state = raw === null ? emptyState() : clean(raw);
  if (state) return { state, unreadable: null, locked: false };
  const locked = await write(raw, `:original:${Date.now()}`).then(() => false, () => true);
  return { state: emptyState(), unreadable: typeof raw === 'string' ? raw : JSON.stringify(raw), locked };
}
