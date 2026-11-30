import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../state/AppStore';
import { TryoutSession } from '../lib/tryout/session';
import SkdRunner from './SkdRunner';

// Placeholder: digantikan oleh runner TOEFL pada Task 8.
function ToeflRunner(_props: { session: TryoutSession }) {
  return <p>Tryout TOEFL segera tersedia.</p>;
}

export default function TryoutRun() {
  const { state } = useApp();
  const navigate = useNavigate();
  const active = state.activeSession;
  const last = useRef<TryoutSession | null>(null);
  if (active) last.current = active;

  // Sesi berakhir (selesai manual maupun waktu habis) -> buka hasilnya.
  useEffect(() => {
    if (active || !last.current) return;
    const ended = last.current;
    last.current = null;
    const attempt = state.attempts.find((a) => a.exam === ended.exam && a.startedAt === ended.startedAt);
    if (attempt) navigate(`/hasil/${attempt.id}`, { replace: true });
  }, [active, state.attempts, navigate]);

  if (!active) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">Tidak ada tryout berjalan</h1>
        <Link to="/tryout/skd" className="mt-3 inline-block text-accent underline">
          Kembali ke pilihan tryout
        </Link>
      </div>
    );
  }
  return active.exam === 'toefl' ? <ToeflRunner session={active} /> : <SkdRunner session={active} />;
}
