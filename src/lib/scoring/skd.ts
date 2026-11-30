import { Question } from '../../types';

export type Answers = Record<string, string | null>;

export interface SkdResult {
  twk: number;
  tiu: number;
  tkp: number;
  total: number;
  pass: {
    twk: boolean;
    tiu: boolean;
    tkp: boolean;
    all: boolean;
  };
}

export const SKD_PASSING = { twk: 65, tiu: 80, tkp: 166 } as const;

export function isCorrect(q: Question, answer: string | null | undefined): boolean {
  if (answer === null || answer === undefined || answer === '') {
    return false;
  }
  if (q.section === 'tkp') {
    const opt = q.options.find((o) => o.key === answer);
    return opt?.score === 5;
  }
  return q.answer !== undefined && q.answer === answer;
}

export function scoreSkd(questions: Question[], answers: Answers): SkdResult {
  let twk = 0;
  let tiu = 0;
  let tkp = 0;

  for (const q of questions) {
    const ans = answers[q.id];
    if (q.section === 'twk') {
      if (isCorrect(q, ans)) {
        twk += 5;
      }
    } else if (q.section === 'tiu') {
      if (isCorrect(q, ans)) {
        tiu += 5;
      }
    } else if (q.section === 'tkp') {
      if (ans !== null && ans !== undefined && ans !== '') {
        const opt = q.options.find((o) => o.key === ans);
        if (opt && typeof opt.score === 'number') {
          tkp += opt.score;
        }
      }
    }
  }

  const passTwk = twk >= SKD_PASSING.twk;
  const passTiu = tiu >= SKD_PASSING.tiu;
  const passTkp = tkp >= SKD_PASSING.tkp;

  return {
    twk,
    tiu,
    tkp,
    total: twk + tiu + tkp,
    pass: {
      twk: passTwk,
      tiu: passTiu,
      tkp: passTkp,
      all: passTwk && passTiu && passTkp,
    },
  };
}
