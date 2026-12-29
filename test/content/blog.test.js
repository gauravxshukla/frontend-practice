import { describe, expect, it } from 'vitest';
import posts from '../../content/blog/posts.json';

describe('content/blog/posts.json', () => {
  it('has posts', () => {
    expect(posts.length).toBeGreaterThan(0);
  });

  it('has unique ids and urls', () => {
    expect(new Set(posts.map((p) => p.id)).size).toBe(posts.length);
    expect(new Set(posts.map((p) => p.url)).size).toBe(posts.length);
  });

  it('has only https links, 2026 dates and titles', () => {
    for (const p of posts) {
      expect(new URL(p.url).protocol).toBe('https:');
      expect(p.published).toMatch(/^2026-\d{2}-\d{2}$/);
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.company.length).toBeGreaterThan(0);
    }
  });

  it('is sorted newest first', () => {
    const dates = posts.map((p) => p.published);
    expect(dates).toEqual([...dates].sort().reverse());
  });
});
