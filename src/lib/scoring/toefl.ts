import { Question } from '../../types';
import { Answers, isCorrect } from './skd';

export interface ToeflResult {
  correct: { listening: number; structure: number; reading: number };
  scaled: { listening: number; structure: number; reading: number };
  total: number;
}

const L = [24,25,26,27,28,29,30,31,32,32,33,35,37,38,39,41,41,42,43,44,45,45,46,47,47,48,48,49,49,50,51,51,52,52,53,54,54,55,56,57,57,58,59,60,61,62,63,65,66,67,68];
const S = [20,20,21,22,23,25,26,27,29,31,33,35,36,37,38,40,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,60,61,63,65,67,68];
const R = [21,22,23,23,24,25,26,27,28,28,29,30,31,32,34,35,36,37,38,39,40,41,42,43,43,44,45,46,46,47,48,48,49,50,51,52,52,53,54,54,55,56,57,58,59,60,61,63,65,66,67];

export function convertToefl(section: 'listening' | 'structure' | 'reading', correct: number): number {
  let table: number[];
  if (section === 'listening') {
    table = L;
  } else if (section === 'structure') {
    table = S;
  } else {
    table = R;
  }

  const clamped = Math.max(0, Math.min(table.length - 1, correct));
  return Math.max(31, table[clamped]);
}

export function scoreToefl(questions: Question[], answers: Answers): ToeflResult {
  let correctListening = 0;
  let correctStructure = 0;
  let correctReading = 0;

  for (const q of questions) {
    const ans = answers[q.id];
    if (isCorrect(q, ans)) {
      if (q.section === 'listening') {
        correctListening++;
      } else if (q.section === 'structure') {
        correctStructure++;
      } else if (q.section === 'reading') {
        correctReading++;
      }
    }
  }

  const scaledListening = convertToefl('listening', correctListening);
  const scaledStructure = convertToefl('structure', correctStructure);
  const scaledReading = convertToefl('reading', correctReading);

  const total = Math.round(((scaledListening + scaledStructure + scaledReading) * 10) / 3);

  return {
    correct: {
      listening: correctListening,
      structure: correctStructure,
      reading: correctReading,
    },
    scaled: {
      listening: scaledListening,
      structure: scaledStructure,
      reading: scaledReading,
    },
    total,
  };
}

export { isCorrect, type Answers };
