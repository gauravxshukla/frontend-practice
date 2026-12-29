import { useCallback, useMemo } from 'react';
import { usePersistentState } from './usePersistentState';

/** Which blog posts the user has already opened, kept in localStorage. */
export function useReadPosts() {
  const [ids, setIds] = usePersistentState<string[]>('fp:blog:read', []);
  const read = useMemo(() => new Set(ids), [ids]);
  const markRead = useCallback((id: string) => setIds((prev) => (prev.includes(id) ? prev : [...prev, id])), [setIds]);
  return { read, markRead };
}
