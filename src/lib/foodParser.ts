import { FoodUnit, LIBRARY, LibraryFood } from '../data/foodLibrary';
import { Slot } from './types';

/**
 * Lift Log AI, offline tier: turns "2 eggs, a cup of rice and a Starbucks grande latte"
 * into estimated items. Pure functions, no network; the online tier (ai.ts) falls back here.
 */

export interface ParsedItem {
  /** What the user typed for this item, e.g. "a cup of rice". */
  text: string;
  /** Library food it matched, or the typed words when nothing matched. */
  name: string;
  qty: number;
  unit: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** 0–1. Below 0.35 the item had no confident match and its numbers are zero. */
  confidence: number;
  matched: boolean;
  slot?: Slot;
}

const WORD_NUMBERS: Record<string, number> = {
  a: 1, an: 1, one: 1, single: 1, two: 2, couple: 2, pair: 2, three: 3, few: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, fifteen: 15, twenty: 20,
  half: 0.5, quarter: 0.25, some: 1, another: 1,
};

/** Spoken unit → canonical unit. */
const UNIT_WORDS: Record<string, FoodUnit> = {
  piece: 'piece', pieces: 'piece', pc: 'piece', pcs: 'piece', each: 'piece', whole: 'piece', item: 'piece', items: 'piece',
  slice: 'slice', slices: 'slice',
  cup: 'cup', cups: 'cup', c: 'cup',
  tbsp: 'tbsp', tbs: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tbl: 'tbsp',
  tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  g: 'g', gram: 'g', grams: 'g', gm: 'g', gms: 'g', gr: 'g',
  kg: 'g', // scaled below
  oz: 'oz', ounce: 'oz', ounces: 'oz',
  lb: 'oz', lbs: 'oz', pound: 'oz', pounds: 'oz', // scaled below
  ml: 'ml', milliliter: 'ml', milliliters: 'ml', l: 'ml', liter: 'ml', litre: 'ml',
  bowl: 'bowl', bowls: 'bowl', plate: 'plate', plates: 'plate',
  serving: 'serving', servings: 'serving', portion: 'serving', portions: 'serving', order: 'serving', orders: 'serving',
  scoop: 'scoop', scoops: 'scoop', glass: 'glass', glasses: 'glass', mug: 'cup', mugs: 'cup',
  can: 'can', cans: 'can', bottle: 'bottle', bottles: 'bottle', inch: 'inch', inches: 'inch',
  shot: 'piece', shots: 'piece', strip: 'slice', strips: 'slice', handful: 'oz', handfuls: 'oz',
};
const UNIT_SCALE: Record<string, number> = { kg: 1000, lb: 16, lbs: 16, pound: 16, pounds: 16, l: 1000, liter: 1000, litre: 1000 };

const SIZE_WORDS = ['short', 'tall', 'grande', 'venti', 'trenta', 'small', 'medium', 'regular', 'large', 'big', 'kids', 'footlong'] as const;
type Size = (typeof SIZE_WORDS)[number];
/** Multipliers relative to a grande (Starbucks) or a medium (everything else). */
const SB: Partial<Record<Size, number>> = { short: 0.55, tall: 0.75, small: 0.75, grande: 1, medium: 1, regular: 1, venti: 1.3, large: 1.3, big: 1.3, trenta: 1.6 };
const SZ: Partial<Record<Size, number>> = { kids: 0.6, small: 0.7, tall: 0.75, medium: 1, regular: 1, grande: 1, large: 1.35, big: 1.35, venti: 1.35, footlong: 2 };

/** Millilitres or grams in one of each unit, for converting across units. */
const ML: Partial<Record<FoodUnit, number>> = { cup: 240, tbsp: 15, tsp: 5, ml: 1, glass: 240, can: 355, bottle: 500, g: 1, oz: 28.35, bowl: 350, plate: 450, scoop: 31 };

