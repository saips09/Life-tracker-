import { Workout, WorkoutExercise } from './types';

/** Personal records: exercises where a new set is heavier than any earlier set of that exercise. */
export function findPRs(exercises: WorkoutExercise[], history: Workout[]): string[] {
  const best = new Map<string, number>();
  for (const w of history) for (const e of w.exercises) for (const st of e.sets) best.set(e.name, Math.max(best.get(e.name) ?? 0, st.weightLb));
  return exercises.filter((e) => best.has(e.name) && e.sets.some((st) => st.weightLb > (best.get(e.name) ?? Infinity))).map((e) => e.name);
}
