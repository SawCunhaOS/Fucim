/** Saved data. Field names match the prototype, so its backups open here unchanged. Days are YYYY-MM-DD, times "HH:MM, HH:MM". */
export type Species = 'gato' | 'cachorro' | 'coelho' | 'ave' | 'outro';
export type Coat = 'liso' | 'tigrado' | 'branco';
export type VaxKind = 'vacina' | 'vermifugo' | 'antipulga';
export type LogType = 'refeicao' | 'remedio' | 'areia' | 'cuidado';
/** '' means "not informed", which is different from zero. */
export type Amount = number | '';

export interface Pet {
  id: string; name: string; sp: Species; fur: string; pat: Coat; col: string;
  breed?: string; sex?: string; birth?: string; cast?: string; chip?: string; rg?: string; al?: string;
  /** clinic id */ cli?: string;
  /** '1' when the person follows breeding */ rep?: string;
  /** archived since */ arq?: string;
  /** the pet's ways, by JEITO key */ j?: Record<string, string>;
  /** what the pet already has for its welfare, comma separated */ be?: string;
  /** '1' when the person dismissed the note about neutering */ nc?: string;
  /** checklist before breeding, comma separated */ chk?: string;
  pai?: string; pain?: string; mae?: string; maen?: string; ped?: string;
}
export interface Vax { id: string; pet: string; kind: VaxKind; name: string; date: string; next: string; vet?: string; lot?: string; price?: Amount; img?: string; /** repeats every so many days, as told by the vet or the label */ cada?: Amount }
export interface Visit {
  id: string; pet: string; date: string; time?: string; kind: string; reason: string; done: boolean; cost: Amount; extra: Amount;
  clinic?: string; vet?: string; notes?: string; ret?: string; /** the visit created by `ret` */ retId?: string;
}
/** `desde`: changes to a routine only count from this moment on; the past never changes. */
interface Routine { times: string; desde?: number }
export interface Med extends Routine { id: string; pet: string; name: string; dose: string; start: string; end: string; /** how to give it */ obs?: string }
export interface Food { id: string; name: string; /** grams */ pkg: number; /** grams */ left: number }
export interface Plan extends Routine { pet: string; food: string; g: number }
export interface Box extends Routine { id: string; name: string; pets: string[]; /** days between full changes */ every: number }
export interface Care extends Routine { id: string; pet: string; name: string; every: number; start: string; how?: string }
export interface Weight { id: string; pet: string; kg: number; date: string }
/** What was done. Names, amounts and who used the box are copied in, so later edits elsewhere never rewrite it. */
export interface Log {
  id: string; ts: number; type: LogType; key?: string; pet?: string; food?: string; g?: number; used?: number; name?: string; dose?: string;
  op?: string; box?: string; note?: string; nm?: string; pets?: string[];
}
export interface Symptom { id: string; pet: string; kinds: string[]; date: string; time?: string; note?: string }
/** `sim`: a vet confirmed it; `suspeita`: still to find out; `nao`: looked into, and not confirmed. */
export type IllState = 'sim' | 'suspeita' | 'nao';
/** Treatment of a confirmed disease. '' means "not informed". */
export type Treatment = '' | 'sem' | 'tratando' | 'controlada' | 'curado';
/** `nao`: no known cure, only control. '' means "not known". */
export type Cure = 'pode' | 'nao' | '';
/** A disease the person marked to show the vet. Names and `cura` are copied in, so the record never changes by itself. */
export interface Ill { id: string; pet: string; /** key in the app's list; empty when written by hand */ k: string; name: string; /** the name vets use */ tec: string; cura: Cure; st: IllState; tr: Treatment; date: string; /** when it was cured */ fim: string; note?: string }
export interface Doc { id: string; pet: string; kind: string; title?: string; date: string; /** an image, or a PDF */ img: string }
export interface Clinic { id: string; name: string; tel?: string; vet?: string; end?: string; h?: string }
export interface Heat { id: string; pet: string; start: string; end: string; note?: string }
export interface Mating {
  id: string; /** the female, when she lives here */ pet: string; /** the male, when he lives here */ macho: string; /** the partner's name */ par?: string;
  date: string; date2: string; price: Amount; note?: string; st: '' | 'sim' | 'nao'; /** date given by the vet */ prev: string;
  parto: string; vivos: Amount; perd: Amount;
}
export interface Pup { id: string; cruz: string; name: string; sexo: string; marca?: string; dest: '' | 'casa' | 'lar' | 'perda'; quem?: string; ddata?: string; pid?: string }
export interface PupWeight { id: string; fil: string; date: string; g: number }
export type Split = Record<string, number>;
export interface Buy {
  id: string; /** food id, 'areia', 'remedio' or 'outro' */ item: string; desc?: string; price: number; kg: Amount; store?: string; pet: string; date: string; stk?: boolean;
  /** how the cost was shared on the day */ split?: Split; nm?: string;
  /** earlier shares, brought back when an edit is reverted */ prev?: Record<string, { split?: Split; nm?: string }>;
}
export interface Sand { pkg: number; left: number; use: number; off?: boolean }
export interface Reminders { refeicao: boolean; areia: boolean; remedio: boolean; saude: boolean; dias: number; ok?: boolean }

