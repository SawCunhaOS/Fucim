import { useId } from 'react';
import type { Pet } from '@/shared/lib/types';

type Look = Pick<Pet, 'species' | 'fur' | 'coat'>;
const DARK = '#33363b', BROWN = '#7a5438', WHITE = '#fffaf0', PINK = '#eaa09a';
const shade = (hex: string, k: number) => `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.trunc(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('')}`;
const flip = (right: boolean) => (right ? 'matrix(-1 0 0 1 100 0)' : undefined);

function Eye({ x, y, iris, closed, lid }: { x: number; y: number; iris?: string; closed: boolean; lid: string }) {
  if (closed) return <path d={`M${x - 6} ${y - 1}q6 6 12 0`} fill="none" stroke={lid} strokeWidth="2.4" strokeLinecap="round" />;
  if (iris) return <><ellipse cx={x} cy={y} rx="5.8" ry="6.5" fill={iris} /><ellipse cx={x} cy={y} rx="2.3" ry="5.2" fill="#15191c" /><circle cx={x - 1.5} cy={y - 2.5} r="1.4" fill="#fff" /></>;
  return <><ellipse cx={x} cy={y} rx="3.9" ry="4.5" fill="#1d1613" /><circle cx={x - 1.2} cy={y - 1.5} r="1.3" fill="#fff" /></>;
}

/** The pet's face, drawn from its record. `sleeping` closes the eyes: everything for the day is done. */
export function Portrait({ look, sleeping = false }: { look: Look; sleeping?: boolean }) {
  const id = useId();
  const { species, fur, coat } = look, dark = fur === DARK, side = shade(fur, 0.8);
  const line = dark ? '#aeb4bb' : '#3a2b22', lid = dark || fur === BROWN ? WHITE : '#1d1613';
  const eyes = (l: number, r: number, y: number, iris?: string) => [l, r].map((x) => <Eye key={x} x={x} y={y} iris={iris} closed={sleeping} lid={lid} />);
  const nose = (y: number) => (
    <><path d={`M45.5 ${y}q4.5-2 9 0l-4.5 5Z`} fill="#d9756f" />
      <path d={`M50 ${y + 5}q-3 5-8 2.5M50 ${y + 5}q3 5 8 2.5`} fill="none" stroke={coat === 'branco' ? '#3a2b22' : line} strokeWidth="1.7" strokeLinecap="round" /></>
  );
  const head = (rx: number, ry: number, cy: number) => (
    <><clipPath id={id}><ellipse cx="50" cy={cy} rx={rx} ry={ry} /></clipPath>
      <ellipse cx="50" cy={cy} rx={rx} ry={ry} fill={fur} />
      <g clipPath={`url(#${id})`}>
        <path d="M74 14Q72 64 40 86H100V14Z" fill={side} opacity=".55" />
        {coat === 'tigrado' && <path d="M50 20v14M41 22l2 11M59 22l-2 11M13 50l12 2M13 59l11 0M87 50l-12 2M87 59l-11 0" stroke={shade(fur, 0.62)} strokeWidth="4" strokeLinecap="round" />}
        {coat === 'branco' && <path d="M50 30C47 48 31 52 31 68q3 20 19 20t19-20C69 52 53 48 50 30Z" fill={WHITE} />}
      </g></>
  );
  return (
    <svg className="portrait" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d="M10 100C13 82 28 76 50 76s37 6 40 24Z" fill={side} />
      {coat === 'branco' && <path d="M36 100q2-18 14-18t14 18Z" fill={WHITE} />}
      {species !== 'ave' && <><path d="M27 81Q50 95 73 81" fill="none" stroke="#e2483d" strokeWidth="5.5" strokeLinecap="round" /><circle cx="50" cy="92" r="5" fill="#ffd45c" stroke="#a87a00" /></>}
      {species === 'gato' && <>
        {[false, true].map((r) => <g key={String(r)} transform={flip(r)}><path d="M18 46 17 13q1-5 5-2l24 17Z" fill={r ? side : fur} /><path d="M23 36 22 19l13 10Z" fill={PINK} /></g>)}
        {head(34, 28.5, 51)}{eyes(36.5, 63.5, 50, dark ? '#f0cc4a' : '#9fcf6a')}{nose(60)}
        <path d="M28 62 12 59M28 66l-15 2M72 62l16-3M72 66l15 2" stroke={line} opacity=".7" />
      </>}
      {species === 'cachorro' && <>
        {head(29, 30, 49)}<ellipse cx="50" cy="64" rx="17" ry="14" fill={dark ? '#8a7d72' : shade(fur, 1.28)} />
        {[false, true].map((r) => <path key={String(r)} transform={flip(r)} d="M31 21C14 17 6 34 8 54c1 12 13 13 17 2 2-8 1-20 6-35Z" fill={shade(fur, r ? 0.56 : 0.66)} />)}
        {eyes(38, 62, 45)}
        <path d="M45 72q5 4 10 0v6a5 5 0 0 1-10 0Z" fill="#e8807c" /><path d="M40 69q5 6 10 1q5 5 10-1" fill="none" stroke="#3a2b22" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="50" cy="58" rx="6.8" ry="5" fill="#1d1613" /><ellipse cx="48" cy="56.5" rx="2" ry="1.1" fill="#fff" opacity=".6" />
      </>}
      {species === 'coelho' && <>
        {[false, true].map((r) => <g key={String(r)} transform={flip(r)}><ellipse cx="37" cy="24" rx="9" ry="23" fill={r ? side : fur} transform="rotate(-8 37 24)" /><ellipse cx="37" cy="25" rx="4.5" ry="17" fill={PINK} transform="rotate(-8 37 25)" /></g>)}
        {head(27, 25, 59)}{eyes(38, 62, 57)}{nose(65)}
      </>}
      {species === 'ave' && <>
        <path d="M46 24Q40 8 50 4q-1 8 6 4-4 6-2 16Z" fill={side} />{head(29, 30, 50)}{eyes(37, 63, 47)}
        <circle cx="30" cy="59" r="5.5" fill="#f29468" /><circle cx="70" cy="59" r="5.5" fill="#f29468" />
        <path d="M41 55q9-10 18 0l-9 14Z" fill="#f3b32b" /><path d="M41 55q9 4 18 0l-9 14Z" fill="#c98812" />
      </>}
      {species === 'outro' && <>
        {[25, 75].map((x) => <g key={x}><circle cx={x} cy="31" r="11" fill={x > 50 ? side : fur} /><circle cx={x} cy="31" r="6" fill={PINK} /></g>)}
        {head(32, 29, 53)}{eyes(37, 63, 50)}{nose(60)}
      </>}
    </svg>
  );
}
