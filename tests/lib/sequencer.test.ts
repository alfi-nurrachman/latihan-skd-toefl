import { describe, expect, it, vi } from 'vitest';
import { buildListeningSteps, createListeningRunner, resumePoint } from '../../src/lib/listening/sequencer';
import type { Passage, Question } from '../../src/types';
import type { Speaker } from '../../src/lib/tts';

const qA: Question = {
  id: 'a1', exam: 'toefl', section: 'listening', subtopic: 's', difficulty: 1, pool: 'package', part: 'A',
  stem: '', options: [], answer: 'A', explanation: '',
  audio: { script: [{ speaker: 'man', text: 'Hi' }, { speaker: 'woman', text: 'Hello' }], questionSpoken: 'What did he say?' },
};
const passage: Passage = {
  id: 'p1', exam: 'toefl', section: 'listening', part: 'B', title: 'T', pool: 'package',
  script: [{ speaker: 'man', text: 'Long talk' }],
};
const bq = (n: number): Question => ({
  id: `b${n}`, exam: 'toefl', section: 'listening', subtopic: 's', difficulty: 1, pool: 'package', part: 'B',
  stem: '', options: [], answer: 'A', explanation: '', passageId: 'p1', audio: { questionSpoken: `Q${n}?` },
});
const questions = [qA, bq(1), bq(2), bq(3), bq(4)];

describe('buildListeningSteps', () => {
  const steps = buildListeningSteps(questions, [passage]);
  it('builds 12 steps in order', () => {
    expect(steps).toHaveLength(12);
    expect(steps.map((s) => s.kind)).toEqual([
      'speak', 'speak', 'answer',
      'speak',
      'speak', 'answer', 'speak', 'answer', 'speak', 'answer', 'speak', 'answer',
    ]);
    expect(steps[0]).toMatchObject({ group: 'a1', questionIds: ['a1'], utterances: qA.audio!.script });
    expect(steps[1]).toMatchObject({ utterances: [{ speaker: 'narrator', text: 'What did he say?' }], group: 'a1' });
    expect(steps[2]).toEqual({ kind: 'answer', questionId: 'a1', ms: 12000, group: 'a1' });
    expect(steps[3]).toMatchObject({ group: 'p1', questionIds: ['b1', 'b2', 'b3', 'b4'] });
    expect(steps[4]).toMatchObject({ group: 'p1', utterances: [{ speaker: 'narrator', text: 'Q1?' }] });
    expect(steps[5]).toMatchObject({ kind: 'answer', questionId: 'b1', group: 'p1', ms: 12000 });
  });
});

describe('resumePoint', () => {
  const steps = buildListeningSteps(questions, [passage]);
  it('mid passage script locks all 4 and skips to after group', () => {
    expect(resumePoint(steps, 3)).toEqual({ index: 12, lock: ['b1', 'b2', 'b3', 'b4'] });
  });
  it('in Part A answer step locks that question and continues at next group', () => {
    expect(resumePoint(steps, 2)).toEqual({ index: 3, lock: ['a1'] });
  });
  it('skips already answered questions in a passage', () => {
    expect(resumePoint(steps, 6)).toEqual({ index: 12, lock: ['b2', 'b3', 'b4'] });
  });
  it('past the end gives nothing to lock', () => {
    expect(resumePoint(steps, 12)).toEqual({ index: 12, lock: [] });
  });
});

function fake() {
  const resolvers: Array<() => void> = [];
  const speaker: Speaker = {
    speak: vi.fn(() => new Promise<void>((r) => { resolvers.push(r); })),
    cancel: vi.fn(() => { resolvers.splice(0).forEach((r) => r()); }),
    available: () => true,
  };
  const waits: number[] = [];
  const wait = vi.fn((ms: number) => { waits.push(ms); return Promise.resolve(); });
  return { speaker, wait, waits, resolvers };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('createListeningRunner', () => {
  it('runs steps in order, waits 12000, calls onDone once', async () => {
    const f = fake();
    const onStep = vi.fn();
    const onDone = vi.fn();
    const steps = buildListeningSteps([qA], []);
    (f.speaker.speak as any).mockImplementation(() => Promise.resolve());
    const r = createListeningRunner({ steps, speaker: f.speaker, startIndex: 0, wait: f.wait, onStep, onDone });
    r.start();
    await tick();
    expect(onStep.mock.calls.map((c) => c[0])).toEqual([0, 1, 2]);
    expect(f.waits).toEqual([12000]);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('pause cancels active step and resume restarts it', async () => {
    const f = fake();
    const onDone = vi.fn();
    const steps = buildListeningSteps([qA], []);
    const r = createListeningRunner({ steps, speaker: f.speaker, startIndex: 0, wait: f.wait, onStep: vi.fn(), onDone });
    r.start();
    await tick();
    expect(f.speaker.speak).toHaveBeenCalledTimes(1);
    r.pause();
    await tick();
    expect(f.speaker.cancel).toHaveBeenCalled();
    expect(f.speaker.speak).toHaveBeenCalledTimes(1);
    r.resume();
    await tick();
    expect(f.speaker.speak).toHaveBeenCalledTimes(2);
    expect((f.speaker.speak as any).mock.calls[1][0]).toEqual(qA.audio!.script);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('pauses on speak error, then resume replays the step and finishes', async () => {
    const f = fake();
    const onStep = vi.fn();
    const onDone = vi.fn();
    const onError = vi.fn();
    const steps = buildListeningSteps([qA], []);
    const err = new Error('tts');
    (f.speaker.speak as any).mockImplementationOnce(() => Promise.reject(err)).mockImplementation(() => Promise.resolve());
    const r = createListeningRunner({ steps, speaker: f.speaker, startIndex: 0, wait: f.wait, onStep, onDone, onError });
    r.start();
    await tick();
    expect(onError).toHaveBeenCalledWith(0, err);
    expect(onStep.mock.calls.map((c) => c[0])).toEqual([0]);
    expect(f.speaker.speak).toHaveBeenCalledTimes(1);
    expect(f.waits).toEqual([]);
    expect(onDone).not.toHaveBeenCalled();
    r.resume();
    await tick();
    expect((f.speaker.speak as any).mock.calls[1][0]).toEqual(qA.audio!.script);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(f.waits).toEqual([12000]);
  });

  it('stop prevents further onStep/onDone', async () => {
    const f = fake();
    const onStep = vi.fn();
    const onDone = vi.fn();
    const steps = buildListeningSteps([qA], []);
    const r = createListeningRunner({ steps, speaker: f.speaker, startIndex: 0, wait: f.wait, onStep, onDone });
    r.start();
    await tick();
    r.stop();
    await tick();
    r.resume();
    await tick();
    expect(onStep.mock.calls.map((c) => c[0])).toEqual([0]);
    expect(onDone).not.toHaveBeenCalled();
  });
});
