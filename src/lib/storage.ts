import { Attempt, TryoutSession } from './tryout/session';

export interface Settings {
  voiceMan?: string;
  voiceWoman?: string;
  voiceNarrator?: string;
  rate: number;
  theme: 'system' | 'light' | 'dark';
}

export interface PracticeLog {
  [qid: string]: { answer: string; correct: boolean; at: number }[];
}

export interface AppState {
  version: 1;
  attempts: Attempt[];
  activeSession: TryoutSession | null;
  practice: PracticeLog;
  settings: Settings;
}

export const STORAGE_KEY = 'latihan-skd-toefl:v1';

export const DEFAULT_SETTINGS: Settings = {
  rate: 1,
  theme: 'system',
};

export const DEFAULT_STATE: AppState = {
  version: 1,
  attempts: [],
  activeSession: null,
  practice: {},
  settings: DEFAULT_SETTINGS,
};

function freshDefaultState(): AppState {
  return {
    version: 1,
    attempts: [],
    activeSession: null,
    practice: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

// Builds a fresh AppState from parsed JSON; never returns shared default references.
function normalizeState(raw: Record<string, any>): AppState {
  const base = freshDefaultState();
  return {
    version: 1,
    attempts: Array.isArray(raw.attempts) ? raw.attempts : base.attempts,
    activeSession: raw.activeSession ?? null,
    practice: raw.practice && typeof raw.practice === 'object' ? raw.practice : base.practice,
    settings: { ...base.settings, ...(raw.settings || {}) },
  };
}

export function loadState(): { state: AppState; persistent: boolean } {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { state: freshDefaultState(), persistent: false };
  }

  if (!raw) {
    return { state: freshDefaultState(), persistent: true };
  }

  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || data.version !== 1) {
      return { state: freshDefaultState(), persistent: true };
    }

    const state = normalizeState(data);

    return { state, persistent: true };
  } catch {
    return { state: freshDefaultState(), persistent: true };
  }
}

export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportState(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function importState(json: string): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const data = JSON.parse(json);
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Format JSON tidak valid' };
    }

    if (data.version !== 1) {
      return { ok: false, error: `Versi tidak didukung: ${data.version}` };
    }

    const state = normalizeState(data);

    return { ok: true, state };
  } catch {
    return { ok: false, error: 'Gagal mengurai file JSON: format tidak valid' };
  }
}
