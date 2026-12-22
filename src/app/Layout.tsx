import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate, useNavigationType } from 'react-router';
import { CopyButton } from '@/app/CopyButton';
import { A, Avatar, F, M, tone, useGo } from '@/app/parts';
import { clearFresh, fixHour, forgetUnreadable, openMenu, retry, setUi, undo, useApp } from '@/app/store';
import { SheetHost } from '@/features/sheet/SheetHost';
import { Welcome } from '@/features/welcome/Welcome';
import { active, overdue, pending, pet, today } from '@/shared/lib/care';
import { isExample } from '@/shared/lib/example';
import { petUrl, sameTabs, screenOf, type Screen } from '@/shared/lib/routes';
import { pl } from '@/shared/lib/text';
import { Icon, Mark, type IconName } from '@/shared/ui/Icon';
import { backupText } from '@/features/settings/Settings';

const NAV: [string, IconName, string, Screen[]][] = [['/', 'home', 'Hoje', ['hoje']], ['/bichos', 'paw', 'Bichos', ['bichos', 'bicho', 'caderneta', 'cruzamento', 'bem-estar', 'doencas', 'relatorio']], ['/casa', 'bowl', 'Casa', ['casa']], ['/gastos', 'wallet', 'Gastos', ['gastos']]];
const INNER: Screen[] = ['bicho', 'caderneta', 'cruzamento', 'bem-estar', 'doencas', 'relatorio', 'historico'];
const focusOn = (e: HTMLElement | null) => { if (!e) return; if (!e.matches('a[href],button,select,input')) e.tabIndex = -1; e.focus({ preventScroll: true }); };
const clearPet = () => setUi({ pet: 'all' });

