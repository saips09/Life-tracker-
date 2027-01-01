import { addDays, daysBetween, isWeekday, LETTERS, dayOfWeek, mondayOf, rangeLabel } from './dates';
import { DayState } from './types';

export { addDays, isWeekday } from './dates';

/** Which days a streak cares about. */
export type Schedule = (iso: string) => boolean;
export const weekdaysOnly: Schedule = isWeekday;
export const everyDay: Schedule = () => true;

export interface StreakDay {
  day: string;
  letter: string;
  state: DayState;
}

export interface WeekRow {
  title: string;
  days: StreakDay[];
}

/** State of one day for a streak bar. */
export function dayState(day: string, today: string, hitDays: Set<string>): DayState {
  if (hitDays.has(day)) return 'hit';
  if (day === today) return 'today';
  return day < today ? 'missed' : 'upcoming';
}

/**
 * Current streak: count back from today (today only counts if already hit, so an
 * unlogged today never breaks the streak). Days outside the schedule are skipped,
 * so weekends never break a weekday lifting streak.
 */
export function currentStreak(
  today: string,
  start: string,
  hitDays: Set<string>,
  counts: Schedule,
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

/** Longest run of scheduled days hit between start and end (inclusive). */
export function bestStreak(start: string, end: string, hitDays: Set<string>, counts: Schedule): number {
  let best = 0;
  let run = 0;
  for (const d of daysBetween(start, end)) {
    if (!counts(d)) continue;
    run = hitDays.has(d) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/**
 * Rows for the streak bars: one row per Monday-based week between start and end,
 * with a pill for every scheduled day. Weeks with no scheduled days are dropped.
 */
export function weeksFor(
  start: string,
  end: string,
  counts: Schedule,
  hitDays: Set<string>,
  today: string,
): WeekRow[] {
  if (end < start) return [];
  const rows: WeekRow[] = [];
  for (let monday = mondayOf(start); monday <= end; monday = addDays(monday, 7)) {
    const days: StreakDay[] = [];
    for (let i = 0; i < 7; i++) {
      const day = addDays(monday, i);
      if (day < start || day > end || !counts(day)) continue;
      days.push({ day, letter: LETTERS[dayOfWeek(day)], state: dayState(day, today, hitDays) });
    }
    if (days.length) rows.push({ title: rangeLabel(days[0].day, days[days.length - 1].day), days });
  }
  return rows;
}
