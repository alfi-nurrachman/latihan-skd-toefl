import { Exam, Section } from '../types';

export const EXAM_SECTIONS: Record<Exam, Section[]> = {
  skd: ['twk', 'tiu', 'tkp'],
  toefl: ['listening', 'structure', 'reading'],
};

export const SECTION_LABEL: Record<Section, string> = {
  twk: 'Tes Wawasan Kebangsaan',
  tiu: 'Tes Inteligensia Umum',
  tkp: 'Tes Karakteristik Pribadi',
  listening: 'Listening Comprehension',
  structure: 'Structure & Written Expression',
  reading: 'Reading Comprehension',
};

export const SUBTOPICS: Record<Section, { id: string; label: string }[]> = {
  twk: [
    { id: 'pancasila', label: 'Empat Konsensus: Pancasila' },
    { id: 'uud1945', label: 'Empat Konsensus: UUD 1945' },
    { id: 'nkri', label: 'Empat Konsensus: NKRI' },
    { id: 'bhinneka', label: 'Empat Konsensus: Bhinneka Tunggal Ika' },
    { id: 'nasionalisme', label: 'Nasionalisme' },
    { id: 'integritas', label: 'Integritas' },
    { id: 'bela-negara', label: 'Bela Negara' },
    { id: 'bahasa-indonesia', label: 'Bahasa Indonesia' },
  ],
  tiu: [
    { id: 'silogisme', label: 'Silogisme' },
    { id: 'penalaran-induktif', label: 'Penalaran Induktif' },
    { id: 'analitis', label: 'Analitis' },
    { id: 'berhitung', label: 'Berhitung' },
    { id: 'deret', label: 'Deret Angka' },
    { id: 'perbandingan', label: 'Perbandingan Kuantitatif' },
    { id: 'soal-cerita', label: 'Soal Cerita' },
    { id: 'figural-serial', label: 'Figural Serial' },
    { id: 'figural-analogi', label: 'Figural Analogi' },
    { id: 'figural-matriks', label: 'Penalaran Matriks (Figural)' },
  ],
  tkp: [
    { id: 'pelayanan-publik', label: 'Pelayanan Publik' },
    { id: 'jejaring-kerja', label: 'Jejaring Kerja' },
    { id: 'sosial-budaya', label: 'Sosial Budaya' },
    { id: 'tik', label: 'Adaptasi TIK' },
    { id: 'profesionalisme', label: 'Profesionalisme' },
    { id: 'anti-radikalisme', label: 'Anti Radikalisme' },
  ],
  listening: [
    { id: 'short-dialog', label: 'Short Dialog (Part A)' },
    { id: 'long-conversation', label: 'Long Conversation (Part B)' },
    { id: 'talk', label: 'Talk (Part C)' },
  ],
  structure: [
    { id: 'sentence-structure', label: 'Sentence Structure' },
    { id: 'verb-forms', label: 'Verb Forms & Tenses' },
    { id: 'agreement', label: 'Subject-Verb Agreement' },
    { id: 'parallelism', label: 'Parallelism' },
    { id: 'comparison', label: 'Comparison' },
    { id: 'word-form', label: 'Word Form & Word Order' },
    { id: 'pronoun-article-preposition', label: 'Pronouns, Articles & Prepositions' },
    { id: 'inversion-special', label: 'Inversion & Special Structures' },
  ],
  reading: [
    { id: 'main-idea', label: 'Main Idea / Topic' },
    { id: 'detail', label: 'Factual / Stated & Unstated Detail' },
    { id: 'vocabulary', label: 'Vocabulary in Context' },
    { id: 'inference', label: 'Inference / Implication' },
    { id: 'reference', label: 'Pronoun / Reference' },
    { id: 'purpose-organization', label: 'Author Purpose & Organization' },
  ],
};
