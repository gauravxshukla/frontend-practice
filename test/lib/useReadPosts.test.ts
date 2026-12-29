import { describe, expect, it } from 'vitest';
import { BACKEND_BLOGS_READ_KEY, BLOG_READ_KEY, parseReadIds } from '../../src/lib/useReadPosts';

describe('parseReadIds', () => {
  it('keeps a list of string ids', () => {
    expect(parseReadIds(['a', 'b'])).toEqual(['a', 'b']);
  });

  it('drops non-string entries', () => {
    expect(parseReadIds(['a', 1, null, {}])).toEqual(['a']);
  });

  it('returns an empty list for anything that is not an array', () => {
    for (const bad of [5, '5', {}, null, undefined, true]) expect(parseReadIds(bad)).toEqual([]);
  });
});

describe('read keys', () => {
  it('keeps the blog key and uses a separate one for backend blogs', () => {
    expect(BLOG_READ_KEY).toBe('fp:blog:read');
    expect(BACKEND_BLOGS_READ_KEY).toBe('fp:backend-blogs:read');
  });
});