const STOP = new Set(['of', 'the', 'my', 'some', 'with', 'x', 'had', 'ate', 'i', 'drank', 'for', 'and', 'from', 'at', 'in', 'on', 'plus', 'about', 'like', 'just', 'also', 'me', 'then', 'today', 'lunch', 'dinner', 'breakfast', 'snack']);

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Cheap singular: nuggets → nugget, berries → berry, tomatoes → tomato, fries stays. */
export function singular(w: string) {
  if (w.length <= 3 || w === 'fries' || w === 'chips' || w === 'oats' || w.endsWith('ss')) return w;
  if (w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.endsWith('oes')) return w.slice(0, -2);
  if (w.endsWith('s')) return w.slice(0, -1);
  return w;
}

const tokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9%&\s-]/g, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !STOP.has(t))
    .map(singular);

/** Levenshtein distance capped at 2, for typo tolerance. */
function near(a: string, b: string) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

interface Indexed {
  food: LibraryFood;
  phrases: string[][];
}
const indexOf = (foods: LibraryFood[]): Indexed[] => foods.map((food) => ({ food, phrases: [food.name, ...food.aliases].map(tokens) }));
const DEFAULT_INDEX = indexOf(LIBRARY);

/** Score how well query tokens match one phrase (0–1). */
function phraseScore(q: string[], p: string[]) {
  if (!q.length || !p.length) return 0;
  let hit = 0;
  const used = new Set<number>();
  for (const t of q) {
    let best = 0;
    let at = -1;
    p.forEach((w, i) => {
      if (used.has(i)) return;
      const d = near(t, w);
      const s = d === 0 ? 1 : d === 1 && t.length >= 4 ? 0.8 : d === 2 && t.length >= 7 ? 0.6 : w.startsWith(t) && t.length >= 3 ? 0.7 : 0;
      if (s > best) {
        best = s;
        at = i;
      }
    });
    if (at >= 0) used.add(at);
    hit += best;
  }
  const recall = hit / q.length; // how much of what was typed is explained
  const precision = hit / p.length; // how much of the food name was asked for
  return recall * 0.7 + precision * 0.3;
}

export interface MatchOptions {
  /** Names of foods the user logged recently; they win close calls. */
  recents?: string[];
  /** Extra foods (e.g. the user's own recent meals) searched before the library. */
  extra?: LibraryFood[];
}

export function matchFood(text: string, opts: MatchOptions = {}): { food: LibraryFood; score: number } | null {
  const q = tokens(text);
  if (!q.length) return null;
  const recents = new Set((opts.recents ?? []).map((r) => r.toLowerCase()));
  const index = opts.extra?.length ? [...indexOf(opts.extra), ...DEFAULT_INDEX] : DEFAULT_INDEX;
  let best: { food: LibraryFood; score: number } | null = null;
  for (const it of index) {
    let s = Math.max(...it.phrases.map((p) => phraseScore(q, p)));
    if (recents.has(it.food.name.toLowerCase())) s += 0.06;
    if (!best || s > best.score + 1e-9) best = { food: it.food, score: s };
  }
  return best && best.score >= 0.5 ? { food: best.food, score: Math.min(1, best.score) } : null;
}

/** Split a sentence into item phrases, keeping names like "mac and cheese" whole. */
export function splitItems(input: string): string[] {
  let s = ` ${input.toLowerCase().replace(/\n/g, ',')} `;
  const keep: string[] = [];
  for (const f of LIBRARY) {
    for (const n of [f.name, ...f.aliases]) {
      const low = n.toLowerCase();
      if (/ (and|&|n|with) /.test(low) && s.includes(low)) keep.push(low);
    }
  }
  keep.sort((a, b) => b.length - a.length).forEach((k, i) => (s = s.split(k).join(`\u0001${i}\u0001`)));
  return s
    .split(/,|;|\+|\band\b|&|\bplus\b|\bwith\b|\balong\b|\bthen\b/)
    .map((part) => part.replace(/\u0001(\d+)\u0001/g, (_, i) => keep.sort((a, b) => b.length - a.length)[Number(i)]).trim())
    .filter((p) => p.replace(/[^a-z0-9]/g, '').length > 0);
}

