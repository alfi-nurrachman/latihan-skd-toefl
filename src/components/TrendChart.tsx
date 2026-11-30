import { TrendPoint } from '../lib/stats';

/** Grafik garis sederhana (SVG inline); warna lewat token CSS agar mengikuti mode gelap. */
export default function TrendChart({ points, max, label }: { points: TrendPoint[]; max: number; label: string }) {
  if (points.length === 0) return <p className="text-sm text-muted">Belum ada data tren.</p>;
  const w = 240;
  const h = 70;
  const pad = 6;
  const x = (i: number) => (points.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (points.length - 1));
  const y = (v: number) => h - pad - (Math.min(v, max) / max) * (h - 2 * pad);
  const line = points.map((p, i) => `${x(i)},${y(p.total)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="h-20 w-full">
      <line x1={pad} x2={w - pad} y1={h - pad} y2={h - pad} stroke="var(--line)" />
      {points.length > 1 && <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="2" />}
      {points.map((p, i) => (
        <circle key={p.at + '-' + i} cx={x(i)} cy={y(p.total)} r="3" fill={p.pass === false ? 'var(--danger)' : 'var(--accent)'} />
      ))}
    </svg>
  );
}
