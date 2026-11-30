import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from '../../src/state/AppStore';
import { STORAGE_KEY } from '../../src/lib/storage';
import TryoutSelect from '../../src/pages/TryoutSelect';
import TryoutRun from '../../src/pages/TryoutRun';
import Result from '../../src/pages/Result';

vi.mock('../../src/data/index', () => {
  const qs: any[] = [];
  const mk = (section: string, n: number) => {
    for (let i = 1; i <= n; i++) {
      qs.push({
        id: `${section}-${i}`, exam: 'skd', section, subtopic: `${section}-sub`, difficulty: 1,
        pool: 'package', packages: [1], stem: `Soal ${section} ${i}`, explanation: `Bahas ${section} ${i}`,
        answer: section === 'tkp' ? undefined : 'A',
        options: ['A', 'B', 'C', 'D', 'E'].map((k, idx) => ({ key: k, text: `opsi ${k}`, ...(section === 'tkp' ? { score: 5 - idx } : {}) })),
      });
    }
  };
  mk('twk', 30); mk('tiu', 35); mk('tkp', 45);
  const byId = new Map(qs.map((q) => [q.id, q]));
  return {
    allQuestions: () => qs,
    allPassages: () => [],
    getQuestion: (id: string) => byId.get(id),
    getPassage: () => undefined,
    availablePackages: (exam: string) => (exam === 'skd' ? [1] : []),
    packageQuestions: () => qs,
  };
});

let api!: ReturnType<typeof useApp>;
function Probe() {
  api = useApp();
  return null;
}

function mount(initial = '/tryout/skd') {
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

describe('SKD runner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function startPaket1() {
    mount();
    fireEvent.click(screen.getByText('Paket 1'));
  }

  it('memulai Paket 1: soal 1 TWK dan timer menghitung mundur', () => {
    startPaket1();
    expect(screen.getByText('Soal twk 1')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId('timer').textContent).toBe('99:59');
  });

  it('klik nomor 50 pindah ke soal TIU', () => {
    startPaket1();
    fireEvent.click(screen.getByTestId('grid-50'));
    expect(screen.getByText('Soal tiu 20')).toBeTruthy();
  });

  it('jawaban tersimpan dan tandai ragu mewarnai grid; bobot TKP tidak pernah tampil', () => {
    startPaket1();
    fireEvent.click(screen.getByTestId('option-B'));
    expect(api.state.activeSession!.answers['twk-1']).toBe('B');
    expect(screen.getByTestId('grid-1').getAttribute('data-state')).toBe('answered');
    fireEvent.click(screen.getByText('Tandai ragu'));
    expect(screen.getByTestId('grid-1').getAttribute('data-state')).toBe('ragu');
    expect(api.state.activeSession!.flagged).toContain('twk-1');
    fireEvent.click(screen.getByTestId('grid-70'));
    expect(screen.getByText('Soal tkp 5')).toBeTruthy();
    expect(screen.queryByText(/Bobot/)).toBeNull();
    expect(screen.queryByText('Pembahasan')).toBeNull();
    fireEvent.click(screen.getByTestId('option-A'));
    expect(screen.queryByText(/Bobot/)).toBeNull();
  });

  it('Selesai membuka modal, konfirmasi menuju halaman hasil', () => {
    startPaket1();
    fireEvent.click(screen.getByTestId('option-A'));
    fireEvent.click(screen.getByText('Selesai'));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByText('Ya, selesai'));
    expect(api.state.activeSession).toBeNull();
    expect(api.state.attempts).toHaveLength(1);
    expect(screen.getByText(/LULUS|TIDAK LULUS/)).toBeTruthy();
    expect(screen.getByText('5 / 550')).toBeTruthy();
  });

  it('waktu habis 100 menit auto-selesai tanpa modal', () => {
    startPaket1();
    act(() => {
      vi.advanceTimersByTime(6_000_000 + 1000);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.state.attempts).toHaveLength(1);
    expect(screen.getByText(/LULUS|TIDAK LULUS/)).toBeTruthy();
  });

  it('review hasil: filter dan bobot TKP tampil setelah selesai', () => {
    startPaket1();
    fireEvent.click(screen.getByTestId('option-B'));
    fireEvent.click(screen.getByText('Selesai'));
    fireEvent.click(screen.getByText('Ya, selesai'));
    fireEvent.click(screen.getByText('Salah'));
    expect(screen.getByText('Soal twk 1')).toBeTruthy();
    fireEvent.click(screen.getByText('Semua'));
    expect(screen.getAllByText(/Bobot 5/).length).toBeGreaterThan(0);
  });

  it('TryoutSelect menampilkan "Lanjutkan tryout" bila ada sesi aktif', () => {
    startPaket1();
    // kembali ke halaman pilih (sesi aktif tetap ada)
    const state = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(state.activeSession).toBeTruthy();
    mount();
    expect(screen.getAllByText('Lanjutkan tryout').length).toBeGreaterThan(0);
    expect(screen.queryByText('Paket 1')).toBeNull();
  });
});
