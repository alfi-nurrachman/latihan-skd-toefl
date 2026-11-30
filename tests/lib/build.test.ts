import { describe, it, expect } from 'vitest';
import { Question, Passage } from '../../src/types';
import {
  buildPackageFrom,
  buildRandomFrom,
} from '../../src/lib/tryout/build';

describe('Task 3: Tryout Builder (build.ts)', () => {
  const createSkdPool = (packageNo = 1): Question[] => {
    const twk: Question[] = Array.from({ length: 30 }, (_, i) => ({
      id: `twk-${i + 1}`,
      exam: 'skd',
      section: 'twk',
      subtopic: `sub-${(i % 5) + 1}`,
      difficulty: 1,
      pool: 'package',
      packages: [packageNo],
      stem: `TWK ${i + 1}`,
      options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
      answer: 'A',
      explanation: '',
    }));

    const tiu: Question[] = Array.from({ length: 35 }, (_, i) => ({
      id: `tiu-${i + 1}`,
      exam: 'skd',
      section: 'tiu',
      subtopic: `sub-${(i % 5) + 1}`,
      difficulty: 1,
      pool: 'package',
      packages: [packageNo],
      stem: `TIU ${i + 1}`,
      options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
      answer: 'A',
      explanation: '',
    }));

    const tkp: Question[] = Array.from({ length: 45 }, (_, i) => ({
      id: `tkp-${i + 1}`,
      exam: 'skd',
      section: 'tkp',
      subtopic: `sub-${(i % 5) + 1}`,
      difficulty: 1,
      pool: 'package',
      packages: [packageNo],
      stem: `TKP ${i + 1}`,
      options: [
        { key: 'A', text: 'A', score: 5 },
        { key: 'B', text: 'B', score: 4 },
        { key: 'C', text: 'C', score: 3 },
        { key: 'D', text: 'D', score: 2 },
        { key: 'E', text: 'E', score: 1 },
      ],
      explanation: '',
    }));

    return [...twk, ...tiu, ...tkp];
  };

  const createToeflPool = (packageNo = 1): { questions: Question[]; passages: Passage[] } => {
    const passages: Passage[] = [];
    const questions: Question[] = [];

    // Listening Part A: 30 questions
    for (let i = 1; i <= 30; i++) {
      questions.push({
        id: `toefl-l-a-${i}`,
        exam: 'toefl',
        section: 'listening',
        part: 'A',
        subtopic: 'dialogue',
        difficulty: 1,
        pool: 'package',
        packages: [packageNo],
        stem: `L Part A ${i}`,
        options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
        answer: 'A',
        explanation: '',
      });
    }

    // Listening Part B: 2 passages, 4 questions each = 8
    for (let p = 1; p <= 2; p++) {
      const pid = `toefl-pass-b-${p}`;
      passages.push({
        id: pid,
        exam: 'toefl',
        section: 'listening',
        part: 'B',
        title: `Passage B ${p}`,
        pool: 'package',
        packages: [packageNo],
      });
      for (let q = 1; q <= 4; q++) {
        questions.push({
          id: `toefl-l-b-${p}-${q}`,
          exam: 'toefl',
          section: 'listening',
          part: 'B',
          passageId: pid,
          subtopic: 'conversation',
          difficulty: 1,
          pool: 'package',
          packages: [packageNo],
          stem: `L Part B ${p} Q${q}`,
          options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
          answer: 'A',
          explanation: '',
        });
      }
    }

    // Listening Part C: 3 passages, 4 questions each = 12
    for (let p = 1; p <= 3; p++) {
      const pid = `toefl-pass-c-${p}`;
      passages.push({
        id: pid,
        exam: 'toefl',
        section: 'listening',
        part: 'C',
        title: `Passage C ${p}`,
        pool: 'package',
        packages: [packageNo],
      });
      for (let q = 1; q <= 4; q++) {
        questions.push({
          id: `toefl-l-c-${p}-${q}`,
          exam: 'toefl',
          section: 'listening',
          part: 'C',
          passageId: pid,
          subtopic: 'talk',
          difficulty: 1,
          pool: 'package',
          packages: [packageNo],
          stem: `L Part C ${p} Q${q}`,
          options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
          answer: 'A',
          explanation: '',
        });
      }
    }

    // Structure: 15 part 'structure', 25 part 'written-expression'
    for (let i = 1; i <= 15; i++) {
      questions.push({
        id: `toefl-s-s-${i}`,
        exam: 'toefl',
        section: 'structure',
        part: 'structure',
        subtopic: 'grammar',
        difficulty: 1,
        pool: 'package',
        packages: [packageNo],
        stem: `Structure ${i}`,
        options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
        answer: 'A',
        explanation: '',
      });
    }
    for (let i = 1; i <= 25; i++) {
      questions.push({
        id: `toefl-s-we-${i}`,
        exam: 'toefl',
        section: 'structure',
        part: 'written-expression',
        subtopic: 'error-recognition',
        difficulty: 1,
        pool: 'package',
        packages: [packageNo],
        stem: `Written Expression ${i}`,
        options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
        answer: 'A',
        explanation: '',
      });
    }

    // Reading: 5 passages, 10 questions each = 50
    for (let p = 1; p <= 5; p++) {
      const pid = `toefl-pass-r-${p}`;
      passages.push({
        id: pid,
        exam: 'toefl',
        section: 'reading',
        title: `Reading Passage ${p}`,
        pool: 'package',
        packages: [packageNo],
      });
      for (let q = 1; q <= 10; q++) {
        questions.push({
          id: `toefl-r-${p}-${q}`,
          exam: 'toefl',
          section: 'reading',
          passageId: pid,
          subtopic: 'comprehension',
          difficulty: 1,
          pool: 'package',
          packages: [packageNo],
          stem: `Reading ${p} Q${q}`,
          options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
          answer: 'A',
          explanation: '',
        });
      }
    }

    return { questions, passages };
  };

  it('builds SKD package session with 3 sections (30/35/45) and sharedTimerMs 6_000_000', () => {
    const skdQs = createSkdPool(1);
    const now = 1700000000000;
    const session = buildPackageFrom(skdQs, [], 'skd', 1, now);

    expect(session.exam).toBe('skd');
    expect(session.kind).toBe('package');
    expect(session.packageNo).toBe(1);
    expect(session.sharedTimerMs).toBe(6_000_000);
    expect(session.sections.length).toBe(3);

    expect(session.sections[0].section).toBe('twk');
    expect(session.sections[0].questionIds.length).toBe(30);
    expect(session.sections[0].durationMs).toBeNull();

    expect(session.sections[1].section).toBe('tiu');
    expect(session.sections[1].questionIds.length).toBe(35);
    expect(session.sections[1].durationMs).toBeNull();

    expect(session.sections[2].section).toBe('tkp');
    expect(session.sections[2].questionIds.length).toBe(45);
    expect(session.sections[2].durationMs).toBeNull();

    expect(session.startedAt).toBe(now);
    expect(session.sectionStartedAt).toBe(now);
    expect(session.currentSection).toBe(0);
  });

  it('builds TOEFL package session with 3 sections (50/40/50) and durations null / 1_500_000 / 3_300_000', () => {
    const { questions, passages } = createToeflPool(1);
    const now = 1700000000000;
    const session = buildPackageFrom(questions, passages, 'toefl', 1, now);

    expect(session.exam).toBe('toefl');
    expect(session.kind).toBe('package');
    expect(session.packageNo).toBe(1);
    expect(session.sharedTimerMs).toBeNull();
    expect(session.sections.length).toBe(3);

    expect(session.sections[0].section).toBe('listening');
    expect(session.sections[0].questionIds.length).toBe(50);
    expect(session.sections[0].durationMs).toBeNull();

    expect(session.sections[1].section).toBe('structure');
    expect(session.sections[1].questionIds.length).toBe(40);
    expect(session.sections[1].durationMs).toBe(1_500_000);

    expect(session.sections[2].section).toBe('reading');
    expect(session.sections[2].questionIds.length).toBe(50);
    expect(session.sections[2].durationMs).toBe(3_300_000);
  });

  it('keeps listening in order A -> B -> C and keeps questions within the same passage grouped together', () => {
    const { questions, passages } = createToeflPool(1);
    const session = buildPackageFrom(questions, passages, 'toefl', 1, Date.now());

    const listeningIds = session.sections[0].questionIds;
    // Part A first (30)
    for (let i = 0; i < 30; i++) {
      expect(listeningIds[i]).toMatch(/^toefl-l-a-/);
    }
    // Part B next (8)
    for (let i = 30; i < 38; i++) {
      expect(listeningIds[i]).toMatch(/^toefl-l-b-/);
    }
    // Part C next (12)
    for (let i = 38; i < 50; i++) {
      expect(listeningIds[i]).toMatch(/^toefl-l-c-/);
    }

    // Reading questions grouped by passage
    const readingIds = session.sections[2].questionIds;
    for (let p = 1; p <= 5; p++) {
      for (let q = 1; q <= 10; q++) {
        const idx = (p - 1) * 10 + (q - 1);
        expect(readingIds[idx]).toBe(`toefl-r-${p}-${q}`);
      }
    }
  });

  it('builds random session with fixed RNG deterministically without duplicate IDs and passages intact', () => {
    const skdQs = createSkdPool(1);
    // Seeded pseudo-random generator
    let seed = 42;
    const lcg = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const session1 = buildRandomFrom(skdQs, [], 'skd', 1000, lcg);

    seed = 42;
    const session2 = buildRandomFrom(skdQs, [], 'skd', 1000, lcg);

    expect(session1.sections[0].questionIds).toEqual(session2.sections[0].questionIds);
    expect(session1.sections[1].questionIds).toEqual(session2.sections[1].questionIds);
    expect(session1.sections[2].questionIds).toEqual(session2.sections[2].questionIds);

    // No duplicate IDs
    const allIds = [
      ...session1.sections[0].questionIds,
      ...session1.sections[1].questionIds,
      ...session1.sections[2].questionIds,
    ];
    const uniqueIds = new Set(allIds);
    expect(uniqueIds.size).toBe(allIds.length);

    // Random TOEFL
    const { questions, passages } = createToeflPool(1);
    seed = 123;
    const toeflRandom = buildRandomFrom(questions, passages, 'toefl', 1000, lcg);
    expect(toeflRandom.sections[0].questionIds.length).toBe(50);
    expect(toeflRandom.sections[1].questionIds.length).toBe(40);
    expect(toeflRandom.sections[2].questionIds.length).toBe(50);

    const toeflIds = [
      ...toeflRandom.sections[0].questionIds,
      ...toeflRandom.sections[1].questionIds,
      ...toeflRandom.sections[2].questionIds,
    ];
    expect(new Set(toeflIds).size).toBe(toeflIds.length);

    // All from package pool, and passages are intact (contiguous, complete groups of 4 / 10)
    const byId = new Map(questions.map((q) => [q.id, q]));
    for (const id of toeflIds) {
      const q = byId.get(id)!;
      expect(q.pool).toBe('package');
      expect(q.packages).toContain(1);
    }
    const groupsOk = (ids: string[], size: number) => {
      for (let i = 0; i < ids.length; i += size) {
        const pid = byId.get(ids[i])!.passageId;
        expect(pid).toBeDefined();
        for (let j = 0; j < size; j++) expect(byId.get(ids[i + j])!.passageId).toBe(pid);
        expect(questions.filter((q) => q.passageId === pid).length).toBe(size);
      }
    };
    groupsOk(toeflRandom.sections[0].questionIds.slice(30, 38), 4);
    groupsOk(toeflRandom.sections[0].questionIds.slice(38, 50), 4);
    groupsOk(toeflRandom.sections[2].questionIds, 10);
  });

  it('throws error when package pool is insufficient for random session', () => {
    const skdQs = createSkdPool(1).slice(0, 50); // only 50 questions total
    expect(() => buildRandomFrom(skdQs, [], 'skd', 1000)).toThrow(
      'Soal paket belum cukup untuk tryout acak'
    );

    const { questions, passages } = createToeflPool(1);
    const insufficientQuestions = questions.slice(0, 40);
    expect(() => buildRandomFrom(insufficientQuestions, passages, 'toefl', 1000)).toThrow(
      'Soal paket belum cukup untuk tryout acak'
    );
  });
});
