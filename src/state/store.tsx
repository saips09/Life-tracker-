import { createContext, ReactNode, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { defaultSettings, emptyData } from '../data/seed';
import { loadData, saveData } from '../lib/storage';
import { AppData } from '../lib/types';
import { Action, reducer } from './reducer';

export { reducer } from './reducer';

interface Store {
  data: AppData;
  /** False until saved data has been read from the device. */
  ready: boolean;
  dispatch: (a: Action) => void;
}

const Ctx = createContext<Store | null>(null);
const DispatchCtx = createContext<((a: Action) => void) | null>(null);

/** Writes are coalesced: one JSON write 400 ms after the last change, and at once when the app goes to the background. */
const SAVE_DELAY = 400;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, emptyData);
  const [ready, setReady] = useState(false);
  const latest = useRef(data);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadData()
      .then((saved) => saved && dispatch({ type: 'load', data: { ...saved, settings: { ...defaultSettings, ...saved.settings } } }))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current) return;
    dirty.current = false;
    void saveData(latest.current).catch(() => (dirty.current = true));
  };

  useEffect(() => {
    latest.current = data;
    if (!ready) return;
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Skip the write that would echo the data we just loaded.
  useEffect(() => {
    if (ready) dirty.current = false;
  }, [ready]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && flush());
    return () => {
      sub.remove();
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(() => ({ data, ready, dispatch }), [data, ready]);
  return (
    <DispatchCtx.Provider value={dispatch}>
      <Ctx.Provider value={value}>{children}</Ctx.Provider>
    </DispatchCtx.Provider>
  );
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}

/** For components that only write: they do not re-render when data changes. */
export function useDispatch() {
  const d = useContext(DispatchCtx);
  if (!d) throw new Error('useDispatch outside StoreProvider');
  return d;
}

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
