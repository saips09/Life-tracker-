import type { PanelAction, PanelLoad, SqlDatabase } from '@hark/sdk';

const SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const SLOT_TIME: Record<string, string> = { Breakfast: '08:30', Lunch: '13:00', Snack: '16:00', Dinner: '19:30' };
const FILLER = new Set(['with', 'and', 'of', 'the', 'a', 'an', 'in', 'on', 'for', 'to', 'w', 'n', 'or', 'plus', 'from']);

// Word-based short name for names over 18 characters: drops the portion in brackets, trailing
// qualifiers ("with milk & sugar", ", grilled") and a leading chain name, keeps whole words; '' when none applies
const BRANDS = /^(starbucks|chipotle|mcdonald'?s|trader joe'?s|costco|kirkland|dunkin'?|subway|panera|taco bell|chick-fil-a|sweetgreen|peet'?s|philz|in-n-out|wendy'?s|burger king|panda express|domino'?s|pizza hut|kfc|popeyes|shake shack|five guys|jamba|tim hortons|blue bottle|cava|whole foods)\s+/i;
function makeShort(name: string): string {
  if (!name || name.length <= 18) return '';
  let s = name.replace(/\s*[([][^)\]]*([)\]]|$)/g, ' ');
  s = s.split(/\s*[,;:|]\s*|\s+[-–—]\s+|\s+(?:with|w\/|plus|topped with)\s+/i)[0].replace(/\s+/g, ' ').trim();
  const nb = s.replace(BRANDS, '').trim();
  if (nb) s = nb;
  if (s.length > 24) {
    let out = '';
    for (const w of s.split(' ')) { if ((out + ' ' + w).trim().length > 22) break; out = (out + ' ' + w).trim(); }
    s = (out || s.slice(0, 22)) + '…';
  }
  if (!s || s === name.trim()) return '';
  return s;
}
void FILLER;

// Hevy titles: drop emoji, collapse letter-spaced words ("C h e s t" -> "Chest")
function cleanTitle(t: string): string {
  let s = String(t || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  const toks = s.split(' ');
  const out: string[] = [];
  let changed = false;
  for (let i = 0; i < toks.length; ) {
    let j = i;
    while (j < toks.length && /^\p{L}$/u.test(toks[j])) j++;
    if (j - i >= 4 && (toks[i] === 'n' || toks[i] === 'N')) { out.push('n'); i++; }
    if (j - i >= 3) {
      const w = toks.slice(i, j).join('');
      out.push(w[0].toUpperCase() + w.slice(1).toLowerCase());
      i = j; changed = true;
    } else { out.push(toks[i]); i++; }
  }
  if (!changed) return s || t;
  let depth = 0;
  return out.map((w) => {
    if (w.startsWith('(')) depth++;
    const r = depth === 0 && w.length > 2 && /^\p{Ll}/u.test(w) ? w[0].toUpperCase() + w.slice(1) : w;
    if (w.endsWith(')')) depth--;
    return r;
  }).join(' ');
}

const LEVELS = ['healthy', 'okay', 'unhealthy', 'neutral'];
const NEUTRAL = /\b(water|black coffee|plain tea|green tea|herbal tea|black tea|sparkling water|soda water|diet coke|coke zero|espresso|americano|electrolyte)\b/;
const UNHEALTHY = /(latte|frappuccino|frappe|mocha|soda|cola|coke|pepsi|sprite|fanta|juice|milkshake|shake|cookie|cake|donut|doughnut|brownie|ice cream|gelato|dessert|pastry|croissant|muffin|candy|chocolate|gulab|jalebi|halwa|ladoo|barfi|kheer|fries|fried|pakora|bhaji|samosa|chips|crisps|nachos|pizza|burger|white bread|bread|naan|puri|bhatura|sugar|syrup|boba|bubble tea|energy drink|beer|wine|cocktail|bacon|sausage|nugget)/;
const HEALTHY = /(salad|vegetable|veggie|broccoli|spinach|greens|kale|carrot|cucumber|tomato|sprouts|fruit|apple|banana|berries|berry|orange|papaya|melon|yogurt|yoghurt|curd|dahi|raita|dal|daal|lentil|chana|chickpea|rajma|beans|egg white|chicken breast|grilled chicken|tandoori chicken|turkey|tofu|tempeh|fish|salmon|tuna|shrimp|oats|oatmeal|whey|protein|quinoa|soup|sabzi|sabji|nuts|almond)/;
const OKAY = /(rice|curry|biryani|pulao|pasta|noodle|roti|chapati|paratha|dosa|idli|upma|poha|sandwich|wrap|burrito|bowl|paneer|chai|tea|coffee|milk|cheese|egg|chicken|mutton|lamb|beef|pork|potato|aloo|khichdi)/;

// Rule-based health level from the food's name and macros
function autoHealth(name: string, kcal: number, p: number, c: number, f: number): string {
  const n = (name || '').toLowerCase();
  if (NEUTRAL.test(n) && kcal <= 25) return 'neutral';
  let i = /\b(chai|masala tea)\b/.test(n) ? 1 : UNHEALTHY.test(n) ? 2 : HEALTHY.test(n) ? 0 : OKAY.test(n) ? 1 : kcal <= 10 ? 3 : 1;
  if (i === 3) return 'neutral';
  if (kcal > 0) {
    const fat = (f * 9) / kcal, pro = (p * 4) / kcal, carb = (c * 4) / kcal;
    if (fat > 0.7 || (carb > 0.85 && pro < 0.05 && kcal > 150)) i = Math.min(2, i + 1);
    else if (i === 1 && pro >= 0.3 && fat < 0.35) i = 0;
  }
  return LEVELS[i];
}

function clock(hark: any, v: unknown, fallback: string): string {
  if (v === undefined || v === null || v === '') return fallback;
  const s = typeof v === 'string' ? v.trim() : '';
  if (!TIME.test(s)) hark.run.refuse('Use a time like 13:00.');
  return s;
}

function guard(hark: any) {
  if (hark.run.actor().kind === 'anonymous') hark.run.refuse('Sign in to Hark to log meals and workouts.');
}

function text(hark: any, v: unknown, label: string, max = 80): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) hark.run.refuse(`Add a ${label}.`);
  if (s.length > max) hark.run.refuse(`Keep the ${label} under ${max} characters.`);
  return s;
}

