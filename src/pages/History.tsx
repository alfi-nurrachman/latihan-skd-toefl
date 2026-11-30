import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../state/AppStore';
import { subtopicAccuracy } from '../lib/stats';
import { SUBTOPICS } from '../data/subtopics';
import { Exam } from '../types';
import { SkdResult, ToeflResult } from '../lib/scoring';

function Accuracy({ exam }: { exam: Exam }) {
  const { state } = useApp();
  const rows = useMemo(() => subtopicAccuracy(state.practice, state.attempts, exam), [state.practice, state.attempts, exam]);
  if (rows.length === 0) return <p className="text-sm text-muted">Belum ada data latihan.</p>;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-muted">
          <th className="py-1 font-normal">Subtopik</th>
          <th className="py-1 font-normal">Benar</th>
          <th className="py-1 font-normal">Akurasi</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={`${r.section}/${r.subtopic}`}>
            <td className="py-1">
              {SUBTOPICS[r.section]?.find((s) => s.id === r.subtopic)?.label ?? r.subtopic}
            </td>
            <td className="py-1">{r.correct} / {r.attempted}</td>
            <td className="py-1">{Math.round((r.correct / r.attempted) * 100)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function History() {
  const { state } = useApp();
  const attempts = [...state.attempts].sort((a, b) => b.finishedAt - a.finishedAt);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Riwayat &amp; Statistik</h1>
      <section aria-label="Riwayat tryout">
        <h2 className="mb-2 text-lg font-semibold">Riwayat tryout</h2>
        {attempts.length === 0 ? (
          <p className="text-muted">Belum ada tryout selesai.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 font-normal">Tanggal</th>
                <th className="py-1 font-normal">Ujian</th>
                <th className="py-1 font-normal">Jenis</th>
                <th className="py-1 font-normal">Skor</th>
                <th className="py-1 font-normal">Status</th>
                <th className="py-1 font-normal" />
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => {
                const total = (a.result as SkdResult | ToeflResult).total;
                return (
                  <tr key={a.id} className="border-t border-line">
                    <td className="py-1">{new Date(a.finishedAt).toLocaleString('id-ID')}</td>
                    <td className="py-1">{a.exam === 'skd' ? 'SKD' : 'TOEFL ITP'}</td>
                    <td className="py-1">{a.kind === 'package' ? `Paket ${a.packageNo ?? ''}` : 'Acak'}</td>
                    <td className="py-1">{total}</td>
                    <td className="py-1">
                      {a.exam === 'skd' ? ((a.result as SkdResult).pass.all ? 'Lulus' : 'Tidak lulus') : 'Estimasi'}
                    </td>
                    <td className="py-1">
                      <Link className="text-accent underline" to={`/hasil/${a.id}`}>Lihat hasil</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      {(['skd', 'toefl'] as Exam[]).map((exam) => (
        <section key={exam} aria-label={`Akurasi ${exam}`}>
          <h2 className="mb-2 text-lg font-semibold">Akurasi per subtopik: {exam === 'skd' ? 'SKD' : 'TOEFL ITP'}</h2>
          <Accuracy exam={exam} />
        </section>
      ))}
    </div>
  );
}
