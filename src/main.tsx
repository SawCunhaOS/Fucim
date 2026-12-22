import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from '@/app/router';
import { startApp } from '@/app/store';
import { watchInstall } from '@/features/settings/install';
import { hasNews } from '@/shared/lib/changelog';
import { boot } from '@/shared/lib/storage';
import '@/shared/styles/index.css';

watchInstall();
// the saved data is read before the first render, so no screen ever shows an empty house by mistake
void boot().then((b) => { startApp(b); hasNews(b.state.pets.length > 0); createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>); });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ });
}
