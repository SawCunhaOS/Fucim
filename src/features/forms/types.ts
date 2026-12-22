import type { Deletable, State } from '@/shared/lib/types';

export type FieldType = 'text' | 'num' | 'money' | 'date' | 'time' | 'datetime-local' | 'tel' | 'times' | 'area' | 'sel' | 'seg' | 'pets' | 'color' | 'who' | 'pick' | 'species' | 'chips' | 'image' | 'json' | 'chk' | 'quick' | 'doc';
export type Value = string | number | boolean | string[];
export type Values = Record<string, Value>;
export interface Field { id: string; label: string; type: FieldType; optional: boolean; value?: Value; /** [value, label] */ pairs: [string, string][]; /** suggestions, chips or colours */ words?: string[]; hint: string }
/** A trailing "?" on the type makes the field optional. */
export function field(id: string, label: string, type: FieldType | `${FieldType}?`, value?: Value, options?: [string, string][] | string[], hint = ''): Field {
  const list = options ?? [], pairs = Array.isArray(list[0]);
  return { id, label, type: type.replace('?', '') as FieldType, optional: type.endsWith('?'), value, pairs: pairs ? (list as [string, string][]) : [], words: options && !pairs ? (list as string[]) : undefined, hint };
}

/** What opens after this sheet closes. */
export type Next = { form: string; a: string; next?: Next } | { menu: string };
export type Problem = [field: string, message: string] | false | undefined;
export type Set = (id: string, v?: Value, /** even over what the person already filled */ force?: boolean) => void;
export type Get = (id: string) => Value;
export type Need = 'pets' | 'foods' | 'boxes' | 'meds';
/**
 * A form as data. It is rebuilt over the current state on every render, and once more over a draft when saving:
 * `save` changes that draft, never the state on screen.
 */
export interface FormDef<V extends object = Values> {
  title: string; fields: Field[]; hint?: string;
  /** lists that must not be empty; the missing record is asked first */ need?: Need[]; /** there is something to choose from, when `need` is not enough */ any?: boolean;
  /** ids inside "Mais detalhes" */ more?: string[]; groups?: [string, string[]][];
  /** full screen with the live portrait */ full?: boolean; /** offers "Agora não" */ skip?: boolean;
  /** what the delete button removes */ del?: [Deletable, string]; editing?: boolean; /** field that still follows others while editing */ free?: string;
  hintFor?: (get: Get) => string; show?: (get: Get) => Record<string, unknown>; follow?: (id: string, get: Get, set: Set) => void;
  /** shortcuts of a "quick" field, when they depend on another one */ quick?: (get: Get) => Record<string, string[]>; /** explanations that depend on another field */ hints?: (get: Get) => Record<string, string | undefined>;
  check?: (v: V) => Problem; ask?: (v: V) => { q: string; yes: string; no: string; field?: string } | undefined;
  save: (v: V) => string | { msg: string; go?: Next };
}
/** `here`: the living pet on screen, if any. Without it the form asks instead of guessing. */
export type FormBuilder = (s: State, a: string, here: string) => FormDef;
/** Each form reads its own values with their real types; the generic sheet only sees `Values`. */
export const form = <V extends object>(d: FormDef<V>) => d as unknown as FormDef;
