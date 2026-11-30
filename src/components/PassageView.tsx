import { Passage } from '../types';
import Markdown from './Markdown';

export default function PassageView({ passage }: { passage: Passage }) {
  return (
    <section className="rounded-lg border border-line p-4" aria-label="Bacaan">
      <h2 className="mb-2 font-semibold">{passage.title}</h2>
      {passage.text ? <Markdown source={passage.text} /> : null}
    </section>
  );
}
