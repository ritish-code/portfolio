import { useMemo, useReducer } from 'react';
import type { AppId } from './apps';

export interface Win {
  id: AppId;
  z: number;
  min: boolean;
  /** Order of opening, used to cascade new windows. */
  slot: number;
}

interface State {
  wins: Win[];
  top: number;
  opened: number;
}

type Action =
  | { type: 'open'; id: AppId }
  | { type: 'close'; id: AppId }
  | { type: 'focus'; id: AppId }
  | { type: 'minimise'; id: AppId }
  | { type: 'closeAll' };

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'open': {
      const top = s.top + 1;
      const existing = s.wins.find((w) => w.id === a.id);
      if (existing) {
        return { ...s, top, wins: s.wins.map((w) => (w.id === a.id ? { ...w, z: top, min: false } : w)) };
      }
      return { top, opened: s.opened + 1, wins: [...s.wins, { id: a.id, z: top, min: false, slot: s.opened }] };
    }
    case 'close':
      return { ...s, wins: s.wins.filter((w) => w.id !== a.id) };
    case 'focus': {
      const w = s.wins.find((x) => x.id === a.id);
      if (!w || w.z === s.top) return s;
      const top = s.top + 1;
      return { ...s, top, wins: s.wins.map((x) => (x.id === a.id ? { ...x, z: top } : x)) };
    }
    case 'closeAll':
      return s.wins.length ? { ...s, wins: [] } : s;
    case 'minimise':
      return { ...s, wins: s.wins.map((w) => (w.id === a.id ? { ...w, min: true } : w)) };
  }
}

/** Demo windows opened from a journey stop: many draggable windows on desktop, the top one as a sheet on mobile. */
export function useWindows() {
  const [state, dispatch] = useReducer(reducer, { wins: [], top: 0, opened: 0 });
  // dispatch is stable, so these are too (safe in effect deps).
  const actions = useMemo(() => ({
    open: (id: AppId) => dispatch({ type: 'open', id }),
    close: (id: AppId) => dispatch({ type: 'close', id }),
    focus: (id: AppId) => dispatch({ type: 'focus', id }),
    minimise: (id: AppId) => dispatch({ type: 'minimise', id }),
    closeAll: () => dispatch({ type: 'closeAll' }),
  }), []);
  const visible = state.wins.filter((w) => !w.min);
  const focused = visible.length ? visible.reduce((a, b) => (a.z > b.z ? a : b)).id : null;
  return { wins: state.wins, focused, ...actions };
}

export type WindowsApi = ReturnType<typeof useWindows>;
