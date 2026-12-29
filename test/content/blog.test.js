import { describe, expect, it } from 'vitest';
import posts from '../../content/blog/posts.json';
import summary from '../../content/blog/summary.json';

describe('content/blog/posts.json', () => {
  it('has posts', () => {
    expect(posts.length).toBeGreaterThan(0);
  });

  it('keeps the summary total in step with the posts', () => {
    expect(summary.total).toBe(posts.length);
  });

  it('has unique ids and urls', () => {
    expect(new Set(posts.map((p) => p.id)).size).toBe(posts.length);
    expect(new Set(posts.map((p) => p.url)).size).toBe(posts.length);
  });

  it('has only https links, 2010 to current-year dates and titles', () => {
    for (const p of posts) {
      expect(new URL(p.url).protocol).toBe('https:');
      expect(p.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const year = Number(p.published.slice(0, 4));
      expect(year).toBeGreaterThanOrEqual(2010);
      expect(year).toBeLessThanOrEqual(new Date().getUTCFullYear());
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.company.length).toBeGreaterThan(0);
    }
  });

  it('is sorted newest first', () => {
    const dates = posts.map((p) => p.published);
    expect(dates).toEqual([...dates].sort().reverse());
  });
});
