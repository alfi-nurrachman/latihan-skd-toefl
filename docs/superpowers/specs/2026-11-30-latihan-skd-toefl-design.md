# Desain: Web Latihan SKD CPNS + TOEFL ITP

Tanggal: 2026-11-30
Status: Disetujui (2026-11-30)

## 1. Intent & alasan

Web latihan pribadi (1 pengguna) untuk persiapan **SKD CPNS** dan **TOEFL ITP**.
Pengguna ingin bisa (a) **belajar** per topik dengan **pembahasan tiap soal**, dan
(b) mengerjakan **tryout / mock test** yang meniru format, jumlah soal, waktu, dan
penilaian ujian aslinya. Semua harus **gratis** — di-hosting di **GitHub Pages**.

Soal dan pembahasan **dibuat sendiri (original)** mengikuti kisi-kisi resmi, bukan
menyalin bank soal berhak cipta.

## 2. Goals

- Mode **Belajar**: pilih ujian → kategori → subtopik; kerjakan soal satu per satu,
  langsung lihat benar/salah + pembahasan. Tiap subtopik punya **ringkasan materi**
  singkat (rumus, aturan grammar, poin pasal, tips).
- Mode **Tryout**: format resmi, timer, navigasi nomor soal, tandai ragu-ragu,
  submit (manual atau otomatis saat waktu habis), halaman hasil + review semua
  soal dengan pembahasan.
- **Riwayat & statistik**: skor tiap tryout, status lulus passing grade (SKD),
  estimasi skor (TOEFL), akurasi per subtopik untuk melihat titik lemah.
- **Listening TOEFL** via TTS browser (Web Speech API) dari naskah original.
- **Halaman tambahan Listening YouTube**: kurasi video latihan TOEFL ITP listening
  (embed), untuk latihan telinga aksen asli, tanpa penilaian otomatis.
- Deploy otomatis ke GitHub Pages via GitHub Actions.

## 3. Non-goals

- Multi-user, login, server/backend, database cloud.
- Sinkronisasi antar perangkat (diganti fitur ekspor/impor JSON).
- SKB / tes bidang, TOEFL iBT, Speaking/Writing.
- Aplikasi mobile native (cukup responsif di HP).
- Generate soal via AI saat runtime.

## 4. Anti-goals (gagal walau "jalan")

- **Kunci jawaban salah** atau pembahasan yang bertentangan dengan kunci.
- Soal TWK berisi fakta yang keliru/kedaluwarsa.
- Saat tryout listening, transkrip/teks percakapan terlihat sebelum menjawab.
- Progres/riwayat hilang tanpa cara backup.
- Format tryout tidak sesuai aslinya (jumlah soal, waktu, cara skor).

## 5. Constraints

- Hosting: GitHub Pages (repo **publik** agar gratis) → situs 100% statis.
- Penyimpanan: `localStorage` di browser + ekspor/impor file JSON.
- TTS bergantung suara yang tersedia di browser/OS (Chrome/Safari/Edge).
- Video YouTube bisa dihapus pemiliknya → halaman tambahan harus tahan link mati.

## 6. Approaches (sudah dipilih)

1. **Vite + React + TypeScript, bank soal di file JSON** — **DIPILIH.** Konten
   terpisah dari kode (tambah soal = tambah file JSON), state tryout/timer/statistik
   mudah dikelola, build statis cocok untuk GitHub Pages.
2. HTML + JS murni tanpa build — paling sederhana, tapi sulit dirawat untuk 2 ujian,
   timer, statistik, dan ratusan soal.
3. Next.js static export — bisa, tapi berlebihan untuk 1 pengguna tanpa server.

Untuk listening: dipilih **TTS untuk soal utama (naskah original, kunci terjamin)**
+ **YouTube embed sebagai pelengkap** (tidak bisa diverifikasi isi audionya, jadi
tidak dinilai otomatis).

## 7. Format ujian & penilaian (wajib diikuti)

