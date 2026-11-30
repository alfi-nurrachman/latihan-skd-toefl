const UNSAFE = /<\s*script|<\s*foreignObject|\son\w+\s*=|javascript:/i;

/** Merender SVG soal figural; SVG yang mengandung konten aktif ditolak (render kosong). */
export default function Figure({ svg, label }: { svg?: string; label?: string }) {
  if (!svg || UNSAFE.test(svg)) return null;
  return (
    <div
      className="figure my-3 max-w-full overflow-x-auto"
      role="img"
      aria-label={label ?? 'Gambar soal'}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
