import { useEffect, useRef, useState, type ReactNode } from 'react';
import { F, tone } from '@/app/parts';
import { animate, change, openForm, replaceAll } from '@/app/store';
import { example } from '@/shared/lib/example';
import { CARD } from '@/shared/lib/types';
import { Face } from '@/shared/ui/Face';
import { Icon, Mark, type IconName } from '@/shared/ui/Icon';

export const loadExample = () => replaceAll(example(), 'Este é um exemplo. Para apagar, use Começar do zero');
const FACES = [{ sp: 'gato', fur: '#e8a55b', pat: 'tigrado', c: 1 }, { sp: 'cachorro', fur: '#c98a4b', pat: 'liso', c: 0 }, { sp: 'coelho', fur: '#f3efe6', pat: 'liso', c: 5 }] as const;
const Point = ({ mark, title, children }: { mark: ReactNode; title: string; children: ReactNode }) => <li><span className="dot">{mark}</span><div><b>{title}</b>{children}</div></li>;
const ABOUT: [IconName, string, string][] = [
  ['paw', 'Tudo de cada bicho em um lugar', 'Comida, areia, vacinas, remédios, veterinário, peso, fotos e gastos.'],
  ['heart', 'Gratuito de verdade', 'Sem conta, sem anúncio e sem cobrança.'],
  ['home', 'Só no seu aparelho', 'Nada do que você anota é enviado para a internet.'],
];

/** The first opening: what it is, how it works, and then the first pet. */
export function Welcome() {
  const [step, setStep] = useState(0), title = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) { scrollTo(0, 0); title.current?.focus({ preventScroll: true }); } }, [step]);
  const go = (n: number) => { moved.current = true; document.documentElement.style.setProperty('--dx', n ? '1' : '-1'); animate(() => setStep(n)); };
  const start = () => { change((d) => { d.hi = true; }); openForm('pet'); };
  return (
    <div className="wel">
      <div className="top">{step ? <button type="button" className="ico" aria-label="Voltar" onClick={() => go(0)}><Icon name="back" /></button> : <><Mark />Fucim</>}<span className="n">{step + 1} de 2</span></div>
      {step === 0 ? <>
        <div className="trio" aria-hidden="true">{FACES.map(({ c, ...look }) => <span key={look.sp} className="pc" style={tone(CARD[c])}><Face look={look} /></span>)}</div>
        <div><h1 ref={title} tabIndex={-1}>Boas-vindas ao diário dos seus bichos</h1><p className="lead">O Fucim lembra o que cada um precisa e guarda o que já foi feito.</p></div>
        <ul className="pts">{ABOUT.map(([icon, t, text]) => <Point key={t} mark={<Icon name={icon} />} title={t}><p>{text}</p></Point>)}</ul>
        <p className="sm mut">Fucim é focinho, no jeito mineiro de falar. É um registro pessoal: não substitui o veterinário.</p>
        <div className="end"><button type="button" className="btn p" data-next onClick={() => go(1)}>Ver como funciona</button><F f="restaurar">Já uso em outro aparelho</F></div>
      </> : <>
        <div><h1 ref={title} tabIndex={-1}>Como funciona</h1></div>
        <ol className="pts" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          <Point mark={<span className="num">1</span>} title="Cadastre cada bicho"><p>Só o nome é obrigatório. Depois, diga o que ele come e a que horas.</p></Point>
          <Point mark={<span className="num">2</span>} title="Marque o que já fez"><p>A tela Hoje mostra o que falta. Um toque marca, outro desfaz.</p>
            <div className="b pc" style={{ ...tone(CARD[1]), padding: 8 }} aria-hidden="true"><div className="k" data-demo-row><span className="ki"><Icon name="bowl" /></span><span><b>Dar ração</b><small>30 g, 07:30</small></span><i style={{ background: 'var(--ink)', borderColor: 'var(--ink)' }}><Icon name="check" /></i></div></div></Point>
          <Point mark={<Icon name="plus" />} title="Registre o resto no botão +"><p>Vacina, ida ao veterinário, sintoma, peso ou compra. Tudo vai para a ficha do bicho.</p></Point>
          <Point mark={<Icon name="clock" />} title="Receba os avisos na agenda"><p>Em Ajustes, leve os horários para a agenda do celular e guarde um backup de vez em quando.</p></Point>
        </ol>
        <div className="end"><button type="button" className="btn p" data-start onClick={start}>Cadastrar meu primeiro bicho</button><button type="button" className="lk" data-reset="ex" onClick={loadExample}>Ver um exemplo antes</button></div>
      </>}
    </div>
  );
}