const NUM = /^(\d+(?:\.\d+)?|\d+\/\d+|\d*\.\d+)$/;
const parseNum = (t: string) => {
  if (t.includes('/')) {
    const [a, b] = t.split('/').map(Number);
    return b ? a / b : NaN;
  }
  return Number(t);
};

interface Quantity {
  qty: number;
  unit: FoodUnit | null;
  unitWord: string | null;
  size: Size | null;
  rest: string;
  /** False when no number or number word was typed. */
  explicit: boolean;
}

/** Pull quantity, unit and size words out of one item phrase. */
export function parseQuantity(phrase: string): Quantity {
  // "200g" → "200 g", "2x" → "2 x", "x2" → "x 2", "1½" → "1.5"
  const norm = phrase
    .toLowerCase()
    .replace(/½/g, '.5')
    .replace(/¼/g, '.25')
    .replace(/(\d)([a-z]+)\b/g, '$1 $2')
    .replace(/\bx\s?(\d+)\b/g, ' $1 ')
    .replace(/(\d+)\s?x\b/g, '$1 ');
  const words = norm.split(/\s+/).filter(Boolean);
  let qty: number | null = null;
  let unit: FoodUnit | null = null;
  let unitWord: string | null = null;
  let size: Size | null = null;
  const rest: string[] = [];

  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace(/[^a-z0-9./]/g, '');
    if (!w) continue;
    if (NUM.test(w)) {
      const n = parseNum(w);
      // "1 1/2"
      const next = words[i + 1];
      if (qty === null && next && /^\d+\/\d+$/.test(next)) {
        qty = n + parseNum(next);
        i++;
      } else if (qty === null) qty = n;
      else if (!unit) qty *= n;
      continue;
    }
    if (w in WORD_NUMBERS && qty === null && rest.length === 0) {
      let n = WORD_NUMBERS[w];
      // "half a cup", "a half cup", "a couple of", "a dozen"
      const next = words[i + 1];
      if ((w === 'a' || w === 'an') && next && (next === 'half' || next === 'quarter' || next === 'couple' || next === 'dozen' || next === 'few' || next === 'pair')) {
        n = WORD_NUMBERS[next];
        i++;
      } else if (w === 'half' && (next === 'a' || next === 'an')) i++;
      qty = n;
      continue;
    }
    if (w === 'and' && qty !== null && words[i + 1] === 'a' && words[i + 2] === 'half') {
      qty += 0.5;
      i += 2;
      continue;
    }
    if (!unit && w in UNIT_WORDS && (qty !== null || rest.length === 0 || w === 'shot' || w === 'shots')) {
      // "c" and "l" only count as units right after a number
      if ((w === 'c' || w === 'l' || w === 'g') && qty === null) {
        rest.push(w);
        continue;
      }
      unit = UNIT_WORDS[w];
      unitWord = w;
      if (UNIT_SCALE[w]) qty = (qty ?? 1) * UNIT_SCALE[w];
      continue;
    }
    if (!size && (SIZE_WORDS as readonly string[]).includes(w)) {
      size = w as Size;
      continue;
    }
    rest.push(words[i]);
  }
  // A trailing bare number after the food ("nuggets 8") is a count.
  return { qty: qty ?? 1, unit, unitWord, size, rest: rest.join(' '), explicit: qty !== null };
}