function num(hark: any, v: unknown, label: string, min: number, max: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || n < min || n > max) hark.run.refuse(`${label} should be between ${min} and ${max}.`);
  return Math.round(n * 10) / 10;
}

function id(hark: any, v: unknown): string {
  const s = typeof v === 'string' ? v : '';
  if (!ID.test(s)) hark.run.refuse('That entry has no valid id.');
  return s;
}

function day(hark: any, v: unknown): string {
  const s = typeof v === 'string' ? v : '';
  if (!DAY.test(s)) hark.run.refuse('Pick a day.');
  return s;
}

export const load: PanelLoad = (db: SqlDatabase, hark: any) => {
  const rows = db.query(
    `SELECT m.id, m.day, m.name, m.slot, m.kcal, m.protein_g AS proteinGrams, m.carbs_g AS carbsGrams, m.fat_g AS fatGrams,
       m.logged_at AS loggedAt, mm.time AS time, mm.short_name AS shortName, COALESCE(mm.use_short, 1) AS useShort,
       mh.level AS health, mh.manual AS healthManual
     FROM meals m LEFT JOIN meal_meta mm ON mm.id = m.id LEFT JOIN meal_health mh ON mh.id = m.id ORDER BY m.day, m.logged_at`
  ) as any[];
  const meals = rows
    .map((r) => ({
      ...r,
      time: r.time || SLOT_TIME[r.slot] || '12:00',
      shortName: r.shortName ?? makeShort(r.name),
      useShort: !!r.useShort,
      health: LEVELS.includes(r.health) ? r.health : autoHealth(r.name, r.kcal, r.proteinGrams, r.carbsGrams, r.fatGrams),
      healthManual: !!r.healthManual,
    }))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
  const wrows = db.query(
    `SELECT w.id, w.day, w.title, w.duration_min AS durationMin, w.volume_lb AS volumeLb, w.url,
       d.start_time AS startTime, d.started_at AS startedAt, d.ended_at AS endedAt, d.exercises AS ex,
       d.hevy_sent AS hevySent, d.hevy_requested_at AS requestedAt, h.time AS importTime, h.id AS importId
     FROM workouts w LEFT JOIN workout_detail d ON d.id = w.id LEFT JOIN hevy_import h ON h.id = w.id
     ORDER BY w.day DESC, COALESCE(d.start_time, h.time, '') DESC, w.id`
  ) as any[];
  let pending: any = null;
  const workouts = wrows.map((r) => {
    const exercises = r.ex ? safeJson(r.ex, []) : [];
    const w = {
      id: r.id, day: r.day, title: cleanTitle(r.title), durationMin: r.durationMin, volumeLb: r.volumeLb, url: r.url,
      startTime: r.startTime || r.importTime || null, exercises, fromApp: !!r.ex, imported: !!r.importId,
      sentToHevy: !!r.url || !!r.hevySent,
      hevyPayload: r.ex ? hevyPayload(r, exercises) : null,
    };
    if (r.requestedAt && (!pending || r.requestedAt > pending.requestedAt)) pending = { requestedAt: r.requestedAt, workoutId: r.id, title: r.title, payload: w.hevyPayload };
    return w;
  });
  const templates: Record<string, string> = {};
  (db.query('SELECT name, template_id FROM exercise_templates') as any[]).forEach((t) => { templates[t.name] = t.template_id; });
  const routines = (db.query('SELECT id, name FROM routines ORDER BY pos, name') as any[]).map((r) => ({
    id: r.id, name: r.name,
    exercises: (db.query(
      'SELECT name, sets, reps, rest_sec AS restSec, template_id AS hevyTemplateId FROM routine_exercises WHERE routine_id = ? ORDER BY pos',
      r.id
    ) as any[]).map((e) => ({ ...e, hevyTemplateId: e.hevyTemplateId || templates[e.name] || null })),
  }));
  const actor = hark.run.actor();
  let active = null;
  if (actor.kind !== 'anonymous' && actor.id) {
    const a = db.get('SELECT data FROM active_workout WHERE actor = ?', actor.id) as any;
    if (a) active = safeJson(a.data, null);
  }
  const burned = db.query('SELECT id, day, time, label, kcal FROM burned ORDER BY day, time') as any[];
  const setting = (k: string, d: string) => { const r = db.get('SELECT v FROM settings WHERE k = ?', k) as any; return r ? r.v : d; };
  const health = (db.query(
    `SELECT day, active_kcal AS activeKcal, resting_kcal AS restingKcal, steps, workouts, body_weight_kg AS bodyWeightKg, updated_at AS updatedAt
     FROM health_days ORDER BY day`
  ) as any[]).map((h) => ({ ...h, workouts: safeJson(h.workouts, []) }));
  return {
    meals, workouts, routines, templates, active, burned, health,
    bodyWeightKg: Number(setting('body_weight_kg', '80.7')) || 80.7,
    includeResting: setting('include_resting', '0') === '1',
    hevyPending: pending,
    profile: readProfile(setting('profile', '')),
    settings: { ...readSettings(db), askHarkHintSeen: Math.max(0, Math.min(99, Number(setting('ask_hint_seen', '0')) || 0)) },
    askFood: safeJson(setting('ask_food_pending', ''), null),
    askHark: safeJson(setting('ask_assist_pending', ''), null),
    owner: actor.kind === 'owner',
    anonymous: actor.kind === 'anonymous',
  };
};

