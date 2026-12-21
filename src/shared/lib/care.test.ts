import { describe, expect, it } from 'vitest';
import { daysLeft, emptyState, firstTomorrow, savePet, savePlan, tasksOn, toggleMeal } from './care';
import type { AppState, Pet } from './types';

const pet: Pet = { id: 'mingau', name: 'Mingau', species: 'gato', sex: 'macho', birth: '', allergies: '', fur: '#e8a55b', coat: 'tigrado', color: '#a9d8ee' };
const morning = new Date(2026, 11, 21, 6, 0), DAY = '2026-12-21';
const base = (now = morning): AppState => savePlan({ ...savePet(emptyState(), pet), foods: [{ id: 'f', name: 'Ração', pack: 3000, left: 100 }] }, { pet: 'mingau', food: 'f', grams: 30, times: ['07:30', '19:00'] }, now);
const key = `${DAY}|mingau|07:30`;

describe('rotina de comida', () => {
  it('cria uma tarefa por horário', () => expect(tasksOn(base(), DAY).map((t) => t.time)).toEqual(['07:30', '19:00']));

  it('horário novo só vale dali em diante; de noite, começa amanhã', () => {
    const s = base(new Date(2026, 11, 21, 20, 0));
    expect(tasksOn(s, DAY)).toEqual([]);
    expect(firstTomorrow(s, 'mingau', new Date(2026, 11, 21, 20, 0))?.time).toBe('07:30');
  });

  it('marcar tira do estoque e desmarcar devolve', () => {
    const done = toggleMeal(base(), key, morning);
    expect(done.foods[0].left).toBe(70);
    expect(toggleMeal(done, key, morning)).toEqual(base());
  });

  it('o estoque não fica negativo, e só volta o que saiu', () => {
    const low = { ...base(), foods: [{ id: 'f', name: 'Ração', pack: 3000, left: 10 }] };
    const done = toggleMeal(low, key, morning);
    expect(done.foods[0].left).toBe(0);
    expect(toggleMeal(done, key, morning).foods[0].left).toBe(10);
  });

  it('o passado não muda quando a rotina ou o nome da ração mudam', () => {
    let s = toggleMeal(base(), key, morning);
    s = savePlan({ ...s, foods: s.foods.map((f) => ({ ...f, name: 'Outra' })) }, { pet: 'mingau', food: 'f', grams: 50, times: ['12:00'] }, new Date(2026, 11, 21, 9, 0));
    expect(tasksOn(s, DAY).map((t) => [t.time, t.grams, t.foodName])).toEqual([['07:30', 30, 'Ração'], ['12:00', 50, 'Outra']]);
  });

  it('calcula quantos dias a ração dura', () => {
    expect(daysLeft(base(), 'f')).toBe(1);
    expect(daysLeft(emptyState(), 'f')).toBeNull();
  });
});
