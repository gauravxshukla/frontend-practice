import { describe, expect, it } from 'vitest';
import { defaultYear, postsOfYear, resolveBlogYear, yearsOf } from '../../src/lib/blogYears';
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

  it('uses the UTC year at the New Year boundary', () => {
    const years = yearsOf([post('x', '2026-01-02'), post('y', '2025-12-30')]);
    expect(defaultYear(years, new Date('2025-12-31T23:30:00Z'))).toBe(2025);
    expect(defaultYear(years, new Date('2026-01-01T00:30:00Z'))).toBe(2026);
  });

  it('resolves only known canonical 4-digit years', () => {
    const years = yearsOf(posts);
    expect(resolveBlogYear('2024', years)).toBe(2024);
    for (const bad of [undefined, '', '1999', '2999', '2024.0', '0x7e8', '02024', ' 2024', 'abc']) {
      expect(resolveBlogYear(bad, years)).toBeUndefined();
    }
  });
});
