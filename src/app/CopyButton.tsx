import { useEffect, useRef, useState } from 'react';

/** Copies a text. Where the browser refuses, shows it ready to be copied by hand. */
export function CopyButton({ id, label, text, className = 'btn', onDone }: { id: string; label: string; text: () => string; className?: string; onDone?: () => void }) {
  const [now, setNow] = useState(''), [shown, setShown] = useState(''), box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (!now) return; const t = setTimeout(() => setNow(''), 2000); return () => clearTimeout(t); }, [now]);
  useEffect(() => { if (shown) { box.current?.focus(); box.current?.select(); } }, [shown]);
  const copy = async () => {
    const t = text();
    try { await navigator.clipboard.writeText(t); setShown(''); setNow('Copiado'); onDone?.(); } catch { setNow('Copie abaixo'); setShown(t); }
  };
  return <><button type="button" className={className} data-copy={id} onClick={() => void copy()}>{now || label}</button>
    {shown && <textarea id="cpy" ref={box} readOnly aria-label="Texto para copiar" value={shown} style={{ width: '100%', height: 120, marginTop: 12, borderRadius: 16, padding: 12, fontSize: 16 }} />}</>;
}
