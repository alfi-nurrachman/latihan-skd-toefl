# Latihan SKD + TOEFL ITP — Tahap 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Per user CLAUDE.md, implementation tasks are delegated to the `antigravity` skill (`agy`), one at a time; Claude reviews.

**Goal:** Web statis latihan SKD CPNS + TOEFL ITP (mode Belajar, Tryout, Hasil+pembahasan, Riwayat, Listening TTS, halaman YouTube) dengan konten Paket 1 + sebagian soal Belajar, siap deploy ke GitHub Pages.

**Architecture:** SPA Vite + React + TS dengan HashRouter. Konten = file JSON di `src/data/content/` yang di-load via `import.meta.glob` dan divalidasi oleh test. Logika murni (skoring, penyusun tryout, sesi/timer, sequencer listening, storage) di `src/lib/` dan diuji Vitest; UI di `src/pages/` + `src/components/`. State pengguna di `localStorage` dengan ekspor/impor JSON.

**Tech Stack:** Vite 5, React 18, TypeScript 5, react-router-dom 6 (HashRouter), Tailwind CSS 3, react-markdown 9, Vitest 2 + @testing-library/react + jsdom, GitHub Actions (`actions/deploy-pages`).

**Spec:** `docs/superpowers/specs/2026-11-30-latihan-skd-toefl-design.md`

## Global Constraints

- 100% statis; tidak ada backend; Vite `base: '/latihan-skd-toefl/'`.
- UI berbahasa Indonesia; pembahasan Bahasa Indonesia (TOEFL boleh kutip frasa Inggris).
- Tidak boleh memakai `alert/confirm/prompt` — konfirmasi selalu in-page (modal komponen).
- SKD: TWK 30 / TIU 35 / TKP 45 = 110 soal, 100 menit satu timer, bebas lompat. TWK & TIU: benar 5, salah/kosong 0. TKP: bobot opsi 1–5, kosong 0. Passing grade TWK 65, TIU 80, TKP 166; lulus jika ketiganya terpenuhi. SKD 5 opsi (A–E).
- TOEFL: Listening 50 (Part A 30, Part B 8 = 2 percakapan × 4, Part C 12 = 3 talks × 4), Structure 40 (15 structure + 25 written expression) 25 menit, Reading 50 (5 passages × 10) 55 menit. 4 opsi (A–D). Section berurutan, tidak bisa kembali.
- Listening tryout: berpacing audio, jendela jawab **12000 ms** per pertanyaan, putar sekali, tanpa transkrip, wajib tombol "Mulai Listening".
- Skor TOEFL = estimasi; tampilkan label "Estimasi, bukan skor resmi".
- Soal pool `package` tidak pernah tampil di mode Belajar; Tryout Acak hanya mengambil pool `package`.
- Push, pembuatan repo GitHub, dan deploy hanya setelah persetujuan eksplisit pengguna.

## Review Focus

1. Tryout ditutup/refresh lalu dibuka lagi (termasuk setelah waktunya habis saat tab tertutup) → lanjut dengan jawaban tersimpan; bila waktu sudah habis, otomatis selesai dan masuk riwayat. (Task 3)
2. Waktu habis tepat saat menjawab → jawaban terakhir tetap tersimpan, sesi auto-submit sekali saja (tidak dobel di riwayat). (Task 3)
3. Suara TTS belum ter-load (Chrome `voiceschanged` async), hanya ada satu suara, atau tidak ada suara sama sekali → tetap jalan dengan fallback pitch / blok listening dengan pesan jelas. (Task 7)
4. Impor file backup rusak / versi lain → ditolak dengan pesan, data sekarang tidak terhapus. (Task 3)
5. `localStorage` melempar error (private mode / kuota) → app tetap jalan in-memory dengan banner peringatan. (Task 3)

---

## File Structure

```
index.html, vite.config.ts, tsconfig.json, tailwind.config.js, postcss.config.js, package.json
.github/workflows/deploy.yml
src/main.tsx, src/App.tsx (routes), src/index.css
src/types.ts                     — semua tipe konten & state
src/data/subtopics.ts            — registry exam/section/subtopic + label
src/data/index.ts                — loader & query konten
src/data/validate.ts             — validator konten (dipakai test)
src/data/content/<exam>/<section>/{package-<n>,practice}.json
src/data/materi/<exam>-<section>.json
src/data/youtube.json
src/lib/scoring/skd.ts, src/lib/scoring/toefl.ts
src/lib/tryout/build.ts          — susun paket & tryout acak
src/lib/tryout/session.ts        — model sesi + timer + finish → Attempt
src/lib/storage.ts               — persistensi, ekspor/impor
src/lib/stats.ts                 — akurasi per subtopik, tren
src/lib/tts.ts                   — wrapper Web Speech API
src/lib/listening/sequencer.ts   — langkah & runner listening (pure + injectable)
src/state/AppStore.tsx           — React context di atas storage
src/components/*                 — QuestionView, OptionList, WrittenExpression, Figure, Passage, Markdown, Modal, NumberGrid, Timer, ScoreBars
src/pages/*                      — Home, StudyExam, StudySubtopic, TryoutSelect, TryoutRun, SkdRunner, ToeflRunner, Result, History, YoutubeListening, Settings
tests/**                         — Vitest
docs/content-guide.md            — pedoman penulisan soal
```

