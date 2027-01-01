import { addDays, mondayOf, rangeLabel } from '../dates';
import { bestStreak, currentStreak, dayState, everyDay, weekdaysOnly, weeksFor } from '../streaks';

// Jan 4, 2027 is a Monday.
const MON = '2027-01-04';
const set = (...d: string[]) => new Set(d);

describe('dayState', () => {
  it('marks hit, today, missed and upcoming', () => {
    const hits = set('2027-01-05');
    expect(dayState('2027-01-05', '2027-01-06', hits)).toBe('hit');
    expect(dayState('2027-01-06', '2027-01-06', hits)).toBe('today');
    expect(dayState('2027-01-04', '2027-01-06', hits)).toBe('missed');
    expect(dayState('2027-01-07', '2027-01-06', hits)).toBe('upcoming');
  });
});

describe('currentStreak', () => {
  it('does not let a weekend break the weekday lifting streak', () => {
    // Thu, Fri, then Mon; today is Tuesday Jan 12 and not lifted yet.
    const hits = set('2027-01-07', '2027-01-08', '2027-01-11');
    expect(currentStreak('2027-01-12', MON, hits, weekdaysOnly)).toBe(3);
  });

  it('counts today only once it is hit', () => {
    const hits = set('2027-01-04', '2027-01-05');
    expect(currentStreak('2027-01-06', MON, hits, weekdaysOnly)).toBe(2);
    hits.add('2027-01-06');
    expect(currentStreak('2027-01-06', MON, hits, weekdaysOnly)).toBe(3);
  });

  it('breaks on a missed scheduled day', () => {
    const hits = set('2027-01-04', '2027-01-06');
    expect(currentStreak('2027-01-07', MON, hits, weekdaysOnly)).toBe(1);
  });

  it('counts weekends for the every-day logging streak', () => {
    const hits = set('2027-01-08', '2027-01-09', '2027-01-10');
    expect(currentStreak('2027-01-10', MON, hits, everyDay)).toBe(3);
    const gap = set('2027-01-08', '2027-01-10');
    expect(currentStreak('2027-01-10', MON, gap, everyDay)).toBe(1);
  });

  it('never counts before the start date', () => {
    const hits = set('2027-01-01', '2027-01-04');
    expect(currentStreak('2027-01-04', MON, hits, everyDay)).toBe(1);
  });

  it('is zero with no hits', () => {
    expect(currentStreak('2027-01-06', MON, set(), everyDay)).toBe(0);
  });
});

describe('bestStreak', () => {
  it('finds the longest run, skipping weekends for lifting', () => {
    const hits = set('2027-01-04', '2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12');
    expect(bestStreak(MON, '2027-01-15', hits, weekdaysOnly)).toBe(4);
    expect(bestStreak(MON, '2027-01-15', hits, everyDay)).toBe(2);
  });
});

describe('weeksFor', () => {
  it('builds one Monday-based row per week with weekday pills only', () => {
    const rows = weeksFor(MON, '2027-02-03', weekdaysOnly, set('2027-01-04'), '2027-01-05');
    expect(rows).toHaveLength(5);
    expect(rows[0].title).toBe('Jan 4 – 8');
    expect(rows[0].days.map((d) => d.letter).join('')).toBe('MTWTF');
    expect(rows[0].days.map((d) => d.state)).toEqual(['hit', 'today', 'upcoming', 'upcoming', 'upcoming']);
    // The goal ends on Wednesday Feb 3, so the last row is partial.
    expect(rows[4].days.map((d) => d.day)).toEqual(['2027-02-01', '2027-02-02', '2027-02-03']);
    expect(rows.flatMap((r) => r.days)).toHaveLength(23);
  });

  it('includes weekends for every-day schedules', () => {
    const rows = weeksFor(MON, '2027-01-17', everyDay, set(), '2027-01-20');
    expect(rows).toHaveLength(2);
    expect(rows[1].days.map((d) => d.letter).join('')).toBe('MTWTFSS');
    expect(rows[1].days.every((d) => d.state === 'missed')).toBe(true);
  });

  it('clips a start mid-week and labels rows across months', () => {
    const rows = weeksFor('2026-12-30', '2027-01-03', everyDay, set(), '2027-01-01');
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe('Dec 30 – Jan 3');
    expect(rows[0].days[0].letter).toBe('W');
  });

  it('drops weeks with no scheduled days and handles an empty range', () => {
    expect(weeksFor('2027-01-09', '2027-01-10', weekdaysOnly, set(), MON)).toEqual([]);
    expect(weeksFor('2027-01-10', '2027-01-09', everyDay, set(), MON)).toEqual([]);
  });
});

describe('date helpers', () => {
  it('finds Mondays and crosses DST and year ends', () => {
    expect(mondayOf('2027-01-10')).toBe(MON);
    expect(mondayOf(MON)).toBe(MON);
    expect(addDays('2027-03-13', 2)).toBe('2027-03-15');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(rangeLabel('2027-01-04', '2027-01-08')).toBe('Jan 4 – 8');
  });
});
