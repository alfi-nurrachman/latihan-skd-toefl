import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import { AppState, loadState, saveState } from '../lib/storage';
import { Attempt, TryoutSession, finishSession, isExpired, settleExpired } from '../lib/tryout/session';

interface AppContextValue {
  state: AppState;
  persistent: boolean;
  update(fn: (s: AppState) => AppState): void;
  startSession(s: TryoutSession): void;
  finishActive(now?: number): Attempt | null;
  cancelActive(): void;
  logPractice(qid: string, answer: string, correct: boolean): void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const initial = useRef<{ state: AppState; persistent: boolean } | null>(null);
  if (!initial.current) initial.current = loadState();

  // The ref is the synchronous source of truth so that repeated calls
  // (StrictMode, interval + manual finish) can never double-finish a session.
  const stateRef = useRef<AppState>(initial.current.state);
  const persistentRef = useRef<boolean>(initial.current.persistent);
  const [state, setState] = useState<AppState>(stateRef.current);
  const [persistent, setPersistent] = useState<boolean>(persistentRef.current);

  const commit = useCallback((next: AppState) => {
    stateRef.current = next;
    setState(next);
    if (!saveState(next) && persistentRef.current) {
      persistentRef.current = false;
      setPersistent(false);
    }
  }, []);

  const update = useCallback((fn: (s: AppState) => AppState) => commit(fn(stateRef.current)), [commit]);

  const startSession = useCallback(
    (s: TryoutSession) => commit({ ...stateRef.current, activeSession: s }),
    [commit],
  );

  const finishActive = useCallback(
    (now: number = Date.now()): Attempt | null => {
      const active = stateRef.current.activeSession;
      if (!active) return null;
      const attempt = finishSession(active, now);
      commit({
        ...stateRef.current,
        activeSession: null,
        attempts: [...stateRef.current.attempts, attempt],
      });
      return attempt;
    },
    [commit],
  );

  const cancelActive = useCallback(() => {
    if (!stateRef.current.activeSession) return;
    commit({ ...stateRef.current, activeSession: null });
  }, [commit]);

  const logPractice = useCallback(
    (qid: string, answer: string, correct: boolean) =>
      update((s) => ({
        ...s,
        practice: {
          ...s.practice,
          [qid]: [...(s.practice[qid] ?? []), { answer, correct, at: Date.now() }],
        },
      })),
    [update],
  );

  const hasActive = state.activeSession !== null;
  useEffect(() => {
    const check = () => {
      let active = stateRef.current.activeSession;
      if (!active) return;
      const now = Date.now();
      const settled = settleExpired(active, now);
      if (settled !== active) {
        commit({ ...stateRef.current, activeSession: settled });
        active = settled;
      }
      if (isExpired(active, now)) finishActive(now);
    };
    check();
    if (!hasActive) return;
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, [hasActive, finishActive, commit]);

  const value = useMemo(
    () => ({ state, persistent, update, startSession, finishActive, cancelActive, logPractice }),
    [state, persistent, update, startSession, finishActive, cancelActive, logPractice],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