---

### Task 1: Scaffold, tipe konten, registry subtopik, loader & validator

**Files:**
- Create: config files di root, `src/main.tsx`, `src/App.tsx` (placeholder), `src/types.ts`, `src/data/subtopics.ts`, `src/data/index.ts`, `src/data/validate.ts`, contoh konten minimal `src/data/content/skd/twk/practice.json` (2 soal), `src/data/content/toefl/reading/practice.json` (1 passage × 10 soal boleh placeholder bertanda `"draft": true`)
- Test: `tests/data/validate.test.ts`, `tests/data/content.test.ts`

**Interfaces:**
- Produces (`src/types.ts`):
```ts
export type Exam = 'skd' | 'toefl';
export type Section = 'twk' | 'tiu' | 'tkp' | 'listening' | 'structure' | 'reading';
export type Pool = 'practice' | 'package';
export type ListeningPart = 'A' | 'B' | 'C';
export type StructurePart = 'structure' | 'written-expression';
export interface Option { key: string; text?: string; svg?: string; score?: number /* TKP 1-5 */ }
export interface Utterance { speaker: 'man' | 'woman' | 'narrator'; text: string }
export interface Question {
  id: string; exam: Exam; section: Section; subtopic: string; difficulty: 1 | 2 | 3;
  pool: Pool; packages?: number[];
  part?: ListeningPart | StructurePart;
  stem: string;              // markdown; written-expression memakai penanda {A:teks}..{D:teks}
  figure?: string;           // SVG string (figural)
  options: Option[];
  answer?: string;           // tidak ada untuk TKP
  explanation: string;       // markdown
  passageId?: string;        // reading & listening B/C
  audio?: { script?: Utterance[]; questionSpoken: string }; // listening: script hanya untuk Part A
}
export interface Passage { id: string; exam: 'toefl'; section: 'reading' | 'listening'; part?: 'B' | 'C'; title: string; text?: string; script?: Utterance[]; pool: Pool; packages?: number[] }
export interface MateriEntry { subtopic: string; title: string; body: string }
export interface ContentFile { questions: Question[]; passages?: Passage[] }
```
- Produces (`src/data/subtopics.ts`): `SUBTOPICS: Record<Section, {id: string; label: string}[]>`, `SECTION_LABEL: Record<Section,string>`, `EXAM_SECTIONS: Record<Exam, Section[]>`. Isi subtopik:
  - twk: pancasila, uud1945, nkri, bhinneka, nasionalisme, integritas, bela-negara, bahasa-indonesia
  - tiu: silogisme, penalaran-induktif, analitis, berhitung, deret, perbandingan, soal-cerita, figural-serial, figural-analogi, figural-matriks (KepmenPANRB 674/2026)
  - tkp: pelayanan-publik, jejaring-kerja, sosial-budaya, tik, profesionalisme, anti-radikalisme
  - listening: short-dialog, long-conversation, talk
  - structure: sentence-structure, verb-forms, agreement, parallelism, comparison, word-form, pronoun-article-preposition, inversion-special
  - reading: main-idea, detail, vocabulary, inference, reference, purpose-organization
- Produces (`src/data/index.ts`): `allQuestions(): Question[]`, `allPassages(): Passage[]`, `getQuestion(id): Question | undefined`, `getPassage(id): Passage | undefined`, `practiceQuestions(exam, section, subtopic): Question[]`, `packageQuestions(exam, n): Question[]`, `availablePackages(exam): number[]`, `materiFor(exam, section, subtopic): MateriEntry | undefined`. Load via `import.meta.glob('./content/**/*.json', { eager: true })`.
- Produces (`src/data/validate.ts`): `validateContent(files: ContentFile[]): string[]` (daftar error, kosong = valid).

- [ ] **Step 1: Scaffold** Vite react-ts + Tailwind + Vitest (jsdom) + react-router-dom + react-markdown; `vite.config.ts` `base: '/latihan-skd-toefl/'`; scripts `dev`, `build` (`tsc -b && vite build`), `test` (`vitest run`). `npm run build` harus sukses.
- [ ] **Step 2: Tulis test validator gagal** `tests/data/validate.test.ts` — satu kasus per aturan, masing-masing membuat konten kecil yang melanggar dan meng-assert pesan error memuat id soal:
  - id duplikat lintas file; `subtopic` tidak ada di `SUBTOPICS[section]`
  - SKD TWK/TIU: tepat 5 opsi A–E, `answer` ∈ opsi; TOEFL: tepat 4 opsi A–D, `answer` ∈ opsi
  - TKP: tanpa `answer`, 5 opsi dengan `score` tepat {1,2,3,4,5}
  - written-expression: stem memuat penanda `{A:`..`{D:` tepat sekali masing-masing dan `options[i].text` sama dengan teks penanda
  - listening Part A wajib `audio.script` & `audio.questionSpoken`; Part B/C wajib `passageId` ke passage listening dengan `script` dan `part` sama, tanpa `audio.script`
  - reading wajib `passageId` ke passage reading dengan `text`
  - setiap passage listening B/C punya tepat 4 soal; passage reading tepat 10 soal
  - `pool: 'package'` wajib `packages` non-kosong; `pool: 'practice'` tidak boleh punya `packages`
  - `svg`/`figure` tidak boleh memuat `<script` atau atribut `on\w+=`
  - `explanation` tidak kosong (≥ 40 karakter)
  - per paket lengkap (paket yang ada soalnya): jumlah sesuai format — SKD 30/35/45; TOEFL listening A 30, B 8, C 12; structure 15 + 25; reading 50. Paket yang belum lengkap = error kecuali semua soalnya `draft: true`.
