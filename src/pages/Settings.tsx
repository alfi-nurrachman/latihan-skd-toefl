import { ChangeEvent, useEffect, useRef, useState } from 'react';
import Modal from '../components/Modal';
import { useApp } from '../state/AppStore';
import { createSpeaker, getVoices, isEnglish } from '../lib/tts';
import { DEFAULT_STATE, exportState, importState } from '../lib/storage';

const THEMES = [
  { value: 'system', label: 'Ikuti sistem' },
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
] as const;

const ROLES = [
  { key: 'voiceMan', label: 'Suara pria', speaker: 'man', sample: 'Hello, this is the man speaking.' },
  { key: 'voiceWoman', label: 'Suara wanita', speaker: 'woman', sample: 'Hello, this is the woman speaking.' },
  { key: 'voiceNarrator', label: 'Suara narator', speaker: 'narrator', sample: 'Question number one. What does the man mean?' },
] as const;
const RATES = [0.8, 1, 1.2];

function VoiceSettings() {
  const { state, update } = useApp();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null);
  useEffect(() => {
    let live = true;
    getVoices().then((v) => live && setVoices(v.filter(isEnglish)));
    return () => { live = false; };
  }, []);
  const set = (patch: Partial<typeof state.settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const test = (role: (typeof ROLES)[number]) => {
    const sp = createSpeaker(state.settings);
    sp.cancel();
    sp.speak([{ speaker: role.speaker, text: role.sample }], { rate: state.settings.rate }).catch(() => {});
  };
  const field = 'rounded border border-line bg-surface px-2 py-1 text-sm';

  return (
    <section className="rounded-xl border border-line bg-surface p-5" aria-labelledby="suara-h">
      <h2 id="suara-h" className="text-lg font-semibold">Suara</h2>
      {voices === null ? (
        <p className="mt-2 text-sm text-muted">Memuat daftar suara...</p>
      ) : voices.length === 0 ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          Suara bahasa Inggris (en-US) tidak tersedia di browser ini, sehingga audio listening tidak dapat diputar. Coba browser lain atau pasang suara en-US di sistem Anda.
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          {ROLES.map((r) => (
            <div key={r.key} className="flex flex-wrap items-center gap-2">
              <label className="w-36 text-sm" htmlFor={`v-${r.key}`}>{r.label}</label>
              <select id={`v-${r.key}`} className={field} value={state.settings[r.key] ?? ''} onChange={(e) => set({ [r.key]: e.target.value || undefined })}>
                <option value="">Otomatis</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
                ))}
              </select>
              <button type="button" className="rounded-lg border border-line px-3 py-1 text-sm hover:bg-bg" onClick={() => test(r)}>Tes suara</button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <label className="w-36 text-sm" htmlFor="v-rate">Kecepatan</label>
            <select id="v-rate" className={field} value={state.settings.rate} onChange={(e) => set({ rate: Number(e.target.value) })}>
              {RATES.map((r) => (
                <option key={r} value={r}>{r}x</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </section>
  );
}

export default function Settings() {
  const { state, update } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const doExport = () => {
    const blob = new Blob([exportState(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `latihan-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const doImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setNotice(null);
    const res = importState(await file.text());
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    update(() => res.state);
    setNotice('Data berhasil diimpor.');
  };

  const doReset = () => {
    update(() => ({
      ...DEFAULT_STATE,
      attempts: [],
      practice: {},
      settings: { ...DEFAULT_STATE.settings },
    }));
    setConfirmReset(false);
    setError(null);
    setNotice('Semua data telah direset.');
  };

  const btn = 'rounded-lg border border-line px-4 py-2 text-sm hover:bg-bg';

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Pengaturan</h1>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="text-lg font-semibold">Tema</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Tema">
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={state.settings.theme === t.value}
              onClick={() => update((s) => ({ ...s, settings: { ...s.settings, theme: t.value } }))}
              className={`rounded-lg border px-4 py-2 text-sm ${
                state.settings.theme === t.value ? 'border-accent bg-accent text-accent-ink' : 'border-line hover:bg-bg'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <VoiceSettings />

      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="text-lg font-semibold">Data</h2>
        <p className="mt-1 text-sm text-muted">Data tersimpan hanya di browser ini. Ekspor untuk membuat cadangan.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={doExport}>Ekspor data</button>
          <button type="button" className={btn} onClick={() => fileRef.current?.click()}>Impor data</button>
          <button type="button" className={`${btn} text-danger`} onClick={() => setConfirmReset(true)}>Reset semua data</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Berkas impor" onChange={doImport} />
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        {notice && <p role="status" className="mt-3 text-sm text-accent">{notice}</p>}
      </section>

      <Modal
        open={confirmReset}
        title="Reset semua data?"
        confirmLabel="Reset"
        onConfirm={doReset}
        onCancel={() => setConfirmReset(false)}
      >
        Riwayat tryout, progres belajar, dan pengaturan akan dihapus permanen.
      </Modal>
    </div>
  );
}
