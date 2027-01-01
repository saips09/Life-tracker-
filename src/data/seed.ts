import { addDays, dayOfWeek, isWeekday, localISO } from '../lib/dates';
import { volumeOf } from '../lib/nutrition';
import { AppData, Meal, Routine, Settings, Slot, Workout, WorkoutExercise } from '../lib/types';

/**
 * Demo data so a fresh install has something to show. Generated relative to today,
 * and entirely made up: no personal workout or food history ships with the app.
 */

export const defaultRoutines: Routine[] = [
  { id: 'upper', name: 'Upper', exercises: ['Bench Press', 'Barbell Row', 'Overhead Press', 'Lat Pulldown', 'Incline Dumbbell Press'] },
  { id: 'back-shoulder-biceps', name: 'Back Shoulder n Biceps', exercises: ['Deadlift', 'Pull Up', 'Seated Cable Row', 'Lateral Raise', 'Barbell Curl', 'Hammer Curl'] },
  { id: 'chest-triceps', name: 'Chest n Triceps', exercises: ['Bench Press', 'Incline Dumbbell Press', 'Cable Fly', 'Triceps Pushdown', 'Skull Crusher'] },
  { id: 'legs', name: 'Legs', exercises: ['Squat', 'Romanian Deadlift', 'Leg Press', 'Leg Curl', 'Calf Raise'] },
];

const BASE_WEIGHT: Record<string, number> = {
  'Bench Press': 155, 'Barbell Row': 135, 'Overhead Press': 95, 'Lat Pulldown': 120, 'Incline Dumbbell Press': 50,
  Deadlift: 225, 'Pull Up': 0, 'Seated Cable Row': 130, 'Lateral Raise': 20, 'Barbell Curl': 65, 'Hammer Curl': 30,
  'Cable Fly': 35, 'Triceps Pushdown': 50, 'Skull Crusher': 55, Squat: 185, 'Romanian Deadlift': 155,
  'Leg Press': 270, 'Leg Curl': 90, 'Calf Raise': 180,
};

const MEALS: { name: string; slot: Slot; kcal: number; p: number; c: number; f: number }[][] = [
  [
    { name: 'Greek yogurt with berries', slot: 'Breakfast', kcal: 240, p: 20, c: 28, f: 5 },
    { name: 'Grilled chicken rice bowl', slot: 'Lunch', kcal: 650, p: 45, c: 75, f: 15 },
    { name: 'Protein shake', slot: 'Snack', kcal: 180, p: 30, c: 8, f: 3 },
    { name: 'Salmon, quinoa and greens', slot: 'Dinner', kcal: 620, p: 42, c: 48, f: 26 },
  ],
  [
    { name: 'Oatmeal with banana', slot: 'Breakfast', kcal: 350, p: 11, c: 64, f: 6 },
    { name: 'Dal, rice and salad', slot: 'Lunch', kcal: 560, p: 22, c: 92, f: 10 },
    { name: 'Almonds (1 oz)', slot: 'Snack', kcal: 165, p: 6, c: 6, f: 14 },
    { name: 'Chicken burrito', slot: 'Dinner', kcal: 780, p: 44, c: 82, f: 28 },
  ],
  [
    { name: 'Scrambled eggs and toast', slot: 'Breakfast', kcal: 390, p: 22, c: 30, f: 20 },
    { name: 'Turkey sandwich', slot: 'Lunch', kcal: 480, p: 32, c: 46, f: 16 },
    { name: 'Apple', slot: 'Snack', kcal: 95, p: 0, c: 25, f: 0 },
    { name: 'Pepperoni pizza (2 slices)', slot: 'Dinner', kcal: 620, p: 26, c: 66, f: 28 },
  ],
];

/** Tiny deterministic PRNG so the demo looks the same on every launch of a given day. */
function rng(seed: number) {
  let s = seed % 2147483647;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

function buildExercises(routine: Routine, rand: () => number, week: number): WorkoutExercise[] {
  return routine.exercises.map((name) => {
    const base = (BASE_WEIGHT[name] ?? 50) + week * 5;
    const sets = [0, 1, 2].map(() => ({ weightLb: base, reps: 8 + Math.floor(rand() * 4) }));
    return { name, sets };
  });
}

export const defaultSettings: Settings = { units: 'lb', appearance: 'system', calorieTarget: 2300, restingKcal: 1850, proteinTarget: 150 };

/** A fresh install: no entries, default targets, the four starter routines. */
export const emptyData = (): AppData => ({ version: 1, meals: [], workouts: [], routines: defaultRoutines, settings: defaultSettings });

export function demoData(today: string = localISO()): AppData {
  const rand = rng(Number(today.replace(/-/g, '')));
  const meals: Meal[] = [];
  const workouts: Workout[] = [];
  const rotation = ['chest-triceps', 'legs', 'back-shoulder-biceps', 'upper'];
  let r = 0;

  for (let back = 27; back >= 0; back--) {
    const day = addDays(today, -back);
    const week = Math.floor((27 - back) / 7);

    // Meals: every day except one missed day two weeks ago; today only up to lunch + snack.
    if (back !== 13) {
      const plan = MEALS[back % MEALS.length];
      const list = back === 0 ? plan.filter((m) => m.slot !== 'Dinner') : plan;
      list.forEach((m, i) =>
        meals.push({
          id: `demo-${day}-${i}`,
          day,
          name: m.name,
          slot: m.slot,
          kcal: m.kcal,
          proteinGrams: m.p,
          carbsGrams: m.c,
          fatGrams: m.f,
          loggedAt: `${day}T${['08:30', '12:45', '16:00', '19:30'][['Breakfast', 'Lunch', 'Snack', 'Dinner'].indexOf(m.slot)]}:00`,
        }),
      );
    }

    // Lifts: weekdays, with one skipped Wednesday, and today not lifted yet.
    if (isWeekday(day) && back !== 0 && !(back >= 15 && back <= 21 && dayOfWeek(day) === 3)) {
      const id = rotation[r++ % rotation.length];
      const routine = defaultRoutines.find((x) => x.id === id) ?? defaultRoutines[0];
      const exercises = buildExercises(routine, rand, week);
      workouts.push({
        id: `demo-w-${day}`,
        day,
        title: routine.name,
        durationMin: 55 + Math.floor(rand() * 30),
        volumeLb: volumeOf(exercises.flatMap((e) => e.sets)),
        exercises,
        source: 'demo',
      });
    }
  }

  return {
    version: 1,
    meals,
    workouts: workouts.reverse(),
    routines: defaultRoutines,
    settings: defaultSettings,
  };
}