- [ ] **Step 3: Jalankan** `npx vitest run tests/data/validate.test.ts` → FAIL (validator belum ada).
- [ ] **Step 4: Implementasi** `validateContent` + loader + registry. Tambah field opsional `draft?: boolean` ke `Question`; soal draft tetap dimuat dan UI memberi badge "draft".
- [ ] **Step 5: Test konten nyata** `tests/data/content.test.ts`: `expect(validateContent(loadAllFiles())).toEqual([])` — test ini akan menjaga semua batch konten berikutnya.
- [ ] **Step 6: Jalankan** `npm test` → PASS; `npm run build` → sukses.
- [ ] **Step 7: Commit** `feat: scaffold app, content types, loader and validator` (sertakan `.gitignore` untuk `node_modules`, `dist`).

### Task 2: Skoring SKD & konversi TOEFL

**Files:** Create `src/lib/scoring/skd.ts`, `src/lib/scoring/toefl.ts`; Test `tests/lib/scoring.test.ts`

**Interfaces:**
- Consumes: `Question` (Task 1).
- Produces:
```ts
type Answers = Record<string, string | null>;
interface SkdResult { twk: number; tiu: number; tkp: number; total: number; pass: { twk: boolean; tiu: boolean; tkp: boolean; all: boolean } }
scoreSkd(questions: Question[], answers: Answers): SkdResult
export const SKD_PASSING = { twk: 65, tiu: 80, tkp: 166 } as const;
interface ToeflResult { correct: { listening: number; structure: number; reading: number }; scaled: { listening: number; structure: number; reading: number }; total: number }
convertToefl(section: 'listening' | 'structure' | 'reading', correct: number): number
scoreToefl(questions: Question[], answers: Answers): ToeflResult
isCorrect(q: Question, answer: string | null | undefined): boolean // TKP: true jika score === 5
```
- Tabel konversi (estimasi, dari tabel latihan umum; nilai di bawah 31 di-clamp ke 31). Index = jumlah benar; Listening & Reading 0..50, Structure 0..40:
```ts
const L = [24,25,26,27,28,29,30,31,32,32,33,35,37,38,39,41,41,42,43,44,45,45,46,47,47,48,48,49,49,50,51,51,52,52,53,54,54,55,56,57,57,58,59,60,61,62,63,65,66,67,68];
const S = [20,20,21,22,23,25,26,27,29,31,33,35,36,37,38,40,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,60,61,63,65,67,68];
const R = [21,22,23,23,24,25,26,27,28,28,29,30,31,32,34,35,36,37,38,39,40,41,42,43,43,44,45,46,46,47,48,48,49,50,51,52,52,53,54,54,55,56,57,58,59,60,61,63,65,66,67];
// scaled = Math.max(31, TABLE[correct]); total = Math.round((l + s + r) * 10 / 3)
```

- [ ] **Step 1: Tulis test gagal**:
  - `scoreSkd`: 30 TWK benar semua → twk 150; TIU 16 benar → 80 & pass.tiu true; TIU 15 benar → 75 & false; TKP 45 jawaban berbobot 4 → 180 pass; TKP jawaban kosong → 0; TWK 13 benar (65) + TIU 16 (80) + TKP bobot total 166 → pass.all true; turunkan TKP ke 165 → pass.all false; total = jumlah ketiganya.
  - `convertToefl('listening', 50)` = 68; `('structure', 40)` = 68; `('reading', 50)` = 67; `('listening', 0)` = 31; `('reading', 3)` = 31; `('structure', 20)` = 44.
  - `scoreToefl` semua benar → total 677; semua kosong → 310.
  - `isCorrect` untuk TKP score 5 true, 4 false; jawaban null false.
- [ ] **Step 2:** `npx vitest run tests/lib/scoring.test.ts` → FAIL.
- [ ] **Step 3:** Implementasi.
- [ ] **Step 4:** Jalankan → PASS.
- [ ] **Step 5: Commit** `feat: SKD scoring and TOEFL score conversion`.

### Task 3: Penyusun tryout, sesi + timer, storage

**Files:** Create `src/lib/tryout/build.ts`, `src/lib/tryout/session.ts`, `src/lib/storage.ts`; Test `tests/lib/build.test.ts`, `tests/lib/session.test.ts`, `tests/lib/storage.test.ts`

