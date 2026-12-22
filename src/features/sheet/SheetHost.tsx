import { useEffect, useLayoutEffect, useRef } from 'react';
import { closeSheet, useApp } from '@/app/store';
import { FORMS } from '@/features/forms';
import { FormSheet } from './FormSheet';
import { Menu } from './Menus';

/** The one dialog of the app: a sheet on phones, a side drawer on computers, full screen for the pet's record. */
export function SheetHost() {
  const { s, sheet, sheetOpen } = useApp(), dlg = useRef<HTMLDialogElement>(null), guardRef = useRef<(() => boolean) | null>(null), n = sheet?.n;
  const ask = () => { if (guardRef.current?.() ?? true) closeSheet(); };
  useLayoutEffect(() => {
    const d = dlg.current!;
    if (!sheetOpen) { if (d.open) d.close(); return; }
    if (!d.open) d.showModal();
    d.scrollTop = 0;
    d.querySelector<HTMLElement>('#dlgT')?.focus();
  }, [sheetOpen, n]);
  // dragging the top of the sheet down closes it
  useEffect(() => {
    const d = dlg.current!;
    let y0: number | null = null, dy = 0;
    const down = (e: PointerEvent) => { const t = e.target as Element; if (t.closest('.grab,.dh') && !t.closest('button') && innerWidth < 1000) { y0 = e.clientY; dy = 0; } };
    const move = (e: PointerEvent) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); d.style.transition = 'none'; d.style.translate = `0 ${dy}px`; };
    const up = () => { if (y0 === null) return; y0 = null; d.style.transition = d.style.translate = ''; if (dy > 110) ask(); };
    d.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => { d.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  }, []);
  const full = sheet?.kind === 'form' && FORMS[sheet.k](s, sheet.a, sheet.here).full;
  return (
    <dialog id="dlg" ref={dlg} className={full ? 'full' : ''} aria-labelledby="dlgT" onCancel={(e) => { e.preventDefault(); ask(); }} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); ask(); } }}
      onClick={(e) => { if (e.target === dlg.current || (e.target as Element).closest('[data-close]')) ask(); }}>
      {sheet && (sheet.kind === 'form' ? <FormSheet key={sheet.n} sheet={sheet} guardRef={guardRef} /> : <Menu key={sheet.k} k={sheet.k} />)}
    </dialog>
  );
}
