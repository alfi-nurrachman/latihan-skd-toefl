import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../state/AppStore';
import { scoreTrend, subtopicAccuracy, weakestSubtopics } from '../lib/stats';
import { SUBTOPICS } from '../data/subtopics';
import TrendChart from '../components/TrendChart';
import { Exam } from '../types';

const META: Record<Exam, { title: string; max: number }> = {
  skd: { title: 'SKD CPNS', max: 550 },
  toefl: { title: 'TOEFL ITP', max: 677 },
};

function ExamCard({ exam }: { exam: Exam }) {
  const { state } = useApp();
  const { title, max } = META[exam];
  const trend = useMemo(() => scoreTrend(state.attempts, exam), [state.attempts, exam]);
  const weak = useMemo(
    () => weakestSubtopics(subtopicAccuracy(state.practice, state.attempts, exam)),
    [state.practice, state.attempts, exam],
  );
  const last = trend[trend.length - 1];
  const active = state.activeSession?.exam === exam;
  const label = (section: string, id: string) =>
    SUBTOPICS[section as keyof typeof SUBTOPICS]?.find((s) => s.id === id)?.label ?? id;

  return (
    <section className="rounded-xl border border-line bg-surface p-4" aria-label={title}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {last ? (
        <div className="mt-2">
          <p className="text-3xl font-bold">
            {last.total} <span className="text-base font-normal text-muted">/ {max}</span>
          </p>
          {exam === 'skd' ? (
            <p className={`text-sm font-semibold ${last.pass ? 'text-accent' : 'text-danger'}`}>
              {last.pass ? 'LULUS' : 'TIDAK LULUS'}
            </p>
          ) : (
            <p className="text-sm text-muted">Estimasi, bukan skor resmi</p>
          )}
        </div>
      ) : (
        <p className="mt-2 text-muted">Belum ada tryout selesai.</p>
      )}
      <div className="mt-3">
        <TrendChart points={trend} max={max} label={`Tren skor ${title}`} />
      </div>
      <h3 className="mt-3 text-sm font-medium">Subtopik terlemah</h3>
      {weak.length === 0 ? (
        <p className="text-sm text-muted">Belum cukup data (minimal 3 soal per subtopik).</p>
      ) : (
        <ul className="mt-1 space-y-1 text-sm">
          {weak.map((w) => (
            <li key={`${w.section}/${w.subtopic}`}>
              <Link className="text-accent underline" to={`/belajar/${exam}/${w.section}/${w.subtopic}`}>
                {label(w.section, w.subtopic)}
              </Link>{' '}
              <span className="text-muted">({Math.round((w.correct / w.attempted) * 100)}%)</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {active && (
          <Link to="/tryout/jalan" className="rounded-lg bg-accent px-3 py-1.5 text-sm text-accent-ink">
            Lanjutkan tryout
          </Link>
        )}
        <Link to={`/tryout/${exam}`} className="rounded-lg border border-line px-3 py-1.5 text-sm">Tryout</Link>
        <Link to={`/belajar/${exam}`} className="rounded-lg border border-line px-3 py-1.5 text-sm">Belajar</Link>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Latihan SKD CPNS &amp; TOEFL ITP</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <ExamCard exam="skd" />
        <ExamCard exam="toefl" />
      </div>
    </div>
  );
}
