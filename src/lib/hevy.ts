import { localISO } from './dates';
import { LB_PER_KG } from './nutrition';
import { Workout } from './types';

/** Shape of the parts of Hevy's GET /v1/workouts response that Lift Log reads. */
interface HevySet {
  weight_kg: number | null;
  reps: number | null;
  type?: string;
}
interface HevyWorkout {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  exercises: { title: string; sets: HevySet[] }[];
}
interface HevyPage {
  page: number;
  page_count: number;
  workouts: HevyWorkout[];
}

const BASE = 'https://api.hevyapp.com/v1/workouts';

/** Map one Hevy workout to Lift Log's model (weights converted to lb, warm-ups kept). */
export function fromHevy(w: HevyWorkout): Workout {
  const exercises = w.exercises.map((e) => ({
    name: e.title,
    sets: e.sets
      .filter((s) => (s.reps ?? 0) > 0)
      .map((s) => ({ weightLb: Math.round((s.weight_kg ?? 0) * LB_PER_KG * 10) / 10, reps: s.reps ?? 0 })),
  }));
  const volumeLb = Math.round(exercises.reduce((v, e) => v + e.sets.reduce((s, x) => s + x.weightLb * x.reps, 0), 0));
  const start = new Date(w.start_time);
  const end = new Date(w.end_time);
  return {
    id: 'hevy-' + w.id,
    day: localISO(start),
    title: w.title.trim(),
    durationMin: Math.max(1, Math.round((end.getTime() - start.getTime()) / 60000)),
    volumeLb,
    exercises,
    source: 'hevy',
  };
}

/** Fetch the most recent workouts with the user's own Hevy API key (Hevy Pro → Settings → Developer). */
export async function fetchHevyWorkouts(apiKey: string, pages = 2, fetcher: typeof fetch = fetch): Promise<Workout[]> {
  const out: Workout[] = [];
  for (let page = 1; page <= pages; page++) {
    const res = await fetcher(`${BASE}?page=${page}&pageSize=10`, {
      headers: { 'api-key': apiKey, accept: 'application/json' },
    });
    if (res.status === 401 || res.status === 403) throw new Error('Hevy rejected that API key.');
    if (!res.ok) throw new Error(`Hevy answered ${res.status}.`);
    const body = (await res.json()) as HevyPage;
    out.push(...body.workouts.map(fromHevy));
    if (page >= body.page_count) break;
  }
  return out;
}
