import { useEffect, useState } from 'react';
import { useApp } from '@/app/store';
import { calendarFile, eventWhen, googleLink, reminders } from '@/shared/lib/calendar';
import { download } from '@/shared/lib/download';
import { Icon } from '@/shared/ui/Icon';

/** iPhone and iPad open a calendar address straight in their own Calendar, with everything at once. */
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const PHONE = APPLE || /Android/.test(navigator.userAgent);
const FILE = 'fucim-lembretes.ics';

/** Leaves the calendar file where the service worker answers as a real address. Null where that is not possible. */
async function publish(text: string): Promise<string | null> {
  if (!navigator.serviceWorker?.controller) return null;
  await (await caches.open('fucim-agenda')).put(new URL(`./${FILE}`, location.href).href, new Response(text, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `inline; filename="${FILE}"` } }));
  return `./${FILE}`;
}

/** Opens the reminders in the phone's calendar: all at once on Apple devices, one touch each in Google Calendar elsewhere. */
export function CalendarSheet() {
  const { s } = useApp(), all = reminders(s), text = calendarFile(s), [address, setAddress] = useState<string | null>(null), [opened, setOpened] = useState<string[]>([]);
  useEffect(() => { let on = true; if (APPLE) publish(text).then((a) => { if (on) setAddress(a); }, () => { /* the download still works */ }); return () => { on = false; }; }, [text]);
  const every = (label: string, cls: string) => (address ? <a className={cls} data-ics href={address} target="_blank" rel="noopener">{label}</a> : <button type="button" className={cls} data-down="ics" onClick={() => download(FILE, text, 'text/calendar')}>{label}</button>);
  return (
    <>{APPLE && <>{every('Abrir todos no Calendário', 'btn p')}<p className="sm mut">Confirme em “Adicionar todos”. Os avisos já vão com alarme.</p><h3>Ou no Google Agenda</h3></>}
      <p className={APPLE ? 'sm mut' : ''}>Toque em cada lembrete: o Google Agenda abre com tudo preenchido, e é só salvar. O aviso é o padrão da sua agenda, então confira o horário dele antes. Só o que você tocar vai para o Google.</p>
      <ul className="list">{all.map((e) => { const done = opened.includes(e.id); return <li key={e.id}><a className="it" style={{ textDecoration: 'none' }} data-google href={googleLink(e)} target="_blank" rel="noopener noreferrer" onClick={() => setOpened((o) => (done ? o : [...o, e.id]))}><span className="dot"><Icon name={done ? 'check' : 'cal'} /></span><span className="m"><b>{e.title}</b><small>{eventWhen(e)}{done && ', já aberto'}</small></span><Icon name="next" /></a></li>; })}</ul>
      {!APPLE && <><h3>Todos de uma vez</h3><p className="sm mut">{PHONE ? 'Baixe o arquivo e toque nele para abrir na agenda. Se ela não abrir o arquivo, importe em calendar.google.com, no computador.' : 'Baixe o arquivo e abra no seu calendário, ou importe em calendar.google.com. Os avisos já vão com alarme.'}</p>{every('Baixar arquivo da agenda', 'btn')}</>}</>
  );
}
