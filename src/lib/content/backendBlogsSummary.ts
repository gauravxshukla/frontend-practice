import summary from '../../../content/backend-blogs/summary.json';

export interface BackendSection {
  id: string;
  label: string;
  count: number;
}

export interface BackendBlogsSummary {
  total: number;
  source: { repo: string; ref: string };
  syncedAt: string;
  sections: BackendSection[];
}

/** Kept apart from the posts so the sidebar doesn't load them. */
export const backendBlogsSummary: BackendBlogsSummary = summary;
export const backendBlogsTotal: number = summary.total;
export const backendSections: BackendSection[] = summary.sections;
