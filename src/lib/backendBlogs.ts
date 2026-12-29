import type { BackendPost } from './content/backendBlogs';
import type { BackendSection } from './content/backendBlogsSummary';

export interface TopicGroup {
  /** Empty for posts that have no topic. */
  label: string;
  posts: BackendPost[];
}

export const postsOfSection = (posts: BackendPost[], section: string): BackendPost[] =>
  posts.filter((p) => p.section === section);

/** Groups consecutive posts by topic, keeping the input order. */
export function groupByTopic(posts: BackendPost[]): TopicGroup[] {
  const groups: TopicGroup[] = [];
  for (const post of posts) {
    const label = post.topic ?? '';
    const last = groups[groups.length - 1];
    if (last?.label === label) last.posts.push(post);
    else groups.push({ label, posts: [post] });
  }
  return groups;
}

/** The URL's section if it exists, else the first one (undefined when there are none). */
export function resolveSection(param: string | undefined, sections: BackendSection[]): string | undefined {
  return sections.find((s) => s.id === param)?.id ?? sections[0]?.id;
}
