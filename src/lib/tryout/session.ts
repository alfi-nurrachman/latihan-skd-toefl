import { Exam, Question, Section } from '../../types';
import { scoreSkd, scoreToefl, SkdResult, ToeflResult } from '../scoring';
import { getQuestion } from '../../data';

export interface SectionPlan {
  section: Section;
  questionIds: string[];
  durationMs: number | null /* null = paced (listening) */;
}

export interface TryoutSession {
  id: string;
  exam: Exam;
  kind: 'package' | 'random';
  packageNo?: number;
  sections: SectionPlan[];       // SKD: 3 plan (twk, tiu, tkp; durationMs null) berbagi sharedTimerMs; bebas lompat antar plan
  sharedTimerMs: number | null;  // SKD 6_000_000; TOEFL null (timer per section)
  answers: Record<string, string | null>;
  flagged: string[];
  startedAt: number;
  currentSection: number;
  sectionStartedAt: number;
  listening?: { stepIndex: number; locked: string[] };
}

export interface Attempt {
  id: string;
  exam: Exam;
  kind: 'package' | 'random';
  packageNo?: number;
  startedAt: number;
  finishedAt: number;
  questionIds: string[];
  answers: Record<string, string | null>;
  flagged?: string[];
  result: SkdResult | ToeflResult;
}

export function remainingMs(s: TryoutSession, now: number): number | null {
  if (s.sharedTimerMs !== null) {
    const elapsed = now - s.startedAt;
    return Math.max(0, s.sharedTimerMs - elapsed);
  }

  const currentPlan = s.sections[s.currentSection];
  if (!currentPlan || currentPlan.durationMs === null) {
    return null;
  }

  const elapsed = now - s.sectionStartedAt;
  return Math.max(0, currentPlan.durationMs - elapsed);
}

export function isExpired(s: TryoutSession, now: number): boolean {
  if (s.sharedTimerMs !== null) {
    return now - s.startedAt >= s.sharedTimerMs;
  }

  const isLast = s.currentSection === s.sections.length - 1;
  if (!isLast) {
    return false;
  }

  const currentPlan = s.sections[s.currentSection];
  if (!currentPlan || currentPlan.durationMs === null) {
    return false;
  }

  return now - s.sectionStartedAt >= currentPlan.durationMs;
}

export function advanceSection(s: TryoutSession, now: number): TryoutSession {
  if (s.exam !== 'toefl' || s.currentSection >= s.sections.length - 1) {
    return s;
  }

  return {
    ...s,
    currentSection: s.currentSection + 1,
    sectionStartedAt: now,
  };
}

/**
 * Close any timed TOEFL section whose time has already elapsed (e.g. the tab was
 * closed). The next section's timer starts at the moment the previous one ended,
 * never at `now`. The last section is left for isExpired/finish to handle.
 */
export function settleExpired(s: TryoutSession, now: number): TryoutSession {
  if (s.exam !== 'toefl' || s.sharedTimerMs !== null) return s;
  let cur = s;
  for (;;) {
    const plan = cur.sections[cur.currentSection];
    if (!plan || plan.durationMs === null || cur.currentSection >= cur.sections.length - 1) return cur;
    const end = cur.sectionStartedAt + plan.durationMs;
    if (now < end) return cur;
    cur = { ...cur, currentSection: cur.currentSection + 1, sectionStartedAt: end };
  }
}

export function answer(s: TryoutSession, qid: string, key: string | null): TryoutSession {
  if (s.listening?.locked.includes(qid)) {
    return s;
  }

  const sectionIndex = s.sections.findIndex((sec) => sec.questionIds.includes(qid));
  if (sectionIndex === -1) {
    return s;
  }

  if (s.exam === 'toefl' && sectionIndex !== s.currentSection) {
    return s;
  }

  return {
    ...s,
    answers: {
      ...s.answers,
      [qid]: key,
    },
  };
}

export function toggleFlag(s: TryoutSession, qid: string): TryoutSession {
  const flagged = s.flagged.includes(qid)
    ? s.flagged.filter((id) => id !== qid)
    : [...s.flagged, qid];

  return {
    ...s,
    flagged,
  };
}

export function finishSession(
  s: TryoutSession,
  now: number,
  lookup: (id: string) => Question | undefined = getQuestion
): Attempt {
  const questionIds = s.sections.flatMap((sec) => sec.questionIds);
  const questions = questionIds.map(lookup).filter((q): q is Question => q !== undefined);

  let result: SkdResult | ToeflResult;
  if (s.exam === 'skd') {
    result = scoreSkd(questions, s.answers);
  } else {
    result = scoreToefl(questions, s.answers);
  }

  return {
    id: crypto.randomUUID(),
    exam: s.exam,
    kind: s.kind,
    packageNo: s.packageNo,
    startedAt: s.startedAt,
    finishedAt: now,
    questionIds,
    answers: { ...s.answers },
    flagged: [...s.flagged],
    result,
  };
}
