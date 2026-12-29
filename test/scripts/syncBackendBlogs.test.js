import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { assertSafeUpdate, normalizeUrl, parseReadme, slugify } from '../../scripts/sync-backend-blogs.mjs';

const fixture = readFileSync(new URL('./fixtures/awesome-scalability.md', import.meta.url), 'utf8');

const md = (...lines) => lines.join('\n');
const parse = (...lines) => parseReadme(md('## Sec', ...lines));

describe('parentheses in URLs', () => {
  it('keeps one level of balanced parentheses', () => {
    const { posts } = parse(
      '* [Data Access](https://docs.example.com/dn271399(v=pandp.10))',
      '* [Shard](https://wiki.example.com/Shard_(Range-based))',
      '* [Plain](https://example.com/plain) trailing (text)',
    );
    expect(posts.map((p) => p.url)).toEqual([
      'https://docs.example.com/dn271399(v=pandp.10)',
      'https://wiki.example.com/Shard_(Range-based)',
      'https://example.com/plain',
    ]);
  });

  it('keeps the fixture URLs whole and none ends in an unbalanced paren', () => {
    const { posts } = parseReadme(fixture);
    expect(posts.some((p) => p.url.endsWith('dn271399(v=pandp.10)'))).toBe(true);
    expect(posts.some((p) => p.url.endsWith('_(Range-based)'))).toBe(true);
    for (const p of posts) {
      expect(p.url.split('(').length).toBe(p.url.split(')').length);
    }
  });
});

describe('stored URL', () => {
  it('keeps the README link as written but dedupes on the normalized form', () => {
    const { posts } = parse('* [A](https://x.com/doc/#sec)', '* [B](https://X.com/doc?utm_source=a)');
    expect(posts.map((p) => p.url)).toEqual(['https://x.com/doc/#sec']);
  });
});

describe('golden README', () => {
  const { posts, sections, skipped } = parseReadme(fixture);

  it('yields the expected sections in README order', () => {
    expect(sections.map((s) => [s.id, s.count])).toEqual([
      ['principle', 58],
      ['scalability', 416],
      ['availability', 70],
      ['stability', 19],
      ['performance', 78],
      ['intelligence', 137],
      ['architecture', 47],
      ['interview', 20],
      ['organization', 39],
      ['talk', 32],
    ]);
    expect(posts).toHaveLength(916);
  });

  it('finds 16 topics in Scalability and none in Talk', () => {
    const topics = (id) => new Set(posts.filter((p) => p.section === id && p.topic).map((p) => p.topic));
    expect(topics('scalability').size).toBe(16);
    expect(topics('talk').size).toBe(0);
  });

  it('keeps http links and skips nothing in this README', () => {
    expect(posts.filter((p) => p.url.startsWith('http:'))).toHaveLength(57);
    expect(skipped).toEqual([]);
  });
});