export interface State {
  v: 1;
  pets: Pet[]; vax: Vax[]; visits: Visit[]; meds: Med[]; foods: Food[]; plan: Plan[]; boxes: Box[]; w: Weight[]; log: Log[]; care: Care[];
  syms: Symptom[]; ills: Ill[]; docs: Doc[]; clin: Clinic[]; cios: Heat[]; cruz: Mating[]; fil: Pup[]; fw: PupWeight[]; buys: Buy[];
  sand: Sand; rem: Reminders;
  /** first steps still offered to who started from zero, minus the dismissed */ setup?: { dis: string[] };
  /** the welcome was already seen */ hi?: boolean;
  /** day whose leftovers were dismissed */ skip?: string;
  /** day of the last backup */ bk?: string;
}
export const LISTS = ['pets', 'vax', 'visits', 'meds', 'foods', 'plan', 'boxes', 'w', 'log', 'care', 'syms', 'ills', 'docs', 'clin', 'cios', 'cruz', 'fil', 'fw', 'buys'] as const;
export type ListName = (typeof LISTS)[number];
/** Lists whose items have an id: everything but the meal plan. */
export type Deletable = Exclude<ListName, 'plan'>;

export const SPECIES: Record<Species, string> = { gato: 'Gato', cachorro: 'Cachorro', coelho: 'Coelho', ave: 'Ave', outro: 'Outro' };
export const COATS: Coat[] = ['liso', 'tigrado', 'branco'];
export const CARD = ['#ffd45c', '#84c8fd', '#fbaf78', '#aaeec0', '#e4d9ff', '#e3b3c9'];
/** The same cards in the dark theme. Chosen by hand: a formula turned them into tones too close to each other. */
export const CARD_DARK: Record<string, string> = { '#ffd45c': '#574100', '#84c8fd': '#003f7c', '#fbaf78': '#522400', '#aaeec0': '#053b2c', '#e4d9ff': '#362251', '#e3b3c9': '#70264f' };
/** A colour outside the six still gets a dark tone, worked out from it. */
export const darkOf = (c: string) => CARD_DARK[c] ?? `oklch(from ${c} calc(.27 + (l - .75)*.75) min(calc(c*.75),.085) h)`;
export const FUR = ['#e8a55b', '#c98a4b', '#8d8f94', '#33363b', '#f3efe6', '#7a5438'];
export const VAX_KINDS: Record<VaxKind, string> = { vacina: 'Vacina', vermifugo: 'Remédio de verme', antipulga: 'Remédio de pulga e carrapato' };
/** [key, title, hint] */
export const JEITO: [string, string, string][] = [
  ['come', 'Comida e petiscos', 'O que pode, o que não pode'], ['medo', 'Medos', 'Barulho, lugar, objeto'], ['social', 'Com gente e outros bichos', 'Como chegar perto'],
  ['remj', 'Como aceita remédio', 'Escondido na comida, na toalha'], ['dorme', 'Onde dorme e se esconde', ''], ['emerg', 'Em uma emergência', 'Quem chamar, o que fazer'],
];
