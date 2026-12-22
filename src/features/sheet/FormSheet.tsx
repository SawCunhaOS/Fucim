import { useEffect, useRef, useState, type RefObject, type SubmitEvent } from 'react';
import { dropDraft, writeDraft } from '@/app/draft';
import { tone } from '@/app/parts';
import { change, closeSheet, follow, remove, useApp, type Sheet } from '@/app/store';
import { FORMS } from '@/features/forms';
import { initial, parse } from '@/features/forms/parse';
import type { Field, Get, Next, Value, Values } from '@/features/forms/types';
import type { Coat, Deletable, Species } from '@/shared/lib/types';
import { Face } from '@/shared/ui/Face';
import { Icon } from '@/shared/ui/Icon';
import { FieldInput } from './FieldInput';

/** Things that happened are "registro"; what describes the house is "cadastro". */
const PLACES: Deletable[] = ['boxes', 'foods', 'meds', 'care', 'clin'];
const focusField = (id: string) => (document.querySelector<HTMLElement>(`#f_${CSS.escape(id)}`) ?? document.querySelector<HTMLElement>(`#w_${CSS.escape(id)} input`))?.focus();
/** Marks a file or an image: too big for the draft, and the browser cannot restore a file. */
const light = (v: Values) => Object.fromEntries(Object.entries(v).filter(([, x]) => !(typeof x === 'string' && x.startsWith('data:'))));

