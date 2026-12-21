import { isDay, parseTimes } from './dates';
import { emptyState } from './care';
import { CARD, COATS, FUR, SPECIES, type AppState, type Food, type Meal, type MealPlan, type Pet } from './types';

const KEY = 'fucim:state', DB = 'FucimDB', STORE = 'kv', STATE = 'state';
export type Engine = 'indexeddb' | 'localstorage';
/** `unreadable`: something was saved but is not a Fucim state; it is kept aside and never silently replaced. */
export interface Boot { state: AppState; engine: Engine; unreadable: boolean }
export interface Snapshot { state: AppState; storageOk: boolean }

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const text = (x: unknown) => (typeof x === 'string' ? x.slice(0, 500) : '');
const amount = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, x) : 0);
const oneOf = <T extends string>(all: readonly T[], x: unknown, other: T): T => (all.includes(x as T) ? (x as T) : other);
const hex = (x: unknown, other: string) => (/^#[0-9a-f]{6}$/i.test(text(x)) ? text(x) : other);
const rows = (x: unknown) => (Array.isArray(x) ? x.filter(isObject) : []);

/** Saved data is untrusted input: every field is checked before it reaches the screen. Null when it is not a state at all. */
export function clean(raw: unknown): AppState | null {
  if (!isObject(raw) || raw.v !== 1 || !Array.isArray(raw.pets)) return null;
  const pets: Pet[] = rows(raw.pets).filter((p) => text(p.id)).map((p) => ({
    id: text(p.id), name: text(p.name) || 'Sem nome', species: oneOf(SPECIES, p.species, 'outro'), sex: oneOf(['', 'femea', 'macho'] as const, p.sex, ''),
    birth: isDay(text(p.birth)) ? text(p.birth) : '', allergies: text(p.allergies), fur: hex(p.fur, FUR[0]), coat: oneOf(COATS, p.coat, 'liso'), color: hex(p.color, CARD[0]),
  }));
  const own = (x: { pet: string }) => pets.some((p) => p.id === x.pet);
  const foods: Food[] = rows(raw.foods).filter((f) => text(f.id)).map((f) => ({ id: text(f.id), name: text(f.name) || 'Ração', pack: amount(f.pack), left: amount(f.left) }));
  const plans: MealPlan[] = rows(raw.plans).map((p) => ({ pet: text(p.pet), food: text(p.food), grams: amount(p.grams), times: parseTimes((Array.isArray(p.times) ? p.times : []).map(text).join(' ')) ?? [], since: amount(p.since) }));
  const meals: Meal[] = rows(raw.meals).map((m) => ({ id: text(m.id), ts: amount(m.ts), key: text(m.key), pet: text(m.pet), food: text(m.food), foodName: text(m.foodName), grams: amount(m.grams), used: amount(m.used) }));
  return { v: 1, pets, foods, plans: plans.filter((p) => own(p) && p.times.length), meals: meals.filter((m) => own(m) && /^\d{4}-\d\d-\d\d\|[^|]+\|\d\d:\d\d$/.test(m.key)) };
}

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

/** Reads the saved state before the first render. */
export async function boot(): Promise<Boot> {
  let raw: unknown, engine: Engine = 'indexeddb';
  try {
    db = await openDb();
    raw = await new Promise<unknown>((resolve, reject) => {
      const r = db!.transaction(STORE).objectStore(STORE).get(STATE);
      r.onsuccess = () => resolve(r.result ?? null);
      r.onerror = () => reject(r.error ?? new Error('indexedDB read'));
    });
  } catch {
    db = null; engine = 'localstorage';
    try { const saved = localStorage.getItem(KEY); try { raw = JSON.parse(saved ?? 'null'); } catch { raw = saved; } } catch { raw = null; }
  }
  const state = raw === null ? emptyState() : clean(raw);
  if (!state) await persist(raw, engine, `:original:${Date.now()}`).catch(() => { /* nothing else to try; the warning still shows */ });
  return { state: state ?? emptyState(), engine, unreadable: !state };
}

function persist(value: unknown, engine: Engine, suffix = ''): Promise<void> {
  if (engine === 'indexeddb') return put(STATE + suffix, value);
  try { localStorage.setItem(KEY + suffix, JSON.stringify(value)); return Promise.resolve(); } catch (e) { return Promise.reject(e instanceof Error ? e : new Error('localStorage')); }
}

/** External store for useSyncExternalStore: every update persists, and `storageOk` says whether the browser accepted it. */
export function createAppStore(initial: AppState, engine: Engine) {
  let snapshot: Snapshot = { state: initial, storageOk: true };
  const listeners = new Set<() => void>();
  const emit = (next: Snapshot) => { snapshot = next; listeners.forEach((l) => l()); };
  return {
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
    get: () => snapshot,
    update: (fn: (s: AppState) => AppState) => {
      const state = fn(snapshot.state);
      emit({ ...snapshot, state });
      persist(state, engine).then(() => { if (!snapshot.storageOk) emit({ ...snapshot, storageOk: true }); }, () => emit({ ...snapshot, storageOk: false }));
    },
  };
}
export type AppStore = ReturnType<typeof createAppStore>;
