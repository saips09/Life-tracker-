import { DayState } from './types';

// Goal windows (from the plan)
export const LIFT_GOAL = { start: '2027-01-04', end: '2027-02-03' }; // weekdays only, 23 days
export const LOG_STREAK_START = '2027-01-04'; // every day Mon-Sun
export const PHASES = { maintenanceStart: '2027-01-04', cutStart: '2027-01-18' };

export const toISO = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
};
export const isWeekday = (iso: string) => {
  const dow = new Date(iso + 'T12:00:00Z').getUTCDay();
  return dow >= 1 && dow <= 5;
};

/** State of one day for a streak bar. */
export function dayState(day: string, today: string, hitDays: Set<string>): DayState {
  if (hitDays.has(day)) return 'hit';
  if (day === today) return 'today';
  return day < today ? 'missed' : 'upcoming';
}

/**
 * Current streak: count back from today (today only counts if already hit).
 * `counts(day)` says whether a day is part of the schedule (weekday for lifting, every day for logging).
 */
export function currentStreak(
  today: string,
  start: string,
  hitDays: Set<string>,
  counts: (iso: string) => boolean,
): number {
  let streak = 0;
  let day = hitDays.has(today) ? today : addDays(today, -1);
  while (day >= start) {
    if (counts(day)) {
      if (!hitDays.has(day)) break;
      streak++;
    }
    day = addDays(day, -1);
  }
  return streak;
}

// TODO(Sai): write weeksFor(start, end, counts) that returns rows of {title, days: {day, letter, state}[]}
// for the streak bars. See CHECKLIST.md step 5.
