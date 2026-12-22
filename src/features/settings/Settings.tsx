import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CopyButton } from '@/app/CopyButton';
import { F, Item } from '@/app/parts';
import { change, closeSheet, markBackup, openMenu, replaceAll, useApp } from '@/app/store';
import { recordCount } from '@/features/forms/setup';
import { useInstall } from './install';
import { reminders } from '@/shared/lib/calendar';
import { VERSIONS } from '@/shared/lib/changelog';
import { emptyState } from '@/shared/lib/clean';
import { ago, fd, rel } from '@/shared/lib/dates';
import { download } from '@/shared/lib/download';
import { pl } from '@/shared/lib/text';
import type { Reminders, State } from '@/shared/lib/types';
import { Icon, type IconName } from '@/shared/ui/Icon';

const KINDS: [keyof Omit<Reminders, 'dias' | 'ok'>, string][] = [['refeicao', 'Na hora das refeições'], ['areia', 'Na hora de limpar a areia'], ['remedio', 'Na hora dos remédios'], ['saude', 'Antes de vacinas e consultas']];
const part = { borderTop: '1px solid var(--rule)', paddingTop: 16 };
export const backupText = (s: State) => JSON.stringify(s);

/** `ask`: opens already asking to start over. */
export function Settings({ ask }: { ask?: string }) {
  const { s } = useApp(), go = useNavigate(), r = s.rem, [days, setDays] = useState(String(r.dias)), [reset, setReset] = useState(ask === 'vazio'), n = reminders(s).length, { installed } = useInstall();
  const set = (p: Partial<Reminders>) => { change((d) => { d.rem = { ...d.rem, ...p, ok: true }; }); };
  // leaves first: the page on screen may be of a pet that is about to go
  const start = () => { closeSheet(); void Promise.resolve(go('/', { flushSync: true })).then(() => replaceAll(emptyState(), 'App vazio, como no primeiro acesso')); };
  return (
    <><p className="sm mut" id="hint">Um site não consegue avisar com o app fechado. A agenda do celular consegue: escolha os avisos e leve os horários para ela.</p>
      {KINDS.map(([k, label]) => <label key={k} className="ch"><input type="checkbox" id={`f_${k}`} name={k} checked={r[k]} onChange={(e) => set({ [k]: e.target.checked })} />{label}</label>)}
      <label className="f" htmlFor="f_dias"><span>Vacinas e consultas: quantos dias antes</span><input id="f_dias" name="dias" inputMode="numeric" autoComplete="off" value={days} onChange={(e) => { setDays(e.target.value); const v = Math.round(Number(e.target.value)); if (v > 0 && v <= 90) set({ dias: v }); }} /></label>
      <div><button type="button" className="btn p" data-menu="agenda" disabled={!n} style={{ width: '100%' }} onClick={() => { set({}); openMenu('agenda'); }}>Levar para a agenda</button>
        <p className="sm mut" style={{ marginTop: 8 }}>{n ? `${pl(n, 'lembrete', 'lembretes')}. Mudou a rotina? Leve de novo e apague da agenda o que não usa mais.` : 'Nada para avisar ainda. Crie a rotina de um bicho primeiro.'}</p></div>
      {!installed && <div style={part}><ul className="list"><li><Item menu="instalar" icon="down2" title="Instalar o Fucim" sub="Ícone no aparelho e tela cheia" /></li></ul></div>}
      <div style={part}><h3>Seus dados</h3><p className="sm mut" style={{ marginTop: 4 }}>Ficam só neste aparelho. Guarde uma cópia de vez em quando. <b>{s.bk ? `Última cópia: ${rel(s.bk)}, em ${fd(s.bk)}.` : 'Nenhuma cópia feita ainda.'}</b></p>
        <div className="acts"><button type="button" className="btn" data-down="json" onClick={() => { download(`fucim-backup-${ago(0)}.json`, backupText(s), 'application/json'); markBackup(); }}>Baixar uma cópia</button><CopyButton id="json" label="Copiar como texto" text={() => backupText(s)} onDone={markBackup} /><F f="restaurar" className="btn">Usar uma cópia guardada</F><button type="button" className="btn" data-ask="vazio" onClick={() => setReset(true)}>Começar vazio</button></div>
        {reset && <div id="ask" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}><p style={{ marginTop: 16 }} role="alert"><b>Começar vazio apaga {pl(s.pets.length, 'bicho', 'bichos')} e {pl(recordCount(s), 'registro', 'registros')}.</b> Baixe uma cópia antes se quiser guardar.</p><div className="acts"><button type="button" className="btn p" data-reset="vazio" onClick={start}>Apagar e continuar</button><button type="button" className="btn" data-noask autoFocus onClick={() => setReset(false)}>Cancelar</button></div></div>}</div>
      <div style={part}><h3>Sobre o app</h3><About /></div></>
  );
}
const REPO = 'https://github.com/SawCunhaOS/Fucim';
const LINKS: [IconName, string, string, string][] = [
  ['code', 'Código no GitHub', 'github.com/SawCunhaOS/Fucim, licença Apache 2.0', REPO],
  ['note', 'Relatar erro ou dar ideia', 'Abre uma conversa pública no GitHub', `${REPO}/issues`],
];
export const About = () => <><p><b>O diário dos seus bichos.</b> Fucim é focinho, no jeito mineiro de falar.</p>
  <p className="sm mut" style={{ marginTop: 4 }}>Gratuito, sem anúncios e sem cadastro. É um registro pessoal: não substitui o veterinário nem sugere vacina ou dose.</p>
  <p style={{ marginTop: 12 }}><span className="sm mut">Desenvolvedor principal</span><br /><b>Samuel Gonçalves Cunha</b><br /><a href="https://github.com/SawCunhaOS" target="_blank" rel="noopener noreferrer">SawCunha Open System no GitHub</a></p>
  <ul className="list" style={{ marginTop: 6 }}><li><Item menu="novidades" icon="spark" title="Novidades" sub={`Versão ${__APP_VERSION__}: o que mudou`} /></li>{LINKS.map(([icon, t, sub, href]) => <li key={href}><a className="it" style={{ textDecoration: 'none' }} href={href} target="_blank" rel="noopener noreferrer"><span className="dot"><Icon name={icon} /></span><span className="m"><b>{t}</b><small>{sub}</small></span><Icon name="next" /></a></li>)}</ul></>;
/** What changed in each version, newest first. */
export const News = () => <>{VERSIONS.map((v, i) => <section key={v.version}><h3>Versão {v.version}{i === 0 && ' (atual)'}</h3><p className="sm mut">{v.date}</p><ul className="news">{v.items.map((x) => <li key={x}>{x}</li>)}</ul></section>)}</>;
