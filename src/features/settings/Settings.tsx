import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CopyButton } from '@/app/CopyButton';
import { F } from '@/app/parts';
import { change, closeSheet, markBackup, replaceAll, useApp } from '@/app/store';
import { recordCount } from '@/features/forms/setup';
import { calendarFile, reminders } from '@/shared/lib/calendar';
import { emptyState } from '@/shared/lib/clean';
import { ago, fd, rel } from '@/shared/lib/dates';
import { download } from '@/shared/lib/download';
import { example } from '@/shared/lib/example';
import { pl } from '@/shared/lib/text';
import type { Reminders, State } from '@/shared/lib/types';

const KINDS: [keyof Omit<Reminders, 'dias' | 'ok'>, string][] = [['refeicao', 'Na hora das refeições'], ['areia', 'Na hora de limpar a areia'], ['remedio', 'Na hora dos remédios'], ['saude', 'Antes de vacinas e consultas']];
const part = { borderTop: '1px solid var(--rule)', paddingTop: 16 };
export const backupText = (s: State) => JSON.stringify(s);

/** `ask`: opens already asking to start over. */
export function Settings({ ask }: { ask?: string }) {
  const { s } = useApp(), go = useNavigate(), r = s.rem, [days, setDays] = useState(String(r.dias)), [reset, setReset] = useState(ask ?? ''), [sent, setSent] = useState(false), n = reminders(s).length;
  const set = (p: Partial<Reminders>) => { change((d) => { d.rem = { ...d.rem, ...p, ok: true }; }); setSent(false); };
  // leaves first: the page on screen may be of a pet that is about to go
  const start = () => { closeSheet(); void Promise.resolve(go('/', { flushSync: true })).then(() => (reset === 'vazio' ? replaceAll(emptyState(), 'App vazio, como no primeiro acesso') : replaceAll(example(), 'Exemplo de volta'))); };
  return (
    <><p className="sm mut" id="hint">Um site não consegue avisar com o app fechado. A agenda do celular consegue: escolha os avisos e leve os horários para ela.</p>
      {KINDS.map(([k, label]) => <label key={k} className="ch"><input type="checkbox" id={`f_${k}`} name={k} checked={r[k]} onChange={(e) => set({ [k]: e.target.checked })} />{label}</label>)}
      <label className="f" htmlFor="f_dias"><span>Vacinas e consultas: quantos dias antes</span><input id="f_dias" name="dias" inputMode="numeric" autoComplete="off" value={days} onChange={(e) => { setDays(e.target.value); const v = Math.round(Number(e.target.value)); if (v > 0 && v <= 90) set({ dias: v }); }} /></label>
      <div><button type="button" className="btn p" data-down="ics" disabled={!n} style={{ width: '100%' }} onClick={() => { download('fucim-lembretes.ics', calendarFile(s), 'text/calendar'); set({}); setSent(true); }}>Levar para a agenda</button>
        <p className="sm mut" role="status" style={{ marginTop: 8 }}>{sent ? 'Abra o arquivo baixado e confirme na sua agenda. Se o celular não abrir, importe em calendar.google.com.' : n ? `${pl(n, 'lembrete', 'lembretes')}, com alarme. Mudou a rotina? Leve de novo e apague da agenda o que não usa mais.` : 'Nada para avisar ainda. Crie a rotina de um bicho primeiro.'}</p></div>
      <div style={part}><h3>Seus dados</h3><p className="sm mut" style={{ marginTop: 4 }}>Ficam só neste aparelho. Guarde uma cópia de vez em quando. <b>{s.bk ? `Último backup: ${rel(s.bk)}, em ${fd(s.bk)}.` : 'Nenhum backup feito ainda.'}</b></p>
        <div className="acts"><button type="button" className="btn" data-down="json" onClick={() => { download(`fucim-backup-${ago(0)}.json`, backupText(s), 'application/json'); markBackup(); }}>Baixar backup</button><CopyButton id="json" label="Copiar backup" text={() => backupText(s)} onDone={markBackup} /><F f="restaurar" className="btn">Restaurar backup</F><button type="button" className="btn" data-ask="vazio" onClick={() => setReset('vazio')}>Começar vazio</button><button type="button" className="btn" data-ask="ex" onClick={() => setReset('ex')}>Ver o exemplo</button></div>
        {reset && <div id="ask" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}><p style={{ marginTop: 16 }} role="alert"><b>{reset === 'vazio' ? 'Começar vazio' : 'Abrir o exemplo'} apaga {pl(s.pets.length, 'bicho', 'bichos')} e {pl(recordCount(s), 'registro', 'registros')}.</b> Baixe o backup antes se quiser guardar.</p><div className="acts"><button type="button" className="btn p" data-reset={reset} onClick={start}>Apagar e continuar</button><button type="button" className="btn" data-noask autoFocus onClick={() => setReset('')}>Cancelar</button></div></div>}</div>
      <div style={part}><h3>Sobre o app</h3><About /></div></>
  );
}
export const About = () => <><p><b>O diário dos seus bichos.</b> Fucim é focinho, no jeito mineiro de falar.</p><p className="sm mut" style={{ marginTop: 4 }}>Gratuito, sem anúncios, sem cadastro e de <a href="https://github.com/SawCunhaOS/Fucim" target="_blank" rel="noopener noreferrer">código aberto</a>. É um registro pessoal: não substitui o veterinário nem sugere vacina ou dose. Versão {__APP_VERSION__}.</p></>;
