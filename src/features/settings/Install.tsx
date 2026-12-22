import type { ReactNode } from 'react';
import { closeSheet, markBackup, say, useApp } from '@/app/store';
import { ago } from '@/shared/lib/dates';
import { download } from '@/shared/lib/download';
import { apart, device, install, useInstall, type Device } from './install';

const STEPS: Record<Device, ReactNode[]> = {
  iphone: [<>Toque em <b>Compartilhar</b>, o quadrado com a seta para cima. Se ele não aparecer, toque antes nos três pontos.</>, <>Role a lista e escolha <b>Adicionar à Tela de Início</b>.</>, <>Confirme em <b>Adicionar</b>.</>],
  android: [<>Toque nos <b>três pontos</b> no canto da tela.</>, <>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</>, <>Confirme em <b>Instalar</b>.</>],
  mac: [<>No Safari, abra o menu <b>Arquivo</b>.</>, <>Escolha <b>Adicionar ao Dock</b> e confirme.</>],
  computer: [<>Abra o site no <b>Chrome</b> ou no <b>Edge</b>.</>, <>Clique nos <b>três pontos</b> no canto da tela, procure <b>Instalar Fucim</b> e confirme.</>],
};

/** Puts the app on the home screen: one touch where the browser allows it, the steps elsewhere. */
export function InstallSheet() {
  const { s } = useApp(), { installed, ready } = useInstall(), has = s.pets.length > 0;
  if (installed) return <p>O Fucim já está instalado. Abra pelo ícone dele no aparelho.</p>;
  const now = () => { void install().then((ok) => { if (ok) { closeSheet(); say('Fucim instalado'); } }); };
  return (
    <><p>O Fucim ganha um ícone junto dos outros aplicativos e abre em tela cheia, até sem internet. Não passa por loja e quase não ocupa espaço.</p>
      {ready ? <button type="button" className="btn p" data-install onClick={now}>Instalar agora</button>
        : <ol className="pts" style={{ margin: 0, padding: 0, listStyle: 'none' }}>{STEPS[device].map((x, i) => <li key={i}><span className="dot"><span className="num">{i + 1}</span></span><div><p style={{ margin: 0 }}>{x}</p></div></li>)}</ol>}
      {apart && <p className="sm mut" data-week>Sem instalar, o Safari pode apagar o que um site guardou depois de 7 dias sem uso. Com o app instalado, essa limpeza não vale.</p>}
      {apart ? (has ? <div className="apart" data-apart><p><b>Leve seus dados junto.</b> O app instalado começa vazio, porque o Safari guarda os dados separados. Baixe uma cópia agora. No app instalado, toque em Já uso em outro aparelho e escolha essa cópia.</p><div className="acts"><button type="button" className="btn" data-down="json" onClick={() => { download(`fucim-backup-${ago(0)}.json`, JSON.stringify(s), 'application/json'); markBackup(); }}>Baixar uma cópia</button></div></div>
        : <p className="sm mut" data-apart>Instale antes de cadastrar: o app instalado guarda os dados separados dos do Safari.</p>)
        : has && <p className="sm mut">Seus registros continuam os mesmos, desde que você instale por aqui.</p>}</>
  );
}