**Interfaces:**
- Consumes: `Question`, `Passage`, loader (Task 1); `scoreSkd`, `scoreToefl` (Task 2).
- Produces:
```ts
interface SectionPlan { section: Section; questionIds: string[]; durationMs: number | null /* null = paced (listening) */ }
interface TryoutSession {
  id: string; exam: Exam; kind: 'package' | 'random'; packageNo?: number;
  sections: SectionPlan[];       // SKD: 3 plan (twk, tiu, tkp; durationMs null) berbagi sharedTimerMs; bebas lompat antar plan
  sharedTimerMs: number | null;  // SKD 6_000_000; TOEFL null (timer per section)
  answers: Record<string, string | null>; flagged: string[];
  startedAt: number; currentSection: number; sectionStartedAt: number;
  listening?: { stepIndex: number; locked: string[] };
}
interface Attempt { id: string; exam: Exam; kind: 'package' | 'random'; packageNo?: number; startedAt: number; finishedAt: number; questionIds: string[]; answers: Record<string, string | null>; result: SkdResult | ToeflResult }

// build.ts
buildPackageSession(exam: Exam, packageNo: number, now: number): TryoutSession
buildRandomSession(exam: Exam, now: number, rng?: () => number): TryoutSession
// session.ts
remainingMs(s: TryoutSession, now: number): number | null      // null untuk section paced
answer(s, qid, key: string | null): TryoutSession
toggleFlag(s, qid): TryoutSession
advanceSection(s, now): TryoutSession                          // TOEFL saja
isExpired(s, now): boolean                                     // shared timer habis, atau section terakhir habis
finishSession(s, now): Attempt
// storage.ts
interface Settings { voiceMan?: string; voiceWoman?: string; voiceNarrator?: string; rate: number; theme: 'system' | 'light' | 'dark' }
interface PracticeLog { [qid: string]: { answer: string; correct: boolean; at: number }[] }
interface AppState { version: 1; attempts: Attempt[]; activeSession: TryoutSession | null; practice: PracticeLog; settings: Settings }
loadState(): { state: AppState; persistent: boolean }   // persistent=false bila localStorage melempar
saveState(state: AppState): boolean
exportState(state: AppState): string
importState(json: string): { ok: true; state: AppState } | { ok: false; error: string }
```
- Urutan soal: SKD = TWK, TIU, TKP (urut paket). TOEFL listening: Part A, B (per percakapan), C (per talk); reading dikelompokkan per passage.
- Tryout acak SKD: per section ambil N dari pool package, round-robin acak antar subtopik agar proporsional. TOEFL: listening 30 Part A + 2 passage B + 3 passage C utuh; structure 15 + 25; reading 5 passage utuh. Bila pool kurang → lempar `Error('Soal paket belum cukup untuk tryout acak')` (UI menampilkan pesan).
- Key storage: `latihan-skd-toefl:v1`.

- [ ] **Step 1: Test gagal `build.test.ts`** (pakai konten fixture lewat injeksi: buat fungsi internal `buildFrom(questions, passages, ...)` dan uji itu): paket SKD menghasilkan 3 section 30/35/45, `sharedTimerMs` 6_000_000; paket TOEFL 3 section 50/40/50 dengan `durationMs` null / 1_500_000 / 3_300_000; listening urut A→B→C dan soal satu passage berurutan; acak dengan rng tetap deterministik, tidak ada id ganda, semua dari pool package, passage tidak terpecah; pool kurang → throw.
- [ ] **Step 2: Test gagal `session.test.ts`**: `remainingMs` SKD pada `startedAt + 60_000` = 5_940_000; tidak pernah negatif (0); `isExpired` true setelah 100 menit; jawaban yang diberikan lalu `finishSession` → `Attempt.result` sesuai `scoreSkd`; `finishSession` memakai `answers` terbaru (Review Focus 2); TOEFL `advanceSection` men-set `sectionStartedAt=now` dan `remainingMs` structure = 1_500_000 saat mulai; `answer` pada soal di section yang sudah lewat diabaikan (tidak bisa kembali); `answer` pada qid di `listening.locked` diabaikan.
- [ ] **Step 3: Test gagal `storage.test.ts`**: round-trip save→load; `loadState` saat `localStorage.getItem` melempar → state default + `persistent:false` (Review Focus 5); `saveState` saat `setItem` melempar → `false` tanpa throw; `importState('not json')` → ok:false; `importState` versi 2 → ok:false dengan pesan versi; impor gagal tidak mengubah data tersimpan (Review Focus 4); data tersimpan berisi `activeSession` yang sudah kedaluwarsa tetap ter-load apa adanya (penyelesaian otomatis dilakukan AppStore, Task 4).
- [ ] **Step 4:** `npx vitest run tests/lib` → FAIL.
- [ ] **Step 5:** Implementasi ketiga modul. `id` pakai `crypto.randomUUID()`.
- [ ] **Step 6:** `npm test` → PASS.
- [ ] **Step 7: Commit** `feat: tryout builder, session timer model and storage`.

### Task 4: App shell, AppStore, routing, tema, Pengaturan data

