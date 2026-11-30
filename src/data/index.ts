import { ContentFile, Exam, MateriEntry, Passage, Question, Section } from '../types';

// Load all content JSON files eagerly
const contentModules = import.meta.glob<ContentFile>('./content/**/*.json', { eager: true });

// Optional: Load all materi JSON files eagerly
interface MateriModule {
  entries?: MateriEntry[];
  default?: { entries?: MateriEntry[] } | MateriEntry[];
}

const materiModules = import.meta.glob<MateriModule>('./materi/**/*.json', {
  eager: true,
});

export function loadAllFiles(): ContentFile[] {
  return Object.values(contentModules);
}

// In-memory indexed collections
let _cachedQuestions: Question[] | null = null;
let _cachedPassages: Passage[] | null = null;
let _questionsById: Map<string, Question> | null = null;
let _passagesById: Map<string, Passage> | null = null;

function ensureIndexed() {
  if (_cachedQuestions && _cachedPassages && _questionsById && _passagesById) {
    return;
  }
  const questions: Question[] = [];
  const passages: Passage[] = [];
  const qMap = new Map<string, Question>();
  const pMap = new Map<string, Passage>();

  for (const file of loadAllFiles()) {
    if (file.questions) {
      for (const q of file.questions) {
        questions.push(q);
        qMap.set(q.id, q);
      }
    }
    if (file.passages) {
      for (const p of file.passages) {
        passages.push(p);
        pMap.set(p.id, p);
      }
    }
  }

  _cachedQuestions = questions;
  _cachedPassages = passages;
  _questionsById = qMap;
  _passagesById = pMap;
}

export function allQuestions(): Question[] {
  ensureIndexed();
  return _cachedQuestions!;
}

export function allPassages(): Passage[] {
  ensureIndexed();
  return _cachedPassages!;
}

export function getQuestion(id: string): Question | undefined {
  ensureIndexed();
  return _questionsById!.get(id);
}

export function getPassage(id: string): Passage | undefined {
  ensureIndexed();
  return _passagesById!.get(id);
}

export function practiceQuestions(exam: Exam, section: Section, subtopic: string): Question[] {
  return allQuestions().filter(
    (q) => q.exam === exam && q.section === section && q.subtopic === subtopic && q.pool === 'practice'
  );
}

export function packageQuestions(exam: Exam, n: number): Question[] {
  return allQuestions().filter(
    (q) => q.exam === exam && q.pool === 'package' && q.packages && q.packages.includes(n)
  );
}

export function availablePackages(exam: Exam): number[] {
  const pkgs = new Set<number>();
  for (const q of allQuestions()) {
    if (q.exam === exam && q.pool === 'package' && q.packages) {
      for (const p of q.packages) {
        pkgs.add(p);
      }
    }
  }
  return Array.from(pkgs).sort((a, b) => a - b);
}

export function materiFor(exam: Exam, section: Section, subtopic: string): MateriEntry | undefined {
  const filename = `${exam}-${section}.json`;
  for (const [path, mod] of Object.entries(materiModules)) {
    if (path.endsWith(filename)) {
      const entries = mod.entries || (Array.isArray(mod.default) ? mod.default : (mod.default as { entries?: MateriEntry[] })?.entries);
      if (Array.isArray(entries)) {
        const found = entries.find((m) => m.subtopic === subtopic);
        if (found) return found;
      }
    }
  }
  return undefined;
}