### SKD CPNS (CAT BKN)
| Subtes | Soal | Skor | Passing grade |
|---|---|---|---|
| TWK (Tes Wawasan Kebangsaan) | 30 | benar 5, salah/kosong 0 (maks 150) | 65 |
| TIU (Tes Intelegensia Umum) | 35 | benar 5, salah/kosong 0 (maks 175) | 80 |
| TKP (Tes Karakteristik Pribadi) | 45 | tiap opsi bobot 1–5, kosong 0 (maks 225) | 166 |

- Total 110 soal, **100 menit**, satu timer, bebas lompat antar soal dan antar subtes.
- Lulus jika **ketiga** passing grade terpenuhi. Tampilkan total (maks 550).
- Subtopik:
  - TWK: Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika, Nasionalisme, Integritas,
    Bela Negara, Bahasa Indonesia (kebangsaan).
  - TIU: Verbal (silogisme, penalaran induktif, analitis), Numerik
    (berhitung, deret angka, perbandingan kuantitatif, soal cerita), Figural
    (serial, analogi, penalaran matriks).
  - **Acuan resmi: KepmenPANRB No. 674 Tahun 2026, Lampiran I huruf F** (materi,
    110 soal, 100 menit, bobot nilai) dan Lampiran II (ambang batas kebutuhan
    umum TWK 65 / TIU 80 / TKP 166). TWK resmi: nasionalisme, integritas, bela
    negara, empat konsensus kebangsaan (Pancasila, UUD 1945, NKRI, Bhinneka
    Tunggal Ika), Bahasa Indonesia. TKP resmi: pelayanan publik, jejaring kerja,
    sosial budaya, adaptasi TIK, profesionalisme, anti radikalisme.
  - TKP: Pelayanan publik, Jejaring kerja, Sosial budaya, TIK, Profesionalisme,
    Anti radikalisme.
- Figural: gambar dibuat sebagai **SVG inline** (disimpan sebagai string/komponen
  di data), bukan gambar hasil scan.

### TOEFL ITP Level 1
| Section | Soal | Waktu |
|---|---|---|
| 1. Listening Comprehension (Part A 30 short dialogs, Part B 8 q / 2 long conversations, Part C 12 q / 3 talks) | 50 | ±35 menit |
| 2. Structure & Written Expression (15 structure + 25 written expression) | 40 | 25 menit |
| 3. Reading Comprehension (5 passages × ~10 q) | 50 | 55 menit |

- Timer **per section**; section berurutan, tidak bisa kembali ke section sebelumnya.
- Listening tryout: audio diputar **sekali**, otomatis per soal, tanpa transkrip,
  tanpa pause/replay (meniru asli). Pertanyaan juga dibacakan TTS; opsi jawaban
  tampil di layar.
- *Keputusan builder:* section Listening **berpacing audio** (bukan jam 35 menit):
  dialog → pertanyaan dibacakan → **jendela jawab 12 detik** → soal berikutnya.
  Part B/C: percakapan/talk diputar sekali, lalu tiap pertanyaannya dibacakan
  dengan jendela 12 detik. Tampilkan progres, bukan countdown 35 menit.
- Mulai section harus lewat tombol **"Mulai Listening"** (izin audio browser,
  terutama iOS Safari).
- Refresh/tutup di tengah: saat dilanjutkan, soal yang sedang diputar dikunci
  dengan jawaban yang sudah dipilih (atau kosong) dan lanjut ke soal berikutnya
  — tidak ada replay.
- Tab ke background (`visibilitychange`) atau TTS error: urutan audio **dijeda**
  dan dilanjutkan dari awal soal yang sedang berjalan saat kembali (toleransi
  teknis, bukan fitur replay). Tidak ada suara TTS sama sekali → tampilkan
  peringatan di halaman Pengaturan/awal tryout dan blok listening tryout.
