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
  const current = now.getUTCFullYear();
  return years.some((y) => y.year === current) ? current : years[0]?.year;
}

/** The year a /blog/<param> URL shows, or undefined when it is not a known 4-digit year. */
export function resolveBlogYear(param: string | undefined, years: YearCount[]): number | undefined {
  if (param === undefined || !/^\d{4}$/.test(param)) return undefined;
  const year = Number(param);
  return years.some((y) => y.year === year) ? year : undefined;
}
