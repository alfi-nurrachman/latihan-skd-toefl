import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPassage, getQuestion } from '../data';
import { buildListeningSteps, createListeningRunner, resumePoint } from '../lib/listening/sequencer';
import { createSpeaker, ttsAvailable } from '../lib/tts';
import { advanceSection, answer, remainingMs, settleExpired, toggleFlag, TryoutSession } from '../lib/tryout/session';
import { useApp } from '../state/AppStore';
import Modal from '../components/Modal';
import NumberGrid, { GridCell } from '../components/NumberGrid';
import PassageView from '../components/PassageView';
import QuestionView from '../components/QuestionView';
import Timer from '../components/Timer';
import type { Passage, Question } from '../types';

type Mutator = (fn: (s: TryoutSession) => TryoutSession) => void;

function useMutateSession(): Mutator {
  const { update } = useApp();
  return useCallback(
    (fn) => update((st) => (st.activeSession ? { ...st, activeSession: fn(st.activeSession) } : st)),
    [update],
  );
}

function CancelTryout() {
  const { cancelActive } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="rounded-lg border border-line px-3 py-2 text-sm text-danger" onClick={() => setOpen(true)}>
        Batalkan tryout
      </button>
      <Modal
        open={open}
        title="Batalkan tryout?"
        confirmLabel="Ya, batalkan"
        cancelLabel="Lanjut mengerjakan"
        onConfirm={() => { setOpen(false); cancelActive(); }}
        onCancel={() => setOpen(false)}
      >
        Tryout ini akan dihentikan dan tidak dicatat di riwayat.
      </Modal>
    </>
  );
}

type Phase = 'intro' | 'resume' | 'playing' | 'paused' | 'done';

