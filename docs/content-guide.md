# Pedoman Konten Soal dan Materi

Panduan menulis konten untuk aplikasi latihan SKD CPNS dan TOEFL ITP. Semua soal **orisinal**; **dilarang menyalin soal berhak cipta** (soal CPNS/BKN, bank soal berbayar, buku TOEFL ITP, ETS). Boleh terinspirasi dari pola/materi resmi, tetapi redaksi, angka, dan konteks harus ditulis sendiri.

Acuan materi SKD: KepmenPANRB No. 674 Tahun 2026, Lampiran I huruf F (aspek TWK, TIU, TKP). Validator: `src/data/validate.ts` (jalankan `npm test`).

## 1. Lokasi file

- Soal: `src/data/content/<exam>/<section>/*.json`, bentuk `{ "questions": [...], "passages": [...] }` (`passages` opsional).
- Materi: `src/data/materi/<exam>-<section>.json`, bentuk `{ "entries": [ { "subtopic", "title", "body" } ] }`. Setiap subtopik di `src/data/subtopics.ts` wajib punya entri dengan `body` minimal 300 karakter (markdown).
- `subtopic` pada soal harus ada di `SUBTOPICS[section]`.

## 2. Aturan id

Format: `<section>-<subtopic>-<pool>-<nnn>` (tiga digit, unik se-aplikasi).

- `pool`: `prac` untuk soal latihan (pool `practice`, mode Belajar); `p<N>` untuk soal paket tryout nomor N (pool `package`, mis. `p1`).
- Contoh: `twk-pancasila-p1-001`, `tiu-deret-prac-003`, `toefl-read-prac-001`, `toefl-struct-p2-014`.
- Soal `package` wajib punya `packages: [N]`; soal `practice` tidak boleh punya `packages`.
- Soal `package` tidak tampil di mode Belajar; Tryout Acak hanya mengambil soal `package`.
- Passage memakai id sendiri (mis. `toefl-read-p-001`, `toefl-listen-b-001`).

## 3. Kelengkapan paket (per exam, section, nomor paket)

- SKD: TWK 30, TIU 35, TKP 45 soal.
- TOEFL Reading 50 (5 passage x 10). Structure 40 (15 `structure` + 25 `written-expression`). Listening 50 (Part A 30, Part B 8 = 2 percakapan x 4, Part C 12 = 3 talk x 4).
- Paket yang semua soalnya `draft: true` boleh belum lengkap.

## 4. Format JSON per jenis soal

Semua soal memiliki: `id`, `exam`, `section`, `subtopic`, `difficulty` (1/2/3), `pool`, `stem`, `options`, `explanation` (min. 40 karakter, markdown). `answer` untuk semua kecuali TKP.

### 4.1 TWK (5 opsi A-E)

```json
{
  "id": "twk-uud1945-prac-002",
  "exam": "skd", "section": "twk", "subtopic": "uud1945",
  "difficulty": 2, "pool": "practice",
  "stem": "Ketentuan bahwa Indonesia adalah negara hukum tercantum dalam UUD NRI Tahun 1945 pada...",
  "options": [
    { "key": "A", "text": "Pasal 1 ayat (1)" },
    { "key": "B", "text": "Pasal 1 ayat (2)" },
    { "key": "C", "text": "Pasal 1 ayat (3)" },
    { "key": "D", "text": "Pasal 27 ayat (1)" },
    { "key": "E", "text": "Pasal 28D ayat (1)" }
  ],
  "answer": "C",
  "explanation": "**Jawaban: C.** Pasal 1 ayat (3) menyatakan Indonesia adalah negara hukum. A menyatakan bentuk negara kesatuan berbentuk republik, B kedaulatan rakyat, D persamaan kedudukan dalam hukum, E jaminan kepastian hukum yang adil. **Tips:** hafalkan trio Pasal 1 ayat (1), (2), (3)."
}
```

### 4.2 TIU verbal/numerik (5 opsi A-E)

