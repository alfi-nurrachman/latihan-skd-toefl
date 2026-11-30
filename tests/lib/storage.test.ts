import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  AppState,
  loadState,
  saveState,
  exportState,
  importState,
  DEFAULT_STATE,
} from '../../src/lib/storage';

describe('Task 3: Storage Management (storage.ts)', () => {
  let fake: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void };

  beforeEach(() => {
    const data = new Map<string, string>();
    fake = {
      getItem: (k) => (data.has(k) ? data.get(k)! : null),
      setItem: (k, v) => {
        data.set(k, v);
      },
    };
    vi.stubGlobal('localStorage', fake);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('performs round-trip save and load cleanly', () => {
    const customState: AppState = {
      version: 1,
      attempts: [
        {
          id: 'attempt-1',
          exam: 'skd',
          kind: 'package',
          packageNo: 1,
          startedAt: 1000,
          finishedAt: 2000,
          questionIds: ['twk-1'],
          answers: { 'twk-1': 'A' },
          result: {
            twk: 5,
            tiu: 0,
            tkp: 0,
            total: 5,
            pass: { twk: false, tiu: false, tkp: false, all: false },
          },
        },
      ],
      activeSession: null,
      practice: {
        'twk-1': [{ answer: 'A', correct: true, at: 1000 }],
      },
      settings: {
        rate: 1.25,
        theme: 'dark',
      },
    };

    const saved = saveState(customState);
    expect(saved).toBe(true);

    const { state, persistent } = loadState();
    expect(persistent).toBe(true);
    expect(state).toEqual(customState);
  });

  it('returns default state and persistent:false when localStorage.getItem throws', () => {
    vi.spyOn(fake, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError: Access is denied');
    });

    const { state, persistent } = loadState();
    expect(persistent).toBe(false);
    expect(state).toEqual(DEFAULT_STATE);
  });

  it('returns false without throwing when localStorage.setItem throws', () => {
    vi.spyOn(fake, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() => saveState(DEFAULT_STATE)).not.toThrow();
    expect(saveState(DEFAULT_STATE)).toBe(false);
  });

  it('handles invalid JSON or unsupported versions during import', () => {
    const invalidJsonRes = importState('not json at all');
    expect(invalidJsonRes.ok).toBe(false);
    if (!invalidJsonRes.ok) {
      expect(invalidJsonRes.error).toBeDefined();
    }

    const version2Json = JSON.stringify({ version: 2, attempts: [] });
    const version2Res = importState(version2Json);
    expect(version2Res.ok).toBe(false);
    if (!version2Res.ok) {
      expect(version2Res.error).toMatch(/versi/i);
    }
  });

  it('does not alter stored data when import fails (Review Focus 4)', () => {
    const initial: AppState = {
      ...DEFAULT_STATE,
      settings: { rate: 1.5, theme: 'light' },
    };
    saveState(initial);

    // Attempting invalid imports
    importState('bad json');
    importState(JSON.stringify({ version: 99 }));

    // Storage in localStorage must remain identical to initial
    const { state } = loadState();
    expect(state.settings.rate).toBe(1.5);
    expect(state.settings.theme).toBe('light');
  });

  it('exports state to valid JSON that can be imported back', () => {
    const state: AppState = {
      ...DEFAULT_STATE,
      settings: { rate: 0.8, theme: 'dark' },
    };
    const json = exportState(state);
    const imported = importState(json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.state).toEqual(state);
    }
  });

  it('loads expired activeSession as-is without auto-resolving (Task 4 AppStore responsibility)', () => {
    const expiredSessionState: AppState = {
      ...DEFAULT_STATE,
      activeSession: {
        id: 'expired-session',
        exam: 'skd',
        kind: 'package',
        sections: [{ section: 'twk', questionIds: ['twk-1'], durationMs: null }],
        sharedTimerMs: 6_000_000,
        answers: {},
        flagged: [],
        startedAt: 1000,
        currentSection: 0,
        sectionStartedAt: 1000,
      },
    };

    saveState(expiredSessionState);
    const { state } = loadState();
    expect(state.activeSession?.id).toBe('expired-session');
  });

  it('returns fresh default objects so mutating one result does not affect the next load', () => {
    const first = loadState().state;
    first.attempts.push({} as never);
    first.settings.rate = 9;
    first.practice['x'] = [];

    const second = loadState().state;
    expect(second.attempts).toEqual([]);
    expect(second.settings.rate).toBe(1);
    expect(second.practice).toEqual({});
    expect(DEFAULT_STATE.settings.rate).toBe(1);
  });
});
