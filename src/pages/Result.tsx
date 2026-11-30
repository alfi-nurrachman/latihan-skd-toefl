import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPassage, getQuestion } from '../data';
import { isCorrect, SKD_PASSING, SkdResult, ToeflResult } from '../lib/scoring';
import { Attempt } from '../lib/tryout/session';
import { useApp } from '../state/AppStore';
import QuestionView from '../components/QuestionView';
import ListeningPlayer from '../components/ListeningPlayer';
import PassageView from '../components/PassageView';
import ScoreBars from '../components/ScoreBars';
import { Question } from '../types';

type Filter = 'semua' | 'salah' | 'ragu';

function SkdResultView({ attempt }: { attempt: Attempt }) {
  const r = attempt.result as SkdResult;
  const [filter, setFilter] = useState<Filter>('semua');

  const items = attempt.questionIds
    .map((id, i) => ({ q: getQuestion(id), number: i + 1 }))
    .filter((it): it is { q: Question; number: number } => it.q !== undefined);
  const shown = items.filter(({ q }) =>
    filter === 'salah' ? !isCorrect(q, attempt.answers[q.id])
    : filter === 'ragu' ? (attempt.flagged ?? []).includes(q.id)
    : true,
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Hasil Tryout SKD</h1>
      <section className="rounded-xl border border-line bg-surface p-4">
        <p className="text-3xl font-bold">{r.total} / 550</p>
        <p className={`mt-1 text-lg font-semibold ${r.pass.all ? 'text-accent' : 'text-danger'}`}>
          {r.pass.all ? 'LULUS' : 'TIDAK LULUS'}
        </p>
        <div className="mt-4">
          <ScoreBars
            items={[
              { label: 'TWK', value: r.twk, max: 150, passing: SKD_PASSING.twk },
              { label: 'TIU', value: r.tiu, max: 175, passing: SKD_PASSING.tiu },
              { label: 'TKP', value: r.tkp, max: 225, passing: SKD_PASSING.tkp },
            ]}
          />
        </div>
      </section>

      <section aria-label="Review soal" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-2 text-lg font-semibold">Review</h2>
          {(['semua', 'salah', 'ragu'] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-lg border px-3 py-1.5 text-sm ${filter === f ? 'border-accent bg-accent text-accent-ink' : 'border-line'}`}
            >
              {f === 'semua' ? 'Semua' : f === 'salah' ? 'Salah' : 'Ragu'}
            </button>
          ))}
        </div>
        {shown.length === 0 && <p className="text-muted">Tidak ada soal pada filter ini.</p>}
        {shown.map(({ q, number }) => (
          <div key={q.id} className="rounded-xl border border-line bg-surface p-4">
            <p className="mb-2 text-sm text-muted">
              No. {number} · {q.section.toUpperCase()} ·{' '}
              {attempt.answers[q.id] ? `Jawabanmu: ${attempt.answers[q.id]}` : 'Tidak dijawab'}
            </p>
            <QuestionView
              question={q}
              selected={attempt.answers[q.id] ?? null}
              onSelect={() => undefined}
              reveal
              showTkpScores
            />
          </div>
        ))}
      </section>
    </div>
  );
}

type ToeflSection = 'listening' | 'structure' | 'reading';
const TOEFL_LABEL: Record<ToeflSection, string> = { listening: 'Listening', structure: 'Structure', reading: 'Reading' };
const TOEFL_MAX: Record<ToeflSection, number> = { listening: 50, structure: 40, reading: 50 };

function ToeflResultView({ attempt }: { attempt: Attempt }) {
  const r = attempt.result as ToeflResult;
  const [section, setSection] = useState<ToeflSection>('listening');
  const [filter, setFilter] = useState<'semua' | 'salah'>('semua');

  const items = attempt.questionIds
    .map((id) => getQuestion(id))
    .filter((q): q is Question => q !== undefined && q.section === section);
  const shown = items
    .map((q, i) => ({ q, number: i + 1 }))
    .filter(({ q }) => (filter === 'salah' ? !isCorrect(q, attempt.answers[q.id]) : true));
  let lastPassage: string | undefined;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Hasil Tryout TOEFL ITP</h1>
      <section className="rounded-xl border border-line bg-surface p-4">
        <p className="text-3xl font-bold">{r.total}</p>
        <p className="text-sm text-muted">Estimasi, bukan skor resmi</p>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-1 font-normal">Section</th>
              <th className="py-1 font-normal">Benar</th>
              <th className="py-1 font-normal">Skor skala</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(TOEFL_LABEL) as ToeflSection[]).map((k) => (
              <tr key={k} data-testid={`toefl-row-${k}`}>
                <td className="py-1">{TOEFL_LABEL[k]}</td>
                <td className="py-1">{r.correct[k]} / {TOEFL_MAX[k]}</td>
                <td className="py-1">{r.scaled[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="Review soal" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-2 text-lg font-semibold">Review</h2>
          {(Object.keys(TOEFL_LABEL) as ToeflSection[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={section === k}
              onClick={() => setSection(k)}
              className={`rounded-lg border px-3 py-1.5 text-sm ${section === k ? 'border-accent bg-accent text-accent-ink' : 'border-line'}`}
            >
              {TOEFL_LABEL[k]} review
            </button>
          ))}
          {(['semua', 'salah'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-lg border px-3 py-1.5 text-sm ${filter === f ? 'border-accent bg-accent text-accent-ink' : 'border-line'}`}
            >
              {f === 'semua' ? 'Semua' : 'Salah'}
            </button>
          ))}
        </div>
        {shown.length === 0 && <p className="text-muted">Tidak ada soal pada filter ini.</p>}
        {shown.map(({ q, number }) => {
          const passage = q.passageId ? getPassage(q.passageId) : undefined;
          const showPassage = section === 'reading' && passage && passage.id !== lastPassage;
          lastPassage = passage?.id;
          return (
            <div key={q.id} className="rounded-xl border border-line bg-surface p-4">
              {showPassage && <div className="mb-3"><PassageView passage={passage} /></div>}
              <p className="mb-2 text-sm text-muted">
                No. {number} · {attempt.answers[q.id] ? `Jawabanmu: ${attempt.answers[q.id]}` : 'Tidak dijawab'}
              </p>
              {section === 'listening' && <ListeningPlayer question={q} passage={passage} revealed />}
              <QuestionView question={q} selected={attempt.answers[q.id] ?? null} onSelect={() => undefined} reveal />
            </div>
          );
        })}
      </section>
    </div>
  );
}

export default function Result() {
  const { attemptId } = useParams();
  const { state } = useApp();
  const attempt = state.attempts.find((a) => a.id === attemptId);

  if (!attempt) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">Hasil tidak ditemukan</h1>
        <Link to="/tryout/skd" className="mt-3 inline-block text-accent underline">Kembali ke tryout</Link>
      </div>
    );
  }
  return attempt.exam === 'skd' ? <SkdResultView attempt={attempt} /> : <ToeflResultView attempt={attempt} />;
}