function ListeningSection({ session }: { session: TryoutSession }) {
  const { state } = useApp();
  const mutate = useMutateSession();
  const plan = session.sections[session.currentSection];

  const { questions, steps } = useMemo(() => {
    const qs = plan.questionIds.map(getQuestion).filter((q): q is Question => q !== undefined);
    const ps = [...new Set(qs.map((q) => q.passageId).filter((id): id is string => !!id))]
      .map(getPassage)
      .filter((p): p is Passage => p !== undefined);
    return { questions: qs, steps: buildListeningSteps(qs, ps) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.questionIds.join('|')]);

  // Hanya indeks saat mount yang menentukan resume; perubahan berikutnya berasal dari runner.
  const [savedIndex] = useState(() => session.listening?.stepIndex ?? 0);
  const [phase, setPhase] = useState<Phase>(savedIndex > 0 ? 'resume' : 'intro');
  const [stepIdx, setStepIdx] = useState(savedIndex);
  const [failed, setFailed] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const runner = useRef<ReturnType<typeof createListeningRunner> | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const startIndex = useRef(0);

  useEffect(() => {
    let live = true;
    void ttsAvailable().then((a) => live && setAvailable(a));
    return () => { live = false; };
  }, []);

  const advance = useCallback(
    () => mutate((s) => (s.currentSection === 0 ? advanceSection(s, Date.now()) : s)),
    [mutate],
  );

  // Setelah muat ulang: kunci soal kelompok yang sudah dimulai, lanjut di kelompok berikutnya.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || savedIndex <= 0) return;
    resumed.current = true;
    const rp = resumePoint(steps, savedIndex);
    startIndex.current = rp.index;
    mutate((s) => ({
      ...s,
      listening: { stepIndex: s.listening?.stepIndex ?? savedIndex, locked: [...new Set([...(s.listening?.locked ?? []), ...rp.lock])] },
    }));
    if (rp.index >= steps.length) advance();
  }, [savedIndex, steps, mutate, advance]);

  const launch = (from: number) => {
    runner.current?.stop();
    const speaker = createSpeaker(state.settings);
    const r = createListeningRunner({
      steps,
      speaker,
      startIndex: from,
      rate: state.settings.rate,
      wait: (ms, signal) =>
        new Promise<void>((resolve) => {
          const t = setTimeout(resolve, ms);
          signal.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
        }),
      onStep: (i) => {
        setStepIdx(i);
        mutate((s) => ({ ...s, listening: { stepIndex: i, locked: s.listening?.locked ?? [] } }));
      },
      onDone: () => {
        setPhase('done');
        advance();
      },
      onError: () => {
        speaker.cancel();
        setFailed(true);
        setPhase('paused');
      },
    });
    runner.current = r;
    setFailed(false);
    setPhase('playing');
    r.start();
  };

  const resumeAudio = () => {
    setFailed(false);
    setPhase('playing');
    runner.current?.resume();
  };

  // Tab disembunyikan -> pause; pengguna melanjutkan manual.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && phaseRef.current === 'playing') {
        runner.current?.pause();
        setPhase('paused');
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => () => runner.current?.stop(), []);

  if (phase === 'intro' || phase === 'resume') {
    const resuming = phase === 'resume';
    const blocked = available === false;
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">Tryout TOEFL ITP — Listening</h1>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-2">
          <p>
            Listening berisi {questions.length} soal. Audio diputar sekali tanpa transkrip, dan setiap soal punya jendela
            jawab 12 detik. Setelah jendela habis, soal tidak bisa dijawab lagi.
          </p>
          {resuming && (
            <p className="text-sm text-muted">
              Tryout dilanjutkan. Soal pada kelompok audio yang sudah berjalan dikunci; audio berlanjut di kelompok berikutnya.
            </p>
          )}
          {blocked && (
            <p role="alert" className="text-sm text-danger">
              Suara bahasa Inggris tidak tersedia di browser ini, sehingga Listening tidak dapat dimulai. Coba browser lain
              atau pasang suara en-US di sistem Anda.
            </p>
          )}
          <button
            type="button"
            disabled={blocked || available === null}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink disabled:opacity-40"
            onClick={() => launch(resuming ? startIndex.current : 0)}
          >
            {resuming ? 'Lanjutkan Listening' : 'Mulai Listening'}
          </button>
          <div className="pt-1">
            <CancelTryout />
          </div>
        </div>
      </div>
    );
  }

  const step = steps[Math.min(stepIdx, steps.length - 1)];
  const inWindow = phase === 'playing' && step?.kind === 'answer';
  const qid = step ? (step.kind === 'answer' ? step.questionId : step.questionIds[0]) : undefined;
  const question = qid ? getQuestion(qid) : undefined;
  const number = question ? plan.questionIds.indexOf(question.id) + 1 : 0;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Tryout TOEFL ITP — Listening</h1>
      <div className="rounded-xl border border-line bg-surface p-4">
        {phase === 'paused' ? (
          <div className="mb-3 space-y-2">
            <p role="status" className="text-sm">
              {failed ? 'Audio gagal diputar.' : 'Audio dijeda.'} Langkah ini akan diputar ulang dari awal.
            </p>
            <button type="button" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink" onClick={resumeAudio}>
              Lanjutkan audio
            </button>
            <div>
              <CancelTryout />
            </div>
          </div>
        ) : (
          <p role="status" className="mb-3 text-sm text-muted">
            {inWindow ? 'Pilih jawaban sekarang (12 detik).' : 'Dengarkan audio...'}
          </p>
        )}
        {question && (
          <>
            <p className="mb-2 text-sm text-muted">Soal Listening {number} dari {plan.questionIds.length}</p>
            <QuestionView
              key={question.id}
              question={question}
              selected={session.answers[question.id] ?? null}
              onSelect={(key) => mutate((s) => answer(s, question.id, key))}
              reveal={false}
              disabled={!inWindow}
            />
          </>
        )}
      </div>
    </div>
  );
}

