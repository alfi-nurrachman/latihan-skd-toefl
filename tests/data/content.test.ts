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

describe('TOEFL Structure & Reading content', () => {
  it('structure package 1 has 15 structure + 25 written expression', () => {
    const pkg = packageQuestions('toefl', 1).filter((q) => q.section === 'structure');
    expect(pkg.filter((q) => q.part === 'structure')).toHaveLength(15);
    expect(pkg.filter((q) => q.part === 'written-expression')).toHaveLength(25);
    expect(pkg.every((q) => !q.draft)).toBe(true);
    for (const st of SUBTOPICS.structure) {
      expect(pkg.some((q) => q.subtopic === st.id), `package missing ${st.id}`).toBe(true);
    }
  });

  for (const st of SUBTOPICS.structure) {
    it(`structure ${st.id}: practice has >= 5 non-draft questions`, () => {
      const prac = practiceQuestions('toefl', 'structure', st.id);
      expect(prac.length).toBeGreaterThanOrEqual(5);
      expect(prac.every((q) => q.pool === 'practice' && !q.draft)).toBe(true);
    });
  }

  it('written expression answer is the only marker that differs, keys cover A-D', () => {
    const we = allQuestions().filter((q) => q.part === 'written-expression');
    expect(we.length).toBeGreaterThanOrEqual(49);
    for (const q of we) {
      expect(q.options.map((o) => o.key)).toEqual(['A', 'B', 'C', 'D']);
      expect(['A', 'B', 'C', 'D']).toContain(q.answer);
    }
  });

  it('reading package 1 has 5 passages x 10 questions across all subtopics', () => {
    const qs = packageQuestions('toefl', 1).filter((q) => q.section === 'reading');
    expect(qs).toHaveLength(50);
    const byPassage = new Map<string, number>();
    for (const q of qs) byPassage.set(q.passageId!, (byPassage.get(q.passageId!) ?? 0) + 1);
    expect(byPassage.size).toBe(5);
    expect([...byPassage.values()].every((n) => n === 10)).toBe(true);
    for (const st of SUBTOPICS.reading) {
      expect(qs.some((q) => q.subtopic === st.id), `reading package missing ${st.id}`).toBe(true);
    }
  });

  it('reading passages are 300-450 words', () => {
    const ps = allPassages().filter((p) => p.section === 'reading');
    expect(ps.length).toBeGreaterThanOrEqual(6);
    for (const p of ps) {
      const words = (p.text ?? '').trim().split(/\s+/).length;
      expect(words, p.id).toBeGreaterThanOrEqual(300);
      expect(words, p.id).toBeLessThanOrEqual(450);
    }
  });

  it('reading practice has one passage x 10 questions and no drafts', () => {
    const qs = allQuestions().filter((q) => q.section === 'reading' && q.pool === 'practice');
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.passageId)).size).toBe(1);
    expect(qs.every((q) => !q.draft)).toBe(true);
  });

  it('answer letters are balanced (no letter above 30%) in TOEFL structure/reading', () => {
    for (const section of ['structure', 'reading'] as const) {
      for (const pool of ['package', 'practice'] as const) {
        const qs = allQuestions().filter((q) => q.section === section && q.pool === pool);
        for (const k of ['A', 'B', 'C', 'D']) {
          expect(qs.filter((q) => q.answer === k).length / qs.length, `${section}/${pool}/${k}`).toBeLessThanOrEqual(0.3);
        }
      }
    }
  });

  it('correct option is the uniquely longest in <= 25% of reading and structure MC items', () => {
    const mc = allQuestions().filter((q) => q.section === 'reading' || q.part === 'structure');
    const longest = mc.filter((q) => {
      const lens = q.options.map((o) => (o.text ?? '').length);
      const mx = Math.max(...lens);
      return lens.filter((l) => l === mx).length === 1 && (q.options.find((o) => o.key === q.answer)?.text ?? '').length === mx;
    });
    expect(longest.length / mc.length).toBeLessThanOrEqual(0.25);
  });
});

