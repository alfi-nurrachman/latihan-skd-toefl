import { describe, it, expect } from 'vitest';
import videos from '../../src/data/youtube.json';

describe('youtube.json', () => {
  it('berisi video valid tanpa duplikat', () => {
    expect(videos.length).toBeGreaterThan(0);
    const ids = new Set<string>();
    for (const v of videos) {
      expect(v.id).toMatch(/^[\w-]{11}$/);
      expect(ids.has(v.id)).toBe(false);
      ids.add(v.id);
      expect(v.title.trim()).not.toBe('');
      expect(v.channel.trim()).not.toBe('');
      expect(typeof v.note).toBe('string');
    }
  });
});
