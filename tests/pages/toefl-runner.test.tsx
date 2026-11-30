import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from '../../src/state/AppStore';
import TryoutSelect from '../../src/pages/TryoutSelect';
import TryoutRun from '../../src/pages/TryoutRun';
import Result from '../../src/pages/Result';

const fake = vi.hoisted(() => ({
  spoken: [] as string[],
  hold: false,
  release: null as null | (() => void),
  failNext: false,
  cancel: vi.fn(),
  rates: [] as number[],
  available: true,
}));

vi.mock('../../src/lib/tts', () => ({
  createSpeaker: () => ({
    available: () => fake.available,
    cancel: () => fake.cancel(),
    speak: (u: { text: string }[], o: { rate: number }) => {
      fake.rates.push(o.rate);
      fake.spoken.push(u.map((x) => x.text).join(' '));
      if (fake.failNext) {
        fake.failNext = false;
        return Promise.reject(new Error('TTS error: synthesis-failed'));
      }
      if (fake.hold) return new Promise<void>((res) => { fake.release = res; });
      return Promise.resolve();
    },
  }),
  ttsAvailable: () => Promise.resolve(fake.available),
}));

vi.mock('../../src/data/index', () => {
  const qs: any[] = [];
  const passages: any[] = [];
  const opts = ['A', 'B', 'C', 'D'].map((k) => ({ key: k, text: `opsi ${k}` }));
  const base = { exam: 'toefl', subtopic: 'x', difficulty: 1, pool: 'package', packages: [1], explanation: 'Bahas', answer: 'A', options: opts };
  for (let i = 1; i <= 30; i++) {
    qs.push({ ...base, id: `la-${i}`, section: 'listening', part: 'A', stem: '', audio: { script: [{ speaker: 'man', text: `SCRIPT-A-${i}` }], questionSpoken: `QSPOKEN-A-${i}` } });
  }
  const talk = (pid: string, part: 'B' | 'C') => {
    passages.push({ id: pid, exam: 'toefl', section: 'listening', part, title: pid, pool: 'package', packages: [1], script: [{ speaker: 'woman', text: `SCRIPT-${pid}` }] });
    for (let i = 1; i <= 4; i++) {
      qs.push({ ...base, id: `${pid}-q${i}`, section: 'listening', part, passageId: pid, stem: '', audio: { questionSpoken: `QSPOKEN-${pid}-${i}` } });
    }
  };
  talk('pb1', 'B'); talk('pb2', 'B'); talk('pc1', 'C'); talk('pc2', 'C'); talk('pc3', 'C');
  for (let i = 1; i <= 15; i++) qs.push({ ...base, id: `st-${i}`, section: 'structure', part: 'structure', stem: `Soal structure ${i}` });
  for (let i = 1; i <= 25; i++) qs.push({ ...base, id: `we-${i}`, section: 'structure', part: 'written-expression', stem: `Soal {A:written} ${i} {B:b} {C:c} {D:d}` });
  for (let p = 1; p <= 5; p++) {
    passages.push({ id: `rp${p}`, exam: 'toefl', section: 'reading', title: `Judul bacaan ${p}`, text: `Teks bacaan ${p}`, pool: 'package', packages: [1] });
    for (let i = 1; i <= 10; i++) qs.push({ ...base, id: `rd${p}-${i}`, section: 'reading', passageId: `rp${p}`, stem: `Soal reading ${p}.${i}` });
  }
  const byId = new Map(qs.map((q) => [q.id, q]));
  const pById = new Map(passages.map((p) => [p.id, p]));
  return {
    allQuestions: () => qs,
    allPassages: () => passages,
    getQuestion: (id: string) => byId.get(id),
    getPassage: (id: string) => pById.get(id),
    availablePackages: (exam: string) => (exam === 'toefl' ? [1] : []),
    packageQuestions: () => qs,
  };
});

let api!: ReturnType<typeof useApp>;
function Probe() {
  api = useApp();
  return null;
}