**Files:** Create `src/state/AppStore.tsx`, `src/components/{Layout,Modal,Markdown}.tsx`, `src/pages/{Home,Settings}.tsx` (Home placeholder ringkas), update `src/App.tsx`; Test `tests/state/appstore.test.tsx`

**Interfaces:**
- Consumes: storage (Task 3), `isExpired`, `finishSession` (Task 3).
- Produces: `useApp(): { state: AppState; persistent: boolean; update(fn: (s: AppState) => AppState): void; startSession(s: TryoutSession): void; finishActive(now?: number): Attempt | null; logPractice(qid: string, answer: string, correct: boolean): void }`. `<Modal open title onConfirm onCancel>`; `<Markdown source>`.
- Routes (HashRouter): `/`, `/belajar/:exam`, `/belajar/:exam/:section/:subtopic`, `/tryout/:exam`, `/tryout/jalan`, `/hasil/:attemptId`, `/riwayat`, `/listening-youtube`, `/pengaturan`.

- [ ] **Step 1: Test gagal** `appstore.test.tsx`: saat mount dengan `activeSession` kedaluwarsa di storage → sesi otomatis jadi `Attempt` di `attempts`, `activeSession` null, tepat satu attempt (Review Focus 1 & 2); `finishActive` dipanggil dua kali → hanya satu attempt; bila `persistent:false` → `Layout` menampilkan banner "Data tidak bisa disimpan di browser ini".
- [ ] **Step 2:** Jalankan → FAIL. **Step 3:** Implementasi AppStore, Layout (nav: Beranda, Belajar SKD, Belajar TOEFL, Tryout, Riwayat, Listening YouTube, Pengaturan; responsif, mobile menu), tema via `data-theme` + Tailwind `darkMode: ['class', '[data-theme="dark"]']`, halaman Pengaturan bagian Data (Ekspor → unduh `latihan-backup-YYYY-MM-DD.json`; Impor → file input + pesan error; Reset → Modal konfirmasi) dan Tema. Gunakan skill `frontend-design` untuk arah visual: bersih, tipografi nyaman dibaca lama.
- [ ] **Step 4:** `npm test` & `npm run build` → PASS.
- [ ] **Step 5: Commit** `feat: app shell, store, routing, settings data management`.

### Task 5: Komponen soal & mode Belajar

**Files:** Create `src/components/{QuestionView,OptionList,WrittenExpression,Figure,PassageView}.tsx`, `src/pages/{StudyExam,StudySubtopic}.tsx`, `src/lib/stats.ts` (bagian akurasi); Test `tests/components/question.test.tsx`, `tests/lib/stats.test.ts`

**Interfaces:**
- Consumes: loader (Task 1), `isCorrect` (Task 2), `useApp().logPractice` (Task 4).
- Produces: `<QuestionView question selected onSelect reveal: boolean showTkpScores?: boolean />` (dipakai ulang Task 6, 8, Hasil); `subtopicAccuracy(practice: PracticeLog, attempts: Attempt[], exam: Exam): { section: Section; subtopic: string; attempted: number; correct: number }[]`; `weakestSubtopics(rows, n = 3)` (min 3 percobaan, urut akurasi naik).
- Listening di Belajar memakai `speakUtterances` (Task 7) — Task 5 cukup menyiapkan slot `<ListeningPlayer>` placeholder; Task 7 mengisinya.

- [ ] **Step 1: Test gagal**: WrittenExpression merender `{B:teks}` sebagai elemen bergaris bawah berlabel "B"; QuestionView `reveal` menampilkan pembahasan & menandai opsi benar; TKP `showTkpScores` menampilkan bobot tiap opsi; Figure menolak merender svg mengandung `<script` (render kosong); `subtopicAccuracy` menggabungkan log latihan + attempt; `weakestSubtopics` mengabaikan subtopik < 3 percobaan.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi. StudyExam: daftar section → subtopik dengan jumlah soal latihan & akurasi. StudySubtopic: materi (collapsible) lalu latihan acak satu per satu: pilih → tombol "Cek" → pembahasan → "Berikutnya"; ringkasan sesi di akhir; reading menampilkan passage berdampingan (desktop) / di atas (mobile).
- [ ] **Step 4:** `npm test` & build → PASS.
- [ ] **Step 5: Commit** `feat: question components and study mode`.

### Task 6: Tryout SKD (CAT) + halaman Hasil

**Files:** Create `src/pages/{TryoutSelect,TryoutRun,SkdRunner,Result}.tsx`, `src/components/{NumberGrid,Timer,ScoreBars}.tsx`; Test `tests/pages/skd-runner.test.tsx`

**Interfaces:**
- Consumes: `buildPackageSession`, `buildRandomSession`, session fns (Task 3), `useApp` (Task 4), `QuestionView` (Task 5), `scoreSkd`, `SKD_PASSING` (Task 2).
- Produces: `TryoutRun` memilih `SkdRunner` / `ToeflRunner` (Task 8) berdasar `activeSession.exam`; `Result` merender SKD & TOEFL (`ToeflResult` bagian diisi Task 8).

