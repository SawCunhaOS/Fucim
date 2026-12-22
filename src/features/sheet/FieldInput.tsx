import { useState } from 'react';
import { Avatar } from '@/app/parts';
import { useApp } from '@/app/store';
import type { Field, Value } from '@/features/forms/types';
import { pet } from '@/shared/lib/care';
import { isPdf, readDoc, shrink } from '@/shared/lib/download';
import { FUR, type Species } from '@/shared/lib/types';
import { Face } from '@/shared/ui/Face';
import { Icon } from '@/shared/ui/Icon';

const SAMPLE: Record<Species, string> = { gato: FUR[0], cachorro: FUR[1], coelho: FUR[4], ave: '#7fb8d8', outro: FUR[2] };
interface Props { f: Field; value: Value; error?: string; onChange: (v: Value) => void; /** a backup file fills the text field */ onText: (id: string, text: string) => void; onError: (msg: string) => void }

export function FieldInput({ f, value, error, onChange, onText, onError }: Props) {
  const { s } = useApp(), [file, setFile] = useState(''), id = `f_${f.id}`, { type, label } = f, own = { id, name: f.id };
  const bad = error ? { 'aria-invalid': true, 'aria-describedby': `e_${f.id}` } : {}, picked = Array.isArray(value) ? value : [];
  const flip = (v: string) => onChange(picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v]);
  const radios = (cls: string, items: [string, string][], face: (v: string, n: string) => React.ReactNode, aria?: (i: number) => string) => (
    <fieldset {...(error && { 'aria-describedby': `e_${f.id}` })}><legend>{label}</legend><div className={cls}>{items.map(([v, n], i) => <label key={v}><input type="radio" id={`${id}_${i}`} name={f.id} value={v} aria-label={aria?.(i)} checked={value === v} onChange={() => onChange(v)} />{face(v, n)}</label>)}</div></fieldset>
  );
  switch (type) {
    case 'chk': return <label className="ch"><input type="checkbox" {...own} checked={!!value} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
    case 'seg': return <fieldset><legend>{label}</legend><div className="sg">{f.words!.map((n, i) => <label key={n}><input type="radio" id={`${id}_${i}`} name={f.id} value={i ? '' : '1'} checked={!value === !!i} onChange={() => onChange(!i)} /><span>{n}</span></label>)}</div></fieldset>;
    case 'who': return radios('fl', f.pairs, (v, n) => <><Avatar p={pet(s, v)} /><span className="n">{n}</span></>);
    case 'pick': return radios('pls', f.pairs, (_v, n) => <span>{n}</span>);
    case 'species': return radios('esp', f.pairs, (v, n) => <><span className="av"><Face look={{ sp: v as Species, fur: SAMPLE[v as Species], pat: 'liso' }} /></span>{n}</>);
    case 'color': return radios('sw', f.words!.map((c) => [c, c]), (v) => <i style={{ background: v }} />, (i) => `${label} ${i + 1}`);
    case 'chips': return <fieldset><legend>{label}</legend><div className="pls">{f.words!.map((n, i) => <label key={n}><input type="checkbox" id={`${id}_${i}`} name={f.id} value={n} checked={picked.includes(n)} onChange={() => flip(n)} /><span>{n}</span></label>)}</div></fieldset>;
    case 'pets': return <fieldset><legend>{label}</legend>{f.pairs.map(([v, n]) => <label key={v} className="ch"><input type="checkbox" id={`${id}_${v}`} name={f.id} value={v} checked={picked.includes(v)} onChange={() => flip(v)} />{n}</label>)}</fieldset>;
    case 'image': case 'doc': case 'json': {
      const image = type !== 'json', doc = type === 'doc', pdf = doc && isPdf(value as string);
      const take = (x?: File) => {
        if (!x) return;
        onError('');
        (image ? (doc ? readDoc(x) : shrink(x)).then((v) => { setFile(x.name); onChange(v); }) : x.text().then((t) => { setFile(x.name); onText('txt', t); })).catch((e: unknown) => onError((doc && e instanceof Error && e.message.startsWith('Este PDF') && e.message) || 'Não foi possível ler este arquivo.'));
      };
      return <fieldset><legend>{label}</legend><label className="up"><input type="file" {...own} {...bad} accept={doc ? 'image/*,application/pdf,.pdf' : image ? 'image/*' : '.json,.txt,application/json,text/plain'} onChange={(e) => take(e.target.files?.[0])} /><span>{pdf ? <><Icon name="note" /><br />{file || 'PDF guardado'}</> : image && value ? <img src={value as string} alt="Imagem escolhida" /> : image ? <><Icon name="cam" /><br />{doc ? 'Tirar foto, escolher imagem ou PDF' : 'Tirar foto ou escolher imagem'}</> : file || 'Escolher arquivo'}</span></label></fieldset>;
    }
  }
  if (type === 'quick') return (
    <div className="f"><label className="f" htmlFor={id}><span>{label}{f.hint && <small> ({f.hint})</small>}</span><input {...own} {...bad} value={value as string} inputMode="text" autoComplete="off" onChange={(e) => onChange(e.target.value)} /></label>
      {!!f.words?.length && <div className="pls qk" role="group" aria-label={label}>{f.words.map((w) => <button key={w} type="button" data-q={w} aria-pressed={value === w} onClick={() => onChange(value === w ? '' : w)}>{w}</button>)}</div>}</div>
  );
  const text = value as string, words = f.words?.length ? f.words : undefined, common = { ...own, ...bad, value: text };
  const input = type === 'sel' ? <select {...common} onChange={(e) => onChange(e.target.value)}>{f.pairs.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
    : type === 'area' ? <textarea {...common} rows={3} onChange={(e) => onChange(e.target.value)} />
      : <><input {...common} type={type === 'num' || type === 'money' || type === 'times' ? 'text' : type} inputMode={type === 'num' || type === 'money' ? 'decimal' : undefined} list={words && `dl_${f.id}`} autoComplete="off" onChange={(e) => onChange(e.target.value)} />{words && <datalist id={`dl_${f.id}`}>{words.map((w) => <option key={w} value={w} />)}</datalist>}</>;
  return <label className="f" htmlFor={id}><span>{label}{(f.hint || f.optional) && <small> ({f.hint || 'opcional'})</small>}</span>{input}</label>;
}
