// Memeriksa setiap id di src/data/youtube.json lewat oEmbed YouTube (HTTP 200 = ada & bisa disematkan).
// Pakai: node scripts/check-youtube.mjs
import { readFileSync } from 'node:fs';

const file = new URL('../src/data/youtube.json', import.meta.url);
const videos = JSON.parse(readFileSync(file, 'utf8'));
let bad = 0;
for (const v of videos) {
  const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${v.id}&format=json`;
  let status = 'ERR';
  try {
    status = (await fetch(url)).status;
  } catch {
    /* jaringan gagal */
  }
  const ok = status === 200;
  if (!ok) bad += 1;
  console.log(`${ok ? 'OK ' : 'GAGAL'} ${v.id} (${status}) ${v.title}`);
}
console.log(bad === 0 ? `Semua ${videos.length} video OK` : `${bad} video bermasalah, hapus dari youtube.json`);
process.exit(bad === 0 ? 0 : 1);