- [ ] **Step 1: Test gagal** (fake timers): memulai Paket 1 SKD → soal 1 TWK tampil, timer "99:59" setelah 1 detik; klik nomor 50 di grid → soal TIU; tandai ragu → grid nomor berwarna ragu; jawaban tersimpan di store; tombol Selesai → Modal → konfirmasi → navigasi ke `/hasil/:id`; majukan waktu 100 menit → auto-selesai tanpa modal; bila ada `activeSession`, TryoutSelect menampilkan "Lanjutkan tryout" alih-alih memulai baru.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi. TryoutSelect menampilkan paket dari `availablePackages` + "Tryout Acak" (pesan bila pool kurang) + status paket yang sudah dikerjakan & skor terbaiknya. Hasil SKD: skor per subtes vs passing grade (bar), total /550, LULUS/TIDAK LULUS, review per soal (filter: semua / salah / ragu), memakai `QuestionView reveal showTkpScores`.
- [ ] **Step 4:** `npm test` & build → PASS.
- [ ] **Step 5: Commit** `feat: SKD CAT tryout and results review`.

### Task 7: TTS & sequencer listening + pengaturan suara

**Files:** Create `src/lib/tts.ts`, `src/lib/listening/sequencer.ts`, `src/components/ListeningPlayer.tsx`; Modify `src/pages/Settings.tsx` (bagian Suara), `src/pages/StudySubtopic.tsx` (pakai ListeningPlayer); Test `tests/lib/tts.test.ts`, `tests/lib/sequencer.test.ts`

**Interfaces:**
- Consumes: `Question`, `Passage`, `Settings` (Tasks 1, 3).
- Produces:
```ts
// tts.ts
interface Speaker { speak(u: Utterance[], opts: { rate: number }): Promise<void>; cancel(): void; available(): boolean }
getVoices(): Promise<SpeechSynthesisVoice[]>        // tunggu 'voiceschanged' maks 2000 ms
pickVoices(voices, settings): { man?: SpeechSynthesisVoice; woman?: SpeechSynthesisVoice; narrator?: SpeechSynthesisVoice; pitchFallback: boolean }
createSpeaker(settings: Settings, synth = window.speechSynthesis): Speaker
// sequencer.ts
type ListeningStep =
  | { kind: 'speak'; utterances: Utterance[]; questionIds: string[]; group: string }   // dialog/percakapan/talk/pertanyaan
  | { kind: 'answer'; questionId: string; ms: number; group: string };
buildListeningSteps(questions: Question[], passages: Passage[]): ListeningStep[]
resumePoint(steps: ListeningStep[], savedIndex: number): { index: number; lock: string[] }
createListeningRunner(o: { steps: ListeningStep[]; speaker: Speaker; startIndex: number; wait: (ms: number, signal: AbortSignal) => Promise<void>; onStep: (i: number) => void; onDone: () => void }): { start(): void; pause(): void; resume(): void; stop(): void }
```
- Aturan langkah: Part A per soal → speak(script) [group = qid], speak([narrator: questionSpoken]), answer 12000. Part B/C per passage → speak(passage.script) [group = passageId], lalu per soal speak(questionSpoken) + answer 12000 [group = passageId]. `resumePoint`: kunci semua soal di group yang sudah dimulai pada `savedIndex` (Part A: soal itu; Part B/C: soal group itu yang belum selesai answer-nya) dan lanjut dari langkah pertama group berikutnya. `pause()` membatalkan langkah aktif; `resume()` mengulang langkah aktif dari awal.

- [ ] **Step 1: Test gagal `sequencer.test.ts`** (fake speaker & wait): 1 soal A + 1 passage B (4 soal) → 3 + 1 + 8 = 12 langkah dengan urutan di atas; runner memanggil `onStep` berurutan dan `onDone` sekali; `answer` step menunggu tepat 12000; `resumePoint` di tengah script passage B → lock 4 soal B, index = setelah group; `resumePoint` di answer step Part A → lock soal itu; `pause` lalu `resume` mengulang langkah aktif (speaker.speak dipanggil 2× untuk langkah itu).
- [ ] **Step 2: Test gagal `tts.test.ts`** (fake synth): `getVoices` menunggu event `voiceschanged` bila awalnya kosong; timeout 2000 → `[]`; `pickVoices` memilih suara en-US berbeda untuk man/woman bila ≥2 tersedia (heuristik nama mengandung female/male/nama umum, else 2 suara en-* pertama); hanya 1 suara → `pitchFallback: true` (man pitch 0.8, woman 1.25); `available()` false bila tanpa suara en-* (Review Focus 3).
- [ ] **Step 3:** FAIL. **Step 4:** Implementasi + `ListeningPlayer` (mode Belajar: play/replay, kecepatan 0.8/1/1.2, transkrip tampil setelah menjawab) + Pengaturan Suara (dropdown per peran, kecepatan, tombol tes; pesan jelas bila TTS tidak tersedia).
- [ ] **Step 5:** `npm test` & build → PASS.
- [ ] **Step 6: Commit** `feat: TTS speaker and listening sequencer`.

### Task 8: Tryout TOEFL ITP + hasil TOEFL

