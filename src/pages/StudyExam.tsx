import { Link, useParams } from 'react-router-dom';
import { practiceQuestions } from '../data';
import { EXAM_SECTIONS, SECTION_LABEL, SUBTOPICS } from '../data/subtopics';
import { subtopicAccuracy } from '../lib/stats';
import { useApp } from '../state/AppStore';
import { Exam } from '../types';

export default function StudyExam() {
  const { exam } = useParams();
  const { state } = useApp();
  if (exam !== 'skd' && exam !== 'toefl') return <p>Ujian tidak ditemukan.</p>;
  const e: Exam = exam;
  const rows = subtopicAccuracy(state.practice, state.attempts, e);

  return (
    <div>
      <h1 className="text-2xl font-semibold">Belajar {e === 'skd' ? 'SKD CPNS' : 'TOEFL ITP'}</h1>
      {EXAM_SECTIONS[e].map((section) => (
        <section key={section} className="mt-6">
          <h2 className="text-lg font-semibold">{SECTION_LABEL[section]}</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {SUBTOPICS[section].map((st) => {
              const count = practiceQuestions(e, section, st.id).length;
              const r = rows.find((x) => x.section === section && x.subtopic === st.id);
              return (
                <li key={st.id}>
                  <Link
                    to={`/belajar/${e}/${section}/${st.id}`}
                    className="block rounded-lg border border-line p-3 hover:border-accent"
                  >
                    <span className="font-medium">{st.label}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {count} soal latihan
                      {r ? ` · akurasi ${Math.round((r.correct / r.attempted) * 100)}% (${r.correct}/${r.attempted})` : ' · belum dicoba'}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
