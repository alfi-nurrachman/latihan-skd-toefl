export type CellState = 'empty' | 'answered' | 'ragu';

export interface GridCell {
  number: number;
  state: CellState;
}

interface Props {
  cells: GridCell[];
  current: number; // nomor 1-based
  onJump: (number: number) => void;
}

const TONE: Record<CellState, string> = {
  empty: 'border-line bg-surface',
  answered: 'border-accent bg-accent text-accent-ink',
  ragu: 'border-amber-500 bg-amber-400 text-black',
};

export default function NumberGrid({ cells, current, onJump }: Props) {
  return (
    <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10" role="group" aria-label="Navigasi nomor soal">
      {cells.map((c) => (
        <button
          key={c.number}
          type="button"
          data-testid={`grid-${c.number}`}
          data-state={c.state}
          aria-label={`Soal ${c.number}`}
          aria-current={c.number === current ? 'true' : undefined}
          onClick={() => onJump(c.number)}
          className={`h-8 rounded border text-xs ${TONE[c.state]} ${c.number === current ? 'ring-2 ring-ink' : ''}`}
        >
          {c.number}
        </button>
      ))}
    </div>
  );
}