```json
{
  "id": "tiu-deret-prac-001",
  "exam": "skd", "section": "tiu", "subtopic": "deret",
  "difficulty": 2, "pool": "practice",
  "stem": "Tentukan angka berikutnya: 4, 6, 10, 18, 34, ...",
  "options": [
    { "key": "A", "text": "50" }, { "key": "B", "text": "58" },
    { "key": "C", "text": "66" }, { "key": "D", "text": "68" }, { "key": "E", "text": "72" }
  ],
  "answer": "C",
  "explanation": "Selisih antarsuku: 2, 4, 8, 16, sehingga selisih berikutnya 32. Suku berikutnya = 34 + 32 = **66**. Pengecoh berasal dari kesalahan pola (mis. 50 dari menambah 16, 68 dari 34 x 2 tanpa pengurangan). **Tips:** jika selisih membentuk pola, hitung selisih kedua."
}
```

### 4.3 TIU figural (SVG)

Gambar di `figure` (soal) dan/atau `svg` pada opsi (boleh tanpa `text`).

```json
{
  "id": "tiu-figural-serial-prac-001",
  "exam": "skd", "section": "tiu", "subtopic": "figural-serial",
  "difficulty": 2, "pool": "practice",
  "stem": "Gambar manakah yang melanjutkan serial berikut?",
  "figure": "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\"><rect x=\"20\" y=\"20\" width=\"60\" height=\"60\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\"/><circle cx=\"30\" cy=\"30\" r=\"6\" fill=\"currentColor\"/></svg>",
  "options": [
    { "key": "A", "svg": "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\">...</svg>" },
    { "key": "B", "svg": "..." }, { "key": "C", "svg": "..." },
    { "key": "D", "svg": "..." }, { "key": "E", "svg": "..." }
  ],
  "answer": "B",
  "explanation": "Titik hitam berpindah satu sudut searah jarum jam pada tiap langkah, sehingga langkah berikutnya titik berada di sudut kanan atas. Opsi lain memutar berlawanan arah atau mengubah bentuk. **Tips:** analisis satu elemen dulu."
}
```

Aturan SVG:
- Selalu `viewBox="0 0 100 100"` agar ukuran konsisten.
- Warna garis/isi **`currentColor`** (stroke dan fill) supaya mode gelap bekerja; isi kosong `fill="none"`. Jangan hard-code `#000` atau `black`.
- Tebal garis konsisten (mis. `stroke-width="3"` atau `4`); hindari teks kecil.
- Dilarang `<script>` dan atribut `on*=` (ditolak validator).
- Pastikan semua opsi memiliki gaya yang sama; hanya satu yang benar.

### 4.4 TKP (5 opsi, tanpa `answer`, skor 1-5 unik)

```json
{
  "id": "tkp-pelayanan-publik-prac-001",
  "exam": "skd", "section": "tkp", "subtopic": "pelayanan-publik",
  "difficulty": 2, "pool": "practice",
  "stem": "Saat Anda bertugas di loket, seorang warga lanjut usia datang membawa berkas yang kurang lengkap dan tampak kebingungan. Antrean di belakangnya panjang. Sikap Anda adalah...",
  "options": [
    { "key": "A", "text": "Meminta warga itu pulang dan kembali setelah berkas lengkap.", "score": 1 },
    { "key": "B", "text": "Melayani antrean berikutnya dahulu dan membiarkan warga itu mencari bantuan sendiri.", "score": 2 },
    { "key": "C", "text": "Menyebutkan berkas yang kurang secara singkat lalu meminta warga mengatur ulang.", "score": 3 },
    { "key": "D", "text": "Menjelaskan berkas yang kurang dengan ramah dan memberi contoh format yang benar.", "score": 4 },
    { "key": "E", "text": "Menjelaskan dengan ramah, membantu melengkapi yang bisa dibantu sesuai SOP, atau meminta rekan melayani antrean agar semua terlayani.", "score": 5 }
  ],
  "explanation": "Urutan bobot: E (5) paling proaktif dan tuntas serta menjaga antrean lain sesuai nilai Berorientasi Pelayanan. D (4) ramah dan membantu tetapi belum menjamin semua terlayani. C (3) informatif namun kurang membantu. B (2) mengabaikan warga. A (1) menolak melayani tanpa solusi."
}
```

