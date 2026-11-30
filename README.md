# Latihan SKD CPNS & TOEFL ITP

Aplikasi web statis untuk latihan soal SKD CPNS (TWK, TIU, TKP) dan TOEFL ITP (Listening, Structure, Reading). Dibangun dengan Vite, React, dan TypeScript.

- Acuan materi SKD: KepmenPANRB No. 674 Tahun 2026, Lampiran I huruf F.
- Skor TOEFL di aplikasi hanya **estimasi**, bukan skor resmi.
- Semua soal bersifat orisinal. Lihat pedoman di `docs/content-guide.md`.

## Menjalankan secara lokal

Persyaratan: Node.js 20 atau lebih baru.

```bash
npm ci          # pasang dependensi
npm run dev     # jalankan mode pengembangan
npm test        # jalankan validator konten dan tes
npm run build   # build produksi ke folder dist/
npx vite preview   # pratinjau hasil build
```

Aplikasi memakai routing hash, jadi semua halaman berbentuk `/latihan-skd-toefl/#/...`, misalnya `#/belajar/skd`, `#/tryout/toefl`, `#/riwayat`, dan `#/pengaturan`.

## Menambah soal

1. Tambahkan soal ke berkas JSON di `src/data/content/<exam>/<section>/` (bentuk `{ "questions": [...] }`). Materi per subtopik ada di `src/data/materi/`.
2. Ikuti skema id, format JSON, dan daftar periksa di `docs/content-guide.md`.
3. Jalankan `npm test`. Validator di `src/data/validate.ts` akan menolak soal yang tidak sesuai skema, misalnya id ganda, subtopik tidak dikenal, atau jumlah opsi kurang.
4. Jalankan `npm run build` sebelum commit.

## Menambah video YouTube

1. Buka `src/data/youtube.json` dan tambahkan entri baru dengan bentuk:

   ```json
   { "id": "ID_VIDEO", "title": "Judul video", "channel": "Nama channel", "note": "Catatan singkat" }
   ```

   `id` adalah bagian setelah `v=` pada URL YouTube.
2. Periksa bahwa video ada dan bisa disematkan:

   ```bash
   node scripts/check-youtube.mjs
   ```

   Video yang berstatus `GAGAL` harus dihapus dari `youtube.json`. Skrip ini membutuhkan koneksi internet.

## Penyimpanan data dan cadangan

- Riwayat latihan, jawaban, dan pengaturan disimpan di **localStorage browser** pada perangkat ini (kunci `latihan-skd-toefl:v1`).
- Data tidak ikut pindah antarperangkat dan akan hilang jika data situs browser dihapus.
- Untuk membuat cadangan, buka **Pengaturan → Ekspor data** dan simpan berkas JSON yang dihasilkan.
- Untuk memulihkan atau memindahkan data, buka **Pengaturan → Impor data** lalu pilih berkas cadangan tersebut.

## Deployment

Setiap push ke branch `main` menjalankan workflow `.github/workflows/deploy.yml`. Workflow ini menjalankan `npm ci`, `npm test`, dan `npm run build`, lalu mempublikasikan folder `dist/` ke GitHub Pages.