**Files:** Create `src/pages/ToeflRunner.tsx`; Modify `src/pages/Result.tsx`; Test `tests/pages/toefl-runner.test.tsx`

**Interfaces:**
- Consumes: session fns (Task 3), sequencer & speaker (Task 7), `QuestionView` (Task 5), `scoreToefl` (Task 2), `useApp` (Task 4).

- [ ] **Step 1: Test gagal** (fake speaker, fake timers): mulai Paket 1 TOEFL → layar intro Listening dengan tombol "Mulai Listening", tidak ada audio sebelum diklik; teks script/transkrip tidak ada di DOM selama listening; opsi aktif hanya untuk soal yang sedang di answer window; setelah langkah terakhir → layar transisi ke Structure dengan timer 25:00; `stepIndex` disimpan ke sesi setiap langkah; mount ulang dengan `stepIndex` di tengah → soal ter-lock sesuai `resumePoint`; `visibilitychange` hidden → runner pause; Structure habis waktu → otomatis ke Reading; tidak ada tombol kembali ke section sebelumnya; bila `speaker.available()` false → intro listening menampilkan pesan dan tombol mulai nonaktif.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi. Reading: passage + soal, grid nomor dalam section. Hasil TOEFL: benar per section, skor skala per section, total, label estimasi, review (listening review menampilkan transkrip + tombol putar).
- [ ] **Step 4:** `npm test` & build → PASS.
- [ ] **Step 5: Commit** `feat: TOEFL ITP tryout with paced listening`.

### Task 9: Beranda dashboard, Riwayat & statistik, halaman YouTube

**Files:** Create/modify `src/pages/{Home,History,YoutubeListening}.tsx`, `src/lib/stats.ts` (tren), `src/data/youtube.json`, `scripts/check-youtube.mjs`; Test `tests/lib/stats-trend.test.ts`, `tests/data/youtube.test.ts`

**Interfaces:**
- Consumes: `subtopicAccuracy`, `weakestSubtopics` (Task 5), attempts (Task 3).
- Produces: `scoreTrend(attempts: Attempt[], exam: Exam): { at: number; total: number; pass?: boolean }[]` (urut waktu). `youtube.json`: `{ id: string /* video id */; title: string; channel: string; note: string }[]`.

- [ ] **Step 1: Test gagal**: `scoreTrend` urut naik dan memisahkan exam; `youtube.json` valid (id 11 karakter `[\w-]`, tidak duplikat, title & channel terisi).
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi. Beranda: kartu SKD & TOEFL (skor terakhir, status lulus/estimasi, grafik tren SVG sederhana, 3 subtopik terlemah dengan link ke Belajar, tombol lanjut tryout aktif). Riwayat: tabel attempt → link ke Hasil; akurasi per subtopik per exam. YouTube: grid kartu `youtube-nocookie.com/embed/<id>` lazy (`loading="lazy"`), link "Buka di YouTube" selalu ada, petunjuk cara menambah video di `youtube.json`.
- [ ] **Step 4: Kurasi 10–15 video** TOEFL ITP listening practice (cari via web). `scripts/check-youtube.mjs` memanggil `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json` untuk tiap id; hanya simpan yang HTTP 200. Jalankan `node scripts/check-youtube.mjs` → semua OK.
- [ ] **Step 5:** `npm test` & build → PASS.
- [ ] **Step 6: Commit** `feat: dashboard, history stats and YouTube listening page`.

### Task 10: Pedoman konten + ringkasan materi semua subtopik

**Files:** Create `docs/content-guide.md`, `src/data/materi/{skd-twk,skd-tiu,skd-tkp,toefl-listening,toefl-structure,toefl-reading}.json`; Test: tambahkan ke `tests/data/content.test.ts` — setiap subtopik di `SUBTOPICS` punya entri materi dengan `body` ≥ 300 karakter.

- [ ] **Step 1:** Tambah test materi → FAIL.
- [ ] **Step 2:** Tulis `docs/content-guide.md`: format JSON per jenis soal (contoh lengkap satu soal per jenis), aturan id `<section>-<subtopic>-<pool>-<nnn>` (mis. `twk-pancasila-p1-001`, `tiu-deret-pr-003`), gaya pembahasan (langkah penyelesaian, kenapa opsi lain salah, tips cepat), aturan TWK (UUD 1945 hasil amandemen, Pancasila, sejarah; hindari nama pejabat/angka yang berubah), aturan TKP (bobot 1–5 unik, pembahasan menjelaskan urutan bobot sesuai nilai ASN BerAKHLAK), aturan TIU figural (SVG `viewBox="0 0 100 100"`, warna `currentColor` agar tema gelap jalan), aturan TOEFL (gaya ITP akademik Amerika, Part A dialog 1 giliran pria + 1 wanita, pertanyaan "What does the man/woman mean/imply?", pengecoh realistis), distribusi kesulitan 30% mudah / 50% sedang / 20% sulit.
- [ ] **Step 3:** Tulis materi tiap subtopik (Bahasa Indonesia, markdown: konsep inti, rumus/aturan, contoh singkat, tips).
- [ ] **Step 4:** `npm test` → PASS. **Step 5: Commit** `content: content guide and topic summaries`.

