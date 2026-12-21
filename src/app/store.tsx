import { createContext, use, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createAppStore, type AppStore, type Boot } from '@/shared/lib/storage';

const Ctx = createContext<{ store: AppStore; boot: Boot } | null>(null);

export function StoreProvider({ boot, children }: { boot: Boot; children: ReactNode }) {
  const [value] = useState(() => ({ store: createAppStore(boot.state, boot.engine), boot }));
  return <Ctx value={value}>{children}</Ctx>;
}

export function useStore() {
  const ctx = use(Ctx);
  if (!ctx) throw new Error('useStore outside StoreProvider');
  const { state, storageOk } = useSyncExternalStore(ctx.store.subscribe, ctx.store.get);
  return { state, storageOk, unreadable: ctx.boot.unreadable, update: ctx.store.update };
}

/** Current time, refreshed every minute and whenever the app comes back to the front. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}
