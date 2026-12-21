import { addDays, at, isoDay } from './dates';
import type { AppState, Meal, MealPlan, Pet } from './types';

export const uid = () => crypto.randomUUID();
export const emptyState = (): AppState => ({ v: 1, pets: [], foods: [], plans: [], meals: [] });

export interface Task { key: string; pet: string; food: string; foodName: string; grams: number; time: string; done?: Meal }
const keyOf = (day: string, pet: string, time: string) => `${day}|${pet}|${time}`;

/** Meals of a day. What was already logged keeps the amounts it was logged with, whatever the plan says now. */
export function tasksOn(s: AppState, day: string): Task[] {
  const logged = s.meals.filter((m) => m.key.startsWith(`${day}|`));
  const out: Task[] = logged.map((m) => ({ key: m.key, pet: m.pet, food: m.food, foodName: m.foodName, grams: m.grams, time: m.key.split('|')[2], done: m }));
  for (const p of s.plans) {
    for (const time of p.times) {
      const key = keyOf(day, p.pet, time);
      if (at(day, time).getTime() < p.since || logged.some((m) => m.key === key)) continue;
      out.push({ key, pet: p.pet, food: p.food, foodName: s.foods.find((f) => f.id === p.food)?.name ?? '', grams: p.grams, time });
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}

/** Marks a meal (takes it from the stock) or, if already marked, removes the mark and gives the food back. */
export function toggleMeal(s: AppState, key: string, now: Date): AppState {
  const done = s.meals.find((m) => m.key === key);
  const stock = (food: string, delta: number) => s.foods.map((f) => (f.id === food ? { ...f, left: f.left + delta } : f));
  if (done) return { ...s, meals: s.meals.filter((m) => m !== done), foods: stock(done.food, done.used) };
  const t = tasksOn(s, key.split('|')[0]).find((x) => x.key === key);
  if (!t) return s;
  // never below zero: only what was really there is given back later
  const used = Math.min(s.foods.find((f) => f.id === t.food)?.left ?? 0, t.grams);
  const meal: Meal = { id: uid(), ts: now.getTime(), key, pet: t.pet, food: t.food, foodName: t.foodName, grams: t.grams, used };
  return { ...s, meals: [...s.meals, meal], foods: stock(t.food, -used) };
}

export function savePet(s: AppState, pet: Pet): AppState {
  const known = s.pets.some((p) => p.id === pet.id);
  return { ...s, pets: known ? s.pets.map((p) => (p.id === pet.id ? pet : p)) : [...s.pets, pet] };
}

/** One plan per pet. New times count from now on; changing only the amount keeps today's pending meals. */
export function savePlan(s: AppState, plan: Omit<MealPlan, 'since'>, now: Date): AppState {
  const old = s.plans.find((p) => p.pet === plan.pet);
  const since = old && old.times.join() === plan.times.join() ? old.since : now.getTime();
  return { ...s, plans: [...s.plans.filter((p) => p !== old), { ...plan, since }] };
}

/** Whole days of food left at the current pace; null when nobody eats it. */
export function daysLeft(s: AppState, food: string): number | null {
  const perDay = s.plans.filter((p) => p.food === food).reduce((a, p) => a + p.grams * p.times.length, 0);
  const f = s.foods.find((x) => x.id === food);
  return f && perDay ? Math.floor(f.left / perDay) : null;
}

/** First meal of tomorrow, so a plan saved at night is not shown as missing. */
export const firstTomorrow = (s: AppState, pet: string, now: Date) => tasksOn(s, isoDay(addDays(now, 1))).find((t) => t.pet === pet);
