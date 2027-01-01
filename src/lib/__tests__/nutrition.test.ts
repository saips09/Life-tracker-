import { matchFoods, FOODS } from '../../data/foods';
import { demoData, emptyData } from '../../data/seed';
import { reducer } from '../../state/reducer';
import { fromHevy } from '../hevy';
import { burned, fromUnit, healthOf, macroSplit, toUnit, totals, volumeOf } from '../nutrition';
import { Meal } from '../types';
import { APP_VERSION } from '../../version';
import appJson from '../../../app.json';

const meal = (over: Partial<Meal>): Meal => ({ id: 'm', day: '2027-01-04', name: 'x', slot: 'Lunch', kcal: 100, proteinGrams: 0, carbsGrams: 0, fatGrams: 0, loggedAt: '2027-01-04T12:00:00Z', ...over });

describe('totals and macros', () => {
  it('sums meals and splits calories by macro', () => {
    const t = totals([meal({ kcal: 300, proteinGrams: 20, carbsGrams: 30, fatGrams: 10 }), meal({ kcal: 200, proteinGrams: 5, carbsGrams: 10, fatGrams: 5 })]);
    expect(t).toEqual({ kcal: 500, protein: 25, carbs: 40, fat: 15 });
    const split = macroSplit(t);
    expect(split.protein + split.carbs + split.fat).toBeCloseTo(1);
    expect(split.fat).toBeCloseTo(135 / 395);
    expect(macroSplit(totals([]))).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });

  it('adds lifting to resting burn', () => {
    const d = demoData('2027-01-13');
    const day = d.workouts[0].day;
    const b = burned(day, d.workouts, d.settings);
    expect(b.total).toBe(d.settings.restingKcal + b.active);
    expect(b.active).toBeGreaterThan(0);
  });
});

describe('healthOf', () => {
  it('grades foods green, orange and red', () => {
    expect(healthOf(meal({ name: 'Grilled chicken salad', kcal: 350, proteinGrams: 40, carbsGrams: 10, fatGrams: 12 }))).toBe('healthy');
    expect(healthOf(meal({ name: 'Chicken burrito', kcal: 780, proteinGrams: 44, carbsGrams: 82, fatGrams: 28 }))).toBe('okay');
    expect(healthOf(meal({ name: 'Pepperoni pizza', kcal: 620, proteinGrams: 26, carbsGrams: 66, fatGrams: 28 }))).toBe('unhealthy');
    expect(healthOf(meal({ name: 'Black coffee', kcal: 5 }))).toBe('neutral');
  });
});

describe('units', () => {
  it('round-trips lb and kg', () => {
    expect(toUnit(220.462, 'kg')).toBeCloseTo(100);
    expect(fromUnit(100, 'kg')).toBeCloseTo(220.462);
    expect(toUnit(135, 'lb')).toBe(135);
    expect(volumeOf([{ weightLb: 100, reps: 10 }, { weightLb: 50, reps: 8 }])).toBe(1400);
  });
});

describe('Hevy mapping', () => {
  it('converts kg to lb, drops empty sets and computes duration', () => {
    const w = fromHevy({
      id: 'abc',
      title: ' Legs ',
      start_time: '2027-01-05T17:00:00Z',
      end_time: '2027-01-05T18:10:00Z',
      exercises: [{ title: 'Squat', sets: [{ weight_kg: 100, reps: 5 }, { weight_kg: 100, reps: 0 }, { weight_kg: null, reps: 10 }] }],
    });
    expect(w.id).toBe('hevy-abc');
    expect(w.title).toBe('Legs');
    expect(w.durationMin).toBe(70);
    expect(w.exercises[0].sets).toEqual([{ weightLb: 220.5, reps: 5 }, { weightLb: 0, reps: 10 }]);
    expect(w.volumeLb).toBe(1103);
  });
});

describe('reducer', () => {
  it('adds, edits, deletes and clears demo data', () => {
    let s = demoData('2027-01-13');
    const n = s.meals.length;
    s = reducer(s, { type: 'addMeal', meal: meal({ id: 'mine' }) });
    expect(s.meals).toHaveLength(n + 1);
    s = reducer(s, { type: 'updateMeal', meal: meal({ id: 'mine', kcal: 250 }) });
    expect(s.meals.find((m) => m.id === 'mine')?.kcal).toBe(250);
    s = reducer(s, { type: 'clearDemo' });
    expect(s.meals.map((m) => m.id)).toEqual(['mine']);
    expect(s.workouts).toHaveLength(0);
    s = reducer(s, { type: 'deleteMeal', id: 'mine' });
    expect(s.meals).toHaveLength(0);
  });

  it('upserts imported workouts newest first', () => {
    const w = (id: string, day: string) => ({ id, day, title: 't', durationMin: 1, volumeLb: 0, exercises: [], source: 'hevy' as const });
    let s = emptyData();
    s = reducer(s, { type: 'importWorkouts', workouts: [w('a', '2027-01-04'), w('b', '2027-01-06')] });
    s = reducer(s, { type: 'importWorkouts', workouts: [w('a', '2027-01-04'), w('c', '2027-01-05')] });
    expect(s.workouts.map((x) => x.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('food library', () => {
  it('matches every word, case-insensitively', () => {
    expect(matchFoods(FOODS, 'CHICKEN bowl').map((f) => f.name)).toEqual(['Chicken rice bowl']);
    expect(matchFoods(FOODS, '')).toHaveLength(FOODS.length);
    expect(matchFoods(FOODS, 'zzz')).toHaveLength(0);
  });
});

describe('demo data', () => {
  it('is generated relative to today and contains no Hevy ids', () => {
    const d = demoData('2027-01-13');
    expect(d.meals.every((m) => m.id.startsWith('demo-'))).toBe(true);
    expect(d.workouts.every((w) => w.source === 'demo')).toBe(true);
    expect(d.meals.some((m) => m.day === '2027-01-13')).toBe(true);
  });
});

it('keeps the in-app version in sync with app.json', () => {
  expect(APP_VERSION).toBe(appJson.expo.version);
});
