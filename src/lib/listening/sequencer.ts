import type { Passage, Question, Utterance } from '../../types';
import type { Speaker } from '../tts';

export const ANSWER_MS = 12000;

export type ListeningStep =
  | { kind: 'speak'; utterances: Utterance[]; questionIds: string[]; group: string }
  | { kind: 'answer'; questionId: string; ms: number; group: string };

const narrate = (text: string): Utterance[] => [{ speaker: 'narrator', text }];

export function buildListeningSteps(questions: Question[], passages: Passage[]): ListeningStep[] {
  const steps: ListeningStep[] = [];
  const done = new Set<string>();
  for (const q of questions) {
    if (q.passageId) {
      if (done.has(q.passageId)) continue;
      done.add(q.passageId);
      const passage = passages.find((p) => p.id === q.passageId);
      const group = questions.filter((x) => x.passageId === q.passageId);
      steps.push({ kind: 'speak', utterances: passage?.script ?? [], questionIds: group.map((x) => x.id), group: q.passageId });
      for (const gq of group) {
        steps.push({ kind: 'speak', utterances: narrate(gq.audio?.questionSpoken ?? ''), questionIds: [gq.id], group: q.passageId });
        steps.push({ kind: 'answer', questionId: gq.id, ms: ANSWER_MS, group: q.passageId });
      }
    } else {
      steps.push({ kind: 'speak', utterances: q.audio?.script ?? [], questionIds: [q.id], group: q.id });
      steps.push({ kind: 'speak', utterances: narrate(q.audio?.questionSpoken ?? ''), questionIds: [q.id], group: q.id });
      steps.push({ kind: 'answer', questionId: q.id, ms: ANSWER_MS, group: q.id });
    }
  }
  return steps;
}

/** After a reload: lock unfinished questions of the started group, continue at the next group. */
export function resumePoint(steps: ListeningStep[], savedIndex: number): { index: number; lock: string[] } {
  if (savedIndex >= steps.length || savedIndex < 0) return { index: steps.length, lock: [] };
  const group = steps[savedIndex].group;
  const lock: string[] = [];
  let index = steps.length;
  steps.forEach((s, i) => {
    if (s.group === group) {
      if (s.kind === 'answer' && i >= savedIndex) lock.push(s.questionId);
    } else if (i > savedIndex && index === steps.length) {
      index = i;
    }
  });
  return { index, lock };
}

export interface RunnerOptions {
  steps: ListeningStep[];
  speaker: Speaker;
  startIndex: number;
  wait: (ms: number, signal: AbortSignal) => Promise<void>;
  onStep: (i: number) => void;
  onDone: () => void;
  rate?: number;
  onError?: (i: number, err: unknown) => void;
}

export function createListeningRunner(o: RunnerOptions) {
  let index = o.startIndex;
  let controller: AbortController | null = null;
  let announce = true;
  let stopped = false;

  const run = async (ctl: AbortController) => {
    while (index < o.steps.length) {
      if (ctl.signal.aborted) return;
      const step = o.steps[index];
      if (announce) o.onStep(index);
      announce = true;
      try {
        if (step.kind === 'speak') await o.speaker.speak(step.utterances, { rate: o.rate ?? 1 });
        else await o.wait(step.ms, ctl.signal);
      } catch (err) {
        if (ctl.signal.aborted) return;
        // stay on this step; resume() replays it from the start
        controller = null;
        o.onError?.(index, err);
        return;
      }
      if (ctl.signal.aborted) return;
      index++;
    }
    if (!ctl.signal.aborted) {
      controller = null;
      o.onDone();
    }
  };

  const begin = () => {
    if (stopped) return;
    controller?.abort();
    const ctl = new AbortController();
    controller = ctl;
    void run(ctl);
  };
  const halt = () => {
    controller?.abort();
    controller = null;
    o.speaker.cancel();
  };

  return {
    start() {
      announce = true;
      begin();
    },
    pause() {
      halt();
    },
    resume() {
      announce = false;
      begin();
    },
    stop() {
      stopped = true;
      halt();
      index = o.steps.length;
    },
  };
}
