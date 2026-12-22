import { useDeferredValue } from 'react';
import { Days } from '@/app/lists';
import { Chips, Empty, Head, PetFilter } from '@/app/parts';
import { setUi, useApp } from '@/app/store';
import { pet } from '@/shared/lib/care';
import { HISTORY_FILTERS, history } from '@/shared/lib/history';
import { of } from '@/shared/lib/text';
import { Icon } from '@/shared/ui/Icon';

export function HistoryPage() {
  const { s, ui } = useApp(), q = useDeferredValue(ui.q), all = history(s, ui.pet, ui.type, q), n = new Set(all.map((e) => e.day)).size, p = pet(s, ui.pet);
  return (
    <div className="in"><Head title="Histórico" />
      <div className="flt"><label className="srch"><Icon name="search" /><input id="q" type="search" placeholder="Buscar no histórico" aria-label="Buscar no histórico" value={ui.q} onChange={(e) => setUi({ q: e.target.value, days: 10 })} /></label><PetFilter />
        <Chips attr="type" value={ui.type} onPick={(type) => setUi({ type, days: 10 })} items={[...HISTORY_FILTERS, ...(s.pets.some((x) => x.rep) ? [['cria', 'Cruzamento'] as [string, string]] : [])]} /></div>
      <div id="hl">{n ? <Days entries={all} max={ui.days} folded={ui.type === 'tudo' && !q} /> : <section className="z"><div className="cd"><Empty>Nada encontrado{p && ` ${of(p)}`}.</Empty><p style={{ paddingBottom: 8 }}><button type="button" className="lk" data-clear onClick={() => setUi({ pet: 'all', type: 'tudo', q: '' })}>Ver tudo</button></p></div></section>}</div>
      {n > ui.days && <div className="acts"><button type="button" className="btn" data-more onClick={() => setUi({ days: ui.days + 15 })}>Mostrar mais dias</button></div>}</div>
  );
}