function safeJson(s: string, fallback: any) {
  try { return JSON.parse(s); } catch { return fallback; }
}

// Pacific standard time, written with the -08:00 offset Hevy's API takes
function pst(ms: number): string {
  const d = new Date(ms - 8 * 3600000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}-08:00`;
}

function hevyPayload(r: any, exercises: any[]) {
  let start = r.startedAt;
  if (!start) {
    const t = r.startTime || '12:00';
    start = Date.parse(`${r.day}T${t}:00-08:00`);
  }
  const end = r.endedAt || start + (r.durationMin || 1) * 60000;
  return {
    title: r.title,
    start_time: pst(start),
    end_time: pst(end),
    exercises: exercises.map((e: any) => ({
      title: e.name,
      exercise_template_id: e.hevyTemplateId || null,
      sets: (e.sets || []).map((s: any) => {
        const o: any = { type: s.warmup ? 'warmup' : 'normal', weight_lb: s.weightLb, reps: s.reps };
        if (typeof s.rpe === 'number') o.rpe = s.rpe;
        return o;
      }),
    })),
  };
}

function templateFor(db: SqlDatabase, name: string, given: unknown): string | null {
  if (typeof given === 'string' && /^[A-Za-z0-9-]{1,64}$/.test(given)) return given;
  const t = db.get('SELECT template_id FROM exercise_templates WHERE name = ?', name) as any;
  return t ? t.template_id : null;
}

function actorId(hark: any): string {
  const a = hark.run.actor();
  if (a.kind === 'anonymous' || !a.id) hark.run.refuse('Sign in to Hark to log meals and workouts.');
  return a.id;
}

const saveRoutine: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const rid = id(hark, input?.id);
  const name = text(hark, input?.name, 'routine name');
  const list = Array.isArray(input?.exercises) ? input.exercises : [];
  if (!list.length) hark.run.refuse('Add at least one exercise.');
  if (list.length > 40) hark.run.refuse('Keep a routine to 40 exercises.');
  const rows = list.map((e: any) => {
    const n = text(hark, e?.name, 'exercise name');
    const sets = Math.round(num(hark, e?.sets, 'Sets', 1, 20));
    const reps = typeof e?.reps === 'string' || typeof e?.reps === 'number' ? String(e.reps).trim().slice(0, 12) : '';
    if (!reps) hark.run.refuse(`Add target reps for ${n}.`);
    const rest = e?.restSec === null || e?.restSec === undefined || e?.restSec === '' ? null : Math.round(num(hark, e.restSec, 'Rest (seconds)', 0, 900));
    return { n, sets, reps, rest, t: templateFor(db, n, e?.hevyTemplateId) };
  });
  const cur = db.get('SELECT pos FROM routines WHERE id = ?', rid) as any;
  const pos = cur ? cur.pos : ((db.get('SELECT COALESCE(MAX(pos), 0) + 1 AS p FROM routines') as any).p);
  db.run('INSERT INTO routines (id, name, pos) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name', rid, name, pos);
  db.run('DELETE FROM routine_exercises WHERE routine_id = ?', rid);
  rows.forEach((r: any, i: number) => {
    db.run('INSERT INTO routine_exercises (routine_id, pos, name, sets, reps, rest_sec, template_id) VALUES (?, ?, ?, ?, ?, ?, ?)', rid, i + 1, r.n, r.sets, r.reps, r.rest, r.t);
  });
};

const deleteRoutine: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const rid = id(hark, input?.id);
  db.run('DELETE FROM routine_exercises WHERE routine_id = ?', rid);
  db.run('DELETE FROM routines WHERE id = ?', rid);
};

const saveActive: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  const who = actorId(hark);
  const data = input?.data;
  if (!data || typeof data !== 'object') hark.run.refuse('Nothing to save.');
  const s = JSON.stringify(data);
  if (s.length > 200000) hark.run.refuse('This workout is too large to save.');
  db.run(
    'INSERT INTO active_workout (actor, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(actor) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
    who, s, new Date().toISOString()
  );
};

const discardActive: PanelAction = (db: SqlDatabase, _input: any, hark: any) => {
  db.run('DELETE FROM active_workout WHERE actor = ?', actorId(hark));
};

const finishWorkout: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  const who = actorId(hark);
  const wid = id(hark, input?.id);
  const d = day(hark, input?.day);
  const title = text(hark, input?.title, 'workout title');
  const startTime = clock(hark, input?.startTime, '12:00');
  const startedAt = Math.round(num(hark, input?.startedAt, 'Start', 0, 1e14));
  const endedAt = Math.round(num(hark, input?.endedAt, 'End', 0, 1e14));
  if (endedAt < startedAt) hark.run.refuse('The workout ends before it starts.');
  const list = Array.isArray(input?.exercises) ? input.exercises : [];
  let volume = 0;
  const exercises = list.map((e: any) => {
    const n = text(hark, e?.name, 'exercise name');
    const sets = (Array.isArray(e?.sets) ? e.sets : []).map((s: any) => {
      const w = num(hark, s?.weightLb ?? 0, 'Weight (lb)', 0, 2000);
      const r = Math.round(num(hark, s?.reps, 'Reps', 0, 1000));
      volume += w * r;
      const o: any = { weightLb: w, reps: r };
      if (s?.warmup === true) o.warmup = true;
      if (s?.rpe !== undefined && s?.rpe !== null && s?.rpe !== '') {
        const rpe = Number(s.rpe);
        if (Number.isFinite(rpe) && rpe >= 1 && rpe <= 10) o.rpe = Math.round(rpe * 2) / 2;
      }
      return o;
    });
    return { name: n, hevyTemplateId: templateFor(db, n, e?.hevyTemplateId), sets };
  }).filter((e: any) => e.sets.length);
  if (!exercises.length) hark.run.refuse('Complete at least one set before finishing.');
  const durationMin = Math.max(1, Math.min(600, Math.round((endedAt - startedAt) / 60000)));
  db.run(
    `INSERT INTO workouts (id, day, title, duration_min, volume_lb, url) VALUES (?, ?, ?, ?, ?, NULL)
     ON CONFLICT(id) DO UPDATE SET day = excluded.day, title = excluded.title, duration_min = excluded.duration_min, volume_lb = excluded.volume_lb`,
    wid, d, title, durationMin, Math.round(volume)
  );
  db.run(
    `INSERT INTO workout_detail (id, start_time, started_at, ended_at, exercises) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET start_time = excluded.start_time, started_at = excluded.started_at, ended_at = excluded.ended_at, exercises = excluded.exercises`,
    wid, startTime, startedAt, endedAt, JSON.stringify(exercises)
  );
  db.run('DELETE FROM active_workout WHERE actor = ?', who);
};

const markHevySent: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const wid = id(hark, input?.id);
  if (!db.get('SELECT id FROM workout_detail WHERE id = ?', wid)) return; // not logged here, or already deleted
  db.run('UPDATE workout_detail SET hevy_sent = 1, hevy_requested_at = ? WHERE id = ?', String(Date.now()).padStart(15, '0'), wid);
};

const addMeal: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const mealId = id(hark, input?.id);
  const d = day(hark, input?.day);
  const name = text(hark, input?.name, 'meal name');
  const slot = SLOTS.includes(input?.slot) ? input.slot : hark.run.refuse('Pick Breakfast, Lunch, Dinner or Snack.');
  const kcal = Math.round(num(hark, input?.kcal, 'Calories', 0, 5000));
  const p = num(hark, input?.proteinGrams ?? 0, 'Protein', 0, 500);
  const c = num(hark, input?.carbsGrams ?? 0, 'Carbs', 0, 1000);
  const f = num(hark, input?.fatGrams ?? 0, 'Fat', 0, 500);
  const at = typeof input?.loggedAt === 'string' && input.loggedAt.length <= 40 ? input.loggedAt : new Date().toISOString();
  const t = clock(hark, input?.time, SLOT_TIME[slot] || '12:00');
  const useShort = input?.useShort === false ? 0 : 1;
  db.run(
    `INSERT INTO meals (id, day, name, slot, kcal, protein_g, carbs_g, fat_g, logged_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET day = excluded.day, name = excluded.name, slot = excluded.slot, kcal = excluded.kcal,
       protein_g = excluded.protein_g, carbs_g = excluded.carbs_g, fat_g = excluded.fat_g`,
    mealId, d, name, slot, kcal, p, c, f, at
  );
  db.run(
    `INSERT INTO meal_meta (id, time, short_name, use_short) VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET time = excluded.time, short_name = excluded.short_name, use_short = excluded.use_short`,
    mealId, t, makeShort(name), useShort
  );
  // Auto level, unless he already set one by hand
  db.run(
    `INSERT INTO meal_health (id, level, manual) VALUES (?, ?, 0)
     ON CONFLICT(id) DO UPDATE SET level = CASE WHEN meal_health.manual = 1 THEN meal_health.level ELSE excluded.level END`,
    mealId, autoHealth(name, kcal, p, c, f)
  );
};

const setMealHealth: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const mealId = id(hark, input?.id);
  const level = LEVELS.includes(input?.level) ? input.level : hark.run.refuse('Pick healthy, okay, unhealthy or neutral.');
  if (!db.get('SELECT id FROM meals WHERE id = ?', mealId)) return;
  db.run(
    'INSERT INTO meal_health (id, level, manual) VALUES (?, ?, 1) ON CONFLICT(id) DO UPDATE SET level = excluded.level, manual = 1',
    mealId, level
  );
};

const addBurned: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const bid = id(hark, input?.id);
  const d = day(hark, input?.day);
  const t = clock(hark, input?.time, '12:00');
  const label = text(hark, input?.label || 'Activity', 'label', 40);
  const kcal = Math.round(num(hark, input?.kcal, 'Burned kcal', 1, 5000));
  db.run(
    `INSERT INTO burned (id, day, time, label, kcal) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET day = excluded.day, time = excluded.time, label = excluded.label, kcal = excluded.kcal`,
    bid, d, t, label, kcal
  );
};

const deleteBurned: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  db.run('DELETE FROM burned WHERE id = ?', id(hark, input?.id));
};

function putSetting(db: SqlDatabase, k: string, v: string) {
  db.run('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, v);
}

const setBodyWeight: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  putSetting(db, 'body_weight_kg', String(num(hark, input?.kg, 'Body weight (kg)', 30, 300)));
};

const GOALS = ['Maintain', 'Cut', 'Bulk'];
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function readProfile(s: string) {
  const p = s ? safeJson(s, {}) : {};
  return {
    name: typeof p.name === 'string' && p.name ? p.name : 'Sai',
    bio: typeof p.bio === 'string' ? p.bio : '',
    photoDataUrl: typeof p.photoDataUrl === 'string' && PHOTO.test(p.photoDataUrl) ? p.photoDataUrl : null,
    heightCm: typeof p.heightCm === 'number' ? p.heightCm : null,
    goal: GOALS.includes(p.goal) ? p.goal : null,
  };
}

// Owner only: display name, bio, photo, height and goal. Body weight stays on set_body_weight.
const saveProfile: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  if (hark.run.actor().kind !== 'owner') hark.run.refuse('Only the page owner can edit the profile.');
  const name = text(hark, input?.name, 'display name', 40);
  const bio = typeof input?.bio === 'string' ? input.bio.trim() : '';
  if (bio.length > 80) hark.run.refuse('Keep the bio under 80 characters.');
  let photo: string | null = null;
  if (input?.photoDataUrl !== null && input?.photoDataUrl !== undefined && input?.photoDataUrl !== '') {
    photo = typeof input.photoDataUrl === 'string' ? input.photoDataUrl : '';
    if (!PHOTO.test(photo as string)) hark.run.refuse('That photo could not be read. Try another one.');
    if ((photo as string).length > 300000) hark.run.refuse('That photo is too large. Try another one.');
  }
  const h = input?.heightCm;
  const heightCm = h === null || h === undefined || h === '' ? null : num(hark, h, 'Height (cm)', 100, 250);
  const goal = GOALS.includes(input?.goal) ? input.goal : hark.run.refuse('Pick Maintain, Cut or Bulk.');
  putSetting(db, 'profile', JSON.stringify({ name, bio, photoDataUrl: photo, heightCm, goal }));
};

// ---------- Settings: one JSON object of groups, merged key by key ----------
const SDEF: Record<string, Record<string, any>> = {
  units: { weight: 'lb', distance: 'mi', body: 'in', energy: 'kcal' },
  workouts: { restSec: 0, restAlert: true, keepAwake: false, showPrevious: true, showRpe: false, warmups: false, hevyAsk: 'always' },
  nutrition: { kcalTarget: null, proteinTarget: null, carbsTarget: null, fatTarget: null, met: 5, healthColors: true, autoShorten: true, shortenAt: 18 },
  goals: { liftStart: '2027-01-04', liftEnd: '2027-02-03', liftDays: [1, 2, 3, 4, 5], logStart: '2027-01-04', maintStart: '2027-01-04', maintEnd: '2027-01-17', cutStart: '2027-01-18' },
  appearance: { theme: 'system', reduceMotion: false, emojis: true, weekStart: 'mon', profileRange: 'month', confetti: true },
};
const NO = Symbol('invalid');
const isBool = (v: any) => (typeof v === 'boolean' ? v : NO);
const oneOf = (...xs: any[]) => (v: any) => (xs.includes(v) ? v : NO);
const numIn = (a: number, b: number, nullable: boolean, whole = false) => (v: any) => {
  if (nullable && (v === null || v === '')) return null;
  const n = typeof v === 'number' ? v : NaN;
  if (!Number.isFinite(n) || n < a || n > b) return NO;
  return whole ? Math.round(n) : Math.round(n * 10) / 10;
};
const dayV = (v: any) => (typeof v === 'string' && DAY.test(v) ? v : NO);
const daysV = (v: any) =>
  Array.isArray(v) && v.length >= 1 && v.length <= 7 && v.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    ? Array.from(new Set(v as number[])).sort() : NO;
const RULES: Record<string, Record<string, (v: any) => any>> = {
  units: { weight: oneOf('kg', 'lb'), distance: oneOf('km', 'mi'), body: oneOf('cm', 'in'), energy: oneOf('kcal', 'kJ') },
  workouts: {
    restSec: oneOf(0, 30, 45, 60, 90, 120, 150, 180, 240, 300), restAlert: isBool, keepAwake: isBool,
    showPrevious: isBool, showRpe: isBool, warmups: isBool, hevyAsk: oneOf('always', 'never'),
  },
  nutrition: {
    kcalTarget: numIn(500, 10000, true, true), proteinTarget: numIn(0, 1000, true, true), carbsTarget: numIn(0, 1500, true, true),
    fatTarget: numIn(0, 1000, true, true), met: numIn(1, 15, false), healthColors: isBool, autoShorten: isBool, shortenAt: numIn(8, 60, false, true),
  },
  goals: { liftStart: dayV, liftEnd: dayV, liftDays: daysV, logStart: dayV, maintStart: dayV, maintEnd: dayV, cutStart: dayV },
  appearance: { theme: oneOf('system', 'light', 'dark'), reduceMotion: isBool, emojis: isBool, weekStart: oneOf('mon', 'sun'), profileRange: oneOf('week', 'month', 'year'), confetti: isBool },
};

function readSettings(db: SqlDatabase) {
  const r = db.get('SELECT v FROM settings WHERE k = ?', 'app_settings') as any;
  const saved = r ? safeJson(r.v, {}) : {};
  const out: Record<string, any> = {};
  Object.keys(SDEF).forEach((g) => {
    out[g] = { ...SDEF[g] };
    const sv = saved && typeof saved[g] === 'object' && saved[g] ? saved[g] : {};
    Object.keys(SDEF[g]).forEach((k) => {
      if (k in sv) { const v = RULES[g][k](sv[k]); if (v !== NO) out[g][k] = v; }
    });
  });
  return out;
}

// Owner only: merges the groups and keys given; body weight and resting kcal keep their own keys
const saveSettings: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  if (hark.run.actor().kind !== 'owner') hark.run.refuse('Only the page owner can change settings.');
  if (!input || typeof input !== 'object') hark.run.refuse('Nothing to save.');
  const cur = readSettings(db);
  Object.keys(input).forEach((g) => {
    if (g === 'bodyWeightKg' || g === 'includeResting' || g === 'askHarkHintSeen') return;
    if (!RULES[g] || typeof input[g] !== 'object' || !input[g]) hark.run.refuse(`Unknown setting group: ${String(g).slice(0, 30)}.`);
    Object.keys(input[g]).forEach((k) => {
      if (!RULES[g][k]) hark.run.refuse(`Unknown setting: ${String(k).slice(0, 30)}.`);
      const v = RULES[g][k](input[g][k]);
      if (v === NO) hark.run.refuse(`That value for ${k} isn't allowed.`);
      cur[g][k] = v;
    });
  });
  const gl = cur.goals;
  if (gl.liftEnd < gl.liftStart) hark.run.refuse('The lifting goal must end on or after its start.');
  if (gl.maintEnd < gl.maintStart) hark.run.refuse('Maintenance must end on or after it starts.');
  if (gl.cutStart <= gl.maintStart) hark.run.refuse('The cut should start after maintenance starts.');
  if (input.bodyWeightKg !== undefined) putSetting(db, 'body_weight_kg', String(num(hark, input.bodyWeightKg, 'Body weight (kg)', 30, 300)));
  if (input.includeResting !== undefined) {
    if (typeof input.includeResting !== 'boolean') hark.run.refuse('Include resting kcal is on or off.');
    putSetting(db, 'include_resting', input.includeResting ? '1' : '0');
  }
  if (input.askHarkHintSeen !== undefined) {
    const n = Number(input.askHarkHintSeen);
    if (!Number.isInteger(n) || n < 0 || n > 99) hark.run.refuse('The hint count is a whole number from 0 to 99.');
    putSetting(db, 'ask_hint_seen', String(n));
  }
  putSetting(db, 'app_settings', JSON.stringify(cur));
};

