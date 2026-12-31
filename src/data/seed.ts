import { Meal, Workout } from '../lib/types';

// Snapshot of recent Hevy workouts (Dec 2026) so the UI has something to draw before the API is wired up.
export const seedWorkouts: Workout[] = [
  { id: 'Tz6z0HK0ZjP', day: '2026-12-29', title: 'Chest n. Triceps', durationMin: 111, volumeLb: 21795 },
  { id: '4IdMDvhzaWP', day: '2026-12-28', title: 'Legs', durationMin: 71, volumeLb: 34600 },
  { id: 'qPhGfRjfQhs', day: '2026-12-23', title: 'Legs', durationMin: 74, volumeLb: 42610 },
  { id: 'KDG0m45bxfx', day: '2026-12-22', title: 'Back, Shoulder n Biceps', durationMin: 74, volumeLb: 18536 },
  { id: 'jZbRNGDZiY9', day: '2026-12-21', title: 'Chest n. Triceps', durationMin: 107, volumeLb: 21682 },
];

export const seedMeals: Meal[] = [
  { id: 'chai', day: '2026-12-30', name: 'Indian chai (1 cup)', slot: 'Breakfast', kcal: 100, proteinGrams: 3, carbsGrams: 14, fatGrams: 4 },
  { id: 'paneer', day: '2026-12-30', name: 'Paneer curry (1.5 cups)', slot: 'Lunch', kcal: 550, proteinGrams: 25, carbsGrams: 25, fatGrams: 40 },
  { id: 'rice', day: '2026-12-30', name: 'White rice (3 cups)', slot: 'Lunch', kcal: 615, proteinGrams: 13, carbsGrams: 135, fatGrams: 1 },
];
