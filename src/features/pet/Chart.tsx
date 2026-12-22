import { useEffect, useRef, useState } from 'react';
import { at } from '@/shared/lib/dates';
import { nf, weight } from '@/shared/lib/text';
import type { Weight } from '@/shared/lib/types';

/** Last twelve weights. Touch a point to read it. */
export function WeightChart({ list }: { list: Weight[] }) {
  const ref = useRef<SVGSVGElement>(null), [width, setWidth] = useState(320), [picked, pick] = useState('');
  useEffect(() => { const o = new ResizeObserver(([e]) => setWidth(e.contentRect.width || 320)); if (ref.current) o.observe(ref.current); return () => o.disconnect(); }, []);
  const a = list.slice(-12), kgs = a.map((w) => w.kg), low = Math.min(...kgs), range = Math.max(...kgs) - low || 1, t0 = at(a[0].date).getTime(), span = at(a[a.length - 1].date).getTime() - t0 || 1;
  const x = (w: Weight) => (a.length < 2 ? width / 2 : 32 + ((at(w.date).getTime() - t0) / span) * (width - 64)), y = (w: Weight) => 130 - ((w.kg - low) / range) * 88;
  return (
    <svg ref={ref} id="chart" width="100%" height="180" role="img" aria-label={`Peso ao longo do tempo: de ${weight(kgs[0])} a ${weight(kgs[kgs.length - 1])}`}>
      <path d={`M0 148H${width}`} stroke="var(--rule)" /><path d={a.map((w, i) => `${i ? 'L' : 'M'}${x(w)} ${y(w)}`).join('')} fill="none" stroke="var(--cd,var(--ink))" strokeWidth="3" strokeLinejoin="round" />
      {a.map((w, i) => <g key={w.id} data-pt={w.id} style={{ cursor: 'pointer' }} onClick={() => pick(w.id)}><circle cx={x(w)} cy={y(w)} r="20" fill="transparent" /><circle cx={x(w)} cy={y(w)} r="5" fill="var(--cd,var(--ink))" stroke="var(--sf)" strokeWidth="2" />
        {(i === 0 || i === a.length - 1 || picked === w.id) && <><text x={x(w)} y={y(w) - 13} textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--ink)">{w.kg < 1 ? weight(w.kg) : nf(w.kg)}</text><text x={x(w)} y="170" textAnchor="middle" fontSize="13" fill="var(--mut)">{at(w.date).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</text></>}</g>)}
    </svg>
  );
}
export function Spark({ list }: { list: Weight[] }) {
  if (list.length < 2) return null;
  const k = list.map((w) => w.kg), low = Math.min(...k), r = Math.max(...k) - low || 1;
  return <svg className="spk" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true"><path d={k.map((v, i) => `${i ? 'L' : 'M'}${(i / (k.length - 1)) * 92 + 2} ${40 - ((v - low) / r) * 34}`).join('')} fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
