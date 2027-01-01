import { Health, Meal, Settings, Workout } from './types';

export interface Totals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function totals(meals: Meal[]): Totals {
  return meals.reduce(
    (t, m) => ({
      kcal: t.kcal + m.kcal,
      protein: t.protein + m.proteinGrams,
      carbs: t.carbs + m.carbsGrams,
      fat: t.fat + m.fatGrams,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

/** Share of calories from each macro (protein and carbs 4 kcal/g, fat 9 kcal/g). */
export function macroSplit(t: Totals) {
  const p = t.protein * 4;
  const c = t.carbs * 4;
  const f = t.fat * 9;
  const sum = p + c + f;
  if (sum === 0) return { protein: 0, carbs: 0, fat: 0 };
  return { protein: p / sum, carbs: c / sum, fat: f / sum };
}

/** Rough active burn for a lifting session: ~5 kcal per minute of training. */
export const workoutKcal = (w: Pick<Workout, 'durationMin'>) => Math.round(w.durationMin * 5);

export function burned(day: string, workouts: Workout[], settings: Settings) {
  const active = workouts.filter((w) => w.day === day).reduce((s, w) => s + workoutKcal(w), 0);
  return { resting: settings.restingKcal, active, total: settings.restingKcal + active };
}

const NEUTRAL = /\b(water|black coffee|green tea|herbal tea|sparkling water|diet coke|coke zero|espresso|americano)\b/;
const UNHEALTHY = /(latte|frappuccino|mocha|soda|cola|juice|milkshake|cookie|cake|donut|brownie|ice cream|dessert|pastry|croissant|muffin|candy|chocolate|gulab|jalebi|fries|fried|samosa|chips|nachos|pizza|burger|naan|sugar|boba|energy drink|beer|wine|bacon|nugget)/;
const HEALTHY = /(salad|vegetable|veggie|broccoli|spinach|greens|kale|fruit|apple|banana|berr|orange|yogurt|yoghurt|curd|dal|lentil|chana|chickpea|beans|egg white|chicken breast|grilled chicken|tandoori|turkey|tofu|fish|salmon|tuna|shrimp|oats|oatmeal|whey|protein|quinoa|soup|nuts|almond)/;

/** Rule-based health level from the food's name and macros. */
export function healthOf(m: Pick<Meal, 'name' | 'kcal' | 'proteinGrams' | 'carbsGrams' | 'fatGrams'>): Health {
  const n = m.name.toLowerCase();
  if (NEUTRAL.test(n) && m.kcal <= 25) return 'neutral';
  let level = UNHEALTHY.test(n) ? 2 : HEALTHY.test(n) ? 0 : 1;
  if (m.kcal > 0) {
    const fat = (m.fatGrams * 9) / m.kcal;
    const pro = (m.proteinGrams * 4) / m.kcal;
    const carb = (m.carbsGrams * 4) / m.kcal;
    if (fat > 0.7 || (carb > 0.85 && pro < 0.05 && m.kcal > 150)) level = Math.min(2, level + 1);
    else if (level === 1 && pro >= 0.3 && fat < 0.35) level = 0;
  }
  return (['healthy', 'okay', 'unhealthy'] as const)[level];
}

export const LB_PER_KG = 2.20462;
export const toUnit = (lb: number, units: 'lb' | 'kg') => (units === 'kg' ? lb / LB_PER_KG : lb);
export const fromUnit = (v: number, units: 'lb' | 'kg') => (units === 'kg' ? v * LB_PER_KG : v);

export const volumeOf = (sets: { weightLb: number; reps: number }[]) =>
  Math.round(sets.reduce((s, x) => s + x.weightLb * x.reps, 0));
