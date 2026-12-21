import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useStore } from '@/app/store';
import { Icon, Mark } from '@/shared/ui/Icon';

/** App chrome shared by every route: brand, navigation, storage warnings and footer. */
export function Layout() {
  const { storageOk, unreadable } = useStore();
  const { pathname } = useLocation();
  // a new screen starts at the top, with its title read first
  useEffect(() => { scrollTo(0, 0); document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); }, [pathname]);
  return (
    <>
      <header className="chrome">
        <Link className="logo" to="/"><Mark />Fucim</Link>
        <nav className="nav" aria-label="Principal">
          <NavLink to="/" end><Icon name="home" />Hoje</NavLink>
          <NavLink to="/bichos"><Icon name="paw" />Bichos</NavLink>
        </nav>
      </header>
      <main className="page">
        {!storageOk && <p className="notice" role="alert">Não foi possível guardar neste aparelho. O que você registrar agora some ao fechar a página.</p>}
        {unreadable && <p className="notice" role="alert">Não foi possível ler os dados guardados. O original foi guardado à parte neste aparelho.</p>}
        <Outlet />
      </main>
      <footer className="foot">
        <p>O diário dos seus bichos. Registro pessoal: não substitui o veterinário nem sugere vacina ou dose.</p>
        <p>Versão {__APP_VERSION__} · <a href="https://github.com/SawCunhaOS/Fucim" target="_blank" rel="noopener noreferrer">Código aberto</a></p>
      </footer>
    </>
  );
}
