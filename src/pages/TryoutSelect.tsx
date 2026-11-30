import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { availablePackages } from '../data';
import { buildPackageSession, buildRandomSession } from '../lib/tryout/build';
import { useApp } from '../state/AppStore';
import Modal from '../components/Modal';
import { Exam } from '../types';

export default function TryoutSelect() {
  const { exam: examParam } = useParams();
  const { state, startSession, cancelActive } = useApp();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const exam = examParam === 'skd' || examParam === 'toefl' ? (examParam as Exam) : null;
  const packages = useMemo(() => (exam ? availablePackages(exam) : []), [exam]);
  const randomError = useMemo(() => {
    if (!exam) return null;
    try {
      buildRandomSession(exam, Date.now());
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : 'Tryout acak belum tersedia';
    }
  }, [exam]);

  if (!exam) return <h1 className="text-2xl font-semibold">Ujian tidak ditemukan</h1>;

  const title = exam === 'skd' ? 'Tryout SKD CPNS' : 'Tryout TOEFL ITP';

  if (state.activeSession) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted">Kamu masih punya tryout yang sedang berjalan.</p>
        <Link
          to="/tryout/jalan"
          className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink"
        >
          Lanjutkan tryout
        </Link>
        <button
          type="button"
          className="ml-3 mt-4 rounded-lg border border-line px-4 py-2 text-sm text-danger"
          onClick={() => setCancelling(true)}
        >
          Batalkan tryout
        </button>
        <Modal
          open={cancelling}
          title="Batalkan tryout?"
          confirmLabel="Ya, batalkan"
          cancelLabel="Tetap lanjutkan"
          onConfirm={() => { setCancelling(false); cancelActive(); }}
          onCancel={() => setCancelling(false)}
        >
          Tryout yang sedang berjalan akan dihentikan dan tidak dicatat di riwayat.
        </Modal>
      </div>
    );
  }

  const begin = (build: () => ReturnType<typeof buildPackageSession>) => {
    try {
      startSession(build());
      navigate('/tryout/jalan');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Tidak bisa memulai tryout');
    }
  };

  const statusOf = (n: number) => {
    const done = state.attempts.filter((a) => a.exam === exam && a.kind === 'package' && a.packageNo === n);
    if (done.length === 0) return null;
    const best = Math.max(...done.map((a) => a.result.total));
    return { count: done.length, best };
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {error && <p role="alert" className="text-danger">{error}</p>}

      <section aria-label="Paket">
        <h2 className="mb-2 font-semibold">Paket soal</h2>
        {packages.length === 0 ? (
          <p className="text-muted">Belum ada paket soal.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {packages.map((n) => {
              const st = statusOf(n);
              return (
                <li key={n} className="rounded-xl border border-line bg-surface p-4">
                  <button
                    type="button"
                    className="text-lg font-semibold underline-offset-2 hover:underline"
                    onClick={() => begin(() => buildPackageSession(exam, n, Date.now()))}
                  >
                    Paket {n}
                  </button>
                  <p className="mt-1 text-sm text-muted">
                    {st
                      ? `Sudah dikerjakan ${st.count}x · skor terbaik ${st.best}${exam === 'skd' ? ' / 550' : ''}`
                      : 'Belum dikerjakan'}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-label="Tryout acak" className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-semibold">Tryout Acak</h2>
        <p className="mt-1 text-sm text-muted">Soal dipilih acak dari seluruh soal paket.</p>
        {randomError ? (
          <p className="mt-2 text-sm text-danger">{randomError}</p>
        ) : (
          <button
            type="button"
            className="mt-3 rounded-lg border border-line px-4 py-2 text-sm hover:bg-bg"
            onClick={() => begin(() => buildRandomSession(exam, Date.now()))}
          >
            Mulai Tryout Acak
          </button>
        )}
      </section>
    </div>
  );
}
