import { describe, it, expect } from 'vitest';
import { Question } from '../../src/types';
import {
  TryoutSession,
  remainingMs,
  answer,
  toggleFlag,
  advanceSection,
  isExpired,
  settleExpired,
  finishSession,
} from '../../src/lib/tryout/session';

describe('Task 3: Session Model, Timers, and Operations (session.ts)', () => {
  const dummyQuestions: Record<string, Question> = {
    'twk-1': {
      id: 'twk-1',
      exam: 'skd',
      section: 'twk',
      subtopic: 'pancasila',
      difficulty: 1,
      pool: 'package',
      stem: 'TWK 1',
      options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
      answer: 'A',
      explanation: '',
    },
    'tiu-1': {
      id: 'tiu-1',
      exam: 'skd',
      section: 'tiu',
      subtopic: 'silogisme',
      difficulty: 1,
      pool: 'package',
      stem: 'TIU 1',
      options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
      answer: 'A',
      explanation: '',
    },
    'tkp-1': {
      id: 'tkp-1',
      exam: 'skd',
      section: 'tkp',
      subtopic: 'pelayanan',
      difficulty: 1,
      pool: 'package',
      stem: 'TKP 1',
      options: [
        { key: 'A', text: 'A', score: 5 },
        { key: 'B', text: 'B', score: 4 },
      ],
      explanation: '',
    },
    'toefl-l-1': {
      id: 'toefl-l-1',
      exam: 'toefl',
      section: 'listening',
      part: 'A',
      subtopic: 'dialogue',
      difficulty: 1,
      pool: 'package',
      stem: 'L 1',
      options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
      answer: 'A',
      explanation: '',
    },
    'toefl-s-1': {
      id: 'toefl-s-1',
      exam: 'toefl',
      section: 'structure',
      part: 'structure',
      subtopic: 'grammar',
      difficulty: 1,
      pool: 'package',
      stem: 'S 1',
      options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
      answer: 'A',
      explanation: '',
    },
    'toefl-r-1': {
      id: 'toefl-r-1',
      exam: 'toefl',
      section: 'reading',
      subtopic: 'reading',
      difficulty: 1,
      pool: 'package',
      stem: 'R 1',
      options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
      answer: 'A',
      explanation: '',
    },
  };

  const lookupQuestion = (id: string) => dummyQuestions[id];

  const makeSkdSession = (startedAt = 1000): TryoutSession => ({
    id: 'test-skd-session',
    exam: 'skd',
    kind: 'package',
    packageNo: 1,
    sections: [
      { section: 'twk', questionIds: ['twk-1'], durationMs: null },
      { section: 'tiu', questionIds: ['tiu-1'], durationMs: null },
      { section: 'tkp', questionIds: ['tkp-1'], durationMs: null },
    ],
    sharedTimerMs: 6_000_000,
    answers: {},
    flagged: [],
    startedAt,
    currentSection: 0,
    sectionStartedAt: startedAt,
  });

  const makeToeflSession = (startedAt = 1000): TryoutSession => ({
    id: 'test-toefl-session',
    exam: 'toefl',
    kind: 'package',
    packageNo: 1,
    sections: [
      { section: 'listening', questionIds: ['toefl-l-1'], durationMs: null },
      { section: 'structure', questionIds: ['toefl-s-1'], durationMs: 1_500_000 },
      { section: 'reading', questionIds: ['toefl-r-1'], durationMs: 3_300_000 },
    ],
    sharedTimerMs: null,
    answers: {},
    flagged: [],
    startedAt,
    currentSection: 0,
    sectionStartedAt: startedAt,
    listening: { stepIndex: 0, locked: [] },
  });

  it('calculates remainingMs for SKD and ensures it never goes below 0', () => {
    const session = makeSkdSession(1000);
    // At startedAt + 60_000 ms:
    expect(remainingMs(session, 1000 + 60_000)).toBe(5_940_000);

    // After 100 minutes (6_000_000 ms):
    expect(remainingMs(session, 1000 + 6_000_000)).toBe(0);

    // After 101 minutes:
    expect(remainingMs(session, 1000 + 6_060_000)).toBe(0);
  });

  it('checks isExpired after 100 minutes for SKD', () => {
    const session = makeSkdSession(1000);
    expect(isExpired(session, 1000 + 5_999_999)).toBe(false);
    expect(isExpired(session, 1000 + 6_000_000)).toBe(true);
    expect(isExpired(session, 1000 + 7_000_000)).toBe(true);
  });

  it('finishes session with latest answers and scores SKD correctly', () => {
    let session = makeSkdSession(1000);
    session = answer(session, 'twk-1', 'A');
    session = answer(session, 'tiu-1', 'B'); // wrong
    session = answer(session, 'tkp-1', 'B'); // score 4

    // Update answer again to ensure latest answer is used
    session = answer(session, 'tiu-1', 'A'); // changed to correct

    const finishTime = 1000 + 500_000;
    const attempt = finishSession(session, finishTime, lookupQuestion);

    expect(attempt.exam).toBe('skd');
    expect(attempt.kind).toBe('package');
    expect(attempt.packageNo).toBe(1);
    expect(attempt.startedAt).toBe(1000);
    expect(attempt.finishedAt).toBe(finishTime);
    expect(attempt.answers).toEqual({
      'twk-1': 'A',
      'tiu-1': 'A',
      'tkp-1': 'B',
    });

    // Score: TWK=5, TIU=5, TKP=4 -> total 14
    expect(attempt.result).toEqual({
      twk: 5,
      tiu: 5,
      tkp: 4,
      total: 14,
      pass: {
        twk: false,
        tiu: false,
        tkp: false,
        all: false,
      },
    });
  });

  it('TOEFL advanceSection updates currentSection, sectionStartedAt, and remainingMs', () => {
    const session = makeToeflSession(1000);
    // Listening is paced -> remainingMs is null
    expect(remainingMs(session, 1000 + 10_000)).toBeNull();

    // Advance to structure at t = 50_000
    const advTime = 50_000;
    const structSession = advanceSection(session, advTime);
    expect(structSession.currentSection).toBe(1);
    expect(structSession.sectionStartedAt).toBe(advTime);
    expect(remainingMs(structSession, advTime)).toBe(1_500_000);
    expect(remainingMs(structSession, advTime + 100_000)).toBe(1_400_000);

    // Structure is not the last section, so isExpired is false even if structure time elapsed
    expect(isExpired(structSession, advTime + 2_000_000)).toBe(false);

    // Advance to reading at t = 200_000
    const readingTime = 200_000;
    const readSession = advanceSection(structSession, readingTime);
    expect(readSession.currentSection).toBe(2);
    expect(readSession.sectionStartedAt).toBe(readingTime);
    expect(remainingMs(readSession, readingTime)).toBe(3_300_000);

    // Reading is the last section: isExpired is true once reading duration passes
    expect(isExpired(readSession, readingTime + 3_299_999)).toBe(false);
    expect(isExpired(readSession, readingTime + 3_300_000)).toBe(true);
  });

  it('settleExpired: Structure expired offline starts Reading at the moment Structure ended', () => {
    const base = makeToeflSession(1000);
    const inStructure = { ...base, currentSection: 1, sectionStartedAt: 10_000 };
    const settled = settleExpired(inStructure, 10_000 + 1_500_000 + 5_000);
    expect(settled.currentSection).toBe(2);
    expect(settled.sectionStartedAt).toBe(10_000 + 1_500_000);
    expect(isExpired(settled, 10_000 + 1_500_000 + 5_000)).toBe(false);
    expect(remainingMs(settled, 10_000 + 1_500_000 + 5_000)).toBe(3_300_000 - 5_000);
  });

  it('settleExpired: Structure and Reading both expired offline -> last section expired', () => {
    const inStructure = { ...makeToeflSession(1000), currentSection: 1, sectionStartedAt: 10_000 };
    const now = 10_000 + 1_500_000 + 3_300_000 + 1;
    const settled = settleExpired(inStructure, now);
    expect(settled.currentSection).toBe(2);
    expect(settled.sectionStartedAt).toBe(10_000 + 1_500_000);
    expect(isExpired(settled, now)).toBe(true);
  });

  it('settleExpired leaves running, listening, SKD and last sections untouched', () => {
    const t = makeToeflSession(1000);
    expect(settleExpired(t, 99_999_999)).toBe(t);
    const st = { ...t, currentSection: 1, sectionStartedAt: 10_000 };
    expect(settleExpired(st, 10_000 + 1_499_999)).toBe(st);
    const rd = { ...t, currentSection: 2, sectionStartedAt: 10_000 };
    expect(settleExpired(rd, 99_999_999)).toBe(rd);
    const skd = makeSkdSession(1000);
    expect(settleExpired(skd, 99_999_999)).toBe(skd);
  });

  it('ignores answers for past sections in TOEFL (cannot go back)', () => {
    let session = makeToeflSession(1000);
    // Answer listening while in listening section
    session = answer(session, 'toefl-l-1', 'A');
    expect(session.answers['toefl-l-1']).toBe('A');

    // Advance to structure section
    session = advanceSection(session, 2000);
    expect(session.currentSection).toBe(1);

    // Try to modify listening answer -> should be ignored
    const modified = answer(session, 'toefl-l-1', 'B');
    expect(modified.answers['toefl-l-1']).toBe('A');

    // Answer structure question -> works
    const structAns = answer(session, 'toefl-s-1', 'B');
    expect(structAns.answers['toefl-s-1']).toBe('B');
  });

  it('ignores answers on question IDs in listening.locked', () => {
    let session = makeToeflSession(1000);
    session.listening = { stepIndex: 1, locked: ['toefl-l-1'] };

    const tried = answer(session, 'toefl-l-1', 'B');
    expect(tried.answers['toefl-l-1']).toBeUndefined();
  });

  it('toggles flags properly', () => {
    let session = makeSkdSession(1000);
    expect(session.flagged).toEqual([]);

    session = toggleFlag(session, 'twk-1');
    expect(session.flagged).toEqual(['twk-1']);

    session = toggleFlag(session, 'tiu-1');
    expect(session.flagged).toEqual(['twk-1', 'tiu-1']);

    session = toggleFlag(session, 'twk-1');
    expect(session.flagged).toEqual(['tiu-1']);
  });
});
