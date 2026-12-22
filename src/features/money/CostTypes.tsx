import { CATEGORY_ICONS } from '@/app/labels';
import { Bar, Ul } from '@/app/parts';
import { CATEGORIES, CATEGORY_KEYS, total, type Share } from '@/shared/lib/money';
import { brl } from '@/shared/lib/text';
import { Icon } from '@/shared/ui/Icon';

export function CostTypes({ items }: { items: Share[] }) {
  const all = total(items), rows = CATEGORY_KEYS.map((k) => ({ k, v: total(items.filter((e) => e.cat === k)) })).filter((r) => r.v).sort((a, b) => b.v - a.v);
  return <Ul>{rows.map(({ k, v }) => { const pc = (v / all) * 100; return <li key={k} className="gz" style={{ gap: 12 }}><span className="dot pc"><Icon name={CATEGORY_ICONS[k]} /></span><div style={{ flex: 1 }}><div className="hh"><b>{CATEGORIES[k]}</b><span className="num"><b>{brl(v)}</b> <span className="mut">{Math.round(pc)}%</span></span></div><Bar v={pc} /></div></li>; })}</Ul>;
}
