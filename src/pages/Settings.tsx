import { ChangeEvent, useRef, useState } from 'react';
import Modal from '../components/Modal';
import { useApp } from '../state/AppStore';
import { DEFAULT_STATE, exportState, importState } from '../lib/storage';

const THEMES = [
  { value: 'system', label: 'Ikuti sistem' },
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
] as const;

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
