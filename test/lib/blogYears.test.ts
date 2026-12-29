import { describe, expect, it } from 'vitest';
import { defaultYear, postsOfYear, yearsOf } from '../../src/lib/blogYears';
import type { BlogPost } from '../../src/lib/content/blog';

const post = (id: string, published: string): BlogPost => ({ id, title: id, url: `https://a.dev/${id}`, company: 'Acme', published });
const posts = [post('a', '2026-03-01'), post('b', '2024-05-02'), post('c', '2024-01-09')];

describe('blogYears', () => {
  it('lists years newest first with counts', () => {
    expect(yearsOf(posts)).toEqual([
      { year: 2026, count: 1 },
      { year: 2024, count: 2 },
    ]);
  });

  it('filters posts by year', () => {
    expect(postsOfYear(posts, 2024).map((p) => p.id)).toEqual(['b', 'c']);
    expect(postsOfYear(posts, 1999)).toEqual([]);
  });

  it('defaults to the current year, else the newest year', () => {
    const years = yearsOf(posts);
    expect(defaultYear(years, new Date('2026-06-01'))).toBe(2026);
    expect(defaultYear(years, new Date('2027-01-01T12:00:00'))).toBe(2026);
    expect(defaultYear([], new Date())).toBeUndefined();
  });
});