### Task 11: Konten SKD — TWK & TKP (Paket 1 + Belajar)

**Files:** Create `src/data/content/skd/twk/{package-1,practice}.json`, `src/data/content/skd/tkp/{package-1,practice}.json` (hapus contoh draft dari Task 1)

- [ ] **Step 1:** Tulis TWK Paket 1 (30 soal, sebar 8 subtopik, ≥3 per subtopik) dan TWK practice (≥3 per subtopik = 24).
- [ ] **Step 2:** Tulis TKP Paket 1 (45, sebar 6 subtopik) dan TKP practice (≥3 per subtopik = 18).
- [ ] **Step 3:** `npm test` → validator PASS (jumlah paket tepat 30 & 45).
- [ ] **Step 4: Commit** `content: SKD TWK and TKP package 1 and practice set`.
- **Review gate (Claude):** reviewer independen mengerjakan semua soal TWK **tanpa melihat kunci** dan menilai urutan bobot TKP tanpa melihat skor; setiap ketidakcocokan/ambiguitas/fakta meragukan → diperbaiki sebelum lanjut.

### Task 12: Konten SKD — TIU (Paket 1 + Belajar)

**Files:** Create `src/data/content/skd/tiu/{package-1,practice}.json`

- [ ] **Step 1:** Paket 1: 35 soal (verbal 12, numerik 14, figural 9; tiap subtopik ≥3). Practice: ≥3 per subtopik (30).
- [ ] **Step 2:** Untuk numerik, verifikasi setiap kunci dengan menghitung ulang di skrip scratch (bukan file repo); figural memakai SVG inline sesuai pedoman dan dicek visual dengan `npm run dev` (render tidak kosong, opsi berbeda jelas).
- [ ] **Step 3:** `npm test` → PASS. **Step 4: Commit** `content: SKD TIU package 1 and practice set`.
- **Review gate (Claude):** blind-solve semua soal TIU; figural dicek lewat screenshot halaman Belajar.

### Task 13: Konten TOEFL — Structure & Reading (Paket 1 + Belajar)

**Files:** Create `src/data/content/toefl/structure/{package-1,practice}.json`, `src/data/content/toefl/reading/{package-1,practice}.json`

- [ ] **Step 1:** Structure Paket 1: 15 structure + 25 written expression (sebar 8 subtopik). Practice: ≥5 per subtopik (40).
- [ ] **Step 2:** Reading Paket 1: 5 passage akademik original (300–450 kata, topik sains/sejarah/sosial Amerika ala ITP) × 10 soal (sebar jenis soal). Practice: 1 passage × 10.
- [ ] **Step 3:** `npm test` → PASS. **Step 4: Commit** `content: TOEFL structure and reading package 1 and practice`.
- **Review gate (Claude):** blind-solve semua soal; cek written expression hanya punya satu kesalahan.

### Task 14: Konten TOEFL — Listening (Paket 1 + Belajar)

**Files:** Create `src/data/content/toefl/listening/{package-1,practice}.json`

- [ ] **Step 1:** Paket 1: 30 Part A, 2 percakapan Part B (×4 soal), 3 talks Part C (×4 soal; 150–250 kata, gaya kuliah/pengumuman kampus). Practice: 10 Part A, 1 percakapan B, 1 talk C.
- [ ] **Step 2:** Dengarkan contoh di `npm run dev` (Belajar → Listening) di Chrome: pergantian suara pria/wanita jelas.
- [ ] **Step 3:** `npm test` → PASS. **Step 4: Commit** `content: TOEFL listening package 1 and practice`.
- **Review gate (Claude):** blind-solve dari script saja (tanpa kunci).

### Task 15: Deploy GitHub Pages + README

**Files:** Create `.github/workflows/deploy.yml`, `README.md`

- [ ] **Step 1:** Workflow: on push ke `main` + manual; `actions/checkout@v4`, `actions/setup-node@v4` (node 20, cache npm), `npm ci`, `npm test`, `npm run build`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3` (`dist`), `actions/deploy-pages@v4`; permissions `pages: write`, `id-token: write`.
- [ ] **Step 2:** README: cara jalan lokal, cara menambah soal (rujuk `docs/content-guide.md`), cara menambah video YouTube, cara backup data.
- [ ] **Step 3:** `npm ci && npm test && npm run build && npx vite preview` → buka `/latihan-skd-toefl/`, cek semua route via hash.
- [ ] **Step 4: Commit** `ci: GitHub Pages deploy workflow and README`.
- [ ] **Step 5 (butuh persetujuan pengguna):** `gh repo create latihan-skd-toefl --public --source . --push`, aktifkan Pages source = GitHub Actions (`gh api -X POST repos/{owner}/latihan-skd-toefl/pages -f build_type=workflow`), tunggu workflow hijau, buka URL `https://<owner>.github.io/latihan-skd-toefl/`.

---

## Setelah Tahap 1

Gerbang review pengguna (spec §10b), lalu plan terpisah Tahap 3: Paket 2–3 + sisa soal Belajar sampai target spec §10 (~1.000 soal), memakai pedoman yang telah direvisi.
