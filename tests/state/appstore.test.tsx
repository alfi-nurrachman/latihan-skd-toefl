import { describe, it, expect } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider, useApp } from '../../src/state/AppStore';
import Layout from '../../src/components/Layout';
import { STORAGE_KEY, DEFAULT_STATE } from '../../src/lib/storage';
import type { TryoutSession } from '../../src/lib/tryout/session';

const expired: TryoutSession = {
  id: 's1',
  exam: 'skd',
  kind: 'random',
  sections: [{ section: 'twk', questionIds: [], durationMs: null }],
  sharedTimerMs: 1000,
  answers: {},
  flagged: [],
  startedAt: Date.now() - 60_000,
  currentSection: 0,
  sectionStartedAt: Date.now() - 60_000,
};

let api!: ReturnType<typeof useApp>;
function Probe() {
  api = useApp();
  return null;
}

const mount = () =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>
        <Layout>
          <Probe />
        </Layout>
      </AppProvider>
    </MemoryRouter>,
  );

describe('AppStore', () => {
  it('auto-finishes an expired active session on mount into exactly one attempt', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...DEFAULT_STATE, activeSession: expired }));
    mount();
    expect(api.state.activeSession).toBeNull();
    expect(api.state.attempts).toHaveLength(1);
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.attempts).toHaveLength(1);
    expect(saved.activeSession).toBeNull();
  });

  it('finishActive called twice yields only one attempt', () => {
    mount();
    act(() => api.startSession({ ...expired, startedAt: Date.now(), sharedTimerMs: 6_000_000 }));
    expect(api.state.activeSession).not.toBeNull();
    let a: unknown, b: unknown;
    act(() => {
      a = api.finishActive();
      b = api.finishActive();
    });
    expect(a).not.toBeNull();
    expect(b).toBeNull();
    expect(api.state.attempts).toHaveLength(1);
  });

  it('cancelActive clears the active session without creating an attempt', () => {
    mount();
    act(() => api.startSession({ ...expired, startedAt: Date.now(), sharedTimerMs: 6_000_000 }));
    expect(api.state.activeSession).not.toBeNull();
    act(() => api.cancelActive());
    expect(api.state.activeSession).toBeNull();
    expect(api.state.attempts).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).activeSession).toBeNull();
  });

  it('settles a TOEFL section that expired offline instead of giving the next one a fresh timer', () => {
    const now = Date.now();
    const toefl: TryoutSession = {
      id: 't1', exam: 'toefl', kind: 'package', packageNo: 1,
      sections: [
        { section: 'listening', questionIds: [], durationMs: null },
        { section: 'structure', questionIds: [], durationMs: 1_500_000 },
        { section: 'reading', questionIds: [], durationMs: 3_300_000 },
      ],
      sharedTimerMs: null, answers: {}, flagged: [], startedAt: now - 9_000_000,
      currentSection: 1, sectionStartedAt: now - 1_600_000,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...DEFAULT_STATE, activeSession: toefl }));
    mount();
    expect(api.state.activeSession!.currentSection).toBe(2);
    expect(api.state.activeSession!.sectionStartedAt).toBe(now - 1_600_000 + 1_500_000);
    cleanup();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...DEFAULT_STATE, activeSession: { ...toefl, sectionStartedAt: now - 5_000_000 } }));
    mount();
    expect(api.state.activeSession).toBeNull();
    expect(api.state.attempts).toHaveLength(1);
  });

  it('nav offers both SKD and TOEFL tryout links', () => {
    mount();
    expect(screen.getAllByRole('link', { name: 'Tryout SKD' })[0]).toHaveAttribute('href', '/tryout/skd');
    expect(screen.getAllByRole('link', { name: 'Tryout TOEFL' })[0]).toHaveAttribute('href', '/tryout/toefl');
  });

  it('shows banner when storage is not persistent', () => {
    const real = localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => {
          throw new Error('denied');
        },
        setItem: () => {
          throw new Error('denied');
        },
      },
    });
    try {
      mount();
      expect(screen.getByText(/Data tidak bisa disimpan di browser ini/)).toBeInTheDocument();
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: real });
    }
  });
});
