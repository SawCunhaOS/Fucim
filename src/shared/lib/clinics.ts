import { pet } from './care';
import { by, plain } from './text';
import type { Clinic, State, Visit } from './types';

/** Each pet points to its clinic. Visits keep the name written on the day, so changing clinics never touches the past. */
export const clinicOf = (s: State, id?: string) => by(s.clin, pet(s, id)?.cli);
export const phoneOf = (c?: Clinic) => c?.tel?.replace(/[^\d+]/g, '') ?? '';
export const clinicOfVisit = (s: State, v: Visit) => { const n = v.clinic; return n ? s.clin.find((c) => plain(c.name) === plain(n)) : clinicOf(s, v.pet); };
