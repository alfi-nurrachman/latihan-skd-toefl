import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import QuestionView from '../../src/components/QuestionView';
import WrittenExpression from '../../src/components/WrittenExpression';
import Figure from '../../src/components/Figure';
import type { Question } from '../../src/types';

const base: Question = {
  id: 'x', exam: 'skd', section: 'twk', subtopic: 'pancasila', difficulty: 1, pool: 'practice',
  stem: 'Sila pertama adalah?',
  options: [{ key: 'A', text: 'Ketuhanan' }, { key: 'B', text: 'Kemanusiaan' }],
  answer: 'A', explanation: 'Karena sila ke-1.',
};

describe('WrittenExpression', () => {
  it('merender {B:teks} sebagai elemen bergaris bawah berlabel B', () => {
    const { container } = render(<WrittenExpression text="She {A:go} to {B:the} school" />);
    const u = container.querySelectorAll('u');
    expect(u).toHaveLength(2);
    expect(u[1].textContent).toContain('the');
    expect(u[1].getAttribute('aria-label')).toBe('B');
    expect(screen.getByText('B')).toBeTruthy();
  });
});

describe('QuestionView', () => {
  it('reveal menampilkan pembahasan dan menandai opsi benar', () => {
    render(<QuestionView question={base} selected="B" onSelect={() => {}} reveal />);
    expect(screen.getByText('Karena sila ke-1.')).toBeTruthy();
    expect(screen.getByTestId('option-A').getAttribute('data-state')).toBe('correct');
    expect(screen.getByTestId('option-B').getAttribute('data-state')).toBe('wrong');
  });
  it('tanpa reveal tidak menampilkan pembahasan', () => {
    render(<QuestionView question={base} selected="B" onSelect={() => {}} reveal={false} />);
    expect(screen.queryByText('Karena sila ke-1.')).toBeNull();
  });
  it('TKP showTkpScores menampilkan bobot tiap opsi', () => {
    const tkp: Question = {
      ...base, section: 'tkp', answer: undefined,
      options: [{ key: 'A', text: 'x', score: 5 }, { key: 'B', text: 'y', score: 2 }],
    };
    render(<QuestionView question={tkp} selected={null} onSelect={() => {}} reveal showTkpScores />);
    expect(screen.getByTestId('option-A').textContent).toContain('5');
    expect(screen.getByTestId('option-B').textContent).toContain('2');
  });
});

describe('Figure', () => {
  it('menolak svg berisi <script', () => {
    const { container } = render(<Figure svg={'<svg><script>alert(1)</script></svg>'} />);
    expect(container.innerHTML).toBe('');
  });
  it('merender svg aman', () => {
    const { container } = render(<Figure svg={'<svg><circle r="1"/></svg>'} />);
    expect(container.querySelector('circle')).toBeTruthy();
  });
});
