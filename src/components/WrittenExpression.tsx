import { Fragment } from 'react';

const MARK = /\{([A-D]):([^}]*)\}/g;

/** Merender kalimat Written Expression: {B:teks} menjadi teks bergaris bawah berlabel B. */
export default function WrittenExpression({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(MARK)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(<Fragment key={`t${i}`}>{text.slice(last, at)}</Fragment>);
    parts.push(
      <u key={`u${i}`} aria-label={m[1]} className="underline decoration-2 underline-offset-4">
        {m[2]}
        <sub className="ml-0.5 text-xs font-semibold no-underline">{m[1]}</sub>
      </u>,
    );
    last = at + m[0].length;
    i += 1;
  }
  if (last < text.length) parts.push(<Fragment key="end">{text.slice(last)}</Fragment>);
  return <p className="leading-loose">{parts}</p>;
}
