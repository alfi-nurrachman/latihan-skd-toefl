export type Exam = 'skd' | 'toefl';
export type Section = 'twk' | 'tiu' | 'tkp' | 'listening' | 'structure' | 'reading';
export type Pool = 'practice' | 'package';
export type ListeningPart = 'A' | 'B' | 'C';
export type StructurePart = 'structure' | 'written-expression';

export interface Option {
  key: string;
  text?: string;
  svg?: string;
  score?: number; /* TKP 1-5 */
}

export interface Utterance {
  speaker: 'man' | 'woman' | 'narrator';
  text: string;
}

export interface Question {
  id: string;
  exam: Exam;
  section: Section;
  subtopic: string;
  difficulty: 1 | 2 | 3;
  pool: Pool;
  packages?: number[];
  part?: ListeningPart | StructurePart;
  stem: string;              // markdown; written-expression memakai penanda {A:teks}..{D:teks}
  figure?: string;           // SVG string (figural)
  options: Option[];
  answer?: string;           // tidak ada untuk TKP
  explanation: string;       // markdown
  passageId?: string;        // reading & listening B/C
  audio?: { script?: Utterance[]; questionSpoken: string }; // listening: script hanya untuk Part A
  draft?: boolean;
}

export interface Passage {
  id: string;
  exam: 'toefl';
  section: 'reading' | 'listening';
  part?: 'B' | 'C';
  title: string;
  text?: string;
  script?: Utterance[];
  pool: Pool;
  packages?: number[];
}

export interface MateriEntry {
  subtopic: string;
  title: string;
  body: string;
}

export interface ContentFile {
  questions: Question[];
  passages?: Passage[];
}
