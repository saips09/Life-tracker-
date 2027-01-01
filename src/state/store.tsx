import { createContext, ReactNode, useContext, useEffect, useReducer, useRef } from 'react';
import { defaultSettings, emptyData } from '../data/seed';
import { loadData, saveData } from '../lib/storage';
import { AppData } from '../lib/types';
import { Action, reducer } from './reducer';

export { reducer } from './reducer';

interface Store {
  data: AppData;
  ready: boolean;
  dispatch: (a: Action) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, emptyData);
  const ready = useRef(false);
  const [, force] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    loadData()
      .then((saved) => saved && dispatch({ type: 'load', data: { ...saved, settings: { ...defaultSettings, ...saved.settings } } }))
      .finally(() => {
        ready.current = true;
        force();
      });
  }, []);

  useEffect(() => {
    if (ready.current) void saveData(data);
  }, [data]);

  return <Ctx.Provider value={{ data, ready: ready.current, dispatch }}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
