import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { FORMS, canOpen, missing } from '@/features/forms';
import type { Next, Value } from '@/features/forms/types';
import { giveBack, live, markDone, nameOf, pet, shiftOf, today, type Task } from '@/shared/lib/care';
import { clean } from '@/shared/lib/clean';
import { ago, at, hhmm } from '@/shared/lib/dates';
import { freeze, stock, type Period } from '@/shared/lib/money';
import { KEY, read, write, type Boot } from '@/shared/lib/storage';
import { by } from '@/shared/lib/text';
import type { Deletable, State } from '@/shared/lib/types';

/** Filters and what is open. Lives while the page is open; never saved. */
export interface Ui { pet: string; cat: string; per: Period; type: string; days: number; q: string; month: string; report: string; more: boolean; fold: Record<string, boolean>; shown: Record<string, number> }
export type Sheet = { n: number; from: Next | undefined; here: string } & ({ kind: 'form'; k: string; a: string; values?: Record<string, Value>; why: string } | { kind: 'menu'; k: string });
export interface Toast { msg: string; undo: boolean; /** offers the planned time of a care just marked */ hour?: { key: string; time: string } }
export interface Snapshot {
  s: State; ui: Ui; sheet: Sheet | null; sheetOpen: boolean; toast: Toast | null;
  /** care marked a moment ago: stays in sight until the card shrinks */ fresh: ReadonlySet<string>;
  /** what was already saved in the steps after a visit */ did: Record<string, boolean>;
  /** the last write failed */ failed: boolean; unreadable: string | null; locked: boolean; /** day and shift on screen */ slot: string;
}
const UI: Ui = { pet: 'all', cat: 'tudo', per: '12', type: 'tudo', days: 10, q: '', month: '', report: '', more: false, fold: {}, shown: {} };
const slot = () => { const d = new Date(); return ago(0) + shiftOf(hhmm(d)) + String(d.getHours() < 4); };

let snap: Snapshot, before: State | null = null, sheets = 0, writes = Promise.resolve();
let toastTimer = 0, settleTimer = 0;
const listeners = new Set<() => void>();
const set = (p: Partial<Snapshot>) => {
  snap = { ...snap, ...p };
  // a filter never points to a pet that no longer exists
  if (p.s && snap.ui.pet !== 'all' && !pet(p.s, snap.ui.pet)) snap = { ...snap, ui: { ...snap.ui, pet: 'all' } };
  listeners.forEach((l) => l());
};
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getApp = () => snap;
export const useApp = () => useSyncExternalStore(subscribe, getApp);

/** Page transitions, where the browser and the person allow them. */
export const calmMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const canAnimate = () => typeof document.startViewTransition === 'function' && !calmMotion() && !document.hidden;
export function animate(fn: () => void) {
  if (!canAnimate()) { fn(); return; }
  const t = document.startViewTransition(() => { flushSync(fn); });
  t.finished.catch(() => { /* skipped by a newer one */ });
  t.ready.catch(() => { /* idem */ });
}

export function startApp(b: Boot) {
  freeze(b.state);
  snap = { s: b.state, ui: UI, sheet: null, sheetOpen: false, toast: null, fresh: new Set(), did: {}, failed: false, unreadable: b.unreadable, locked: b.locked, slot: slot() };
  // another tab saved: bring what it saved, and the undo of this tab is no longer valid
  channel?.addEventListener('message', () => void reload());
  addEventListener('storage', (e) => { if (e.key === KEY) void reload(); });
  // the day or the shift changed with the page open
  const tick = () => { if (!document.hidden && !snap.sheetOpen && !settleTimer && snap.slot !== slot()) set({ slot: slot(), fresh: new Set() }); };
  document.addEventListener('visibilitychange', tick);
  setInterval(tick, 30_000);
  addEventListener('pointerdown', () => { if (settleTimer) settle(); }, true);
}
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('fucim');
async function reload() {
  if (snap.failed || snap.locked) return;
  const s = clean(await read().catch(() => null));
  if (!s) return;
  freeze(s); before = null;
  set({ s, toast: snap.toast && { ...snap.toast, undo: false } });
}
/** Writes in order, so an older state never lands over a newer one. */
function persist() {
  if (snap.locked) { set({ failed: true }); return; }
  const s = snap.s;
  writes = writes.then(() => write(s)).then(() => { if (snap.failed) set({ failed: false }); channel?.postMessage('saved'); }, () => set({ failed: true }));
}
export const retry = () => { persist(); void writes.then(() => { if (!snap.failed) say('Guardado neste aparelho'); }); };
let asked = false;
/** Asks the browser not to clear the data when space runs out. */
const keep = () => { if (!asked) { asked = true; void navigator.storage?.persist?.().catch(() => false); } };

