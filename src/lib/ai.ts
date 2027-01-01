import { LibraryFood } from '../data/foodLibrary';
import { MatchOptions, ParsedItem, parseMeal } from './foodParser';
import { Meal } from './types';

/**
 * Lift Log AI. Offline by default (foodParser). When the user has saved their own OpenAI or
 * Google Gemini key, the sentence is sent to that provider only, with a strict JSON schema,
 * and any error, timeout or malformed answer falls back to the offline estimate.
 */

export type AIProvider = 'openai' | 'gemini';

export const DEFAULT_MODEL: Record<AIProvider, string> = { openai: 'gpt-4o-mini', gemini: 'gemini-2.5-flash' };

export interface AIConfig {
  provider: AIProvider;
  key: string;
  model?: string;
}

export interface Estimate {
  items: ParsedItem[];
  source: 'offline' | AIProvider;
  /** Why the online tier was skipped, for a quiet note under the results. */
  note?: string;
}

const SYSTEM = [
  'You estimate nutrition for foods a user describes in plain words.',
  'Split the text into separate food items. For each, infer the quantity and unit the user meant',
  '(default 1 typical serving), and estimate calories and macros for that whole quantity using typical',
  'US nutrition labels, chain restaurant menus (e.g. Starbucks, McDonald\'s, Chipotle) and common Indian dishes.',
  'Use a short, clean food name. confidence is 0 to 1. Only return foods the user mentioned.',
].join(' ');

const ITEM_PROPS = {
  name: { type: 'string' },
  qty: { type: 'number' },
  unit: { type: 'string' },
  kcal: { type: 'number' },
  protein_g: { type: 'number' },
  carbs_g: { type: 'number' },
  fat_g: { type: 'number' },
  confidence: { type: 'number' },
} as const;
const REQUIRED = ['name', 'qty', 'unit', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'confidence'];

export const JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: REQUIRED, properties: ITEM_PROPS },
    },
  },
} as const;

/** Gemini's responseSchema is an OpenAPI subset without additionalProperties. */
const GEMINI_SCHEMA = {
  type: 'OBJECT',
  required: ['items'],
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: REQUIRED,
        properties: Object.fromEntries(Object.entries(ITEM_PROPS).map(([k, v]) => [k, { type: v.type === 'string' ? 'STRING' : 'NUMBER' }])),
      },
    },
  },
};

interface RawItem {
  name: unknown;
  qty: unknown;
  unit: unknown;
  kcal: unknown;
  protein_g: unknown;
  carbs_g: unknown;
  fat_g: unknown;
  confidence: unknown;
}

const n = (v: unknown, max: number) => {
  const x = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(x) && x >= 0 && x <= max ? x : NaN;
};
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Validate a provider answer; throws on anything off-schema. */
export function toItems(json: unknown): ParsedItem[] {
  const items = (json as { items?: unknown })?.items;
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) throw new Error('No items in the answer');
  return items.map((raw: RawItem) => {
    const kcal = n(raw.kcal, 5000);
    const [p, c, f] = [n(raw.protein_g, 500), n(raw.carbs_g, 800), n(raw.fat_g, 400)];
    const qty = n(raw.qty, 1000);
    if (typeof raw.name !== 'string' || !raw.name.trim() || [kcal, p, c, f].some(Number.isNaN)) throw new Error('Malformed item');
    const conf = n(raw.confidence, 1);
    return {
      text: raw.name.trim(),
      name: raw.name.trim().slice(0, 80),
      qty: Number.isNaN(qty) || qty === 0 ? 1 : r1(qty),
      unit: typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit.trim().slice(0, 16) : 'serving',
      kcal: Math.round(kcal),
      protein: r1(p),
      carbs: r1(c),
      fat: r1(f),
      confidence: Number.isNaN(conf) ? 0.7 : conf,
      matched: true,
    };
  });
}

type Fetch = typeof fetch;

async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await run(ctrl.signal);
  } finally {
    clearTimeout(t);
  }
}

export async function askOpenAI(text: string, key: string, model: string, f: Fetch = fetch): Promise<ParsedItem[]> {
  return withTimeout(15000, async (signal) => {
    const res = await f('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: text.slice(0, 600) },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'food_estimate', strict: true, schema: JSON_SCHEMA } },
      }),
    });
    if (!res.ok) throw new Error(res.status === 401 ? 'OpenAI rejected the key' : `OpenAI answered ${res.status}`);
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = body.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty answer');
    return toItems(JSON.parse(content));
  });
}

export async function askGemini(text: string, key: string, model: string, f: Fetch = fetch): Promise<ParsedItem[]> {
  return withTimeout(15000, async (signal) => {
    const res = await f(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: text.slice(0, 600) }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: GEMINI_SCHEMA },
      }),
    });
    if (!res.ok) throw new Error(res.status === 400 || res.status === 403 ? 'Gemini rejected the key or model' : `Gemini answered ${res.status}`);
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const content = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('');
    if (!content) throw new Error('Empty answer');
    return toItems(JSON.parse(content));
  });
}

/** The user's recent meals as library rows, so "my usual" foods match first. */
export function recentFoods(meals: Meal[], limit = 40): LibraryFood[] {
  const seen = new Set<string>();
  const out: LibraryFood[] = [];
  for (const m of [...meals].sort((a, b) => (a.loggedAt < b.loggedAt ? 1 : -1))) {
    const k = m.name.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ name: m.name, aliases: [], amount: 1, unit: 'serving', grams: 0, kcal: m.kcal, protein: m.proteinGrams, carbs: m.carbsGrams, fat: m.fatGrams, slot: m.slot });
    if (out.length >= limit) break;
  }
  return out;
}

/** Online first when configured, always falling back to the offline parser. */
export async function estimate(text: string, opts: MatchOptions & { ai?: AIConfig | null; fetchImpl?: Fetch } = {}): Promise<Estimate> {
  const offline = () => parseMeal(text, opts);
  const ai = opts.ai;
  if (!ai?.key) return { items: offline(), source: 'offline' };
  try {
    const model = ai.model?.trim() || DEFAULT_MODEL[ai.provider];
    const items = ai.provider === 'openai' ? await askOpenAI(text, ai.key, model, opts.fetchImpl) : await askGemini(text, ai.key, model, opts.fetchImpl);
    return { items, source: ai.provider };
  } catch (e) {
    const why = e instanceof Error && e.name !== 'AbortError' ? e.message : 'No answer in time';
    return { items: offline(), source: 'offline', note: `${why}; used the offline estimate.` };
  }
}
