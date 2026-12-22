import { useSyncExternalStore } from 'react';

/** Chrome, Edge and others hand over their own install question. Safari and Firefox never do: there, the person follows the steps. */
interface InstallPrompt extends Event { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
export type Device = 'iphone' | 'android' | 'mac' | 'computer';

/** Which steps to show. An iPad says it is a Mac, but only the iPad has touch. */
export function deviceOf(ua: string, touch: number): Device {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  return /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua) ? 'mac' : 'computer';
}
export const device = deviceOf(navigator.userAgent, navigator.maxTouchPoints);
/** Apple keeps the data of the installed app apart from the browser's. */
export const apart = device === 'iphone' || device === 'mac';

let asked: InstallPrompt | null = null, done = false;
const listeners = new Set<() => void>(), tell = () => { listeners.forEach((l) => l()); };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const running = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** Before the first render: the browser asks only once per visit. */
export function watchInstall() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); asked = e as InstallPrompt; tell(); });
  addEventListener('appinstalled', () => { asked = null; done = true; tell(); });
}
/** `ready`: one touch installs. `installed`: open as an app, or installed just now. */
export const useInstall = () => {
  const state = useSyncExternalStore(subscribe, () => (done || running() ? 'installed' : asked ? 'ready' : 'steps'));
  return { installed: state === 'installed', ready: state === 'ready' };
};
/** Shows the browser's question. It works once; after that, the steps remain. */
export async function install(): Promise<boolean> {
  const e = asked;
  if (!e) return false;
  asked = null;
  const { outcome } = await e.prompt();
  done = outcome === 'accepted';
  tell();
  return done;
}
