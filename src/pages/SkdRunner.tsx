import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getQuestion } from '../data';
import { answer, remainingMs, toggleFlag, TryoutSession } from '../lib/tryout/session';
import { useApp } from '../state/AppStore';
import Modal from '../components/Modal';
import NumberGrid, { GridCell } from '../components/NumberGrid';
import QuestionView from '../components/QuestionView';
import Timer from '../components/Timer';

const SECTION_LABEL: Record<string, string> = { twk: 'TWK', tiu: 'TIU', tkp: 'TKP' };

export default function SkdRunner({ session }: { session: TryoutSession }) {
  const { update, finishActive } = useApp();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const flat = useMemo(
    () => session.sections.flatMap((sec) => sec.questionIds.map((id) => ({ id, section: sec.section }))),
    [session.sections],
  );

  const safeIndex = Math.min(index, Math.max(0, flat.length - 1));
  const item = flat[safeIndex];
  const question = item ? getQuestion(item.id) : undefined;

  const cells: GridCell[] = flat.map((f, i) => ({
    number: i + 1,
    state: session.flagged.includes(f.id) ? 'ragu' : session.answers[f.id] ? 'answered' : 'empty',
  }));
  const unanswered = flat.filter((f) => !session.answers[f.id]).length;

  const mutate = (fn: (s: TryoutSession) => TryoutSession) =>
    update((st) => (st.activeSession ? { ...st, activeSession: fn(st.activeSession) } : st));

  const finish = () => {
    const attempt = finishActive();
    setConfirming(false);
    if (attempt) navigate(`/hasil/${attempt.id}`, { replace: true });
  };

  if (!item || !question) {
    return <p>Soal tidak ditemukan.</p>;
  }

  const flagged = session.flagged.includes(item.id);
  const remaining = remainingMs(session, now) ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">
          Tryout SKD{session.packageNo ? ` Paket ${session.packageNo}` : ' Acak'}
        </h1>
        <Timer ms={remaining} />
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <p className="mb-2 text-sm text-muted">
          Soal {safeIndex + 1} dari {flat.length} · {SECTION_LABEL[item.section]}
        </p>
        <QuestionView
          key={question.id}
          question={question}
          selected={session.answers[question.id] ?? null}
          onSelect={(key) => mutate((s) => answer(s, question.id, key))}
          reveal={false}
          showTkpScores={false}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg border border-line px-3 py-2 text-sm disabled:opacity-40"
            disabled={safeIndex === 0}
            onClick={() => setIndex(safeIndex - 1)}
          >
            Sebelumnya
          </button>
          <button
            type="button"
            className="rounded-lg border border-line px-3 py-2 text-sm disabled:opacity-40"
            disabled={safeIndex >= flat.length - 1}
            onClick={() => setIndex(safeIndex + 1)}
          >
            Berikutnya
          </button>
          <button
            type="button"
            aria-pressed={flagged}
            className={`rounded-lg border px-3 py-2 text-sm ${flagged ? 'border-amber-500 bg-amber-400 text-black' : 'border-line'}`}
            onClick={() => mutate((s) => toggleFlag(s, question.id))}
          >
            Tandai ragu
          </button>
          <button
            type="button"
            className="ml-auto rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink"
            onClick={() => setConfirming(true)}
          >
            Selesai
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <h2 className="mb-2 text-sm font-semibold">Nomor soal</h2>
        <NumberGrid cells={cells} current={safeIndex + 1} onJump={(n) => setIndex(n - 1)} />
        <p className="mt-2 text-xs text-muted">Putih: belum dijawab · Hijau: dijawab · Kuning: ragu</p>
      </div>

      <Modal
        open={confirming}
        title="Selesaikan tryout?"
        confirmLabel="Ya, selesai"
        cancelLabel="Lanjut mengerjakan"
        onConfirm={finish}
        onCancel={() => setConfirming(false)}
      >
        {unanswered > 0 ? `Masih ada ${unanswered} soal belum dijawab. ` : ''}
        Setelah selesai, jawaban tidak dapat diubah.
      </Modal>
    </div>
  );
}
