import { Question } from '../types';
import Markdown from './Markdown';
import Figure from './Figure';
import OptionList from './OptionList';
import WrittenExpression from './WrittenExpression';

interface Props {
  question: Question;
  selected: string | null;
  onSelect: (key: string) => void;
  reveal: boolean;
  showTkpScores?: boolean;
  disabled?: boolean;
}

export default function QuestionView({ question: q, selected, onSelect, reveal, showTkpScores, disabled }: Props) {
  return (
    <article>
      {q.part === 'written-expression' ? <WrittenExpression text={q.stem} /> : <Markdown source={q.stem} />}
      <Figure svg={q.figure} />
      <OptionList
        options={q.options}
        selected={selected}
        onSelect={onSelect}
        reveal={reveal}
        answer={q.answer}
        showTkpScores={showTkpScores}
        disabled={disabled}
      />
      {reveal ? (
        <section className="mt-4 rounded-lg border border-line p-3" aria-label="Pembahasan">
          <h3 className="mb-1 font-semibold">Pembahasan</h3>
          <Markdown source={q.explanation} />
        </section>
      ) : null}
    </article>
  );
}
