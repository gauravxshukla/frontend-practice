import { useCallback, useMemo } from 'react';
import { usePersistentState } from './usePersistentState';

/** Storage can hold anything; keep only a list of string ids. */
export const parseReadIds = (raw: unknown): string[] =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];

export const BLOG_READ_KEY = 'fp:blog:read';
export const BACKEND_BLOGS_READ_KEY = 'fp:backend-blogs:read';

/** Which posts the user has already opened, kept in localStorage under `key`. */
export function useReadPosts(key = BLOG_READ_KEY) {
  const [stored, setStored] = usePersistentState<unknown>(key, []);
  const ids = useMemo(() => parseReadIds(stored), [stored]);
  const read = useMemo(() => new Set(ids), [ids]);
  const markRead = useCallback(
    (id: string) => setStored((prev: unknown) => (parseReadIds(prev).includes(id) ? prev : [...parseReadIds(prev), id])),
    [setStored],
  );
  return { read, markRead };
}