export function hush() {
  clearTimeout(toastTimer);
  if (document.querySelector('#toast')?.contains(document.activeElement)) { toastTimer = window.setTimeout(hush, 3000); return; }
  set({ toast: null });
}
export function say(msg: string, more: Partial<Toast> = {}, ms = 8000) {
  clearTimeout(toastTimer); toastTimer = window.setTimeout(hush, ms);
  set({ toast: { msg, undo: false, ...more } });
}
/** Every change goes through here: works on a copy, saves, and offers undo. `fn` returns the message, or nothing to stay quiet. */
export function change(fn: (d: State) => string | void, more: Partial<Toast> = {}, ms?: number) {
  const d = structuredClone(snap.s), msg = fn(d);
  freeze(d);
  before = snap.s;
  set({ s: d });
  persist(); keep();
  if (msg) say(msg, { undo: true, ...more }, ms);
}
export function undo() {
  if (!before) { say('Outra aba mudou os dados. Não dá para desfazer.'); return; }
  const s = before; before = null;
  set({ s, fresh: new Set(), toast: null }); clearTimeout(toastTimer);
  persist();
}
export const setUi = (p: Partial<Ui>) => set({ ui: { ...snap.ui, ...p } });
export const toggleFold = (k: string) => animate(() => setUi({ fold: { ...snap.ui.fold, [k]: !snap.ui.fold[k] } }));
export const clearFresh = () => { if (snap.fresh.size) set({ fresh: new Set() }); };

