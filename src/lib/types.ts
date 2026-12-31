export type Slot = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export interface Meal {
  id: string;
  day: string; // YYYY-MM-DD, Pacific time
  name: string;
  slot: Slot;
  kcal: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface Workout {
  id: string; // Hevy workout id
  day: string; // YYYY-MM-DD, Pacific time
  title: string;
  durationMin: number;
  volumeLb: number;
}

export type DayState = 'hit' | 'missed' | 'today' | 'upcoming';
