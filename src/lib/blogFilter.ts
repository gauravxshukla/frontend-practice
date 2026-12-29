import type { BlogPost } from './content/blog';

export interface BlogFilter {
  query: string;
  /** Company name, or `all`. */
  company: string;
}

export interface MonthGroup {
  label: string;
  posts: BlogPost[];
}

export function filterPosts(posts: BlogPost[], { query, company }: BlogFilter): BlogPost[] {
  const q = query.trim().toLowerCase();
  return posts.filter(
    (p) =>
      (company === 'all' || p.company === company) &&
      (!q || p.title.toLowerCase().includes(q) || p.company.toLowerCase().includes(q)),
  );
}

/** Case-insensitive match on title, topic or company. */
export function filterByQuery<T extends { title: string; company: string; topic?: string }>(posts: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return posts;
  return posts.filter((p) => [p.title, p.topic ?? '', p.company].some((f) => f.toLowerCase().includes(q)));
}

export function companiesOf(posts: BlogPost[]): string[] {
  return [...new Set(posts.map((p) => p.company))].sort((a, b) => a.localeCompare(b));
}

const monthLabel = (iso: string) =>
  new Date(`${iso.slice(0, 7)}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Groups posts by month, keeping the input order (newest first). */
export function groupByMonth(posts: BlogPost[]): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const post of posts) {
    const label = monthLabel(post.published);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.posts.push(post);
    else groups.push({ label, posts: [post] });
  }
  return groups;
}
