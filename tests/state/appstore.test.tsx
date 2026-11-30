import { describe, it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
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