### 4.5 Listening Part A (4 opsi A-D, `part: "A"`)

Dialog 1 giliran pria + 1 giliran wanita (urutan boleh dibalik), lalu pertanyaan lisan. `audio.script` wajib untuk Part A.

```json
{
  "id": "toefl-listen-prac-001",
  "exam": "toefl", "section": "listening", "subtopic": "short-dialog",
  "part": "A", "difficulty": 2, "pool": "practice",
  "stem": "What does the woman mean?",
  "audio": {
    "script": [
      { "speaker": "man", "text": "Did you finish the lab report yet?" },
      { "speaker": "woman", "text": "I've been stuck in meetings since this morning." }
    ],
    "questionSpoken": "What does the woman mean?"
  },
  "options": [
    { "key": "A", "text": "She has not had time to write it." },
    { "key": "B", "text": "She enjoys attending meetings." },
    { "key": "C", "text": "She submitted it this morning." },
    { "key": "D", "text": "She needs the man to attend a meeting." }
  ],
  "answer": "A",
  "explanation": "Wanita menyiratkan ia belum sempat menulis laporan karena rapat sepanjang pagi. B dan D memakai kata 'meetings' tanpa dukungan; C bertentangan dengan 'stuck in meetings'. **Tips:** jawaban implikasi biasanya parafrase, bukan kata yang sama."
}
```

### 4.6 Listening Part B/C (4 opsi, `part: "B"` atau `"C"`, `passageId`)

Skrip ada di **passage** (bukan di soal). Satu passage harus punya tepat 4 soal. `audio.script` pada soal dilarang.

```json
{
  "passages": [
    {
      "id": "toefl-listen-b-001", "exam": "toefl", "section": "listening",
      "part": "B", "title": "Changing a Course Schedule", "pool": "practice",
      "script": [
        { "speaker": "woman", "text": "Professor Lee, I'd like to switch to your Tuesday section." },
        { "speaker": "man", "text": "The Tuesday section is full, but you may join the waiting list." }
      ]
    }
  ],
  "questions": [
    {
      "id": "toefl-listen-prac-101",
      "exam": "toefl", "section": "listening", "subtopic": "long-conversation",
      "part": "B", "passageId": "toefl-listen-b-001", "difficulty": 2, "pool": "practice",
      "stem": "What does the professor suggest the student do?",
      "audio": { "questionSpoken": "What does the professor suggest the student do?" },
      "options": [
        { "key": "A", "text": "Join a waiting list." }, { "key": "B", "text": "Drop the course." },
        { "key": "C", "text": "Attend both sections." }, { "key": "D", "text": "Email the dean." }
      ],
      "answer": "A",
      "explanation": "Profesor berkata Tuesday section penuh tetapi mahasiswi boleh masuk daftar tunggu (waiting list). Opsi lain tidak disebut. **Tips:** ikuti keputusan akhir pembicara."
    }
  ]
}
```

Part C: passage berupa monolog (`speaker: "narrator"`), soal memakai `part: "C"` dan tetap 4 soal per passage.

```json
{
  "passages": [
    {
      "id": "toefl-listen-c-001", "exam": "toefl", "section": "listening",
      "part": "C", "title": "Campus Library Announcement", "pool": "practice",
      "script": [
        { "speaker": "narrator", "text": "Attention students. Starting next week, the main library will extend its weekday hours until midnight to help during final exams." }
      ]
    }
  ],
  "questions": [
    {
      "id": "toefl-listen-prac-201",
      "exam": "toefl", "section": "listening", "subtopic": "talk",
      "part": "C", "passageId": "toefl-listen-c-001", "difficulty": 1, "pool": "practice",
      "stem": "What is the main purpose of the announcement?",
      "audio": { "questionSpoken": "What is the main purpose of the announcement?" },
      "options": [
        { "key": "A", "text": "To announce longer library hours." }, { "key": "B", "text": "To close the library for exams." },
        { "key": "C", "text": "To ask for book donations." }, { "key": "D", "text": "To introduce a new librarian." }
      ],
      "answer": "A",
      "explanation": "Pengumuman menyatakan perpustakaan utama memperpanjang jam buka hingga tengah malam. B bertolak belakang, C dan D tidak disebut. **Tips:** kalimat pembuka monolog biasanya memuat gagasan utama."
    }
  ]
}
```