// The food he last asked Hark about, so the ask-hark-food prompt can read what he typed
const askFood: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const q = text(hark, input?.text, 'food to ask about', 200);
  const slots = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
  const slot = slots.indexOf(input?.slot) >= 0 ? input.slot : 'Snack';
  const picked = input?.picked === true;
  const prompt = `Estimate the calories and macros (protein, carbs, fat) for: ${q}. Give a short breakdown and your best single kcal number, then ask if I want it added to my Lift Log meals as ${slot} today.` + (picked ? ` Meal type picked: ${slot}.` : '');
  putSetting(db, 'ask_food_pending', JSON.stringify({ text: q, slot, picked, day: day(hark, input?.day), prompt, askedAt: new Date().toISOString() }));
};

// What he last typed into the app-wide Ask Hark sheet, with the tab he was on, so the ask-hark prompt can read it.
// It also keeps askFood current, so Estimate a food works on the same text.
const askHark: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const q = text(hark, input?.text, 'question for Hark', 200);
  const tabs = ['Today', 'Meals', 'Workouts', 'Profile'];
  const tab = tabs.indexOf(input?.tab) >= 0 ? input.tab : 'Today';
  const d = day(hark, input?.day);
  putSetting(db, 'ask_assist_pending', JSON.stringify({ text: q, tab, day: d, askedAt: new Date().toISOString() }));
  const slots = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
  const slot = slots.indexOf(input?.slot) >= 0 ? input.slot : 'Snack';
  const picked = input?.picked === true;
  const prompt = `Estimate the calories and macros (protein, carbs, fat) for: ${q}. Give a short breakdown and your best single kcal number, then ask if I want it added to my Lift Log meals as ${slot} today.` + (picked ? ` Meal type picked: ${slot}.` : '');
  putSetting(db, 'ask_food_pending', JSON.stringify({ text: q, slot, picked, day: d, prompt, askedAt: new Date().toISOString() }));
};

