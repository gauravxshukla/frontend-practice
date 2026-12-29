import posts from '../../../content/blog/posts.json';

export interface BlogPost {
  id: string;
  title: string;
  url: string;
  company: string;
  /** ISO date (YYYY-MM-DD). */
  published: string;
}

/** 2026 posts from frontendcs.com, newest first (refresh with `npm run blog:sync`). */
export const blogPosts: BlogPost[] = posts;
