import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from '../../src/state/AppStore';
import StudySubtopic from '../../src/pages/StudySubtopic';

vi.mock('../../src/data', () => ({
  practiceQuestions: () => [
    {
      id: 'tkp1', exam: 'skd', section: 'tkp', subtopic: 'pelayanan-publik', difficulty: 1, pool: 'practice',
      stem: 'Soal TKP', explanation: 'Bahas',
      options: [{ key: 'A', text: 'x', score: 5 }, { key: 'B', text: 'y', score: 2 }],
    },
  ],
  getPassage: () => undefined,
  materiFor: () => undefined,
}));

describe('StudySubtopic TKP', () => {
  it('bobot disembunyikan sebelum Cek dan tampil sesudahnya', () => {
    render(
      <MemoryRouter initialEntries={['/belajar/skd/tkp/pelayanan-publik']}>
        <AppProvider>
          <Routes>
            <Route path="/belajar/:exam/:section/:subtopic" element={<StudySubtopic />} />
          </Routes>
        </AppProvider>
      </MemoryRouter>,
    );
    expect(screen.queryByText('Bobot 5')).toBeNull();
    fireEvent.click(screen.getByTestId('option-B'));
    expect(screen.queryByText('Bobot 5')).toBeNull();
    fireEvent.click(screen.getByText('Cek'));
    expect(screen.getByText('Bobot 5')).toBeTruthy();
    expect(screen.getByText('Bobot 2')).toBeTruthy();
  });
});