function ownerOnly(hark: any, what: string) {
  if (hark.run.actor().kind !== 'owner') hark.run.refuse(`Only the page owner can ${what}.`);
}

const resetDayMeals: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  ownerOnly(hark, "reset a day's meals");
  const d = day(hark, input?.day);
  const ids = (db.query('SELECT id FROM meals WHERE day = ?', d) as any[]).map((r) => r.id);
  ids.forEach((mid) => {
    db.run('DELETE FROM meal_meta WHERE id = ?', mid);
    db.run('DELETE FROM meal_health WHERE id = ?', mid);
  });
  db.run('DELETE FROM meals WHERE day = ?', d);
};

const deleteAllData: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  ownerOnly(hark, 'delete the app data');
  if (input?.confirm !== 'DELETE') hark.run.refuse('Confirm twice to delete everything.');
  ['meals', 'meal_meta', 'meal_health', 'workouts', 'workout_detail', 'routine_exercises', 'routines', 'burned', 'health_days', 'active_workout'].forEach((t) => db.run(`DELETE FROM ${t}`));
  db.run("DELETE FROM settings WHERE k NOT IN ('body_weight_kg', 'include_resting')");
  putSetting(db, 'body_weight_kg', '80.7');
  putSetting(db, 'include_resting', '1');
};

