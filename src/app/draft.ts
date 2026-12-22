import { canOpen, FORMS } from '@/features/forms';
import type { Value } from '@/features/forms/types';
import type { State } from '@/shared/lib/types';

/** The form being filled survives a reloaded page. */
const KEY = 'fucim:rascunho';
export interface Draft { k: string; a: string; v: Record<string, Value> }
export function readDraft(s: State): (Draft & { title: string }) | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Draft | null;
    return d && typeof d.v === 'object' && canOpen(s, d.k, d.a) ? { ...d, title: FORMS[d.k](s, d.a, '').title } : null;
  } catch { return null; }
}
export const writeDraft = (d: Draft) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* the draft is a convenience */ } };
export const dropDraft = () => { try { localStorage.removeItem(KEY); } catch { /* idem */ } };
