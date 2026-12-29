import posts from '../../../content/backend-blogs/posts.json';

export interface BackendPost {
  id: string;
  title: string;
  url: string;
  /** Empty when the title names no company. */
  company: string;
  section: string;
  topic?: string;
}

/** Posts from awesome-scalability in README order (refresh with `npm run backend-blogs:sync`); import only from the lazy page. */
export const backendPosts: BackendPost[] = posts;
