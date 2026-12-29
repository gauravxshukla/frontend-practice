import { yearsOf } from '../blogYears';
import posts from '../../../content/blog/posts.json';

export interface BlogPost {
  id: string;
  title: string;
  url: string;
  company: string;
  /** ISO date (YYYY-MM-DD). */
  published: string;
}

/** All posts from frontendcs.com (2010 onwards), newest first (refresh with `npm run blog:sync`). */
export const blogPosts: BlogPost[] = posts;

/** Years that have posts, newest first. */
export const blogYears = yearsOf(blogPosts);