function TimedSection({ session }: { session: TryoutSession }) {
  const { finishActive } = useApp();
  const mutate = useMutateSession();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);

  const secIdx = session.currentSection;
  const plan = session.sections[secIdx];
  const isLast = secIdx === session.sections.length - 1;
  const label = plan.section === 'structure' ? 'Structure' : 'Reading';
  const nextLabel = plan.section === 'structure' ? 'Reading' : null;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const remaining = remainingMs(session, now) ?? 0;
  useEffect(() => {
    if (remaining <= 0 && !isLast) mutate((s) => (s.currentSection === secIdx ? settleExpired(s, Date.now()) : s));
  }, [remaining, isLast, secIdx, mutate]);

  const ids = plan.questionIds;
  const safe = Math.min(index, Math.max(0, ids.length - 1));
  const question = getQuestion(ids[safe]);
  const passage = question?.passageId ? getPassage(question.passageId) : undefined;
  const cells: GridCell[] = ids.map((id, i) => ({
    number: i + 1,
    state: session.flagged.includes(id) ? 'ragu' : session.answers[id] ? 'answered' : 'empty',
  }));
  const unanswered = ids.filter((id) => !session.answers[id]).length;

  const proceed = () => {
    setConfirming(false);
    if (isLast) {
      const attempt = finishActive();
      if (attempt) navigate(`/hasil/${attempt.id}`, { replace: true });
    } else {
      mutate((s) => (s.currentSection === secIdx ? advanceSection(s, Date.now()) : s));
    }
  };

  if (!question) return <p>Soal tidak ditemukan.</p>;
  const flagged = session.flagged.includes(question.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Tryout TOEFL ITP — {label}</h1>
        <Timer ms={remaining} />
      </div>
      {passage && <PassageView passage={passage} />}
      <div className="rounded-xl border border-line bg-surface p-4">
        <p className="mb-2 text-sm text-muted">Soal {safe + 1} dari {ids.length} · {label}</p>
        <QuestionView
          key={question.id}
          question={question}
          selected={session.answers[question.id] ?? null}
          onSelect={(key) => mutate((s) => answer(s, question.id, key))}
          reveal={false}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="rounded-lg border border-line px-3 py-2 text-sm disabled:opacity-40" disabled={safe === 0} onClick={() => setIndex(safe - 1)}>
            Sebelumnya
          </button>
          <button type="button" className="rounded-lg border border-line px-3 py-2 text-sm disabled:opacity-40" disabled={safe >= ids.length - 1} onClick={() => setIndex(safe + 1)}>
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
          <button type="button" className="ml-auto rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink" onClick={() => setConfirming(true)}>
            Selesai section
          </button>
        </div>
      </div>
      <div className="rounded-xl border border-line bg-surface p-4">
        <h2 className="mb-2 text-sm font-semibold">Nomor soal {label}</h2>
        <NumberGrid cells={cells} current={safe + 1} onJump={(n) => setIndex(n - 1)} />
        <p className="mt-2 text-xs text-muted">Putih: belum dijawab · Hijau: dijawab · Kuning: ragu</p>
      </div>
      <Modal
        open={confirming}
        title={`Selesaikan ${label}?`}
        confirmLabel={nextLabel ? `Ya, lanjut ke ${nextLabel}` : 'Ya, selesai'}
        cancelLabel="Lanjut mengerjakan"
        onConfirm={proceed}
        onCancel={() => setConfirming(false)}
      >
        {unanswered > 0 ? `Masih ada ${unanswered} soal belum dijawab. ` : ''}
        Setelah ini kamu tidak bisa kembali ke section {label}.
      </Modal>
    </div>
  );
}

export default function ToeflRunner({ session }: { session: TryoutSession }) {
  const plan = session.sections[session.currentSection];
  if (!plan) return <p>Section tidak ditemukan.</p>;
  return plan.section === 'listening' ? (
    <ListeningSection key="listening" session={session} />
  ) : (
    <TimedSection key={plan.section} session={session} />
  );
}
