export type Slot = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
export const SLOTS: Slot[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

/** Rule-of-thumb quality of a food: green, orange, red (neutral for water, black coffee…). */
export type Health = 'healthy' | 'okay' | 'unhealthy' | 'neutral';

export interface Meal {
  id: string;
  day: string; // YYYY-MM-DD, device-local date
  name: string;
  slot: Slot;
  kcal: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  loggedAt: string; // ISO timestamp
}

export interface WorkoutSet {
  weightLb: number;
  reps: number;
}

export interface WorkoutExercise {
  name: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  day: string; // YYYY-MM-DD, device-local date
  title: string;
  durationMin: number;
  volumeLb: number;
  exercises: WorkoutExercise[];
  source: 'app' | 'hevy' | 'demo';
}

export interface Routine {
  id: string;
  name: string;
  exercises: string[];
}

export type Units = 'lb' | 'kg';

export type Appearance = 'system' | 'light' | 'dark';

export interface Settings {
  units: Units;
  appearance: Appearance;
  /** Daily calorie target (eaten). */
  calorieTarget: number;
  /** Resting burn per day, used for "burned" until a health integration exists. */
  restingKcal: number;
  proteinTarget: number;
  /** Lift Log AI online tier; the key itself lives in secure storage. */
  aiProvider?: 'openai' | 'gemini';
  /** Optional model override for the AI provider. */
  aiModel?: string;
}

export type DayState = 'hit' | 'missed' | 'today' | 'upcoming';

export interface AppData {
  version: 1;
  meals: Meal[];
  workouts: Workout[];
  routines: Routine[];
  settings: Settings;
}