- Skor: jumlah benar per section → **skala converted** (Listening 31–68,
  Structure 31–68, Reading 31–67) memakai **tabel konversi perkiraan** (dicatat
  di UI sebagai estimasi, bukan skor resmi). Total = (L + S + R) × 10 / 3,
  dibulatkan → rentang 310–677.

## 8. Fitur & layar

1. **Beranda/Dashboard**: pilih SKD atau TOEFL; ringkasan skor terakhir, tren, dan
   3 subtopik terlemah.
2. **Belajar**: daftar kategori → subtopik (jumlah soal, akurasi). Halaman subtopik:
   ringkasan materi, lalu latihan soal (urutan acak, bisa ulang). Setelah menjawab:
   benar/salah, kunci, pembahasan. TKP: tampilkan bobot tiap opsi + alasannya.
   Listening belajar: bisa replay, atur kecepatan, tampilkan transkrip setelah
   menjawab.
3. **Tryout**: pilih paket (Paket 1, 2, 3 — susunan tetap) atau **Tryout Acak**
   (diambil acak dengan proporsi subtopik seimbang). Layar ala CAT: soal, opsi,
   grid nomor (warna: belum, terjawab, ragu), timer, tombol selesai (dengan
   konfirmasi in-page, bukan `alert`). Tryout yang sedang berjalan disimpan ke
   localStorage sehingga bisa dilanjutkan setelah refresh (timer berdasarkan
   waktu mulai, tetap berjalan).
4. **Hasil**: skor per subtes/section, lulus/tidak (SKD), estimasi skor (TOEFL),
   review soal satu per satu dengan jawaban pengguna, kunci, pembahasan; filter
   "salah saja".
5. **Riwayat & Statistik**: daftar attempt, grafik skor sederhana, akurasi per
   subtopik.
6. **Listening YouTube**: kartu video embed (judul, channel, durasi, catatan).
   Link divalidasi saat dikurasi; jika embed gagal tampilkan link ke YouTube.
   *Keputusan builder:* builder mencari & mengkurasi **10–15 video** (cek via
   oEmbed bahwa video ada & bisa di-embed), disimpan di satu file JSON yang bisa
   ditambah pengguna sendiri.
7. **Pengaturan**: pilih suara TTS (pria/wanita en-US), kecepatan, tes suara;
   ekspor/impor/reset data; tema terang/gelap.

## 9. Model data (konten)

Bank soal disimpan di `src/data/` (atau `public/data/`), dipecah per ujian/subtes/
subtopik. Bentuk minimal:

```jsonc
// Soal pilihan ganda (TWK, TIU, Structure, Reading, Listening)
{
  "id": "twk-pancasila-001",
  "exam": "skd",               // skd | toefl
  "section": "twk",            // twk | tiu | tkp | listening | structure | reading
  "subtopic": "pancasila",
  "difficulty": 2,             // 1-3
  "stem": "teks soal (markdown ringan)",
  "figure": null,              // SVG string untuk soal figural (opsional)
  "options": [{"key":"A","text":"..."}, ...],   // 5 opsi SKD, 4 opsi TOEFL
  "answer": "C",
  "explanation": "pembahasan lengkap (Bahasa Indonesia)",
  "passageId": null,           // Reading/Listening B-C: rujuk ke passage/talk
  "packages": [1]              // paket tryout tetap mana saja yang memakai soal ini
}
// TKP: tanpa "answer", tiap opsi punya "score": 1-5; explanation menjelaskan urutan bobot.
// Listening: { "audio": { "script": [{"speaker":"man|woman|narrator","text":"..."}],
//              "questionSpoken": "What does the woman mean?" } }
// Passage/talk: { "id", "title", "text" | "script", "questionIds": [...] }
```

Written Expression: kalimat dengan 4 bagian bergaris bawah (A–D); data menandai
segmen yang digaris bawahi.

## 10. Volume konten awal

