import { Exam, Passage, Question, Section } from '../../types';
import { allPassages, allQuestions } from '../../data';
import { SectionPlan, TryoutSession } from './session';

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

export function buildPackageFrom(
  questions: Question[],
  passages: Passage[],
  exam: Exam,
  packageNo: number,
  now: number
): TryoutSession {
  if (exam === 'skd') {
    const pkgQuestions = questions.filter(
      (q) => q.exam === 'skd' && q.pool === 'package' && q.packages?.includes(packageNo)
    );

    const twkIds = pkgQuestions.filter((q) => q.section === 'twk').map((q) => q.id);
    const tiuIds = pkgQuestions.filter((q) => q.section === 'tiu').map((q) => q.id);
    const tkpIds = pkgQuestions.filter((q) => q.section === 'tkp').map((q) => q.id);

    const sections: SectionPlan[] = [
      { section: 'twk', questionIds: twkIds, durationMs: null },
      { section: 'tiu', questionIds: tiuIds, durationMs: null },
      { section: 'tkp', questionIds: tkpIds, durationMs: null },
    ];

    return {
      id: crypto.randomUUID(),
      exam: 'skd',
      kind: 'package',
      packageNo,
      sections,
      sharedTimerMs: 6_000_000,
      answers: {},
      flagged: [],
      startedAt: now,
      currentSection: 0,
      sectionStartedAt: now,
    };
  }

  // TOEFL package
  const pkgQuestions = questions.filter(
    (q) => q.exam === 'toefl' && q.pool === 'package' && q.packages?.includes(packageNo)
  );
  const pkgPassages = passages.filter(
    (p) => p.exam === 'toefl' && p.pool === 'package' && p.packages?.includes(packageNo)
  );

  // Listening: Part A, then Part B per passage, then Part C per talk
  const listeningA = pkgQuestions.filter((q) => q.section === 'listening' && q.part === 'A');
  const listeningBPassages = pkgPassages.filter(
    (p) => p.section === 'listening' && p.part === 'B'
  );
  const listeningCPassages = pkgPassages.filter(
    (p) => p.section === 'listening' && p.part === 'C'
  );

  const listeningBIds = listeningBPassages.flatMap((p) =>
    pkgQuestions.filter((q) => q.section === 'listening' && q.passageId === p.id).map((q) => q.id)
  );
  const listeningCIds = listeningCPassages.flatMap((p) =>
    pkgQuestions.filter((q) => q.section === 'listening' && q.passageId === p.id).map((q) => q.id)
  );

  // Catch any loose B/C questions if passages were not linked
  const handledListeningIds = new Set([
    ...listeningA.map((q) => q.id),
    ...listeningBIds,
    ...listeningCIds,
  ]);
  const looseListening = pkgQuestions
    .filter((q) => q.section === 'listening' && !handledListeningIds.has(q.id))
    .map((q) => q.id);

  const listeningIds = [
    ...listeningA.map((q) => q.id),
    ...listeningBIds,
    ...listeningCIds,
    ...looseListening,
  ];

  // Structure: 1-15 structure, 16-40 written-expression
  const structPart = pkgQuestions
    .filter((q) => q.section === 'structure' && q.part === 'structure')
    .map((q) => q.id);
  const wePart = pkgQuestions
    .filter((q) => q.section === 'structure' && q.part === 'written-expression')
    .map((q) => q.id);
  const handledStructIds = new Set([...structPart, ...wePart]);
  const looseStruct = pkgQuestions
    .filter((q) => q.section === 'structure' && !handledStructIds.has(q.id))
    .map((q) => q.id);

  const structureIds = [...structPart, ...wePart, ...looseStruct];

  // Reading: grouped per passage
  const readingPassages = pkgPassages.filter((p) => p.section === 'reading');
  const readingIds = readingPassages.flatMap((p) =>
    pkgQuestions.filter((q) => q.section === 'reading' && q.passageId === p.id).map((q) => q.id)
  );
  const handledReadingIds = new Set(readingIds);
  const looseReading = pkgQuestions
    .filter((q) => q.section === 'reading' && !handledReadingIds.has(q.id))
    .map((q) => q.id);

  const finalReadingIds = [...readingIds, ...looseReading];

  const sections: SectionPlan[] = [
    { section: 'listening', questionIds: listeningIds, durationMs: null },
    { section: 'structure', questionIds: structureIds, durationMs: 1_500_000 },
    { section: 'reading', questionIds: finalReadingIds, durationMs: 3_300_000 },
  ];

  return {
    id: crypto.randomUUID(),
    exam: 'toefl',
    kind: 'package',
    packageNo,
    sections,
    sharedTimerMs: null,
    answers: {},
    flagged: [],
    startedAt: now,
    currentSection: 0,
    sectionStartedAt: now,
    listening: { stepIndex: 0, locked: [] },
  };
}

