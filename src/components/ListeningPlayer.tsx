import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/AppStore';
import { createSpeaker, ttsAvailable } from '../lib/tts';
import type { Passage, Question, Utterance } from '../types';

const RATES = [0.8, 1, 1.2];
const SPEAKER_LABEL: Record<Utterance['speaker'], string> = { man: 'Pria', woman: 'Wanita', narrator: 'Narator' };

interface Props {
  question: Question;
  passage?: Passage;
  /** Transkrip hanya tampil setelah pengguna mengecek jawaban. */
  revealed: boolean;
}

export default function ListeningPlayer({ question, passage, revealed }: Props) {
  const { state } = useApp();
  const speaker = useMemo(() => createSpeaker(state.settings), [state.settings]);
  const [rate, setRate] = useState(state.settings.rate);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const token = useRef(0);
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    ttsAvailable().then((a) => live && setAvailable(a));
    return () => { live = false; };
  }, []);

  const script = (passage?.script ?? question.audio?.script ?? []) as Utterance[];
  const spoken = question.audio?.questionSpoken ?? '';
  const sequence: Utterance[][] = [script, spoken ? [{ speaker: 'narrator', text: spoken }] : []];

  const stop = () => {
    token.current++;
    speaker.cancel();
    setPlaying(false);
  };

  const play = async () => {
    stop();
    const mine = token.current;
    setFailed(false);
    setPlaying(true);
    try {
      for (const part of sequence) {
        if (token.current !== mine) return;
        if (part.length) await speaker.speak(part, { rate });
      }
    } catch {
      if (token.current === mine) setFailed(true);
    }
    if (token.current === mine) setPlaying(false);
  };

  useEffect(() => () => { token.current++; speaker.cancel(); }, [speaker, question.id]);

  if (available === null) {
    return <div data-slot="listening-player" className="mb-3 rounded-lg border border-line p-3 text-sm text-muted">Memuat suara...</div>;
  }
  if (!available) {
    return (
      <div data-slot="listening-player" role="alert" className="mb-3 rounded-lg border border-line p-3 text-sm text-muted">
        Suara bahasa Inggris tidak tersedia di browser ini, sehingga audio tidak dapat diputar. Coba browser lain atau pasang suara en-US di sistem Anda.
      </div>
    );
  }

  return (
    <div data-slot="listening-player" className="mb-3 rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="rounded-lg bg-accent px-4 py-2 text-accent-ink" onClick={playing ? stop : play}>
          {playing ? 'Berhenti' : 'Putar audio'}
        </button>
        <button type="button" className="rounded-lg border border-line px-4 py-2 disabled:opacity-50" disabled={!playing} onClick={play}>
          Putar ulang
        </button>
        <label className="text-sm">
          Kecepatan{' '}
          <select className="rounded border border-line bg-surface px-2 py-1" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
            {RATES.map((r) => (
              <option key={r} value={r}>{r}x</option>
            ))}
          </select>
        </label>
      </div>
      {failed ? <p role="alert" className="mt-2 text-sm text-danger">Audio gagal diputar. Coba lagi.</p> : null}
      {revealed ? (
        <div className="mt-3 text-sm" aria-label="Transkrip">
          <h3 className="font-semibold">Transkrip</h3>
          <ul className="mt-1 space-y-1">
            {sequence.flat().map((u, i) => (
              <li key={i}><span className="font-medium">{SPEAKER_LABEL[u.speaker]}:</span> {u.text}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
