import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPassage, materiFor, practiceQuestions } from '../data';
import { EXAM_SECTIONS, SUBTOPICS } from '../data/subtopics';
import { isCorrect } from '../lib/scoring';
import { useApp } from '../state/AppStore';
import { Question, Section } from '../types';
import Markdown from '../components/Markdown';
import PassageView from '../components/PassageView';
import QuestionView from '../components/QuestionView';

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function StudySubtopic() {
  const { exam, section, subtopic } = useParams();
  const valid =
    (exam === 'skd' || exam === 'toefl') &&
    EXAM_SECTIONS[exam].includes(section as Section) &&
    SUBTOPICS[section as Section]?.some((s) => s.id === subtopic);
  if (!valid) return <p>Subtopik tidak ditemukan.</p>;
  return <Session key={`${exam}/${section}/${subtopic}`} exam={exam as 'skd' | 'toefl'} section={section as Section} subtopic={subtopic!} />;
}

function Session({ exam, section, subtopic }: { exam: 'skd' | 'toefl'; section: Section; subtopic: string }) {
  const { logPractice } = useApp();
  const label = SUBTOPICS[section].find((s) => s.id === subtopic)!.label;
  const materi = materiFor(exam, section, subtopic);
  const questions = useMemo<Question[]>(() => shuffled(practiceQuestions(exam, section, subtopic)), [exam, section, subtopic]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [showMateri, setShowMateri] = useState(false);

  const q = questions[index];
  const done = questions.length > 0 && index >= questions.length;
  const passage = q?.passageId ? getPassage(q.passageId) : undefined;

  const check = () => {
    if (!q || selected === null) return;
    const ok = isCorrect(q, selected);
    logPractice(q.id, selected, ok);
    if (ok) setCorrectCount((c) => c + 1);
    setChecked(true);
  };
  const next = () => {
    setIndex((i) => i + 1);
    setSelected(null);
    setChecked(false);
  };
  const restart = () => window.location.reload();

  return (
    <div>
      <Link to={`/belajar/${exam}`} className="text-sm text-muted">&larr; Kembali</Link>
      <h1 className="mt-1 text-2xl font-semibold">{label}</h1>

      {materi ? (
        <div className="mt-3">
          <button type="button" className="rounded-lg border border-line px-3 py-1" aria-expanded={showMateri} onClick={() => setShowMateri((v) => !v)}>
            {showMateri ? 'Sembunyikan materi' : 'Tampilkan materi'}
          </button>
          {showMateri ? (
            <div className="mt-2 rounded-lg border border-line p-3">
              <h2 className="font-semibold">{materi.title}</h2>
              <Markdown source={materi.body} />
            </div>
          ) : null}
        </div>
      ) : null}

      {questions.length === 0 ? (
        <p className="mt-6 text-muted">Belum ada soal latihan untuk subtopik ini</p>
      ) : done ? (
        <section className="mt-6 rounded-lg border border-line p-4" aria-label="Ringkasan sesi">
          <h2 className="text-lg font-semibold">Ringkasan sesi</h2>
          <p className="mt-1">Benar {correctCount} dari {questions.length} soal ({Math.round((correctCount / questions.length) * 100)}%).</p>
          <div className="mt-3 flex gap-3">
            <button type="button" className="rounded-lg bg-accent px-4 py-2 text-accent-ink" onClick={restart}>Ulangi</button>
            <Link to={`/belajar/${exam}`} className="rounded-lg border border-line px-4 py-2">Daftar subtopik</Link>
          </div>
        </section>
      ) : (
        <div className="mt-6">
          <p className="mb-2 text-sm text-muted">Soal {index + 1} dari {questions.length}</p>
          <div className={passage ? 'grid gap-4 md:grid-cols-2' : ''}>
            {passage ? <PassageView passage={passage} /> : null}
            <div>
              {section === 'listening' ? (
                <div data-slot="listening-player" className="mb-3 rounded-lg border border-dashed border-line p-3 text-sm text-muted">
                  Pemutar audio listening akan tersedia di sini.
                </div>
              ) : null}
              <QuestionView
                question={q}
                selected={selected}
                onSelect={setSelected}
                reveal={checked}
                showTkpScores={section === 'tkp' && checked}
              />
              <div className="mt-4">
                {checked ? (
                  <button type="button" className="rounded-lg bg-accent px-4 py-2 text-accent-ink" onClick={next}>
                    {index + 1 >= questions.length ? 'Selesai' : 'Berikutnya'}
                  </button>
                ) : (
                  <button type="button" className="rounded-lg bg-accent px-4 py-2 text-accent-ink disabled:opacity-50" disabled={selected === null} onClick={check}>
                    Cek
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
