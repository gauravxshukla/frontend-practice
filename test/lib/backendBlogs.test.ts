import { describe, expect, it } from 'vitest';
import { groupByTopic, postsOfSection, resolveSection } from '../../src/lib/backendBlogs';
import type { BackendPost } from '../../src/lib/content/backendBlogs';

const post = (id: string, section: string, topic?: string): BackendPost => ({
  id,
  title: id,
  url: `https://example.dev/${id}`,
  company: '',
  section,
  ...(topic ? { topic } : {}),
});

const sections = [
  { id: 'principle', label: 'Principle', count: 1 },
  { id: 'scalability', label: 'Scalability', count: 3 },
];

describe('postsOfSection', () => {
  it('keeps only the section, in order', () => {
    const posts = [post('a', 'x'), post('b', 'y'), post('c', 'x')];
    expect(postsOfSection(posts, 'x').map((p) => p.id)).toEqual(['a', 'c']);
  });

  it('returns an empty list for an unknown section', () => {
    expect(postsOfSection([post('a', 'x')], 'nope')).toEqual([]);
  });
});

describe('groupByTopic', () => {
  it('groups consecutive posts by topic and keeps order', () => {
    const groups = groupByTopic([post('a', 's', 'T1'), post('b', 's', 'T1'), post('c', 's', 'T2')]);
    expect(groups.map((g) => [g.label, g.posts.map((p) => p.id)])).toEqual([
      ['T1', ['a', 'b']],
      ['T2', ['c']],
    ]);
  });

  it('puts posts without a topic in a group with an empty label', () => {
    const groups = groupByTopic([post('a', 's'), post('b', 's')]);
    expect(groups.map((g) => [g.label, g.posts.length])).toEqual([['', 2]]);
  });

  it('returns no groups for no posts', () => {
    expect(groupByTopic([])).toEqual([]);
  });
});

describe('resolveSection', () => {
  it('returns a known section id', () => {
    expect(resolveSection('scalability', sections)).toBe('scalability');
  });

  it('falls back to the first section for missing or unknown params', () => {
    expect(resolveSection(undefined, sections)).toBe('principle');
    expect(resolveSection('nope', sections)).toBe('principle');
    expect(resolveSection('', sections)).toBe('principle');
  });

  it('returns undefined when there are no sections', () => {
    expect(resolveSection('x', [])).toBeUndefined();
  });
});
