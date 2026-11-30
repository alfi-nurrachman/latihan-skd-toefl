import { ContentFile, Question, Passage } from '../types';
import { SUBTOPICS, EXAM_SECTIONS } from './subtopics';

export function validateContent(files: ContentFile[]): string[] {
  const errors: string[] = [];

  const allQuestions: Question[] = [];
  const allPassages: Passage[] = [];

  for (const file of files) {
    if (file.questions) {
      allQuestions.push(...file.questions);
    }
    if (file.passages) {
      allPassages.push(...file.passages);
    }
  }

  // 1. Check ID uniqueness
  const questionIdSet = new Set<string>();
  for (const q of allQuestions) {
    if (questionIdSet.has(q.id)) {
      errors.push(`Duplicate question id: "${q.id}"`);
    } else {
      questionIdSet.add(q.id);
    }
  }

  const passageMap = new Map<string, Passage>();
  for (const p of allPassages) {
    if (passageMap.has(p.id)) {
      errors.push(`Duplicate passage id: "${p.id}"`);
    } else {
      passageMap.set(p.id, p);
    }
  }

  // Helper for XSS check
  const hasScriptOrEvent = (content?: string): boolean => {
    if (!content) return false;
    return /<script/i.test(content) || /\bon\w+\s*=/i.test(content);
  };

  // Map to count questions per passage
  const passageQuestionCount = new Map<string, number>();

  // 2. Validate questions individually
  for (const q of allQuestions) {
    // Exam & Section validity
    const allowedSections = EXAM_SECTIONS[q.exam];
    if (!allowedSections || !allowedSections.includes(q.section)) {
      errors.push(`[${q.id}] Section "${q.section}" is invalid for exam "${q.exam}"`);
    }

    // Subtopic validity
    const validSubtopics = SUBTOPICS[q.section];
    if (!validSubtopics || !validSubtopics.some((s) => s.id === q.subtopic)) {
      errors.push(`[${q.id}] Subtopic "${q.subtopic}" not found in SUBTOPICS for section "${q.section}"`);
    }

    // Options & Answers
    const optKeys = (q.options || []).map((o) => o.key);
    if (q.exam === 'skd') {
      if (q.section === 'twk' || q.section === 'tiu') {
        const expectedKeys = ['A', 'B', 'C', 'D', 'E'];
        if (
          q.options?.length !== 5 ||
          optKeys.join(',') !== expectedKeys.join(',')
        ) {
          errors.push(`[${q.id}] SKD TWK/TIU must have exactly 5 options (A-E)`);
        }
        if (!q.answer || !expectedKeys.includes(q.answer)) {
          errors.push(`[${q.id}] SKD TWK/TIU answer must be one of options (A-E), got "${q.answer}"`);
        }
      } else if (q.section === 'tkp') {
        if (q.answer !== undefined && q.answer !== null && q.answer !== '') {
          errors.push(`[${q.id}] TKP questions must not have an answer field, got "${q.answer}"`);
        }
        if (q.options?.length !== 5) {
          errors.push(`[${q.id}] TKP must have exactly 5 options`);
        } else {
          const scores = q.options.map((o) => o.score).sort((a, b) => (a ?? 0) - (b ?? 0));
          if (JSON.stringify(scores) !== JSON.stringify([1, 2, 3, 4, 5])) {
            errors.push(`[${q.id}] TKP option scores must be exactly {1, 2, 3, 4, 5}`);
          }
        }
      }
    } else if (q.exam === 'toefl') {
      const expectedKeys = ['A', 'B', 'C', 'D'];
      if (
        q.options?.length !== 4 ||
        optKeys.join(',') !== expectedKeys.join(',')
      ) {
        errors.push(`[${q.id}] TOEFL must have exactly 4 options (A-D)`);
      }
      if (!q.answer || !expectedKeys.includes(q.answer)) {
        errors.push(`[${q.id}] TOEFL answer must be one of options (A-D), got "${q.answer}"`);
      }
    }

    // Part is mandatory for listening and structure questions
    if (q.section === 'listening' && !(q.part === 'A' || q.part === 'B' || q.part === 'C')) {
      errors.push(`[${q.id}] Listening question must have part "A", "B" or "C", got "${q.part}"`);
    }
    if (q.section === 'structure' && !(q.part === 'structure' || q.part === 'written-expression')) {
      errors.push(`[${q.id}] Structure question must have part "structure" or "written-expression", got "${q.part}"`);
    }

    // Written Expression
    if (q.section === 'structure' && q.part === 'written-expression') {
      const markerRegex = /\{([ABCD]):([^}]+)\}/g;
      const markers: Record<string, string> = {};
      let match: RegExpExecArray | null;
      while ((match = markerRegex.exec(q.stem)) !== null) {
        const letter = match[1];
        const text = match[2];
        if (markers[letter]) {
          errors.push(`[${q.id}] Duplicate marker {${letter}:} in written-expression stem`);
        }
        markers[letter] = text;
      }

      for (const letter of ['A', 'B', 'C', 'D']) {
        if (!markers[letter]) {
          errors.push(`[${q.id}] Missing marker {${letter}:...} in written-expression stem`);
        }
      }

      // Check options match markers text
      for (const opt of q.options || []) {
        if (markers[opt.key] !== undefined && opt.text !== markers[opt.key]) {
          errors.push(
            `[${q.id}] Option ${opt.key} text "${opt.text}" does not match stem marker "${markers[opt.key]}"`
          );
        }
      }
    }

    // Listening
    if (q.section === 'listening') {
      if (q.part === 'A') {
        if (!q.audio?.script || q.audio.script.length === 0) {
          errors.push(`[${q.id}] Listening Part A requires audio.script`);
        }
        if (!q.audio?.questionSpoken || q.audio.questionSpoken.trim().length === 0) {
          errors.push(`[${q.id}] Listening Part A requires audio.questionSpoken`);
        }
      } else if (q.part === 'B' || q.part === 'C') {
        if (q.audio?.script) {
          errors.push(`[${q.id}] Listening Part B/C must not have audio.script on question`);
        }
        if (!q.passageId) {
          errors.push(`[${q.id}] Listening Part B/C requires passageId`);
        } else {
          const passage = passageMap.get(q.passageId);
          if (!passage) {
            errors.push(`[${q.id}] Passage "${q.passageId}" not found`);
          } else {
            if (passage.section !== 'listening' || passage.part !== q.part) {
              errors.push(
                `[${q.id}] Passage "${q.passageId}" must be listening part "${q.part}", got "${passage.section}"/"${passage.part}"`
              );
            }
            if (!passage.script || passage.script.length === 0) {
              errors.push(`[${q.id}] Passage "${q.passageId}" must have script`);
            }
          }
        }
      }
    }

    // Reading
    if (q.section === 'reading') {
      if (!q.passageId) {
        errors.push(`[${q.id}] Reading question requires passageId`);
      } else {
        const passage = passageMap.get(q.passageId);
        if (!passage) {
          errors.push(`[${q.id}] Passage "${q.passageId}" not found`);
        } else {
          if (passage.section !== 'reading') {
            errors.push(`[${q.id}] Passage "${q.passageId}" is not a reading passage`);
          }
          if (!passage.text || passage.text.trim().length === 0) {
            errors.push(`[${q.id}] Reading passage "${q.passageId}" must have text`);
          }
        }
      }
    }

    // Count passage questions
    if (q.passageId) {
      passageQuestionCount.set(
        q.passageId,
        (passageQuestionCount.get(q.passageId) || 0) + 1
      );
    }

    // Pool & Packages
    if (q.pool === 'package') {
      if (!q.packages || q.packages.length === 0) {
        errors.push(`[${q.id}] pool: "package" requires non-empty packages array`);
      }
    } else if (q.pool === 'practice') {
      if (q.packages && q.packages.length > 0) {
        errors.push(`[${q.id}] pool: "practice" must not have packages`);
      }
    }

    // SVG / Figure safety
    if (hasScriptOrEvent(q.figure)) {
      errors.push(`[${q.id}] figure contains unsafe <script> or on* event handler`);
    }
    for (const opt of q.options || []) {
      if (hasScriptOrEvent(opt.svg)) {
        errors.push(`[${q.id}] option ${opt.key} svg contains unsafe <script> or on* event handler`);
      }
    }

    // Explanation length >= 40
    if (!q.explanation || q.explanation.trim().length < 40) {
      errors.push(`[${q.id}] explanation must be at least 40 characters long`);
    }
  }

  // 3. Validate passages
  for (const p of allPassages) {
    if (hasScriptOrEvent(p.text)) {
      errors.push(`[Passage ${p.id}] text contains unsafe <script> or on* handler`);
    }

    if (p.pool === 'package') {
      if (!p.packages || p.packages.length === 0) {
        errors.push(`[Passage ${p.id}] pool: "package" requires non-empty packages array`);
      }
    } else if (p.pool === 'practice') {
      if (p.packages && p.packages.length > 0) {
        errors.push(`[Passage ${p.id}] pool: "practice" must not have packages`);
      }
    }

    const count = passageQuestionCount.get(p.id) || 0;
    if (p.section === 'listening' && (p.part === 'B' || p.part === 'C')) {
      if (count !== 4) {
        errors.push(`[Passage ${p.id}] Listening ${p.part} passage must have exactly 4 questions, found ${count}`);
      }
    } else if (p.section === 'reading') {
      if (count !== 10) {
        errors.push(`[Passage ${p.id}] Reading passage must have exactly 10 questions, found ${count}`);
      }
    }
  }

  // 4. Validate package completeness per (exam, section, packageNo)
  // Only sections that have package questions must match the format count
  type PkgKey = string; // `${exam}:${section}:${pkgNo}`
  const packageGroups = new Map<PkgKey, Question[]>();

  for (const q of allQuestions) {
    if (q.pool === 'package' && q.packages) {
      for (const pkgNo of q.packages) {
        const key = `${q.exam}:${q.section}:${pkgNo}`;
        if (!packageGroups.has(key)) {
          packageGroups.set(key, []);
        }
        packageGroups.get(key)!.push(q);
      }
    }
  }

  for (const [key, questions] of packageGroups.entries()) {
    const [exam, section, pkgNoStr] = key.split(':');
    const pkgNo = Number(pkgNoStr);

    // If all questions are draft: true, incomplete package is allowed
    const allDraft = questions.every((q) => q.draft === true);
    if (allDraft) {
      continue;
    }

    if (exam === 'skd') {
      if (section === 'twk' && questions.length !== 30) {
        errors.push(`Paket ${pkgNo} SKD TWK tidak lengkap: diharapkan 30 soal, didapat ${questions.length}`);
      } else if (section === 'tiu' && questions.length !== 35) {
        errors.push(`Paket ${pkgNo} SKD TIU tidak lengkap: diharapkan 35 soal, didapat ${questions.length}`);
      } else if (section === 'tkp' && questions.length !== 45) {
        errors.push(`Paket ${pkgNo} SKD TKP tidak lengkap: diharapkan 45 soal, didapat ${questions.length}`);
      }
    } else if (exam === 'toefl') {
      if (section === 'reading') {
        if (questions.length !== 50) {
          errors.push(`Paket ${pkgNo} TOEFL Reading tidak lengkap: diharapkan 50 soal, didapat ${questions.length}`);
        }
      } else if (section === 'structure') {
        const structCount = questions.filter((q) => q.part === 'structure').length;
        const weCount = questions.filter((q) => q.part === 'written-expression').length;
        if (structCount !== 15 || weCount !== 25) {
          errors.push(
            `Paket ${pkgNo} TOEFL Structure tidak lengkap: diharapkan 15 structure & 25 written-expression, didapat ${structCount} & ${weCount}`
          );
        }
      } else if (section === 'listening') {
        const partACount = questions.filter((q) => q.part === 'A').length;
        const partBCount = questions.filter((q) => q.part === 'B').length;
        const partCCount = questions.filter((q) => q.part === 'C').length;
        if (partACount !== 30 || partBCount !== 8 || partCCount !== 12) {
          errors.push(
            `Paket ${pkgNo} TOEFL Listening tidak lengkap: diharapkan 30 Part A, 8 Part B, 12 Part C, didapat ${partACount}, ${partBCount}, ${partCCount}`
          );
        }
      }
    }
  }

  return errors;
}