describe('TOEFL Listening content', () => {
  const longestUnique = (q: { options: { text?: string; key: string }[]; answer?: string }) => {
    const lens = q.options.map((o) => (o.text ?? '').length);
    const mx = Math.max(...lens);
    return lens.filter((l) => l === mx).length === 1 && (q.options.find((o) => o.key === q.answer)?.text ?? '').length === mx;
  };

  it('listening package 1 has 30 Part A, 2 Part B passages x 4, 3 Part C passages x 4', () => {
    const qs = packageQuestions('toefl', 1).filter((q) => q.section === 'listening');
    expect(qs).toHaveLength(50);
    expect(qs.filter((q) => q.part === 'A')).toHaveLength(30);
    for (const [part, n] of [['B', 2], ['C', 3]] as const) {
      const byPassage = new Map<string, number>();
      for (const q of qs.filter((x) => x.part === part)) byPassage.set(q.passageId!, (byPassage.get(q.passageId!) ?? 0) + 1);
      expect(byPassage.size, `part ${part}`).toBe(n);
      expect([...byPassage.values()].every((c) => c === 4)).toBe(true);
    }
    expect(qs.every((q) => !q.draft)).toBe(true);
    for (const st of SUBTOPICS.listening) {
      expect(qs.some((q) => q.subtopic === st.id), `listening package missing ${st.id}`).toBe(true);
    }
  });

  it('listening practice has >= 10 Part A, >= 1 Part B and >= 1 Part C passage, no drafts', () => {
    const qs = allQuestions().filter((q) => q.section === 'listening' && q.pool === 'practice');
    expect(qs.filter((q) => q.part === 'A').length).toBeGreaterThanOrEqual(10);
    expect(new Set(qs.filter((q) => q.part === 'B').map((q) => q.passageId)).size).toBeGreaterThanOrEqual(1);
    expect(new Set(qs.filter((q) => q.part === 'C').map((q) => q.passageId)).size).toBeGreaterThanOrEqual(1);
    expect(qs.every((q) => !q.draft)).toBe(true);
    for (const st of SUBTOPICS.listening) {
      expect(practiceQuestions('toefl', 'listening', st.id).length, st.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('listening Part A has a two-turn man/woman script; Part B has both voices over >= 8 turns', () => {
    for (const q of allQuestions().filter((x) => x.section === 'listening' && x.part === 'A')) {
      const sp = q.audio!.script!.map((u) => u.speaker);
      expect(sp.slice().sort(), q.id).toEqual(['man', 'woman']);
    }
    for (const p of allPassages().filter((x) => x.section === 'listening' && x.part === 'B')) {
      const turns = p.script!.filter((u) => u.speaker !== 'narrator');
      expect(turns.length, p.id).toBeGreaterThanOrEqual(8);
      expect(new Set(turns.map((u) => u.speaker))).toEqual(new Set(['man', 'woman']));
    }
  });

  it('listening Part C talks are 150-250 words (excluding narrator intro)', () => {
    const ps = allPassages().filter((p) => p.section === 'listening' && p.part === 'C');
    expect(ps.length).toBeGreaterThanOrEqual(4);
    for (const p of ps) {
      const text = p.script!.slice(1).map((u) => u.text).join(' ');
      const n = text.trim().split(/\s+/).length;
      expect(n, p.id).toBeGreaterThanOrEqual(150);
      expect(n, p.id).toBeLessThanOrEqual(250);
    }
  });

  it('answer letters are balanced (no letter above 30%) in listening package and practice', () => {
    for (const pool of ['package', 'practice'] as const) {
      const qs = allQuestions().filter((q) => q.section === 'listening' && q.pool === pool);
      for (const k of ['A', 'B', 'C', 'D']) {
        expect(qs.filter((q) => q.answer === k).length / qs.length, `listening/${pool}/${k}`).toBeLessThanOrEqual(0.3);
      }
    }
  });

  it('correct option is the uniquely longest in <= 25% of listening items', () => {
    const qs = allQuestions().filter((q) => q.section === 'listening');
    expect(qs.filter(longestUnique).length / qs.length).toBeLessThanOrEqual(0.25);
  });
});
