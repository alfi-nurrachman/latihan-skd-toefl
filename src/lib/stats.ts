import { Exam, Question, Section } from '../types';
import { getQuestion } from '../data';
import { isCorrect } from './scoring';
import { PracticeLog } from './storage';
import { Attempt } from './tryout/session';

export interface SubtopicAccuracy {
  section: Section;
  subtopic: string;
  attempted: number;
  correct: number;
}

/** Menggabungkan log latihan (Belajar) dan attempt tryout per subtopik. Jawaban kosong tidak dihitung. */
export function subtopicAccuracy(
  practice: PracticeLog,
  attempts: Attempt[],
  exam: Exam,
  lookup: (id: string) => Question | undefined = getQuestion,
): SubtopicAccuracy[] {
  const map = new Map<string, SubtopicAccuracy>();
  const add = (q: Question, ok: boolean) => {
    const key = `${q.section}/${q.subtopic}`;
    const row = map.get(key) ?? { section: q.section, subtopic: q.subtopic, attempted: 0, correct: 0 };
    row.attempted += 1;
    if (ok) row.correct += 1;
    map.set(key, row);
  };

  for (const [qid, logs] of Object.entries(practice)) {
    const q = lookup(qid);
    if (!q || q.exam !== exam) continue;
    for (const l of logs) add(q, l.correct);
  }
  for (const a of attempts) {
    if (a.exam !== exam) continue;
    for (const qid of a.questionIds) {
      const q = lookup(qid);
      const ans = a.answers[qid];
      if (!q || ans === null || ans === undefined || ans === '') continue;
      add(q, isCorrect(q, ans));
    }
  }
  return Array.from(map.values());
}

/** Subtopik terlemah: minimal 3 percobaan, urut akurasi naik. */
export function weakestSubtopics(rows: SubtopicAccuracy[], n = 3): SubtopicAccuracy[] {
  return rows
    .filter((r) => r.attempted >= 3)
    .sort((a, b) => a.correct / a.attempted - b.correct / b.attempted)
    .slice(0, n);
}

export interface TrendPoint {
  at: number;
  total: number;
  pass?: boolean;
}

/** Tren skor tryout per exam, urut waktu selesai naik. `pass` hanya untuk SKD. */
export function scoreTrend(attempts: Attempt[], exam: Exam): TrendPoint[] {
  return attempts
    .filter((a) => a.exam === exam)
    .sort((a, b) => a.finishedAt - b.finishedAt)
    .map((a) => {
      const r = a.result;
      if ('pass' in r) return { at: a.finishedAt, total: r.total, pass: r.pass.all };
      return { at: a.finishedAt, total: r.total };
    });
}