/** The living pet the person is looking at, from the address or the filters. */
function petOnScreen(): string {
  const [, a, b] = location.hash.replace(/^#/, '').split('/'), { ui, s } = snap;
  const id = a === 'bichos' ? decodeURIComponent(b ?? '') : a === 'relatorio' ? ui.report : a === 'gastos' || a === 'historico' ? ui.pet : '';
  return live(s, id) ? id : '';
}
export function openForm(k: string, a = '', o: { values?: Record<string, Value>; next?: Next; why?: string; here?: string } = {}) {
  if (k === 'ajustes' || k === 'instalar') { openMenu(k); return; }
  if (!canOpen(snap.s, k, a)) return;
  const here = o.here ?? (petOnScreen() || (snap.sheet?.here ?? '')), first = missing(snap.s, k, FORMS[k](snap.s, a, here));
  if (first) { openForm(first.form, '', { next: { form: k, a, next: o.next }, why: first.why, here }); return; }
  set({ sheet: { n: ++sheets, kind: 'form', k, a, values: o.values, from: o.next, why: o.why ?? '', here }, sheetOpen: true });
}
export const openMenu = (k: string) => set({ sheet: { n: ++sheets, kind: 'menu', k, from: undefined, here: petOnScreen() }, sheetOpen: true, ...(k.startsWith('c:') && snap.sheet?.from === undefined ? { did: {} } : {}) });
export const closeSheet = () => { set({ sheetOpen: false }); const n = snap.sheet?.n; setTimeout(() => { if (!snap.sheetOpen && snap.sheet?.n === n) set({ sheet: null }); }, 340); };
export function follow(next: Next | undefined, saved = '') {
  if (!next) return;
  if ('menu' in next) { if (saved) set({ did: { ...snap.did, [saved]: true } }); openMenu(next.menu); } else openForm(next.form, next.a, { next: next.next });
}

/** After the last mark of a card, waits a moment without touches and shrinks it. */
export function settle() {
  clearTimeout(settleTimer);
  settleTimer = window.setTimeout(() => {
    settleTimer = 0;
    const all = today(snap.s), owner = (t: Task) => t.pet ?? 'casa', busy = new Set(all.filter((t) => !t.log && !t.later).map(owner));
    const go = all.filter((t) => snap.fresh.has(t.key) && (t.later || !busy.has(owner(t))));
    if (go.length) animate(() => set({ fresh: new Set([...snap.fresh].filter((k) => !go.some((t) => t.key === k))) }));
  }, 1200);
}
/** One tap marks; another tap unmarks and gives the food back. */
export function toggleTasks(keys: string[]) {
  const all = today(snap.s).filter((t) => keys.includes(t.key)), t = all[0];
  if (!t) return;
  const fresh = new Set(snap.fresh);
  if (keys.length > 1) {
    const left = all.filter((x) => !x.log);
    left.forEach((x) => fresh.add(x.key)); set({ fresh });
    change((d) => { left.forEach((x) => markDone(d, x, Date.now())); return `Feito: ${left.length} caixas`; }, {}, 5000);
  } else {
    const on = !t.log, what = t.type === 'areia' ? t.a.replace(/^./, (c) => c.toLowerCase()) : `${t.type === 'remedio' ? 'remédio' : t.type === 'cuidado' ? t.name?.toLowerCase() : 'comida'}, ${t.a}`;
    if (on) fresh.add(t.key); else fresh.delete(t.key);
    set({ fresh });
    change((d) => { if (on) markDone(d, t, Date.now()); else { const l = d.log.find((x) => x.key === t.key); if (l) { giveBack(d, l); d.log = d.log.filter((x) => x !== l); } } return `${on ? 'Feito' : 'Desfeito'}: ${what}`; },
      on && t.late && !t.prev ? { hour: { key: t.key, time: t.time } } : {}, 5000);
  }
  settle();
}
export const fixHour = (key: string, time: string) => change((d) => { const l = d.log.find((x) => x.key === key); if (l) l.ts = at(key.split('|')[0], time).getTime(); return `Hora ajustada para ${time}`; }, {}, 5000);

/** Deletes a record, or archives a pet: its history always stays. */
export function remove(list: Deletable, id: string) {
  change((d) => {
    if (list === 'pets') { const p = pet(d, id); if (p) p.arq = ago(0); return `${nameOf(d, id)} foi para o arquivo`; }
    const log = list === 'log' ? by(d.log, id) : undefined, buy = list === 'buys' ? by(d.buys, id) : undefined, key = log?.key;
    if (log) giveBack(d, log);
    if (buy?.stk) stock(d, buy, -1);
    if (list === 'cruz') { const pups = new Set(d.fil.filter((f) => f.cruz === id).map((f) => f.id)); d.fil = d.fil.filter((f) => !pups.has(f.id)); d.fw = d.fw.filter((w) => !pups.has(w.fil)); }
    if (list === 'fil') d.fw = d.fw.filter((w) => w.fil !== id);
    (d[list] as { id: string }[]) = (d[list] as { id: string }[]).filter((x) => x.id !== id);
    return key && today(d).some((t) => t.key === key) ? 'Apagado. O cuidado voltou a ficar pendente' : 'Apagado';
  });
}
/** Replaces everything, as a restore or a fresh start does. */
export const replaceAll = (next: State, msg: string) => { change((d) => { delete d.setup; delete d.skip; delete d.bk; delete d.hi; Object.assign(d, next); return msg; }); set({ ui: { ...UI } }); };
export const markBackup = () => { const s = structuredClone(snap.s); s.bk = ago(0); set({ s }); persist(); };
export const forgetUnreadable = () => set({ unreadable: null });
