import { describe, it, expect } from 'vitest';
import { subtopicAccuracy, weakestSubtopics } from '../../src/lib/stats';
import type { Question } from '../../src/types';
import type { Attempt } from '../../src/lib/tryout/session';

const mk = (id: string, section: Question['section'], subtopic: string): Question => ({
  id, exam: 'skd', section, subtopic, difficulty: 1, pool: 'practice', stem: 's',
  options: [{ key: 'A', text: 'a' }, { key: 'B', text: 'b' }], answer: 'A', explanation: 'e',
});
const qs: Record<string, Question> = {
  q1: mk('q1', 'twk', 'pancasila'),
  q2: mk('q2', 'twk', 'pancasila'),
  q3: mk('q3', 'tiu', 'silogisme'),
};
const lookup = (id: string) => qs[id];

describe('subtopicAccuracy', () => {
  it('menggabungkan log latihan dan attempt', () => {
    const practice = {
      q1: [{ answer: 'A', correct: true, at: 1 }, { answer: 'B', correct: false, at: 2 }],
    };
    const attempts = [
      { exam: 'skd', questionIds: ['q2', 'q3'], answers: { q2: 'A', q3: null } } as unknown as Attempt,
    ];
    const rows = subtopicAccuracy(practice, attempts, 'skd', lookup);
    const p = rows.find((r) => r.subtopic === 'pancasila')!;
    expect(p).toEqual({ section: 'twk', subtopic: 'pancasila', attempted: 3, correct: 2 });
    expect(rows.find((r) => r.subtopic === 'silogisme')).toBeUndefined(); // kosong tidak dihitung
  });
});

describe('weakestSubtopics', () => {
  it('mengabaikan subtopik < 3 percobaan, urut akurasi naik', () => {
    const rows = [
      { section: 'twk' as const, subtopic: 'a', attempted: 2, correct: 0 },
      { section: 'twk' as const, subtopic: 'b', attempted: 4, correct: 3 },
      { section: 'tiu' as const, subtopic: 'c', attempted: 3, correct: 1 },
    ];
    expect(weakestSubtopics(rows).map((r) => r.subtopic)).toEqual(['c', 'b']);
    expect(weakestSubtopics(rows, 1)).toHaveLength(1);
  });
});