describe('parseReadme', () => {
  it('skips Content and A Piece of Cake and empty sections', () => {
    const r = parseReadme(md('## Content', '* [A](https://a.com/x)', '## Empty', 'text', '## Real', '* [B](https://b.com/x)', '## A Piece of Cake', '* [C](https://c.com/x)'));
    expect(r.sections.map((s) => s.id)).toEqual(['real']);
  });

  it('handles tabs, 2/4-space indents and both bullet markers', () => {
    const r = parse('* [T](https://t.com/a)', '\t- [P1](https://t.com/1)', '  * [P2](https://t.com/2)', '    - [P3](https://t.com/3)');
    expect(r.posts.map((p) => p.topic)).toEqual(['T', 'T', 'T', 'T']);
  });

  it('makes a lone top-level link a post with no topic', () => {
    const r = parse('* [Solo](https://s.com/a)', '* [T](https://t.com/a)', '    * [P](https://t.com/b)', '* [Solo2](https://s.com/b)');
    expect(r.posts.map((p) => p.topic)).toEqual([undefined, 'T', 'T', undefined]);
  });

  it('ignores a top-level bullet without a link and its children stay in no topic', () => {
    const r = parse('* Heading only', '    * [P](https://t.com/b)');
    expect(r.posts).toHaveLength(1);
    expect(r.posts[0].topic).toBeUndefined();
  });

  it('does not leak the previous topic into children of a linkless top-level bullet', () => {
    const r = parse('* [T](https://t.com/a)', '    * [P1](https://t.com/b)', '* Heading only', '    * [P2](https://t.com/c)');
    expect(r.posts.map((p) => [p.title, p.topic])).toEqual([['T', 'T'], ['P1', 'T'], ['P2', undefined]]);
  });

  it('treats depth 3 as a post of the nearest topic', () => {
    const r = parse('* [T](https://t.com/a)', '  * [Mid](https://t.com/b)', '    * [Deep](https://t.com/c)');
    expect(r.posts.map((p) => [p.title, p.topic])).toEqual([['T', 'T'], ['Mid', 'T'], ['Deep', 'T']]);
  });

  it('dedupes by normalized URL keeping the first', () => {
    const r = parse('* [A](https://Ex.com/p/?utm_source=x#frag)', '* [B](https://ex.com/p)');
    expect(r.posts.map((p) => p.title)).toEqual(['A']);
    expect(r.sections[0].count).toBe(1);
  });

  it('keeps http, drops non-http and reports it as skipped', () => {
    const r = parse('* [H](http://h.com/a)', '* [M](mailto:a@b.com)', '* [R](#anchor)');
    expect(r.posts.map((p) => p.url)).toEqual(['http://h.com/a']);
    expect(r.skipped).toHaveLength(2);
  });

  it('derives the company from the last " at "', () => {
    const company = (t) => parse(`* [${t}](https://c.com/x)`).posts[0].company;
    expect(company('Scaling at Uber')).toBe('Uber');
    expect(company('Looking at Data at Lyft')).toBe('Lyft');
    expect(company('No company here')).toBe('');
    expect(company('Thing at A - B')).toBe('');
    expect(company(`Thing at ${'x'.repeat(61)}`)).toBe('');
    expect(company('Thing at ')).toBe('');
  });

  it('gives stable 10-hex ids', () => {
    const [p] = parse('* [A](https://a.com/x)').posts;
    expect(p.id).toMatch(/^[0-9a-f]{10}$/);
    expect(parse('* [Z](https://a.com/x/)').posts[0].id).toBe(p.id);
  });
});

describe('normalizeUrl', () => {
  it('lowercases host, drops fragment, utm params and trailing slash', () => {
    expect(normalizeUrl('https://EX.com/a/?utm_medium=m&q=1#x')).toBe('https://ex.com/a?q=1');
    expect(normalizeUrl('https://ex.com/')).toBe('https://ex.com');
  });
  it('rejects non-http and malformed urls', () => {
    expect(normalizeUrl('ftp://a.com')).toBeNull();
    expect(normalizeUrl('nonsense')).toBeNull();
  });
});

describe('slugify', () => {
  it('makes url-safe slugs', () => {
    expect(slugify('A Piece of Cake')).toBe('a-piece-of-cake');
    expect(slugify('  Foo & Bar! ')).toBe('foo-bar');
  });
});

describe('assertSafeUpdate', () => {
  const previous = { total: 100, sections: [{ id: 'a' }, { id: 'b' }] };
  const next = (n, ids) => ({ posts: new Array(n).fill(0), sections: ids.map((id) => ({ id })) });

  it('accepts same or growing data and a first run', () => {
    expect(() => assertSafeUpdate(next(100, ['a', 'b']), previous)).not.toThrow();
    expect(() => assertSafeUpdate(next(5, ['a']), null)).not.toThrow();
  });
  it('refuses zero posts', () => {
    expect(() => assertSafeUpdate(next(0, []), null)).toThrow(/zero/);
  });
  it('refuses a drop of more than 10%', () => {
    expect(() => assertSafeUpdate(next(89, ['a', 'b']), previous)).toThrow(/89/);
    expect(() => assertSafeUpdate(next(90, ['a', 'b']), previous)).not.toThrow();
  });
  it('refuses a vanished section', () => {
    expect(() => assertSafeUpdate(next(100, ['a']), previous)).toThrow(/b/);
  });
});