/** How many of the food's servings the typed quantity and unit amount to. */
export function servings(food: LibraryFood, qty: number, unit: FoodUnit | null, size: Size | null, explicit = true): number {
  let sizeMul = 1;
  if (size) {
    if (food.sizing === 'sb') sizeMul = SB[size] ?? 1;
    else if (food.sizing === 'sz') sizeMul = SZ[size] ?? 1;
    else if (size === 'small') sizeMul = 0.75;
    else if (size === 'large' || size === 'big') sizeMul = 1.3;
  }
  const base = food.unit;
  // Sized drinks and sides: "a grande latte", "2 medium fries" count whole servings.
  if (food.sizing && (!unit || unit === 'piece' || unit === 'serving' || unit === 'glass' || unit === base)) return qty * sizeMul;
  if (!unit) {
    // "8 crackers" on a 5-piece serving = 1.6 servings; a bare "pani puri" is one serving.
    if ((base === 'piece' || base === 'slice') && food.amount !== 1) return explicit ? (qty / food.amount) * sizeMul : sizeMul;
    return qty * sizeMul;
  }
  if (unit === base) return (qty / food.amount) * sizeMul;
  const perUnit = ML[unit];
  // Mass or volume on both sides: convert through the serving's grams or ml.
  if (perUnit && ML[base] && food.grams > 0) return ((qty * perUnit) / food.grams) * sizeMul;
  if (perUnit && (unit === 'g' || unit === 'oz') && food.grams > 0) return ((qty * perUnit) / food.grams) * sizeMul;
  // piece / slice / serving / scoop against a different base: one serving each
  if ((unit === 'piece' || unit === 'slice') && (base === 'piece' || base === 'slice')) return (qty / food.amount) * sizeMul;
  return qty * sizeMul;
}

const labelUnit = (food: LibraryFood, q: Quantity): string => {
  if (food.sizing === 'sb') return q.size ?? 'grande';
  if (food.sizing === 'sz') return q.size ?? 'medium';
  if (food.unit === 'g' || ((food.unit === 'piece' || food.unit === 'slice') && food.amount !== 1 && !q.explicit)) return 'serving';
  return food.unit;
};

/** Parse one phrase into an item. */
export function parseItem(text: string, opts: MatchOptions = {}): ParsedItem {
  let q = parseQuantity(text);
  let hit = matchFood(q.rest || text, opts);
  // "big mac", "small plates": a size word may be part of the name.
  if (q.size) {
    const whole = matchFood(`${q.size} ${q.rest}`, opts);
    if (whole && (!hit || whole.score > hit.score + 0.05)) {
      hit = whole;
      q = { ...q, size: null };
    }
  }
  if (!hit) {
    return { text, name: q.rest.trim() || text.trim(), qty: q.qty, unit: q.unitWord ?? 'serving', kcal: 0, protein: 0, carbs: 0, fat: 0, confidence: 0, matched: false };
  }
  const f = hit.food;
  let unit = q.unit;
  const qty = q.qty;
  // "100 chicken"? A big bare number on a gram-based food means grams.
  if (!unit && f.unit === 'g' && qty >= 20) unit = 'g';
  const n = servings(f, qty, unit, q.size, q.explicit);
  return {
    text,
    name: f.name,
    qty: round1(qty),
    unit: unit ?? labelUnit(f, q),
    kcal: Math.round(f.kcal * n),
    protein: round1(f.protein * n),
    carbs: round1(f.carbs * n),
    fat: round1(f.fat * n),
    confidence: Math.round(hit.score * 100) / 100,
    matched: true,
    slot: f.slot,
  };
}

/** The whole sentence → items. */
export function parseMeal(input: string, opts: MatchOptions = {}): ParsedItem[] {
  return splitItems(input).map((p) => parseItem(p, opts));
}

/** Slot from the time of day: breakfast before 11, lunch before 3, snack before 6, then dinner. */
export const slotForHour = (h: number): Slot => (h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 18 ? 'Snack' : 'Dinner');

/** Scale an item's numbers to a new quantity (used when the user edits the qty). */
export function rescale(item: ParsedItem, qty: number): ParsedItem {
  if (!(item.qty > 0) || !(qty >= 0)) return { ...item, qty };
  const k = qty / item.qty;
  return { ...item, qty, kcal: Math.round(item.kcal * k), protein: round1(item.protein * k), carbs: round1(item.carbs * k), fat: round1(item.fat * k) };
}
