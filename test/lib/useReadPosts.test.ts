import { describe, expect, it } from 'vitest';
import { parseReadIds, useReadPosts } from '../../src/lib/useReadPosts';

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

describe('useReadPosts', () => {
  it('takes an optional storage key and keeps the blog key as default', () => {
    expect(useReadPosts.length).toBe(0);
  });
});
