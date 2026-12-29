import type { BlogPost } from './content/blog';

export interface YearCount {
  year: number;
  count: number;
}

export const yearOf = (post: BlogPost): number => Number(post.published.slice(0, 4));

export const postsOfYear = (posts: BlogPost[], year: number): BlogPost[] => posts.filter((p) => yearOf(p) === year);

/** Years that have posts, newest first, with their post counts. */
export function yearsOf(posts: BlogPost[]): YearCount[] {
  const counts = new Map<number, number>();
  for (const p of posts) counts.set(yearOf(p), (counts.get(yearOf(p)) ?? 0) + 1);
  return [...counts].map(([year, count]) => ({ year, count })).sort((a, b) => b.year - a.year);
}

/** The current year if it has posts, else the newest year (undefined when there are none). */
export function defaultYear(years: YearCount[], now: Date = new Date()): number | undefined {
  const current = now.getFullYear();
  return years.some((y) => y.year === current) ? current : years[0]?.year;
}
