export const SPECIES = ['gato', 'cachorro', 'coelho', 'ave', 'outro'] as const;
export type Species = (typeof SPECIES)[number];
export const COATS = ['liso', 'tigrado', 'branco'] as const;
export type Coat = (typeof COATS)[number];
export type Sex = '' | 'femea' | 'macho';

export const FUR = ['#e8a55b', '#c98a4b', '#8f9298', '#33363b', '#f3efe6', '#7a5438'];
export const CARD = ['#a9d8ee', '#f4c6d9', '#ffd45c', '#b9dfb0', '#d3c5f2', '#f8b6a2'];

export interface Pet { id: string; name: string; species: Species; sex: Sex; birth: string; allergies: string; fur: string; coat: Coat; color: string }
/** Stock in grams. */
export interface Food { id: string; name: string; pack: number; left: number }
/** `since` (epoch ms): a schedule only creates tasks from the moment it was saved. */
export interface MealPlan { pet: string; food: string; grams: number; times: string[]; since: number }
/** A meal that happened. Names and amounts are copied here, so later changes never rewrite the past. */
export interface Meal { id: string; ts: number; key: string; pet: string; food: string; foodName: string; grams: number; used: number }
export interface AppState { v: 1; pets: Pet[]; foods: Food[]; plans: MealPlan[]; meals: Meal[] }