### 4.7 Structure (`part: "structure"`, 4 opsi)

Gunakan `____` pada soal dan opsi lengkap.

```json
{
  "id": "toefl-struct-prac-001",
  "exam": "toefl", "section": "structure", "subtopic": "sentence-structure",
  "part": "structure", "difficulty": 2, "pool": "practice",
  "stem": "The study ____ was published last year changed the policy.",
  "options": [
    { "key": "A", "text": "it" }, { "key": "B", "text": "that" },
    { "key": "C", "text": "what" }, { "key": "D", "text": "they" }
  ],
  "answer": "B",
  "explanation": "Klausa relatif membutuhkan relative pronoun sebagai subjek: *that* mengacu pada *study*. *it* dan *they* menjadi subjek ganda, *what* tidak memiliki antecedent. **Tips:** cek apakah ada subjek dan verb tanpa konjungsi penghubung."
}
```

### 4.8 Written Expression (`part: "written-expression"`)

Stem berisi empat penanda `{A:teks}`..`{D:teks}`. Teks opsi A-D **harus identik** dengan teks penanda; jawaban adalah huruf bagian yang salah.

```json
{
  "id": "toefl-struct-prac-021",
  "exam": "toefl", "section": "structure", "subtopic": "agreement",
  "part": "written-expression", "difficulty": 2, "pool": "practice",
  "stem": "{A:The number} of students {B:in the class} {C:are} {D:increasing} every year.",
  "options": [
    { "key": "A", "text": "The number" }, { "key": "B", "text": "in the class" },
    { "key": "C", "text": "are" }, { "key": "D", "text": "increasing" }
  ],
  "answer": "C",
  "explanation": "*The number of* + noun memakai verb singular: *is increasing*. (*A number of* baru berverb plural.) Bagian lain benar."
}
```

### 4.9 Reading (`passageId`, 4 opsi; 1 passage = 10 soal)

```json
{
  "passages": [ { "id": "toefl-read-p-002", "exam": "toefl", "section": "reading", "title": "Judul Passage", "text": "Paragraf 1...\n\nParagraf 2...", "pool": "practice" } ],
  "questions": [
    {
      "id": "toefl-read-prac-101",
      "exam": "toefl", "section": "reading", "subtopic": "vocabulary",
      "passageId": "toefl-read-p-002", "difficulty": 2, "pool": "practice",
      "stem": "The word \"reluctant\" in paragraph 1 is closest in meaning to",
      "options": [
        { "key": "A", "text": "unwilling" }, { "key": "B", "text": "eager" },
        { "key": "C", "text": "careless" }, { "key": "D", "text": "uncertain about the date" }
      ],
      "answer": "A",
      "explanation": "Dalam konteks 'were reluctant to publish', maknanya enggan (unwilling). *eager* berlawanan; C dan D tidak sesuai konteks."
    }
  ]
}
```

Passage 250-350 kata bergaya akademik (sains, sejarah, seni, ilmu sosial); sebaran jenis soal: main idea, detail, NOT/EXCEPT, vocabulary, reference, inference, purpose.

## 5. Gaya pembahasan

Bahasa Indonesia (TOEFL boleh mengutip frasa Inggris). Markdown ringkas, struktur:
1. **Jawaban dan alasan**: langkah penyelesaian (hitungan, kunci pasal, aturan tata bahasa).
2. **Kenapa opsi lain salah**: sebutkan tiap pengecoh singkat.
3. **Tips cepat**: pola atau jalan pintas yang dapat dipakai ulang.

Pembahasan wajib minimal 40 karakter, tetapi targetkan 3-6 kalimat. Jangan hanya menulis "Jawaban C".

## 6. Distribusi kesulitan

`difficulty`: 1 mudah, 2 sedang, 3 sulit. Target per paket dan per subtopik: **30% mudah, 50% sedang, 20% sulit** (pembulatan dapat bergeser 1 soal).

## 7. Aturan TWK

