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
    { id: 'pancasila', label: 'Pancasila' },
    { id: 'uud1945', label: 'UUD 1945' },
    { id: 'nkri', label: 'Negara Kesatuan Republik Indonesia' },
    { id: 'bhinneka', label: 'Bhinneka Tunggal Ika' },
    { id: 'nasionalisme', label: 'Nasionalisme' },
    { id: 'integritas', label: 'Integritas' },
    { id: 'bela-negara', label: 'Bela Negara' },
    { id: 'bahasa-indonesia', label: 'Bahasa Indonesia' },
  ],
  tiu: [
    { id: 'sinonim', label: 'Sinonim' },
    { id: 'antonim', label: 'Antonim' },
    { id: 'analogi', label: 'Analogi' },
    { id: 'silogisme', label: 'Silogisme' },
    { id: 'analitis', label: 'Analitis' },
    { id: 'berhitung', label: 'Berhitung' },
    { id: 'deret', label: 'Deret' },
    { id: 'perbandingan', label: 'Perbandingan' },
    { id: 'soal-cerita', label: 'Soal Cerita' },
    { id: 'figural-analogi', label: 'Figural Analogi' },
    { id: 'figural-ketidaksamaan', label: 'Figural Ketidaksamaan' },
    { id: 'figural-serial', label: 'Figural Serial' },
  ],
  tkp: [
    { id: 'pelayanan-publik', label: 'Pelayanan Publik' },
    { id: 'jejaring-kerja', label: 'Jejaring Kerja' },
    { id: 'sosial-budaya', label: 'Sosial Budaya' },
    { id: 'tik', label: 'Teknologi Informasi & Komunikasi' },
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
