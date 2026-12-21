import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { StoreProvider } from '@/app/store';
import { router } from '@/app/router';
import { boot } from '@/shared/lib/storage';
import '@/shared/styles/index.css';

// the saved data is read before the first render, so no screen ever shows an empty house by mistake
void boot().then((b) => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider boot={b}><RouterProvider router={router} /></StoreProvider>
  </StrictMode>,
));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ });
}