**Keputusan pengguna:** soal **Belajar terpisah** dari soal paket tryout (soal
paket tidak muncul di mode Belajar sampai paket itu sudah dikerjakan; setelah
dikerjakan, soalnya bisa direview dari halaman hasil). Pool **Tryout Acak** =
soal paket saja (bukan soal Belajar).

Field data: `"pool": "practice" | "package"`, `packages: [n]` hanya untuk pool
package.

| Bagian | Paket tryout (3×) | Belajar | Total |
|---|---|---|---|
| TWK | 90 | 40 | 130 |
| TIU | 105 (verbal 39, numerik 39, figural 27) | 45 | 150 |
| TKP | 135 | 45 | 180 |
| TOEFL Listening | 150 (Part A 90, Part B 24 / 6 conv, Part C 36 / 9 talks) | 40 | 190 |
| TOEFL Structure & WE | 120 (45 S, 75 WE) | 40 | 160 |
| TOEFL Reading | 150 (15 passages) | 40 (4 passages) | 190 |
| **Total** | **750** | **250** | **~1.000** + ringkasan materi tiap subtopik |

Pembahasan dalam **Bahasa Indonesia** (untuk TOEFL: penjelasan grammar/bukti di
teks, boleh kutip frasa Inggris).

## 10b. Rilis bertahap (keputusan pengguna)

1. **Tahap 1:** aplikasi lengkap (semua fitur) + **Paket 1** tiap ujian + sebagian
   soal Belajar per subtopik + ringkasan materi → deploy ke GitHub Pages.
2. **Tahap 2 (gerbang review):** pengguna mengecek contoh soal (terutama fakta
   TWK, bobot TKP, kualitas listening TTS) dan memberi masukan.
3. **Tahap 3:** produksi sisa konten (Paket 2–3 + sisa Belajar) dengan pedoman
   yang sudah disesuaikan, lalu deploy ulang.

## 11. Jaminan kualitas konten

- Setiap batch soal dibuat oleh satu agen, lalu **diverifikasi agen lain secara
  independen**: agen verifikator mengerjakan soal tanpa melihat kunci, lalu
  membandingkan; soal yang tidak cocok/ambigu diperbaiki atau dibuang.
- TIU numerik: jawaban dicek ulang dengan perhitungan (skrip) bila memungkinkan.
- TWK: hindari fakta yang mudah berubah (nama pejabat, angka terkini); fokus pada
  isi Pancasila, UUD 1945 (setelah amandemen), sejarah, konsep kebangsaan.
- Validator skrip (dijalankan di test/CI): skema valid, ID unik, kunci ada di opsi,
  TKP punya bobot 1–5 unik per soal, jumlah soal per paket sesuai format,
  passage/talk yang dirujuk ada.

## 12. Teknis

- Vite + React + TypeScript, React Router dengan **HashRouter** (aman di GitHub
  Pages tanpa konfigurasi 404), Tailwind CSS.
- Logika murni (skoring SKD, konversi TOEFL, penyusunan tryout acak, timer
  berbasis timestamp) dipisah dan diuji dengan **Vitest**.
- Persistensi: modul storage kecil di atas `localStorage` dengan versi skema.
- TTS: wrapper Web Speech API — pilih suara berbeda untuk man/woman (fallback:
  satu suara dengan pitch berbeda), antrian ucapan, callback selesai untuk lanjut
  otomatis di tryout.
- Deploy: GitHub Actions → GitHub Pages; `base` Vite = nama repo.
- Push/deploy/pembuatan repo GitHub hanya setelah persetujuan pengguna.

## 13. Diserahkan ke builder

- Struktur folder, komponen, styling detail, dan desain visual (bersih, fokus,
  nyaman dibaca lama, ala CAT untuk tryout).
- Library grafik (atau SVG sederhana).
- Tabel konversi TOEFL perkiraan yang masuk akal (berbasis tabel latihan umum).
- Pembagian file data dan cara load (import statis vs fetch).
- Nama repo (usulan: `latihan-skd-toefl`).
