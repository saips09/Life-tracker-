import { createContext, useContext } from 'react';
import { FoodTemplate } from '../data/foods';
import { Meal, Routine, WorkoutExercise } from '../lib/types';

export interface SessionDraft {
  routine: Pick<Routine, 'id' | 'name'>;
  startedAt: number;
  exercises: WorkoutExercise[];
}

/** App-level actions any screen can trigger: sheets and pushed screens live at the root. */
export interface UI {
  addFood: (opts?: { edit?: Meal; template?: FoodTemplate; day?: string }) => void;
  pickRoutine: () => void;
  startSession: (draft: SessionDraft) => void;
  openWorkout: (id: string) => void;
  loadDemo: () => void;
  /** Opens Lift Log AI. */
  openAssistant: () => void;
}

export const UICtx = createContext<UI | null>(null);
export function useUI(): UI {
  const v = useContext(UICtx);
  if (!v) throw new Error('useUI outside UICtx');
  return v;
}