function mount(initial = '/tryout/toefl') {
  return render(
    <MemoryRouter initialEntries={[initial]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>
        <Probe />
        <Routes>
          <Route path="/tryout/jalan" element={<TryoutRun />} />
          <Route path="/tryout/:exam" element={<TryoutSelect />} />
          <Route path="/hasil/:attemptId" element={<Result />} />
        </Routes>
      </AppProvider>
    </MemoryRouter>,
  );
}

const flush = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const mutate = (fn: (s: any) => any) => act(() => { api.update((st) => ({ ...st, activeSession: fn(st.activeSession) })); });
const sess = () => api.state.activeSession!;

async function startPaket1() {
  mount();
  fireEvent.click(screen.getByText('Paket 1'));
  await flush();
}
async function startListening() {
  await startPaket1();
  fireEvent.click(screen.getByText('Mulai Listening'));
  await flush();
}
async function skipListening() {
  await startListening();
  for (let i = 0; i < 50; i++) await flush(12000);
}

describe('TOEFL runner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fake.spoken = [];
    fake.hold = false;
    fake.release = null;
    fake.failNext = false;
    fake.available = true;
    fake.cancel.mockClear();
    fake.rates = [];
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('intro listening: tombol Mulai Listening, tidak ada audio sebelum diklik', async () => {
    await startPaket1();
    expect(screen.getByText('Mulai Listening')).toBeEnabled();
    await flush(5000);
    expect(fake.spoken).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/SCRIPT|QSPOKEN/);
  });

  it('opsi hanya aktif pada answer window; tidak ada transkrip di DOM; stepIndex tersimpan tiap langkah', async () => {
    await startPaket1();
    fake.hold = true;
    fireEvent.click(screen.getByText('Mulai Listening'));
    await flush();
    expect(sess().listening!.stepIndex).toBe(0);
    expect(screen.getByTestId('option-A')).toBeDisabled();
    fake.hold = false;
    await act(async () => { fake.release!(); await vi.advanceTimersByTimeAsync(0); });
    // step 2 = answer window soal 1
    expect(sess().listening!.stepIndex).toBe(2);
    expect(screen.getByTestId('option-A')).toBeEnabled();
    fireEvent.click(screen.getByTestId('option-B'));
    expect(sess().answers['la-1']).toBe('B');
    expect(document.body.textContent).not.toMatch(/SCRIPT|QSPOKEN/);
    await flush(12000);
    // soal 2: speak (3), speak (4), answer (5)
    expect(sess().listening!.stepIndex).toBe(5);
    expect(fake.spoken).toContain('SCRIPT-A-2');
    expect(screen.getByTestId('option-A')).toBeEnabled();
  });

  it('setelah langkah terakhir pindah ke Structure dengan timer 25:00, tanpa tombol kembali', async () => {
    await skipListening();
    expect(sess().currentSection).toBe(1);
    expect(screen.getByTestId('timer').textContent).toBe('25:00');
    expect(screen.getByText(/Soal structure 1/)).toBeTruthy();
    expect(screen.queryByText(/kembali/i)).toBeNull();
    expect(screen.queryByText(/listening/i, { selector: 'button' })).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Soal \d+$/ })).toHaveLength(40);
  });

  it('mount ulang di tengah listening mengunci soal sesuai resumePoint', async () => {
    await startPaket1();
    mutate((s) => ({ ...s, listening: { stepIndex: 4, locked: [] } }));
    cleanup();
    fake.spoken = [];
    mount('/tryout/jalan');
    await flush();
    expect(sess().listening!.locked).toEqual(['la-2']);
    expect(fake.spoken).toHaveLength(0);
    fireEvent.click(screen.getByText('Lanjutkan Listening'));
    await flush();
    // lanjut di grup berikutnya (la-3)
    expect(fake.spoken[0]).toBe('SCRIPT-A-3');
  });

  it('visibilitychange hidden mem-pause runner; Lanjutkan audio memutar ulang langkah aktif', async () => {
    await startListening();
    expect(screen.getByTestId('option-A')).toBeEnabled();
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(fake.cancel).toHaveBeenCalled();
    expect(screen.getByText('Lanjutkan audio')).toBeTruthy();
    expect(screen.getByTestId('option-A')).toBeDisabled();
    await flush(20000);
    expect(sess().listening!.stepIndex).toBe(2);
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    fireEvent.click(screen.getByText('Lanjutkan audio'));
    await flush();
    expect(screen.getByTestId('option-A')).toBeEnabled();
    expect(screen.queryByText('Lanjutkan audio')).toBeNull();
  });

  it('TTS gagal: pause dan tombol Lanjutkan audio memutar ulang langkah yang sama', async () => {
    await startPaket1();
    fake.failNext = true;
    fireEvent.click(screen.getByText('Mulai Listening'));
    await flush();
    expect(screen.getByText('Lanjutkan audio')).toBeTruthy();
    expect(sess().listening!.stepIndex).toBe(0);
    fireEvent.click(screen.getByText('Lanjutkan audio'));
    await flush();
    expect(fake.spoken.filter((t) => t === 'SCRIPT-A-1')).toHaveLength(2);
    expect(sess().listening!.stepIndex).toBe(2);
  });

  it('tanpa suara TTS: pesan dan tombol mulai nonaktif', async () => {
    fake.available = false;
    await startPaket1();
    await flush();
    expect(screen.getByText('Mulai Listening')).toBeDisabled();
    expect(screen.getByRole('alert').textContent).toMatch(/tidak tersedia/i);
  });

  it('Structure habis waktu otomatis ke Reading', async () => {
    await skipListening();
    await flush(1_500_000 + 1000);
    expect(sess().currentSection).toBe(2);
    expect(screen.getByText('Judul bacaan 1')).toBeTruthy();
    expect(screen.getByText('Teks bacaan 1')).toBeTruthy();
    expect(screen.getByTestId('timer').textContent).toMatch(/^54:5|^55:00/);
  });

  it('Selesai Structure lewat modal ke Reading; Reading selesai menampilkan hasil TOEFL dengan review listening', async () => {
    await skipListening();
    fireEvent.click(screen.getByTestId('option-A'));
    fireEvent.click(screen.getByText('Selesai section'));
    fireEvent.click(screen.getByText('Ya, lanjut ke Reading'));
    expect(sess().currentSection).toBe(2);
    fireEvent.click(screen.getByText('Selesai section'));
    fireEvent.click(screen.getByText('Ya, selesai'));
    await flush();
    expect(api.state.attempts).toHaveLength(1);
    expect(screen.getByText('Estimasi, bukan skor resmi')).toBeTruthy();
    expect(screen.getByTestId('toefl-row-listening').textContent).toMatch(/Listening/);
    expect(screen.getByTestId('toefl-row-structure').textContent).toMatch(/1 \/ 40/);
    // review listening: transkrip + tombol putar
    expect(screen.getAllByText(/SCRIPT-A-1/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Putar audio').length).toBeGreaterThan(0);
  });

  it('Batalkan tryout (intro) memakai modal, menghapus sesi, tanpa attempt', async () => {
    await startPaket1();
    fireEvent.click(screen.getByText('Batalkan tryout'));
    expect(sess()).not.toBeNull();
    fireEvent.click(screen.getByText('Ya, batalkan'));
    await flush();
    expect(api.state.activeSession).toBeNull();
    expect(api.state.attempts).toHaveLength(0);
  });

  it('Batalkan tryout tersedia di TryoutSelect saat ada sesi aktif', async () => {
    await startPaket1();
    cleanup();
    mount('/tryout/toefl');
    await flush();
    fireEvent.click(screen.getByText('Batalkan tryout'));
    fireEvent.click(screen.getByText('Ya, batalkan'));
    await flush();
    expect(api.state.activeSession).toBeNull();
    expect(api.state.attempts).toHaveLength(0);
    expect(screen.getByText('Paket 1')).toBeTruthy();
  });

  it('TTS error memanggil speaker.cancel()', async () => {
    await startPaket1();
    fake.failNext = true;
    fireEvent.click(screen.getByText('Mulai Listening'));
    await flush();
    expect(fake.cancel).toHaveBeenCalled();
  });

  it('kecepatan bicara dari Pengaturan dipakai di tryout', async () => {
    await startPaket1();
    act(() => api.update((st) => ({ ...st, settings: { ...st.settings, rate: 0.8 } })));
    fireEvent.click(screen.getByText('Mulai Listening'));
    await flush();
    expect(fake.rates.length).toBeGreaterThan(0);
    expect(fake.rates.every((r) => r === 0.8)).toBe(true);
  });

  it('Structure kadaluarsa saat offline: Reading tidak mendapat timer baru penuh', async () => {
    await skipListening();
    const base = sess();
    const now = Date.now();
    mutate((s) => ({ ...s, sectionStartedAt: now - 1_500_000 - 600_000 }));
    cleanup();
    mount('/tryout/jalan');
    await flush();
    expect(sess().currentSection).toBe(2);
    expect(sess().sectionStartedAt).toBe(now - 600_000);
    expect(screen.getByTestId('timer').textContent).toMatch(/^45:/);
    expect(base.currentSection).toBe(1);
  });

  it('Structure dan Reading kadaluarsa saat offline: sesi selesai, satu attempt', async () => {
    await skipListening();
    const now = Date.now();
    mutate((s) => ({ ...s, sectionStartedAt: now - 1_500_000 - 3_300_000 - 1000 }));
    cleanup();
    mount('/tryout/jalan');
    await flush();
    expect(api.state.activeSession).toBeNull();
    expect(api.state.attempts).toHaveLength(1);
  });
});
