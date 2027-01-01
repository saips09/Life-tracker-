import { Slot } from '../lib/types';

export interface FoodTemplate {
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  slot?: Slot;
}

/**
 * Starter food library for the Add food sheet. Typical serving values, rounded;
 * they are estimates, and every field stays editable before a food is logged.
 */
export const FOODS: FoodTemplate[] = [
  { name: 'Oatmeal with banana', kcal: 350, protein: 11, carbs: 64, fat: 6, slot: 'Breakfast' },
  { name: 'Greek yogurt with berries', kcal: 240, protein: 20, carbs: 28, fat: 5, slot: 'Breakfast' },
  { name: 'Scrambled eggs (3)', kcal: 270, protein: 19, carbs: 2, fat: 20, slot: 'Breakfast' },
  { name: 'Whole-wheat toast', kcal: 110, protein: 5, carbs: 20, fat: 1.5, slot: 'Breakfast' },
  { name: 'Masala chai (1 cup)', kcal: 100, protein: 3, carbs: 14, fat: 4, slot: 'Breakfast' },
  { name: 'Black coffee', kcal: 5, protein: 0, carbs: 0, fat: 0 },
  { name: 'Grilled chicken breast (6 oz)', kcal: 280, protein: 53, carbs: 0, fat: 6, slot: 'Lunch' },
  { name: 'Chicken rice bowl', kcal: 650, protein: 45, carbs: 75, fat: 15, slot: 'Lunch' },
  { name: 'Dal, rice and salad', kcal: 560, protein: 22, carbs: 92, fat: 10, slot: 'Lunch' },
  { name: 'Paneer curry (1 cup)', kcal: 370, protein: 17, carbs: 17, fat: 27, slot: 'Lunch' },
  { name: 'White rice (1 cup)', kcal: 205, protein: 4, carbs: 45, fat: 0.5 },
  { name: 'Roti (1)', kcal: 120, protein: 3, carbs: 18, fat: 3.5 },
  { name: 'Turkey sandwich', kcal: 480, protein: 32, carbs: 46, fat: 16, slot: 'Lunch' },
  { name: 'Salmon, quinoa and greens', kcal: 620, protein: 42, carbs: 48, fat: 26, slot: 'Dinner' },
  { name: 'Chicken burrito', kcal: 780, protein: 44, carbs: 82, fat: 28, slot: 'Dinner' },
  { name: 'Spaghetti bolognese', kcal: 650, protein: 32, carbs: 80, fat: 20, slot: 'Dinner' },
  { name: 'Tofu stir-fry', kcal: 450, protein: 24, carbs: 40, fat: 20, slot: 'Dinner' },
  { name: 'Pepperoni pizza (2 slices)', kcal: 620, protein: 26, carbs: 66, fat: 28, slot: 'Dinner' },
  { name: 'Protein shake', kcal: 180, protein: 30, carbs: 8, fat: 3, slot: 'Snack' },
  { name: 'Apple', kcal: 95, protein: 0.5, carbs: 25, fat: 0.3, slot: 'Snack' },
  { name: 'Banana', kcal: 105, protein: 1.3, carbs: 27, fat: 0.4, slot: 'Snack' },
  { name: 'Almonds (1 oz)', kcal: 165, protein: 6, carbs: 6, fat: 14, slot: 'Snack' },
  { name: 'Protein bar', kcal: 210, protein: 20, carbs: 23, fat: 7, slot: 'Snack' },
  { name: 'Chocolate chip cookie', kcal: 160, protein: 2, carbs: 22, fat: 8, slot: 'Snack' },
];

/** Case-insensitive match on every word of the query. */
export function matchFoods<T extends { name: string }>(list: T[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((f) => words.every((w) => f.name.toLowerCase().includes(w)));
}

export const SEARCH_SUGGESTIONS = ['Chicken', 'Rice', 'Eggs', 'Yogurt', 'Shake'];
