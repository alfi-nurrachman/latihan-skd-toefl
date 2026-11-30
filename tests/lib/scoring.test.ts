import { describe, it, expect } from 'vitest';
import { Question } from '../../src/types';
import {
  scoreSkd,
  SKD_PASSING,
  isCorrect,
  scoreToefl,
  convertToefl,
} from '../../src/lib/scoring';

describe('Task 2: Skoring SKD & konversi TOEFL', () => {
  describe('isCorrect', () => {
    it('handles regular questions correctly', () => {
      const q: Question = {
        id: 'twk-1',
        exam: 'skd',
        section: 'twk',
        subtopic: 'pancasila',
        difficulty: 1,
        pool: 'package',
        stem: 'Test',
        options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
        answer: 'A',
        explanation: '',
      };

      expect(isCorrect(q, 'A')).toBe(true);
      expect(isCorrect(q, 'B')).toBe(false);
      expect(isCorrect(q, null)).toBe(false);
      expect(isCorrect(q, undefined)).toBe(false);
    });

    it('handles TKP questions (score === 5 is true, others false)', () => {
      const qTkp: Question = {
        id: 'tkp-1',
        exam: 'skd',
        section: 'tkp',
        subtopic: 'pelayanan-publik',
        difficulty: 1,
        pool: 'package',
        stem: 'Test TKP',
        options: [
          { key: 'A', text: 'A', score: 5 },
          { key: 'B', text: 'B', score: 4 },
          { key: 'C', text: 'C', score: 3 },
          { key: 'D', text: 'D', score: 2 },
          { key: 'E', text: 'E', score: 1 },
        ],
        explanation: '',
      };

      expect(isCorrect(qTkp, 'A')).toBe(true);
      expect(isCorrect(qTkp, 'B')).toBe(false);
      expect(isCorrect(qTkp, 'C')).toBe(false);
      expect(isCorrect(qTkp, null)).toBe(false);
      expect(isCorrect(qTkp, undefined)).toBe(false);
    });
  });

  describe('scoreSkd', () => {
    const makeQuestions = (section: 'twk' | 'tiu' | 'tkp', count: number): Question[] => {
      return Array.from({ length: count }, (_, i) => ({
        id: `${section}-${i + 1}`,
        exam: 'skd' as const,
        section,
        subtopic: 'sub',
        difficulty: 1 as const,
        pool: 'package' as const,
        stem: `Question ${i + 1}`,
        options: section === 'tkp'
          ? [
              { key: 'A', text: '5 pts', score: 5 },
              { key: 'B', text: '4 pts', score: 4 },
              { key: 'C', text: '3 pts', score: 3 },
              { key: 'D', text: '2 pts', score: 2 },
              { key: 'E', text: '1 pts', score: 1 },
            ]
          : [
              { key: 'A', text: 'A' },
              { key: 'B', text: 'B' },
            ],
        answer: section === 'tkp' ? undefined : 'A',
        explanation: '',
      }));
    };

    it('calculates TWK: 30 benar semua -> twk 150', () => {
      const twkQs = makeQuestions('twk', 30);
      const answers: Record<string, string> = {};
      twkQs.forEach((q) => { answers[q.id] = 'A'; });

      const res = scoreSkd(twkQs, answers);
      expect(res.twk).toBe(150);
      expect(res.pass.twk).toBe(true);
    });

    it('calculates TIU: 16 benar -> 80 & pass.tiu true; 15 benar -> 75 & false', () => {
      const tiuQs = makeQuestions('tiu', 35);
      const answers16: Record<string, string> = {};
      tiuQs.slice(0, 16).forEach((q) => { answers16[q.id] = 'A'; });
      const res16 = scoreSkd(tiuQs, answers16);
      expect(res16.tiu).toBe(80);
      expect(res16.pass.tiu).toBe(true);

      const answers15: Record<string, string> = {};
      tiuQs.slice(0, 15).forEach((q) => { answers15[q.id] = 'A'; });
      const res15 = scoreSkd(tiuQs, answers15);
      expect(res15.tiu).toBe(75);
      expect(res15.pass.tiu).toBe(false);
    });

    it('calculates TKP: 45 jawaban berbobot 4 -> 180 pass; jawaban kosong -> 0', () => {
      const tkpQs = makeQuestions('tkp', 45);
      const answers4: Record<string, string> = {};
      tkpQs.forEach((q) => { answers4[q.id] = 'B'; }); // score 4
      const res4 = scoreSkd(tkpQs, answers4);
      expect(res4.tkp).toBe(180);
      expect(res4.pass.tkp).toBe(true);

      const emptyRes = scoreSkd(tkpQs, {});
      expect(emptyRes.tkp).toBe(0);
      expect(emptyRes.pass.tkp).toBe(false);
    });

    it('checks passing thresholds: TWK 13 (65) + TIU 16 (80) + TKP 166 -> pass.all true; TKP 165 -> pass.all false', () => {
      const twkQs = makeQuestions('twk', 30);
      const tiuQs = makeQuestions('tiu', 35);
      const tkpQs = makeQuestions('tkp', 45);
      const allQs = [...twkQs, ...tiuQs, ...tkpQs];

      const answersPass: Record<string, string> = {};
      // 13 TWK = 65
      twkQs.slice(0, 13).forEach((q) => { answersPass[q.id] = 'A'; });
      // 16 TIU = 80
      tiuQs.slice(0, 16).forEach((q) => { answersPass[q.id] = 'A'; });
      // TKP: we need 166.
      // 45 questions: e.g. 31 questions with 4 pts (124) + 14 questions with 3 pts (42) = 166.
      tkpQs.slice(0, 31).forEach((q) => { answersPass[q.id] = 'B'; }); // 31 * 4 = 124
      tkpQs.slice(31, 45).forEach((q) => { answersPass[q.id] = 'C'; }); // 14 * 3 = 42

      const resPass = scoreSkd(allQs, answersPass);
      expect(resPass.twk).toBe(65);
      expect(resPass.tiu).toBe(80);
      expect(resPass.tkp).toBe(166);
      expect(resPass.pass.twk).toBe(true);
      expect(resPass.pass.tiu).toBe(true);
      expect(resPass.pass.tkp).toBe(true);
      expect(resPass.pass.all).toBe(true);
      expect(resPass.total).toBe(65 + 80 + 166);

      // Now reduce TKP by 1 (change one 'C' (3 pts) to 'D' (2 pts)) -> total TKP 165
      const answersFail = { ...answersPass, [tkpQs[31].id]: 'D' };
      const resFail = scoreSkd(allQs, answersFail);
      expect(resFail.tkp).toBe(165);
      expect(resFail.pass.tkp).toBe(false);
      expect(resFail.pass.all).toBe(false);
      expect(resFail.total).toBe(65 + 80 + 165);
    });

    it('exports SKD_PASSING correctly', () => {
      expect(SKD_PASSING).toEqual({ twk: 65, tiu: 80, tkp: 166 });
    });
  });

  describe('convertToefl', () => {
    it('converts correctly and clamps to minimum 31', () => {
      expect(convertToefl('listening', 50)).toBe(68);
      expect(convertToefl('structure', 40)).toBe(68);
      expect(convertToefl('reading', 50)).toBe(67);
      expect(convertToefl('listening', 0)).toBe(31);
      expect(convertToefl('reading', 3)).toBe(31);
      expect(convertToefl('structure', 20)).toBe(44);
    });
  });

  describe('scoreToefl', () => {
    const makeToeflQuestions = (): Question[] => {
      const listening: Question[] = Array.from({ length: 50 }, (_, i) => ({
        id: `toefl-l-${i + 1}`,
        exam: 'toefl',
        section: 'listening',
        subtopic: 'dialogue',
        difficulty: 1,
        pool: 'package',
        stem: `L Question ${i + 1}`,
        options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
        answer: 'A',
        explanation: '',
      }));

      const structure: Question[] = Array.from({ length: 40 }, (_, i) => ({
        id: `toefl-s-${i + 1}`,
        exam: 'toefl',
        section: 'structure',
        subtopic: 'grammar',
        difficulty: 1,
        pool: 'package',
        stem: `S Question ${i + 1}`,
        options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
        answer: 'A',
        explanation: '',
      }));

      const reading: Question[] = Array.from({ length: 50 }, (_, i) => ({
        id: `toefl-r-${i + 1}`,
        exam: 'toefl',
        section: 'reading',
        subtopic: 'main-idea',
        difficulty: 1,
        pool: 'package',
        stem: `R Question ${i + 1}`,
        options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
        answer: 'A',
        explanation: '',
      }));

      return [...listening, ...structure, ...reading];
    };

    it('scores 677 when all correct', () => {
      const questions = makeToeflQuestions();
      const answers: Record<string, string> = {};
      questions.forEach((q) => { answers[q.id] = 'A'; });

      const res = scoreToefl(questions, answers);
      expect(res.correct).toEqual({ listening: 50, structure: 40, reading: 50 });
      expect(res.scaled).toEqual({ listening: 68, structure: 68, reading: 67 });
      expect(res.total).toBe(677);
    });

    it('scores 310 when all empty / unanswered', () => {
      const questions = makeToeflQuestions();
      const res = scoreToefl(questions, {});
      expect(res.correct).toEqual({ listening: 0, structure: 0, reading: 0 });
      expect(res.scaled).toEqual({ listening: 31, structure: 31, reading: 31 });
      expect(res.total).toBe(310);
    });
  });
});
