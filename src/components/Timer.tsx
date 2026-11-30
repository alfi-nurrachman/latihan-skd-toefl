export function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function Timer({ ms }: { ms: number }) {
  const low = ms <= 5 * 60 * 1000;
  return (
    <span
      data-testid="timer"
      role="timer"
      aria-label="Sisa waktu"
      className={`font-mono text-lg font-semibold ${low ? 'text-danger' : ''}`}
    >
      {formatClock(ms)}
    </span>
  );
}