- Ikuti materi resmi: nasionalisme, integritas, bela negara, empat konsensus kebangsaan (Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika), dan Bahasa Indonesia.
- Kutip UUD 1945 **hasil amandemen** (pasal dan ayat harus akurat; cek teks resmi).
- Sejarah: tanggal dan peristiwa baku (Proklamasi 17 Agustus 1945, Sumpah Pemuda 28 Oktober 1928, PPKI 18 Agustus 1945, dll.).
- **Hindari** nama pejabat yang sedang menjabat, jumlah/angka yang berubah (jumlah provinsi, anggota lembaga, anggaran) dan peristiwa aktual yang cepat usang.
- Satu opsi jelas paling tepat; pengecoh berupa konsep terkait tetapi salah sila/pasal.

## 8. Aturan TKP dan pembobotan

- 5 opsi dengan `score` **1-5 unik** (tidak ada skor kembar), tanpa `answer`.
- Situasi realistis lingkungan ASN; opsi terbaik: **proaktif, sesuai aturan/SOP, mendahulukan kepentingan pelayanan/organisasi, solutif dan tuntas**.
- Rasional bobot mengikuti nilai dasar ASN **BerAKHLAK** (Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif) dan aspek TKP (pelayanan publik, jejaring kerja, sosial budaya, adaptasi TIK, profesionalisme, anti radikalisme):
  - 5: tindakan konstruktif, proaktif, tuntas, sesuai aturan.
  - 4: benar dan sesuai aturan tetapi kurang tuntas/proaktif.
  - 3: netral atau pasif (mengarahkan tanpa memastikan).
  - 2: menghindar atau mementingkan diri.
  - 1: melanggar aturan, merugikan pihak lain, atau menolak tanggung jawab.
- Pembahasan **menjelaskan urutan bobot** dari 5 ke 1 beserta alasannya. Hindari opsi yang jelas konyol; semua harus terdengar masuk akal.

## 9. Aturan TIU figural

- SVG sesuai bagian 4.3: `viewBox="0 0 100 100"`, `currentColor`, tanpa script/on*.
- Satu aturan (atau dua aturan terpisah per atribut) yang dapat dijelaskan; pengecoh melanggar tepat satu atribut.
- Pembahasan menyebut aturan per elemen (rotasi, pergeseran, isi, jumlah).

## 10. Aturan TOEFL

- Gaya **ITP akademik Amerika**: kosakata kampus dan akademik, ejaan Amerika (color, center).
- **Listening Part A**: dialog **1 giliran pria + 1 giliran wanita**; pertanyaan "What does the man/woman mean/imply?" (atau "What will the man/woman probably do?"). Jawaban benar adalah parafrase; pengecoh memakai kata yang sama dengan rekaman atau tafsir bunyi mirip. Part B: percakapan kampus 2 x 4 soal; Part C: monolog akademik 3 x 4 soal.
- **Structure**: 15 soal melengkapi kalimat + 25 soal written expression; topik gramatikal dari subtopik di `subtopics.ts`.
- **Reading**: 5 passage x 10 soal; teks orisinal, bukan salinan.
- **Pengecoh realistis**: kesalahan yang umum dilakukan pelajar (bentuk verb salah, preposisi salah, kata mirip), bukan opsi absurd.
- Skor di aplikasi hanya estimasi ("Estimasi, bukan skor resmi").

## 11. Daftar periksa sebelum commit

- [ ] id unik dan mengikuti skema; `subtopic` valid.
- [ ] Opsi lengkap (SKD 5 / TOEFL 4), kunci jawaban benar.
- [ ] TKP: skor 1-5 unik, tanpa `answer`.
- [ ] Written expression: penanda A-D lengkap dan teks opsi identik.
- [ ] Listening A punya `audio.script` + `questionSpoken`; B/C punya `passageId` dan passage 4 soal.
- [ ] Reading passage memiliki 10 soal.
- [ ] Pembahasan Bahasa Indonesia, jelas, dan menjelaskan pengecoh.
- [ ] Soal orisinal (tidak menyalin sumber berhak cipta).
- [ ] `npm test` dan `npm run build` lulus.