const setIncludeResting: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  putSetting(db, 'include_resting', input?.on === true ? '1' : '0');
};

// Apple Health totals for one day, upserted by day. Its workouts are kept for reference only.
const setHealthDay: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  const d = day(hark, input?.day);
  const active = Math.round(num(hark, input?.activeKcal ?? 0, 'Active kcal', 0, 20000));
  const resting = Math.round(num(hark, input?.restingKcal ?? 0, 'Resting kcal', 0, 10000));
  const steps = Math.round(num(hark, input?.steps ?? 0, 'Steps', 0, 200000));
  const list = (Array.isArray(input?.workouts) ? input.workouts : []).slice(0, 30).map((w: any) => ({
    start: clock(hark, w?.start, '12:00'),
    minutes: Math.round(num(hark, w?.minutes ?? 0, 'Minutes', 0, 1440)),
    activeKcal: Math.round(num(hark, w?.activeKcal ?? 0, 'Workout kcal', 0, 10000)),
    activity: typeof w?.activity === 'string' ? w.activity.trim().slice(0, 40) : '',
  }));
  const kg = input?.bodyWeightKg === undefined || input?.bodyWeightKg === null || input?.bodyWeightKg === ''
    ? null : num(hark, input.bodyWeightKg, 'Body weight (kg)', 30, 300);
  db.run(
    `INSERT INTO health_days (day, active_kcal, resting_kcal, steps, workouts, body_weight_kg, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(day) DO UPDATE SET active_kcal = excluded.active_kcal, resting_kcal = excluded.resting_kcal, steps = excluded.steps,
       workouts = excluded.workouts, body_weight_kg = COALESCE(excluded.body_weight_kg, health_days.body_weight_kg), updated_at = excluded.updated_at`,
    d, active, resting, steps, JSON.stringify(list), kg, new Date().toISOString()
  );
  if (kg !== null) {
    const latest = db.get('SELECT day FROM health_days WHERE body_weight_kg IS NOT NULL ORDER BY day DESC LIMIT 1') as any;
    if (latest && latest.day === d) putSetting(db, 'body_weight_kg', String(kg));
  }
};

