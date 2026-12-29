import { describe, expect, it } from 'vitest';
import type { BlogPost } from '../../src/lib/content/blog';
import { companiesOf, filterByQuery, filterPosts, groupByMonth } from '../../src/lib/blogFilter';

const post = (id: string, title: string, company: string, published: string): BlogPost => ({
  id,
  title,
  company,
  published,
  url: `https://example.dev/${id}`,
});

const posts = [
  post('a', 'Styling with StyleX', 'Linear', '2026-08-10'),
  post('b', 'Webpack to Rspack', 'Yelp', '2026-05-20'),
  post('c', 'Rspack at scale', 'Sentry', '2026-05-02'),
];

describe('filterPosts', () => {
  it('matches title or company, ignoring case', () => {
    expect(filterPosts(posts, { query: 'RSPACK', company: 'all' }).map((p) => p.id)).toEqual(['b', 'c']);
    expect(filterPosts(posts, { query: 'linear', company: 'all' }).map((p) => p.id)).toEqual(['a']);
  });

  it('combines the company filter with the query', () => {
    expect(filterPosts(posts, { query: 'rspack', company: 'Yelp' }).map((p) => p.id)).toEqual(['b']);
    expect(filterPosts(posts, { query: 'stylex', company: 'Yelp' })).toEqual([]);
  });

  it('returns everything for a blank query', () => {
    expect(filterPosts(posts, { query: '  ', company: 'all' })).toHaveLength(3);
  });
});

describe('companiesOf', () => {
  it('lists each company once, sorted', () => {
    expect(companiesOf([...posts, post('d', 'x', 'Yelp', '2026-01-01')])).toEqual(['Linear', 'Sentry', 'Yelp']);
  });
});

describe('groupByMonth', () => {
  it('groups consecutive posts by month and keeps order', () => {
    expect(groupByMonth(posts).map((g) => [g.label, g.posts.map((p) => p.id)])).toEqual([
      ['August 2026', ['a']],
      ['May 2026', ['b', 'c']],
    ]);
  });

  it('does not shift a first-of-month post into the previous month', () => {
    expect(groupByMonth([post('e', 'x', 'Y', '2026-06-01')])[0].label).toBe('June 2026');
  });
});

describe('filterByQuery', () => {
  const items = [
    { title: 'Scaling reads', company: 'Acme', topic: 'Caching' },
    { title: 'Queues', company: '', topic: 'Messaging' },
    { title: 'No topic here', company: 'Globex' },
  ];

  it('matches title, topic or company, ignoring case', () => {
    expect(filterByQuery(items, 'SCALING')).toHaveLength(1);
    expect(filterByQuery(items, 'messag')).toEqual([items[1]]);
    expect(filterByQuery(items, 'globex')).toEqual([items[2]]);
  });

  it('returns everything for a blank query', () => {
    expect(filterByQuery(items, '  ')).toHaveLength(3);
  });

  it('matches by title when topic is missing and company is empty', () => {
    const bare = { title: 'Bare title', company: '' };
    expect(filterByQuery([bare], 'bare')).toEqual([bare]);
  });

  it('copes with a missing topic and empty company', () => {
    expect(filterByQuery(items, 'undefined')).toEqual([]);
  });
});
