import { describe, it, expect } from 'vitest';
import {
  loadAllFiles,
  allQuestions,
  allPassages,
  getQuestion,
  getPassage,
  practiceQuestions,
  packageQuestions,
  availablePackages,
  materiFor,
} from '../../src/data';
import { validateContent } from '../../src/data/validate';
import { SUBTOPICS, EXAM_SECTIONS } from '../../src/data/subtopics';
import { Exam, Section } from '../../src/types';

describe('Real Content Validation & Indexing', () => {
  it('validates all actual content files cleanly', () => {
    const files = loadAllFiles();
    expect(files.length).toBeGreaterThan(0);
    const errors = validateContent(files);
    expect(errors).toEqual([]);
  });

  it('indexes questions and passages properly', () => {
    const questions = allQuestions();
    const passages = allPassages();

    expect(questions.length).toBeGreaterThan(0);
    expect(passages.length).toBeGreaterThan(0);

    const q1 = getQuestion('twk-pancasila-prac-001');
    expect(q1).toBeDefined();
    expect(q1?.exam).toBe('skd');
    expect(q1?.section).toBe('twk');

    const p1 = getPassage('toefl-read-p-001');
    expect(p1).toBeDefined();
    expect(p1?.exam).toBe('toefl');
    expect(p1?.section).toBe('reading');

    const twkPractice = practiceQuestions('skd', 'twk', 'pancasila');
    expect(twkPractice.length).toBeGreaterThanOrEqual(3);
    expect(twkPractice.every((q) => q.pool === 'practice')).toBe(true);

    const readingPractice = practiceQuestions('toefl', 'reading', 'main-idea');
    expect(readingPractice.length).toBe(1);
    expect(readingPractice[0].id).toBe('toefl-read-prac-001');

    expect(packageQuestions('skd', 1).filter((q) => q.section === 'twk')).toHaveLength(30);
    expect(packageQuestions('skd', 1).filter((q) => q.section === 'tkp')).toHaveLength(45);
    expect(availablePackages('skd')).toContain(1);
  });
});

describe('SKD TKP content', () => {
  for (const st of SUBTOPICS.tkp) {
    it(`TKP ${st.id}: package 1 has 7-8 questions and practice has >= 3`, () => {
      const pkg = packageQuestions('skd', 1).filter((q) => q.section === 'tkp' && q.subtopic === st.id);
      expect(pkg.length).toBeGreaterThanOrEqual(7);
      expect(pkg.length).toBeLessThanOrEqual(8);
      const prac = practiceQuestions('skd', 'tkp', st.id);
      expect(prac.length).toBeGreaterThanOrEqual(3);
      expect(prac.every((q) => q.pool === 'practice')).toBe(true);
    });
  }

  it('each TKP question has five options with unique scores 1-5', () => {
    const qs = allQuestions().filter((q) => q.section === 'tkp' && !q.draft);
    expect(qs.length).toBeGreaterThanOrEqual(63);
    for (const q of qs) {
      expect(q.options.map((o) => o.score).sort()).toEqual([1, 2, 3, 4, 5]);
    }
  });
});

describe('SKD TIU content', () => {
  const pkgDist: Record<string, number> = {
    silogisme: 4, 'penalaran-induktif': 4, analitis: 4, berhitung: 4, deret: 4,
    perbandingan: 3, 'soal-cerita': 3, 'figural-serial': 3, 'figural-analogi': 3, 'figural-matriks': 3,
  };
  it('package 1 has 35 TIU questions', () => {
    expect(packageQuestions('skd', 1).filter((q) => q.section === 'tiu')).toHaveLength(35);
  });
  for (const st of SUBTOPICS.tiu) {
    it(`TIU ${st.id}: package 1 has ${pkgDist[st.id]} questions and practice has >= 3`, () => {
      const pkg = packageQuestions('skd', 1).filter((q) => q.section === 'tiu' && q.subtopic === st.id);
      expect(pkg).toHaveLength(pkgDist[st.id]);
      const prac = practiceQuestions('skd', 'tiu', st.id);
      expect(prac.length).toBeGreaterThanOrEqual(3);
      expect(prac.every((q) => q.pool === 'practice' && !q.draft)).toBe(true);
    });
  }
  it('figural questions use SVG options', () => {
    const figs = allQuestions().filter((q) => q.section === 'tiu' && q.subtopic.startsWith('figural') && !q.draft);
    expect(figs.length).toBeGreaterThanOrEqual(18);
    for (const q of figs) {
      expect(q.options.every((o) => !!o.svg)).toBe(true);
      expect(new Set(q.options.map((o) => o.svg)).size).toBe(5);
    }
  });
});

describe('Materi (ringkasan materi)', () => {
  const cases: [Exam, Section, string][] = [];
  for (const exam of Object.keys(EXAM_SECTIONS) as Exam[]) {
    for (const section of EXAM_SECTIONS[exam]) {
      for (const st of SUBTOPICS[section]) cases.push([exam, section, st.id]);
    }
  }

  it.each(cases)('%s/%s/%s has a materi entry with body >= 300 chars', (exam, section, id) => {
    const m = materiFor(exam, section, id);
    expect(m, `materi missing for ${section}/${id}`).toBeDefined();
    expect(m!.subtopic).toBe(id);
    expect(m!.title.trim().length).toBeGreaterThan(0);
    expect(m!.body.length).toBeGreaterThanOrEqual(300);
  });
});
