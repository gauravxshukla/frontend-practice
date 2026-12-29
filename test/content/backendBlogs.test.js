import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseReadme } from '../../scripts/sync-backend-blogs.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`../../content/backend-blogs/${name}`, import.meta.url), 'utf8'));
const posts = read('posts.json');
const summary = read('summary.json');

describe('backend blogs data', () => {
  it('has unique ids and urls', () => {
    expect(new Set(posts.map((p) => p.id)).size).toBe(posts.length);
    expect(new Set(posts.map((p) => p.url)).size).toBe(posts.length);
  });

  it('keeps only http(s) urls and filled fields', () => {
    for (const p of posts) {
      expect(p.url).toMatch(/^https?:\/\//);
      expect(p.title).not.toBe('');
      expect(typeof p.company).toBe('string');
    }
  });

  it('has non-empty sections whose counts match the posts', () => {
    expect(summary.total).toBe(posts.length);
    expect(summary.sections.length).toBeGreaterThan(0);
    for (const s of summary.sections) {
      expect(s.count).toBeGreaterThan(0);
      expect(posts.filter((p) => p.section === s.id)).toHaveLength(s.count);
    }
    expect(summary.sections.reduce((n, s) => n + s.count, 0)).toBe(posts.length);
  });

  it('records the pinned source', () => {
    expect(summary.source.repo).toBe('binhnguyennus/awesome-scalability');
    expect(summary.syncedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('matches what the parser produces from the frozen fixture (ids stable)', () => {
    const fixture = readFileSync(new URL('../scripts/fixtures/awesome-scalability.md', import.meta.url), 'utf8');
    expect(parseReadme(fixture).posts).toEqual(posts);
  });
});
