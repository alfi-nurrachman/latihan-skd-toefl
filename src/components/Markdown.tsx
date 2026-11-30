import ReactMarkdown from 'react-markdown';

export default function Markdown({ source }: { source: string }) {
  return (
    <div className="prose-md">
      <ReactMarkdown>{source}</ReactMarkdown>
    </div>
  );
}