export function buildRandomFrom(
  questions: Question[],
  passages: Passage[],
  exam: Exam,
  now: number,
  rng: () => number = Math.random
): TryoutSession {
  const INSUFFICIENT_POOL_ERROR = 'Soal paket belum cukup untuk tryout acak';

  if (exam === 'skd') {
    const pkgQuestions = questions.filter((q) => q.exam === 'skd' && q.pool === 'package');

    const selectSkdSection = (section: Section, targetCount: number): string[] => {
      const sectionQs = pkgQuestions.filter((q) => q.section === section);
      if (sectionQs.length < targetCount) {
        throw new Error(INSUFFICIENT_POOL_ERROR);
      }

      // Group by subtopic
      const subtopicMap = new Map<string, Question[]>();
      for (const q of sectionQs) {
        const list = subtopicMap.get(q.subtopic) || [];
        list.push(q);
        subtopicMap.set(q.subtopic, list);
      }

      // Shuffle within each subtopic
      for (const [sub, list] of subtopicMap.entries()) {
        subtopicMap.set(sub, shuffle(list, rng));
      }

      // Round-robin selection across subtopics
      const subtopicKeys = shuffle(Array.from(subtopicMap.keys()), rng);
      const selected: Question[] = [];

      while (selected.length < targetCount) {
        let addedThisRound = 0;
        for (const sub of subtopicKeys) {
          const list = subtopicMap.get(sub)!;
          if (list.length > 0) {
            selected.push(list.shift()!);
            addedThisRound++;
            if (selected.length === targetCount) {
              break;
            }
          }
        }
        if (addedThisRound === 0) {
          break;
        }
      }

      if (selected.length < targetCount) {
        throw new Error(INSUFFICIENT_POOL_ERROR);
      }

      return selected.map((q) => q.id);
    };

    const twkIds = selectSkdSection('twk', 30);
    const tiuIds = selectSkdSection('tiu', 35);
    const tkpIds = selectSkdSection('tkp', 45);

    const sections: SectionPlan[] = [
      { section: 'twk', questionIds: twkIds, durationMs: null },
      { section: 'tiu', questionIds: tiuIds, durationMs: null },
      { section: 'tkp', questionIds: tkpIds, durationMs: null },
    ];

    return {
      id: crypto.randomUUID(),
      exam: 'skd',
      kind: 'random',
      sections,
      sharedTimerMs: 6_000_000,
      answers: {},
      flagged: [],
      startedAt: now,
      currentSection: 0,
      sectionStartedAt: now,
    };
  }

  // TOEFL random tryout
  const pkgQuestions = questions.filter((q) => q.exam === 'toefl' && q.pool === 'package');
  const pkgPassages = passages.filter((p) => p.exam === 'toefl' && p.pool === 'package');

  // 1. Listening: 30 Part A + 2 passage B + 3 passage C utuh
  const partAQs = pkgQuestions.filter((q) => q.section === 'listening' && q.part === 'A');
  if (partAQs.length < 30) {
    throw new Error(INSUFFICIENT_POOL_ERROR);
  }
  const selectedAIds = shuffle(partAQs, rng)
    .slice(0, 30)
    .map((q) => q.id);

  const passagesB = pkgPassages.filter((p) => p.section === 'listening' && p.part === 'B');
  if (passagesB.length < 2) {
    throw new Error(INSUFFICIENT_POOL_ERROR);
  }
  const selectedPassagesB = shuffle(passagesB, rng).slice(0, 2);
  const selectedBIds = selectedPassagesB.flatMap((p) =>
    pkgQuestions.filter((q) => q.section === 'listening' && q.passageId === p.id).map((q) => q.id)
  );

  const passagesC = pkgPassages.filter((p) => p.section === 'listening' && p.part === 'C');
  if (passagesC.length < 3) {
    throw new Error(INSUFFICIENT_POOL_ERROR);
  }
  const selectedPassagesC = shuffle(passagesC, rng).slice(0, 3);
  const selectedCIds = selectedPassagesC.flatMap((p) =>
    pkgQuestions.filter((q) => q.section === 'listening' && q.passageId === p.id).map((q) => q.id)
  );

  const listeningIds = [...selectedAIds, ...selectedBIds, ...selectedCIds];
  if (listeningIds.length < 50) {
    throw new Error(INSUFFICIENT_POOL_ERROR);
  }

  // 2. Structure: 15 structure + 25 written-expression
  const structQs = pkgQuestions.filter(
    (q) => q.section === 'structure' && q.part === 'structure'
  );
  const weQs = pkgQuestions.filter(
    (q) => q.section === 'structure' && q.part === 'written-expression'
  );

  if (structQs.length < 15 || weQs.length < 25) {
    throw new Error(INSUFFICIENT_POOL_ERROR);
  }

  const selectedStructIds = shuffle(structQs, rng)
    .slice(0, 15)
    .map((q) => q.id);
  const selectedWeIds = shuffle(weQs, rng)
    .slice(0, 25)
    .map((q) => q.id);

  const structureIds = [...selectedStructIds, ...selectedWeIds];

  // 3. Reading: 5 passages utuh
  const readingPassages = pkgPassages.filter((p) => p.section === 'reading');
  if (readingPassages.length < 5) {
    throw new Error(INSUFFICIENT_POOL_ERROR);
  }

  const selectedReadingPassages = shuffle(readingPassages, rng).slice(0, 5);
  const readingIds = selectedReadingPassages.flatMap((p) =>
    pkgQuestions.filter((q) => q.section === 'reading' && q.passageId === p.id).map((q) => q.id)
  );

  if (readingIds.length < 50) {
    throw new Error(INSUFFICIENT_POOL_ERROR);
  }

  const sections: SectionPlan[] = [
    { section: 'listening', questionIds: listeningIds, durationMs: null },
    { section: 'structure', questionIds: structureIds, durationMs: 1_500_000 },
    { section: 'reading', questionIds: readingIds, durationMs: 3_300_000 },
  ];

  return {
    id: crypto.randomUUID(),
    exam: 'toefl',
    kind: 'random',
    sections,
    sharedTimerMs: null,
    answers: {},
    flagged: [],
    startedAt: now,
    currentSection: 0,
    sectionStartedAt: now,
    listening: { stepIndex: 0, locked: [] },
  };
}

export function buildPackageSession(exam: Exam, packageNo: number, now: number): TryoutSession {
  return buildPackageFrom(allQuestions(), allPassages(), exam, packageNo, now);
}

export function buildRandomSession(
  exam: Exam,
  now: number,
  rng: () => number = Math.random
): TryoutSession {
  return buildRandomFrom(allQuestions(), allPassages(), exam, now, rng);
}
