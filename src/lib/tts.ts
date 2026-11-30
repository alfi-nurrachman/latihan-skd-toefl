import type { Utterance } from '../types';
import type { Settings } from './storage';

export interface Speaker {
  speak(u: Utterance[], opts: { rate: number }): Promise<void>;
  cancel(): void;
  available(): boolean;
}

export interface PickedVoices {
  man?: SpeechSynthesisVoice;
  woman?: SpeechSynthesisVoice;
  narrator?: SpeechSynthesisVoice;
  pitchFallback: boolean;
}

export const PITCH_MAN = 0.8;
export const PITCH_WOMAN = 1.25;

function defaultSynth(): SpeechSynthesis | undefined {
  return typeof window !== 'undefined' ? window.speechSynthesis : undefined;
}

export function isEnglish(v: SpeechSynthesisVoice): boolean {
  return v.lang.replace('_', '-').toLowerCase().startsWith('en');
}

export function getVoices(synth: SpeechSynthesis | undefined = defaultSynth()): Promise<SpeechSynthesisVoice[]> {
  if (!synth) return Promise.resolve([]);
  const now = synth.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout>;
    const finish = () => {
      clearTimeout(timer);
      synth.removeEventListener('voiceschanged', onChange);
      resolve(synth.getVoices());
    };
    const onChange = () => {
      if (synth.getVoices().length > 0) finish();
    };
    synth.addEventListener('voiceschanged', onChange);
    timer = setTimeout(finish, 2000);
  });
}

const FEMALE = /female|woman|samantha|victoria|karen|zira|susan|allison|ava\b|serena|tessa|moira|fiona|kate|hazel|jenny|aria|emma|joanna|salli/i;
const MALE = /\bmale|\bman\b|daniel|alex\b|fred|david|mark\b|tom\b|george|guy\b|james|oliver|ryan|aaron|arthur|matthew|brian/i;

export async function ttsAvailable(synth: SpeechSynthesis | undefined = defaultSynth()): Promise<boolean> {
  if (!synth) return false;
  return (await getVoices(synth)).some(isEnglish);
}

export function pickVoices(voices: SpeechSynthesisVoice[], settings: Settings): PickedVoices {
  // en-US first, then other English variants
  const en = voices.filter(isEnglish).sort((a, b) => Number(b.lang.replace('_', '-') === 'en-US') - Number(a.lang.replace('_', '-') === 'en-US'));
  const byName = (n?: string) => (n ? en.find((v) => v.name === n) : undefined);
  const isFemale = (v: SpeechSynthesisVoice) => FEMALE.test(v.name);
  const isMale = (v: SpeechSynthesisVoice) => !isFemale(v) && MALE.test(v.name);

  let man = byName(settings.voiceMan);
  let woman = byName(settings.voiceWoman);
  if (!man) man = en.find((v) => isMale(v) && v !== woman);
  if (!woman) woman = en.find((v) => isFemale(v) && v !== man);
  if (!man) man = en.find((v) => v !== woman) ?? woman;
  if (!woman) woman = en.find((v) => v !== man) ?? man;
  const narrator = byName(settings.voiceNarrator) ?? en[0];
  return { man, woman, narrator, pitchFallback: !!man && !!woman && man === woman };
}

export function createSpeaker(settings: Settings, synth: SpeechSynthesis | undefined = defaultSynth()): Speaker {
  let cancelled = false;
  let generation = 0;
  let pending: (() => void) | null = null;

  return {
    available() {
      return !!synth && synth.getVoices().some(isEnglish);
    },
    cancel() {
      cancelled = true;
      generation++;
      synth?.cancel();
      const p = pending;
      pending = null;
      p?.();
    },
    async speak(utterances, opts) {
      if (!synth || utterances.length === 0) return;
      const myGen = generation;
      const voices = await getVoices(synth);
      if (generation !== myGen) return; // cancelled while waiting for voices
      const picked = pickVoices(voices, settings);
      cancelled = false;
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const finish = (err?: unknown) => {
          if (settled) return;
          settled = true;
          pending = null;
          if (err) reject(err);
          else resolve();
        };
        pending = () => finish();
        utterances.forEach((u, i) => {
          const ut = new SpeechSynthesisUtterance(u.text);
          ut.lang = 'en-US';
          ut.rate = opts.rate;
          ut.voice = picked[u.speaker] ?? null;
          ut.pitch = picked.pitchFallback ? (u.speaker === 'man' ? PITCH_MAN : u.speaker === 'woman' ? PITCH_WOMAN : 1) : 1;
          if (i === utterances.length - 1) ut.onend = () => finish();
          ut.onerror = (e) => {
            const code = (e as SpeechSynthesisErrorEvent).error;
            if (cancelled || code === 'interrupted' || code === 'canceled') finish();
            else finish(new Error(`TTS error: ${code}`));
          };
          synth.speak(ut);
        });
      });
    },
  };
}
