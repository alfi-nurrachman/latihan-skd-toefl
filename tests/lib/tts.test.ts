import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSpeaker, getVoices, pickVoices, ttsAvailable } from '../../src/lib/tts';

const v = (name: string, lang = 'en-US') => ({ name, lang, voiceURI: name, localService: true, default: false }) as SpeechSynthesisVoice;

class FakeSynth {
  voices: SpeechSynthesisVoice[];
  listeners: Array<() => void> = [];
  spoken: any[] = [];
  constructor(voices: SpeechSynthesisVoice[] = []) { this.voices = voices; }
  getVoices() { return this.voices; }
  addEventListener(_: string, cb: () => void) { this.listeners.push(cb); }
  removeEventListener(_: string, cb: () => void) { this.listeners = this.listeners.filter((l) => l !== cb); }
  speak(u: any) { this.spoken.push(u); }
  cancel() { this.cancelled = true; }
  cancelled = false;
  fire() { this.listeners.slice().forEach((l) => l()); }
}
const asSynth = (s: FakeSynth) => s as unknown as SpeechSynthesis;

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('getVoices', () => {
  it('returns immediately when voices exist', async () => {
    expect(await getVoices(asSynth(new FakeSynth([v('A')])))).toHaveLength(1);
  });
  it('waits for voiceschanged', async () => {
    const s = new FakeSynth();
    const p = getVoices(asSynth(s));
    s.voices = [v('A')];
    s.fire();
    expect(await p).toHaveLength(1);
  });
  it('times out after 2000ms with []', async () => {
    vi.useFakeTimers();
    const p = getVoices(asSynth(new FakeSynth()));
    await vi.advanceTimersByTimeAsync(2000);
    expect(await p).toEqual([]);
  });
});

describe('pickVoices', () => {
  it('picks distinct en-US voices for man/woman when >=2', () => {
    const r = pickVoices([v('Daniel'), v('Samantha'), v('Amelie', 'fr-FR')], { rate: 1, theme: 'system' });
    expect(r.man?.name).toBe('Daniel');
    expect(r.woman?.name).toBe('Samantha');
    expect(r.pitchFallback).toBe(false);
  });
  it('falls back to first two en voices when names are unknown', () => {
    const r = pickVoices([v('Foo', 'en-GB'), v('Bar', 'en-AU')], { rate: 1, theme: 'system' });
    expect(r.man?.name).not.toBe(r.woman?.name);
    expect(r.pitchFallback).toBe(false);
  });
  it('uses saved voice names', () => {
    const r = pickVoices([v('Daniel'), v('Samantha'), v('Zed')], { rate: 1, theme: 'system', voiceMan: 'Zed', voiceNarrator: 'Samantha' });
    expect(r.man?.name).toBe('Zed');
    expect(r.narrator?.name).toBe('Samantha');
  });
  it('single voice sets pitchFallback', () => {
    const r = pickVoices([v('Solo')], { rate: 1, theme: 'system' });
    expect(r.man?.name).toBe('Solo');
    expect(r.woman?.name).toBe('Solo');
    expect(r.pitchFallback).toBe(true);
  });
});

describe('createSpeaker', () => {
  const settings = { rate: 1, theme: 'system' as const };
  it('available() false without en voices', () => {
    expect(createSpeaker(settings, asSynth(new FakeSynth([v('Amelie', 'fr-FR')]))).available()).toBe(false);
    expect(createSpeaker(settings, undefined).available()).toBe(false);
  });
  it('available() true with en voice', () => {
    expect(createSpeaker(settings, asSynth(new FakeSynth([v('Solo')]))).available()).toBe(true);
  });
  it('speaks with pitch fallback and resolves on last onend', async () => {
    const s = new FakeSynth([v('Solo')]);
    class U { text: string; lang = ''; rate = 1; pitch = 1; voice: any = null; onend: any; onerror: any; constructor(t: string) { this.text = t; } }
    vi.stubGlobal('SpeechSynthesisUtterance', U);
    const sp = createSpeaker(settings, asSynth(s));
    let done = false;
    const p = sp.speak([{ speaker: 'man', text: 'a' }, { speaker: 'woman', text: 'b' }, { speaker: 'narrator', text: 'c' }], { rate: 0.8 }).then(() => { done = true; });
    await new Promise((r) => setTimeout(r, 0));
    expect(s.spoken).toHaveLength(3);
    expect(s.spoken.map((u) => u.pitch)).toEqual([0.8, 1.25, 1]);
    expect(s.spoken[0].rate).toBe(0.8);
    expect(s.spoken[0].lang).toBe('en-US');
    await new Promise((r) => setTimeout(r, 0));
    expect(done).toBe(false);
    s.spoken[2].onend();
    await p;
    expect(done).toBe(true);
  });
  it('rejects on error but resolves interrupted after cancel', async () => {
    const s = new FakeSynth([v('Solo')]);
    class U { text: string; lang = ''; rate = 1; pitch = 1; voice: any = null; onend: any; onerror: any; constructor(t: string) { this.text = t; } }
    vi.stubGlobal('SpeechSynthesisUtterance', U);
    const sp = createSpeaker(settings, asSynth(s));
    const p1 = sp.speak([{ speaker: 'man', text: 'a' }], { rate: 1 });
    await new Promise((r) => setTimeout(r, 0));
    s.spoken[0].onerror({ error: 'synthesis-failed' });
    await expect(p1).rejects.toBeTruthy();
    const p2 = sp.speak([{ speaker: 'man', text: 'a' }], { rate: 1 });
    await new Promise((r) => setTimeout(r, 0));
    sp.cancel();
    s.spoken[1].onerror({ error: 'interrupted' });
    await expect(p2).resolves.toBeUndefined();
  });
  it('cancel() during the getVoices wait prevents any speech', async () => {
    const s = new FakeSynth([]);
    class U { text: string; lang = ''; rate = 1; pitch = 1; voice: any = null; onend: any; onerror: any; constructor(t: string) { this.text = t; } }
    vi.stubGlobal('SpeechSynthesisUtterance', U);
    const sp = createSpeaker(settings, asSynth(s));
    const p = sp.speak([{ speaker: 'man', text: 'a' }], { rate: 1 });
    await new Promise((r) => setTimeout(r, 0));
    sp.cancel();
    s.voices = [v('Solo')];
    s.fire();
    await expect(p).resolves.toBeUndefined();
    expect(s.spoken).toHaveLength(0);
  });
});

describe('ttsAvailable', () => {
  it('resolves true once voiceschanged brings an en-US voice', async () => {
    const s = new FakeSynth();
    const p = ttsAvailable(asSynth(s));
    s.voices = [v('Solo')];
    s.fire();
    expect(await p).toBe(true);
  });
  it('false without synth or en voices', async () => {
    expect(await ttsAvailable(undefined)).toBe(false);
    expect(await ttsAvailable(asSynth(new FakeSynth([v('Amelie', 'fr-FR')])))).toBe(false);
  });
});
