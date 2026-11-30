import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Latihan SKD CPNS &amp; TOEFL ITP</h1>
      <p className="mt-2 text-muted">Pilih mode latihan untuk mulai.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className="rounded-lg bg-accent px-4 py-2 text-accent-ink" to="/belajar/skd">Belajar SKD</Link>
        <Link className="rounded-lg bg-accent px-4 py-2 text-accent-ink" to="/belajar/toefl">Belajar TOEFL</Link>
      </div>
    </div>
  );
}