/** Scroll and focus of each screen: a new one starts at its title, tabs keep the height, going back returns to where it was. */
function useScreenChange() {
  const { pathname, key, state } = useLocation() as { pathname: string; key: string; state: unknown }, type: string = useNavigationType(), places = useRef(new Map<string, number>()), last = useRef({ key: '', path: '' });
  useEffect(() => { history.scrollRestoration = 'manual'; const save = () => places.current.set(last.current.key, scrollY); addEventListener('scroll', save, { passive: true }); return () => removeEventListener('scroll', save); }, []);
  useLayoutEffect(() => {
    const old = last.current, y = scrollY, sec = (state as { sec?: string } | null)?.sec;
    if (old.key === key) return;
    last.current = { key, path: pathname };
    if (!old.key) return;
    clearFresh();
    const tabs = type !== 'POP' && old.path !== pathname && sameTabs(old.path, pathname);
    if (!tabs && old.path !== pathname) setUi({ q: '' });
    const bar = document.querySelector<HTMLElement>('.sgs'), phone = innerWidth < 1000;
    if (tabs && bar) { bar.style.position = 'static'; const top = bar.getBoundingClientRect().top + scrollY - (phone ? 60 : 12); bar.style.position = ''; scrollTo(0, Math.min(y, top)); } else scrollTo(0, type === 'POP' ? places.current.get(key) ?? 0 : 0);
    const now = bar?.querySelector<HTMLElement>('[aria-current]');
    if (bar && now && (now.offsetLeft < bar.scrollLeft || now.offsetLeft + now.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = now.offsetLeft - 60;
    const part = sec && sec !== 'book' ? document.querySelector<HTMLElement>(`#s-${CSS.escape(sec)}`) : null;
    if (part) { scrollTo(0, part.getBoundingClientRect().top + scrollY - (phone ? (bar ? 124 : 64) : 72)); focusOn(part.querySelector('h2')); return; }
    focusOn(tabs && now ? now : document.querySelector<HTMLElement>('#app h1'));
  }, [key, pathname, state, type]);
}
/** When what had the focus disappears (a line removed, a button that did its job), the focus goes to the title of that part. */
function useKeepFocus() {
  const { s, sheetOpen } = useApp(), where = useRef<{ el: Element; part: string } | null>(null);
  useEffect(() => { const on = (e: FocusEvent) => { const el = e.target as Element; if (el.closest('#app')) where.current = { el, part: el.closest('section[id]')?.id ?? '' }; }; addEventListener('focusin', on); return () => removeEventListener('focusin', on); }, []);
  useEffect(() => {
    const w = where.current;
    if (sheetOpen || !w || w.el.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
    focusOn((w.part ? document.querySelector<HTMLElement>(`#${CSS.escape(w.part)} h2`) : null) ?? document.querySelector<HTMLElement>('#app h1'));
  }, [s, sheetOpen]);
}

function Warning() {
  const { s, failed, unreadable, locked } = useApp();
  if (failed) return <div id="warn" className="warn" role="alert"><div className="in"><p>Não foi possível guardar neste aparelho. O que você registrar agora some ao fechar a página.</p><button type="button" className="lk" data-retry onClick={retry}>Tentar de novo</button><CopyButton id="json" label="Copiar meus dados" className="lk" text={() => backupText(s)} /></div></div>;
  if (unreadable === null) return null;
  return <div id="warn" className="warn" role="alert"><div className="in"><p>Não foi possível ler os dados guardados. {locked ? 'Eles continuam intactos e nada novo será gravado.' : 'O original foi guardado à parte.'}</p><CopyButton id="bad" label="Copiar original" className="lk" text={() => unreadable} /><button type="button" className="lk" data-seen onClick={forgetUnreadable}>Entendi</button></div></div>;
}
function Rail({ id }: { id: string }) {
  const { s } = useApp(), pets = active(s), all = today(s);
  return <div id="rail">{pets.length > 0 && <><h2>Seus bichos</h2>{pets.map((p) => { const n = all.filter((t) => t.pet === p.id && pending(t)).length + overdue(s, p.id).length; return <A key={p.id} className="pc" to={petUrl(p.id)} style={tone(p.col)} current={id === p.id} onClick={clearPet}><Avatar p={p} />{p.name}<span className={`q ${n ? '' : 'z'}`} role="img" aria-label={n ? pl(n, 'pendência', 'pendências') : 'em dia'}>{n || <Icon name="check" />}</span></A>; })}</>}</div>;
}
function ToastBar() {
  const { toast } = useApp();
  return (
    <div id="toast" className={toast ? '' : 'off'} role="status"><span>{toast?.msg}</span>
      <button type="button" id="atb" hidden={!toast?.hour} onClick={() => { const h = toast?.hour; if (h) fixHour(h.key, h.time); }}>{toast?.hour && `Foi às ${toast.hour.time}`}</button>
      <button type="button" id="undo" hidden={!toast?.undo} onClick={undo} onKeyDown={(e) => { if (e.key === 'Escape') focusOn(document.querySelector('#app h1')); }}>Desfazer</button></div>
  );
}

/** Everything around the screens: navigation, warnings, the sheet and the notice. */
export function Layout() {
  const { pathname } = useLocation(), go = useNavigate(), move = useGo(), { s, ui, sheetOpen } = useApp(), { screen, pet: id } = screenOf(pathname), first = !s.pets.length && !s.hi, inner = INNER.includes(screen), color = screen === 'bicho' ? pet(s, id)?.col : undefined;
  useScreenChange(); useKeepFocus();
  // the top bar takes the pet's colour on its page
  useLayoutEffect(() => { document.body.dataset.k = first ? 'welcome' : screen; document.body.style.setProperty('--pf', color ? `light-dark(${color},oklch(from ${color} calc(.27 + (l - .75)*.75) min(calc(c*.75),.085) h))` : 'var(--bg)'); }, [screen, color, first]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (first || sheetOpen || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.('input,textarea,select')) return;
      if (e.key.toLowerCase() === 'n') { e.preventDefault(); openMenu('reg'); }
      if (e.key === '/') { e.preventDefault(); clearPet(); void go('/historico'); setTimeout(() => document.querySelector<HTMLElement>('#q')?.focus(), 80); }
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [go, sheetOpen, first]);
  const back = () => { move(screen === 'caderneta' || screen === 'doencas' ? petUrl(id, 'saude') : screen === 'cruzamento' || screen === 'bem-estar' ? petUrl(id) : screen === 'historico' ? '/' : screen === 'relatorio' && pet(s, ui.report) ? petUrl(ui.report) : '/bichos'); };
  return (
    <>
      <header className="chrome">
        <button type="button" className="ico" id="bBack" data-back aria-label="Voltar" hidden={!inner} onClick={back}><Icon name="back" /></button>
        <A className="logo" to="/" style={inner ? { display: 'none' } : undefined} onClick={clearPet}><Mark />Fucim</A>
        <div className="bar"><nav id="nav" aria-label="Seções">{NAV.map(([to, icon, label, screens]) => <A key={to} to={to} current={screens.includes(screen)} onClick={clearPet}><Icon name={icon} />{label}</A>)}</nav>
          <button type="button" className="reg" id="bReg" data-menu="reg" aria-label="Registrar" aria-keyshortcuts="n" onClick={() => openMenu('reg')}><Icon name="plus" /><b>Registrar</b><kbd>N</kbd></button></div>
        <Rail id={id} />
        <button type="button" className="ico" id="bHist" data-go="historico" aria-label="Histórico" aria-current={screen === 'historico' ? 'page' : undefined} onClick={() => { setUi({ pet: 'all', type: 'tudo', q: '', days: 10 }); void go('/historico'); }}><Icon name="clock" /><span className="ds">Histórico</span></button>
        <F id="bSet" f="ajustes" className="ico" label="Ajustes e lembretes"><Icon name="sliders" /><span className="ds">Ajustes</span></F>
      </header>
      <Warning />
      <main id="app">{first ? <Welcome /> : <Outlet />}</main>
      <footer className="in foot" id="foot">{isExample(s) && <><p>Dados de exemplo.</p><button type="button" className="lk" data-zero onClick={() => openMenu('ajustes:vazio')}>Começar do zero</button></>}<M k="sobre">Sobre o app</M></footer>
      <SheetHost /><ToastBar />
    </>
  );
}
