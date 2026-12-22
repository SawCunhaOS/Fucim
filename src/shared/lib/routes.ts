/** Addresses of the app, in one place. Hash routing: GitHub Pages has no rewrite for deep links. */
export type PetTab = '' | 'saude' | 'rotina' | 'gastos' | 'historico';
export const PET_TABS: [PetTab, string][] = [['', 'Resumo'], ['saude', 'Saúde'], ['rotina', 'Rotina'], ['gastos', 'Gastos'], ['historico', 'Histórico']];
export const petUrl = (id: string, tab: PetTab | 'caderneta' | 'cruzamento' | 'bem-estar' | 'doencas' = '') => `/bichos/${id}${tab ? `/${tab}` : ''}`;
export const MONEY_TABS: [string, string][] = [['/gastos', 'Resumo'], ['/gastos/precos', 'Preços'], ['/gastos/relatorio', 'Relatório']];

export type Screen = 'hoje' | 'bichos' | 'bicho' | 'caderneta' | 'cruzamento' | 'bem-estar' | 'doencas' | 'casa' | 'gastos' | 'historico' | 'relatorio';
export function screenOf(path: string): { screen: Screen; pet: string } {
  const [, a = '', b = '', c = ''] = path.split('/');
  if (a === 'bichos' && b) return { screen: c === 'caderneta' || c === 'cruzamento' || c === 'bem-estar' || c === 'doencas' ? c : 'bicho', pet: decodeURIComponent(b) };
  return { screen: a === 'bichos' || a === 'casa' || a === 'gastos' || a === 'historico' || a === 'relatorio' ? a : 'hoje', pet: '' };
}
/** Tabs of the same screen: only the panel changes, and the scroll stays. */
export function sameTabs(a: string, b: string) {
  const x = screenOf(a), y = screenOf(b);
  return x.screen === y.screen && (x.screen === 'gastos' || (x.screen === 'bicho' && x.pet === y.pet));
}
