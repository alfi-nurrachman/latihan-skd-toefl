import { describe, it, expect } from 'vitest';
import { validateContent } from '../../src/data/validate';
import { ContentFile, Question, Passage } from '../../src/types';

describe('validateContent', () => {
  const baseTwkQuestion: Question = {
    id: 'twk-001',
    exam: 'skd',
    section: 'twk',
    subtopic: 'pancasila',
    difficulty: 2,
    pool: 'practice',
    stem: 'Sila pertama Pancasila menekankan nilai ketuhanan.',
    options: [
      { key: 'A', text: 'Ketuhanan' },
      { key: 'B', text: 'Kemanusiaan' },
      { key: 'C', text: 'Persatuan' },
      { key: 'D', text: 'Kerakyatan' },
      { key: 'E', text: 'Keadilan' },
    ],
    answer: 'A',
    explanation: 'Sila pertama Pancasila adalah Ketuhanan Yang Maha Esa secara mendalam.',
  };

  const baseTkpQuestion: Question = {
    id: 'tkp-001',
    exam: 'skd',
    section: 'tkp',
    subtopic: 'pelayanan-publik',
    difficulty: 2,
    pool: 'practice',
    stem: 'Bagaimana tindakan Anda dalam melayani masyarakat yang membutuhkan bantuan segera?',
    options: [
      { key: 'A', text: 'Menolak secara halus', score: 1 },
      { key: 'B', text: 'Menyuruh menunggu', score: 2 },
      { key: 'C', text: 'Meminta izin pimpinan', score: 3 },
      { key: 'D', text: 'Membantu dengan cepat', score: 4 },
      { key: 'E', text: 'Segera melayani sesuai SOP prioritas pelayanan publik prima.', score: 5 },
    ],
    explanation: 'Dalam pelayanan publik, tindakan responsif dan sesuai SOP memberikan nilai tertinggi.',
  };

  const baseReadingPassage: Passage = {
    id: 'read-p-01',
    exam: 'toefl',
    section: 'reading',
    title: 'The History of Tea',
    text: 'Tea is one of the most widely consumed beverages in the world, originating in ancient China...',
    pool: 'practice',
  };

  const makeReadingQuestions = (passageId: string, count = 10, prefix = 'read-q'): Question[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `${prefix}-${i + 1}`,
      exam: 'toefl',
      section: 'reading',
      subtopic: 'main-idea',
      difficulty: 2,
      pool: 'practice',
      passageId,
      stem: `What is the primary topic discussed in paragraph ${i + 1}?`,
      options: [
        { key: 'A', text: 'History of beverage trade' },
        { key: 'B', text: 'Ancient tea preparation' },
        { key: 'C', text: 'Regional plant variations' },
        { key: 'D', text: 'Cultural rituals in Asia' },
      ],
      answer: 'A',
      explanation: 'Paragraph discusses the historical background and cultural significance in detail.',
    }));

  it('passes on valid content', () => {
    const file1: ContentFile = {
      questions: [baseTwkQuestion, baseTkpQuestion],
    };
    const file2: ContentFile = {
      passages: [baseReadingPassage],
      questions: makeReadingQuestions('read-p-01', 10),
    };
    const errors = validateContent([file1, file2]);
    expect(errors).toEqual([]);
  });

  it('rejects duplicate question id across files', () => {
    const file1: ContentFile = { questions: [baseTwkQuestion] };
    const file2: ContentFile = {
      questions: [{ ...baseTwkQuestion, stem: 'Pertanyaan lain dengan id sama' }],
    };
    const errors = validateContent([file1, file2]);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.includes(baseTwkQuestion.id))).toBe(true);
  });

  it('rejects invalid subtopic not in SUBTOPICS[section]', () => {
    const file: ContentFile = {
      questions: [{ ...baseTwkQuestion, id: 'twk-bad-subtopic', subtopic: 'non-existent-subtopic' }],
    };
    const errors = validateContent([file]);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.includes('twk-bad-subtopic'))).toBe(true);
  });

  it('rejects SKD TWK/TIU if options count != 5, keys != A-E, or answer not in options', () => {
    // 4 options instead of 5
    const q1: Question = {
      ...baseTwkQuestion,
      id: 'twk-opt-count',
      options: baseTwkQuestion.options.slice(0, 4),
    };
    // answer not in options
    const q2: Question = {
      ...baseTwkQuestion,
      id: 'twk-opt-ans',
      answer: 'F',
    };
    const errors = validateContent([{ questions: [q1, q2] }]);
    expect(errors.some((e) => e.includes('twk-opt-count'))).toBe(true);
    expect(errors.some((e) => e.includes('twk-opt-ans'))).toBe(true);
  });

  it('rejects TOEFL question if options count != 4, keys != A-D, or answer not in options', () => {
    const q1: Question = {
      id: 'toefl-opt-count',
      exam: 'toefl',
      section: 'structure',
      part: 'structure',
      subtopic: 'sentence-structure',
      difficulty: 1,
      pool: 'practice',
      stem: 'She --- to the library yesterday.',
      options: [
        { key: 'A', text: 'went' },
        { key: 'B', text: 'go' },
        { key: 'C', text: 'going' },
      ],
      answer: 'A',
      explanation: 'Simple past tense requires the past form went instead of base form.',
    };
    const q2: Question = {
      ...q1,
      id: 'toefl-bad-ans',
      options: [
        { key: 'A', text: 'went' },
        { key: 'B', text: 'go' },
        { key: 'C', text: 'going' },
        { key: 'D', text: 'gone' },
      ],
      answer: 'E',
    };
    const errors = validateContent([{ questions: [q1, q2] }]);
    expect(errors.some((e) => e.includes('toefl-opt-count'))).toBe(true);
    expect(errors.some((e) => e.includes('toefl-bad-ans'))).toBe(true);
  });

  it('rejects TKP if answer is present, or options scores do not equal {1,2,3,4,5}', () => {
    // TKP with answer
    const q1: Question = {
      ...baseTkpQuestion,
      id: 'tkp-has-ans',
      answer: 'A',
    };
    // TKP with invalid scores
    const q2: Question = {
      ...baseTkpQuestion,
      id: 'tkp-bad-scores',
      options: [
        { key: 'A', text: 'Opsi A', score: 1 },
        { key: 'B', text: 'Opsi B', score: 2 },
        { key: 'C', text: 'Opsi C', score: 3 },
        { key: 'D', text: 'Opsi D', score: 4 },
        { key: 'E', text: 'Opsi E', score: 4 }, // duplicate 4, missing 5
      ],
    };
    const errors = validateContent([{ questions: [q1, q2] }]);
    expect(errors.some((e) => e.includes('tkp-has-ans'))).toBe(true);
    expect(errors.some((e) => e.includes('tkp-bad-scores'))).toBe(true);
  });

  it('rejects written-expression if markers {A:}..{D:} are invalid or do not match options text', () => {
    // Missing {D:...} marker
    const q1: Question = {
      id: 'we-missing-marker',
      exam: 'toefl',
      section: 'structure',
      part: 'written-expression',
      subtopic: 'word-form',
      difficulty: 2,
      pool: 'practice',
      stem: 'The {A:quick} brown {B:fox} jumps {C:over} the dog.',
      options: [
        { key: 'A', text: 'quick' },
        { key: 'B', text: 'fox' },
        { key: 'C', text: 'over' },
        { key: 'D', text: 'dog' },
      ],
      answer: 'D',
      explanation: 'There must be four markers from A to D in written expression stems.',
    };
    // Marker text mismatch with option text
    const q2: Question = {
      id: 'we-mismatch-text',
      exam: 'toefl',
      section: 'structure',
      part: 'written-expression',
      subtopic: 'word-form',
      difficulty: 2,
      pool: 'practice',
      stem: 'The {A:quick} brown {B:fox} jumps {C:over} {D:lazy} dog.',
      options: [
        { key: 'A', text: 'fast' }, // mismatch
        { key: 'B', text: 'fox' },
        { key: 'C', text: 'over' },
        { key: 'D', text: 'lazy' },
      ],
      answer: 'A',
      explanation: 'The option text must exactly match the underlined token inside marker.',
    };
    const errors = validateContent([{ questions: [q1, q2] }]);
    expect(errors.some((e) => e.includes('we-missing-marker'))).toBe(true);
    expect(errors.some((e) => e.includes('we-mismatch-text'))).toBe(true);
  });

  it('rejects listening Part A without script or questionSpoken, and Part B/C without valid passage or with script', () => {
    // Part A missing audio.script
    const qA: Question = {
      id: 'list-a-bad',
      exam: 'toefl',
      section: 'listening',
      part: 'A',
      subtopic: 'short-dialog',
      difficulty: 1,
      pool: 'practice',
      stem: 'What does the man imply?',
      options: [
        { key: 'A', text: 'He is happy' },
        { key: 'B', text: 'He is sad' },
        { key: 'C', text: 'He is tired' },
        { key: 'D', text: 'He is busy' },
      ],
      answer: 'A',
      audio: { questionSpoken: 'What does the man imply?' }, // script missing
      explanation: 'Listening Part A requires audio script containing the conversation turns.',
    };

    // Part B missing passageId
    const qB: Question = {
      id: 'list-b-no-passage',
      exam: 'toefl',
      section: 'listening',
      part: 'B',
      subtopic: 'long-conversation',
      difficulty: 2,
      pool: 'practice',
      stem: 'What are the speakers discussing?',
      options: [
        { key: 'A', text: 'Assignment' },
        { key: 'B', text: 'Vacation' },
        { key: 'C', text: 'Exams' },
        { key: 'D', text: 'Professors' },
      ],
      answer: 'A',
      audio: { questionSpoken: 'What are the speakers discussing?' },
      explanation: 'Listening Part B questions must point to a corresponding conversation passage.',
    };

    // Part B with forbidden audio.script
    const pB: Passage = {
      id: 'list-p-b2',
      exam: 'toefl',
      section: 'listening',
      part: 'B',
      title: 'Conversation',
      script: [{ speaker: 'man', text: 'Hello' }],
      pool: 'practice',
    };
    const qB2: Question = {
      ...qB,
      id: 'list-b-has-script',
      passageId: 'list-p-b2',
      audio: {
        script: [{ speaker: 'man', text: 'Duplicate script' }],
        questionSpoken: 'What are the speakers discussing?',
      },
    };

    const errors = validateContent([{ passages: [pB], questions: [qA, qB, qB2] }]);
    expect(errors.some((e) => e.includes('list-a-bad'))).toBe(true);
    expect(errors.some((e) => e.includes('list-b-no-passage'))).toBe(true);
    expect(errors.some((e) => e.includes('list-b-has-script'))).toBe(true);
  });

  it('rejects reading question without passageId or invalid passage text', () => {
    const q1: Question = {
      id: 'read-no-passage',
      exam: 'toefl',
      section: 'reading',
      subtopic: 'detail',
      difficulty: 1,
      pool: 'practice',
      stem: 'According to the passage, what happened in 1920?',
      options: [
        { key: 'A', text: 'Event A' },
        { key: 'B', text: 'Event B' },
        { key: 'C', text: 'Event C' },
        { key: 'D', text: 'Event D' },
      ],
      answer: 'A',
      explanation: 'Reading questions must always be linked to a valid reading passage text.',
    };

    const pEmpty: Passage = {
      id: 'read-empty-text',
      exam: 'toefl',
      section: 'reading',
      title: 'Empty passage',
      pool: 'practice',
    };
    const q2: Question = {
      ...q1,
      id: 'read-empty-passage-link',
      passageId: 'read-empty-text',
    };

    const errors = validateContent([{ passages: [pEmpty], questions: [q1, q2] }]);
    expect(errors.some((e) => e.includes('read-no-passage'))).toBe(true);
    expect(errors.some((e) => e.includes('read-empty-passage-link'))).toBe(true);
  });

  it('rejects listening B/C passage with count != 4 questions, and reading passage with count != 10 questions', () => {
    const pListening: Passage = {
      id: 'list-p-wrong-count',
      exam: 'toefl',
      section: 'listening',
      part: 'B',
      title: 'Campus Tour',
      script: [{ speaker: 'narrator', text: 'Listen to a conversation.' }],
      pool: 'practice',
    };
    // Only 2 questions instead of 4
    const qListening = [1, 2].map((i) => ({
      id: `list-b-q-${i}`,
      exam: 'toefl' as const,
      section: 'listening' as const,
      part: 'B' as const,
      subtopic: 'long-conversation',
      difficulty: 2 as const,
      pool: 'practice' as const,
      passageId: 'list-p-wrong-count',
      stem: `Question ${i}?`,
      options: [
        { key: 'A', text: 'A' },
        { key: 'B', text: 'B' },
        { key: 'C', text: 'C' },
        { key: 'D', text: 'D' },
      ],
      answer: 'A',
      audio: { questionSpoken: `Question ${i} spoken` },
      explanation: 'Explanation for listening question must have sufficient length for detail.',
    }));

    // Reading passage with 8 questions instead of 10
    const pReading: Passage = {
      id: 'read-p-wrong-count',
      exam: 'toefl',
      section: 'reading',
      title: 'Geology',
      text: 'Plate tectonics is a scientific theory describing large-scale motions...',
      pool: 'practice',
    };
    const qReading = makeReadingQuestions('read-p-wrong-count', 8, 'read-q-wrong');

    const errors = validateContent([{ passages: [pListening, pReading], questions: [...qListening, ...qReading] }]);
    expect(errors.some((e) => e.includes('list-p-wrong-count'))).toBe(true);
    expect(errors.some((e) => e.includes('read-p-wrong-count'))).toBe(true);
  });

  it('rejects pool "package" without packages, and "practice" with packages', () => {
    const q1: Question = {
      ...baseTwkQuestion,
      id: 'twk-pkg-empty',
      pool: 'package',
      packages: [], // empty
    };
    const q2: Question = {
      ...baseTwkQuestion,
      id: 'twk-prac-with-pkg',
      pool: 'practice',
      packages: [1], // not allowed
    };
    const errors = validateContent([{ questions: [q1, q2] }]);
    expect(errors.some((e) => e.includes('twk-pkg-empty'))).toBe(true);
    expect(errors.some((e) => e.includes('twk-prac-with-pkg'))).toBe(true);
  });

  it('rejects svg/figure containing <script or on\\w+= attributes', () => {
    const q1: Question = {
      ...baseTwkQuestion,
      id: 'twk-xss-script',
      figure: '<svg><script>alert("xss")</script><circle cx="5" cy="5" r="4"/></svg>',
    };
    const q2: Question = {
      ...baseTwkQuestion,
      id: 'twk-xss-onload',
      options: [
        { key: 'A', svg: '<svg onload="alert(1)"><rect width="10" height="10"/></svg>' },
        { key: 'B', text: 'B' },
        { key: 'C', text: 'C' },
        { key: 'D', text: 'D' },
        { key: 'E', text: 'E' },
      ],
    };
    const errors = validateContent([{ questions: [q1, q2] }]);
    expect(errors.some((e) => e.includes('twk-xss-script'))).toBe(true);
    expect(errors.some((e) => e.includes('twk-xss-onload'))).toBe(true);
  });

  it('rejects explanation that is too short (< 40 characters)', () => {
    const q: Question = {
      ...baseTwkQuestion,
      id: 'twk-short-exp',
      explanation: 'Terlalu pendek', // < 40 chars
    };
    const errors = validateContent([{ questions: [q] }]);
    expect(errors.some((e) => e.includes('twk-short-exp'))).toBe(true);
  });

  it('validates package completeness per (exam, section, packageNo), but allows incomplete if all draft: true', () => {
    // Only 2 package questions for TWK package 1 (expected 30) -> error
    const incompletePkgQuestions: Question[] = [1, 2].map((i) => ({
      ...baseTwkQuestion,
      id: `twk-pkg1-${i}`,
      pool: 'package',
      packages: [1],
    }));
    const errorsIncomplete = validateContent([{ questions: incompletePkgQuestions }]);
    expect(errorsIncomplete.length).toBeGreaterThan(0);
    expect(errorsIncomplete.some((e) => e.toLowerCase().includes('paket') || e.toLowerCase().includes('package'))).toBe(true);

    // If all questions are draft: true, incomplete package is allowed
    const draftPkgQuestions: Question[] = [1, 2].map((i) => ({
      ...baseTwkQuestion,
      id: `twk-pkg1-draft-${i}`,
      pool: 'package',
      packages: [1],
      draft: true,
    }));
    const errorsDraft = validateContent([{ questions: draftPkgQuestions }]);
    expect(errorsDraft.some((e) => e.includes('twk-pkg1-draft'))).toBe(false);
  });

  it('requires a valid part for listening and structure questions', () => {
    const noPartListening: Question = {
      id: 'listen-nopart',
      exam: 'toefl',
      section: 'listening',
      subtopic: 'short-dialog',
      difficulty: 2,
      pool: 'practice',
      stem: 'What does the man mean?',
      options: ['A', 'B', 'C', 'D'].map((key) => ({ key, text: `Option ${key}` })),
      answer: 'A',
      explanation: 'Penjelasan yang cukup panjang untuk lolos validasi panjang minimal.',
      audio: { script: [{ speaker: 'man', text: 'Hi.' }], questionSpoken: 'What does the man mean?' },
    };
    const noPartStructure: Question = {
      ...noPartListening,
      id: 'struct-nopart',
      section: 'structure',
      subtopic: 'verb-forms',
      stem: 'She ____ to school every day.',
      audio: undefined,
    };
    const errors = validateContent([{ questions: [noPartListening, noPartStructure] }]);
    expect(errors.some((e) => e.includes('listen-nopart') && e.includes('part'))).toBe(true);
    expect(errors.some((e) => e.includes('struct-nopart') && e.includes('part'))).toBe(true);

    const badPart = validateContent([
      { questions: [{ ...noPartStructure, id: 'struct-badpart', part: 'A' }] },
    ]);
    expect(badPart.some((e) => e.includes('struct-badpart') && e.includes('part'))).toBe(true);
  });
});
