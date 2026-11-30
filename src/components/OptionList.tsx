import { Option } from '../types';
import Figure from './Figure';

interface Props {
  options: Option[];
  selected: string | null;
  onSelect: (key: string) => void;
  reveal: boolean;
  answer?: string;
  showTkpScores?: boolean;
  disabled?: boolean;
}

export default function OptionList({ options, selected, onSelect, reveal, answer, showTkpScores, disabled }: Props) {
  return (
    <ul className="mt-4 space-y-2" role="radiogroup">
      {options.map((o) => {
        let state = selected === o.key ? 'selected' : 'idle';
        if (reveal) {
          if (answer !== undefined && o.key === answer) state = 'correct';
          else if (selected === o.key && answer !== undefined) state = 'wrong';
        }
        const tone =
          state === 'correct' ? 'border-green-600 bg-green-50 text-green-900'
          : state === 'wrong' ? 'border-red-600 bg-red-50 text-red-900'
          : state === 'selected' ? 'border-accent ring-2 ring-accent'
          : 'border-line';
        return (
          <li key={o.key}>
            <button
              type="button"
              role="radio"
              aria-checked={selected === o.key}
              data-testid={`option-${o.key}`}
              data-state={state}
              disabled={reveal || disabled}
              onClick={() => onSelect(o.key)}
              className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left ${tone}`}
            >
              <span className="font-semibold">{o.key}.</span>
              <span className="flex-1">
                {o.text}
                {o.svg ? <Figure svg={o.svg} label={`Opsi ${o.key}`} /> : null}
              </span>
              {showTkpScores && o.score !== undefined ? (
                <span className="rounded bg-line px-2 text-sm" aria-label="Bobot">Bobot {o.score}</span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
