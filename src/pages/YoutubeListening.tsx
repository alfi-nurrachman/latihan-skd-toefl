import videos from '../data/youtube.json';

export default function YoutubeListening() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Listening YouTube</h1>
      <p className="text-muted">Video latihan listening TOEFL ITP dari kanal pihak ketiga. Setiap id sudah dicek lewat oEmbed.</p>
      <p className="text-sm text-muted">
        Menambah video: edit <code>src/data/youtube.json</code> (isi <code>id</code>, <code>title</code>,{' '}
        <code>channel</code>, <code>note</code>), lalu jalankan <code>node scripts/check-youtube.mjs</code>.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {videos.map((v) => (
          <article key={v.id} className="rounded-xl border border-line bg-surface p-3">
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-line">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${v.id}`}
                title={v.title}
                loading="lazy"
                allow="encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
            <h2 className="mt-2 text-sm font-semibold">{v.title}</h2>
            <p className="text-xs text-muted">{v.channel} · {v.note}</p>
            <a
              className="mt-1 inline-block text-sm text-accent underline"
              href={`https://www.youtube.com/watch?v=${v.id}`}
              target="_blank"
              rel="noreferrer"
            >
              Buka di YouTube
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