export function FormSheet({ sheet, guardRef }: { sheet: Extract<Sheet, { kind: 'form' }>; /** the sheet asks here before closing; false keeps it open */ guardRef: RefObject<(() => boolean) | null> }) {
  const { s } = useApp(), { k, a, here } = sheet, def = FORMS[k](s, a, here), editing = !!def.del || !!def.editing;
  const [values, setValues] = useState<Values>(() => ({ ...Object.fromEntries(def.fields.map((f) => [f.id, initial(f)])), ...sheet.values }));
  const [errors, setErrors] = useState<Record<string, string>>({}), [prompt, setPrompt] = useState<{ q: string; yes: string; no: string; field?: string } | 'drop' | null>(null);
  const touched = useRef(new Set(editing ? def.fields.map((f) => f.id).filter((id) => id !== def.free) : [])), dirty = useRef(!!sheet.values), summary = useRef<HTMLDivElement>(null);
  const more = def.more ?? [], extra = def.fields.filter((f) => more.includes(f.id)), main = def.fields.filter((f) => !more.includes(f.id));
  const [opened, setOpened] = useState(() => editing && extra.some((f) => f.value));
  const get: Get = (id) => values[id] ?? '', shown = def.show?.(get) ?? {}, quick = def.quick?.(get) ?? {}, hints = def.hints?.(get) ?? {}, hint = def.hintFor ? def.hintFor(get) : def.hint;

  useEffect(() => {
    guardRef.current = () => { if (!dirty.current) { dropDraft(); return true; } setPrompt((p) => (p ? null : 'drop')); return false; };
    return () => { guardRef.current = null; };
  }, [guardRef]);
  useEffect(() => {
    if (!dirty.current || k === 'restaurar') return;
    const t = setTimeout(() => { if (dirty.current) writeDraft({ k, a, v: light(values) }); }, 200);
    return () => clearTimeout(t);
  }, [values, k, a]);

  /** Fields that follow others never overwrite what the person already touched. */
  const edit = (id: string, v: Value) => {
    const next = { ...values, [id]: v };
    touched.current.add(id); dirty.current = true;
    if (id === 'item' || (id === 'pet' && k === 'refeicao')) ['kg', 'g', 'food'].forEach((x) => { if (!next[x]) touched.current.delete(x); });
    def.follow?.(id, (x) => next[x] ?? '', (x, y, force) => { const f = def.fields.find((q) => q.id === x); if (f && (force || !touched.current.has(x)) && y !== undefined) next[x] = initial({ ...f, value: y }); });
    setValues(next);
  };
  // saved or dropped right after typing: the draft still waiting must not come back
  const leave = () => { dirty.current = false; dropDraft(); closeSheet(); };
  const submit = (sure = false) => {
    const { values: v, errors: found } = parse(def, values), wrong = Object.keys(found);
    setErrors(found);
    if (wrong.length) {
      if (extra.some((f) => found[f.id])) setOpened(true);
      requestAnimationFrame(() => (wrong.length > 1 ? summary.current?.focus() : focusField(wrong[0])));
      return;
    }
    const ask = !sure && def.ask?.(v);
    if (ask) { setPrompt(ask); return; }
    leave();
    let go: Next | undefined;
    change((d) => { const r = FORMS[k](d, a, here).save(v); if (typeof r === 'string') return r; go = r.go; return r.msg; });
    if (sheet.from) follow(sheet.from, k); else follow(go);
  };
  const del = def.del && (() => { leave(); remove(...def.del!); requestAnimationFrame(() => document.querySelector<HTMLElement>('#undo')?.focus()); });
  const yes = () => { if (prompt === 'drop') leave(); else { setPrompt(null); submit(true); } };
  const no = () => { const id = prompt !== 'drop' && prompt?.field; setPrompt(null); if (id) focusField(id); };

  const wrap = (f: Field) => (
    <div key={f.id} id={`w_${f.id}`} hidden={f.id in shown && !shown[f.id] && !errors[f.id]}>
      <FieldInput f={quick[f.id] || hints[f.id] ? { ...f, words: quick[f.id] ?? f.words, hint: hints[f.id] ?? f.hint } : f} value={values[f.id] ?? initial(f)} error={errors[f.id]} onChange={(v) => edit(f.id, v)} onText={edit} onError={(m) => setErrors((e) => ({ ...e, [f.id]: m }))} />
      {errors[f.id] && <p className="fe" id={`e_${f.id}`}>{errors[f.id]}</p>}</div>
  );
  const record = def.del && !PLACES.includes(def.del[0]), wrong = Object.keys(errors).filter((id) => errors[id]);
  const body = (
    <>{sheet.why && <p><b>{sheet.why}</b></p>}{hint && <p className="sm mut" id="hint">{hint}</p>}
      {wrong.length > 1 && <div className="err" role="alert" tabIndex={-1} ref={summary}><b>Faltou corrigir {wrong.length} campos</b>{wrong.map((id) => <a key={id} href={`#f_${id}`} data-fx={id} onClick={(e) => { e.preventDefault(); focusField(id); }}>{def.fields.find((f) => f.id === id)?.label}</a>)}</div>}
      {def.groups ? def.groups.map(([t, ids]) => <div key={t} className="gpf"><h3>{t}</h3>{main.filter((f) => ids.includes(f.id)).map(wrap)}</div>) : main.map(wrap)}
      {extra.length > 0 && <details open={opened} onToggle={(e) => setOpened(e.currentTarget.open)}><summary>{def.full ? 'Raça e documentos' : 'Mais detalhes'}<Icon name="down" /></summary><div className="ff">{extra.map(wrap)}</div></details>}
      <div className="save">{prompt ? <><p role="alert">{prompt === 'drop' ? 'Descartar o que você digitou?' : prompt.q}</p><div className="two2">{prompt === 'drop'
        ? <><button type="button" className="btn" data-stay autoFocus onClick={no}>Continuar</button><button type="button" className="btn p" data-drop onClick={yes}>Descartar</button></>
        : <><button type="button" className="btn" data-yes onClick={yes}>{prompt.yes}</button><button type="button" className="btn p" data-no={prompt.field ?? ''} autoFocus onClick={no}>{prompt.no}</button></>}</div></>
        : <>{record ? <div className="two3"><button type="button" className="btn" data-del={def.del![0]} data-a={def.del![1]} onClick={del}><Icon name="trash" />Apagar</button><button type="submit" className="btn p">Salvar</button></div> : <button type="submit" className="btn p">Salvar</button>}
          {def.skip && <button type="button" className="lk" data-drop style={{ justifySelf: 'center' }} onClick={leave}>Agora não</button>}</>}</div>
      {def.del && !record && <button type="button" className="lk" style={{ justifySelf: 'start' }} data-del={def.del[0]} data-a={def.del[1]} onClick={del}><Icon name="trash" />Apagar este cadastro</button>}</>
  );
  return (
    <form noValidate onSubmit={(e: SubmitEvent) => { e.preventDefault(); submit(); }}>
      <SheetTop title={def.title} />
      {def.full && <div className="pv" id="pv" style={tone(get('col') as string)}><b>{(get('name') as string) || '\u00a0'}</b><Face look={{ sp: get('sp') as Species, fur: get('fur') as string, pat: get('pat') as Coat }} /></div>}
      {def.full ? <div className="fbody">{body}</div> : body}
    </form>
  );
}
export const SheetTop = ({ title }: { title: string }) => <><span className="grab" aria-hidden="true" /><div className="dh"><h2 id="dlgT" tabIndex={-1}>{title}</h2><button type="button" className="ico" data-close aria-label="Fechar"><Icon name="x" /></button></div></>;
