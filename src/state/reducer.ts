import { AppData, Meal, Settings, Workout } from '../lib/types';

export type Action =
  | { type: 'load'; data: AppData }
  | { type: 'addMeal'; meal: Meal }
  | { type: 'updateMeal'; meal: Meal }
  | { type: 'deleteMeal'; id: string }
  | { type: 'addWorkout'; workout: Workout }
  | { type: 'deleteWorkout'; id: string }
  | { type: 'importWorkouts'; workouts: Workout[] }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'clearDemo' }
  | { type: 'reset'; data: AppData };

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'load':
    case 'reset':
      return action.data;
    case 'addMeal':
      return { ...state, meals: [...state.meals, action.meal] };
    case 'updateMeal':
      return { ...state, meals: state.meals.map((m) => (m.id === action.meal.id ? action.meal : m)) };
    case 'deleteMeal':
      return { ...state, meals: state.meals.filter((m) => m.id !== action.id) };
    case 'addWorkout':
      return { ...state, workouts: [action.workout, ...state.workouts] };
    case 'deleteWorkout':
      return { ...state, workouts: state.workouts.filter((w) => w.id !== action.id) };
    case 'importWorkouts': {
      const byId = new Map(state.workouts.map((w) => [w.id, w]));
      action.workouts.forEach((w) => byId.set(w.id, w));
      const workouts = [...byId.values()].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
      return { ...state, workouts };
    }
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'clearDemo':
      return {
        ...state,
        meals: state.meals.filter((m) => !m.id.startsWith('demo-')),
        workouts: state.workouts.filter((w) => w.source !== 'demo'),
      };
  }
}