const updateMeal: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const mealId = id(hark, input?.id);
  const meal = db.get('SELECT name, slot FROM meals WHERE id = ?', mealId) as any;
  if (!meal) return; // already deleted: nothing to update
  const cur = db.get('SELECT time, use_short FROM meal_meta WHERE id = ?', mealId) as any;
  const t = clock(hark, input?.time, cur?.time || SLOT_TIME[meal.slot] || '12:00');
  const u = typeof input?.useShort === 'boolean' ? (input.useShort ? 1 : 0) : cur ? cur.use_short : 1;
  db.run(
    `INSERT INTO meal_meta (id, time, short_name, use_short) VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET time = excluded.time, short_name = excluded.short_name, use_short = excluded.use_short`,
    mealId, t, makeShort(meal.name), u
  );
};

const deleteMeal: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const mealId = id(hark, input?.id);
  db.run('DELETE FROM meals WHERE id = ?', mealId);
  db.run('DELETE FROM meal_meta WHERE id = ?', mealId);
  db.run('DELETE FROM meal_health WHERE id = ?', mealId);
};

const addWorkout: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const wid = id(hark, input?.id);
  const d = day(hark, input?.day);
  const title = text(hark, input?.title, 'workout title');
  const dur = Math.round(num(hark, input?.durationMin, 'Duration (min)', 1, 600));
  const vol = Math.round(num(hark, input?.volumeLb ?? 0, 'Volume (lb)', 0, 500000));
  let url: string | null = typeof input?.url === 'string' ? input.url.trim() : '';
  if (!url) url = null;
  else if (!/^https:\/\/\S{1,300}$/.test(url)) hark.run.refuse('The link should start with https://');
  db.run(
    `INSERT INTO workouts (id, day, title, duration_min, volume_lb, url) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET day = excluded.day, title = excluded.title, duration_min = excluded.duration_min,
       volume_lb = excluded.volume_lb, url = excluded.url`,
    wid, d, title, dur, vol, url
  );
};

const deleteWorkout: PanelAction = (db: SqlDatabase, input: any, hark: any) => {
  guard(hark);
  const wid = id(hark, input?.id);
  db.run('DELETE FROM workouts WHERE id = ?', wid);
  db.run('DELETE FROM workout_detail WHERE id = ?', wid);
};

export const actions = {
  save_routine: saveRoutine,
  delete_routine: deleteRoutine,
  save_active: saveActive,
  discard_active: discardActive,
  finish_workout: finishWorkout,
  mark_hevy_sent: markHevySent,
  add_meal: addMeal,
  update_meal: updateMeal,
  delete_meal: deleteMeal,
  set_meal_health: setMealHealth,
  add_burned: addBurned,
  delete_burned: deleteBurned,
  set_body_weight: setBodyWeight,
  set_include_resting: setIncludeResting,
  save_profile: saveProfile,
  set_health_day: setHealthDay,
  add_workout: addWorkout,
  delete_workout: deleteWorkout,
  save_settings: saveSettings,
  ask_food: askFood,
  ask_hark: askHark,
  reset_day_meals: resetDayMeals,
  delete_all_data: deleteAllData,
};
