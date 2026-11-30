import { describe, it, expect } from 'vitest';
import { scoreTrend } from '../../src/lib/stats';
import type { Attempt } from '../../src/lib/tryout/session';

const skd = (id: string, at: number, total: number, all: boolean): Attempt => ({
  id, exam: 'skd', kind: 'random', startedAt: at - 1, finishedAt: at, questionIds: [], answers: {},
  result: { twk: 0, tiu: 0, tkp: 0, total, pass: { twk: all, tiu: all, tkp: all, all } },
});
const toefl = (id: string, at: number, total: number): Attempt => ({
  id, exam: 'toefl', kind: 'random', startedAt: at - 1, finishedAt: at, questionIds: [], answers: {},
  result: { total, correct: { listening: 0, structure: 0, reading: 0 }, scaled: { listening: 0, structure: 0, reading: 0 } } as never,
});

describe('scoreTrend', () => {
  it('mengurutkan waktu naik dan memisahkan exam', () => {
    const attempts = [skd('a', 300, 400, true), toefl('t', 150, 500), skd('b', 100, 300, false)];
    expect(scoreTrend(attempts, 'skd')).toEqual([
      { at: 100, total: 300, pass: false },
      { at: 300, total: 400, pass: true },
    ]);
    expect(scoreTrend(attempts, 'toefl')).toEqual([{ at: 150, total: 500 }]);
  });
});
