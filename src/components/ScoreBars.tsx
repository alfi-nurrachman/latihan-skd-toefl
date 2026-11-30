export interface ScoreBarItem {
  label: string;
  value: number;
  max: number;
  passing?: number;
}

export default function ScoreBars({ items }: { items: ScoreBarItem[] }) {
  return (
    <ul className="space-y-4">
      {items.map((it) => {
        const pct = Math.min(100, (it.value / it.max) * 100);
        const passPct = it.passing !== undefined ? Math.min(100, (it.passing / it.max) * 100) : null;
        const ok = it.passing === undefined || it.value >= it.passing;
        return (
          <li key={it.label}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-medium">{it.label}</span>
              <span>
                {it.value} / {it.max}
                {it.passing !== undefined ? <span className="text-muted"> (passing grade {it.passing})</span> : null}
              </span>
            </div>
            <div
              className="relative h-3 rounded bg-line"
              role="meter"
              aria-label={it.label}
              aria-valuenow={it.value}
              aria-valuemin={0}
              aria-valuemax={it.max}
            >
              <div className={`h-3 rounded ${ok ? 'bg-accent' : 'bg-danger'}`} style={{ width: `${pct}%` }} />
              {passPct !== null ? (
                <div className="absolute top-[-3px] h-[18px] w-0.5 bg-ink" style={{ left: `${passPct}%` }} aria-hidden="true" />
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
