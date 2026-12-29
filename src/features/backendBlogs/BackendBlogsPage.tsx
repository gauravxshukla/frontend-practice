import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Search } from 'lucide-react';
import { Select } from '../../components/Select';
import { backendPosts } from '../../lib/content/backendBlogs';
import { backendBlogsSummary, backendSections } from '../../lib/content/backendBlogsSummary';
import { groupByTopic, postsOfSection, resolveSection } from '../../lib/backendBlogs';
import { filterByQuery } from '../../lib/blogFilter';
import { backendBlogsUrl } from '../../lib/routes';
import { BACKEND_BLOGS_READ_KEY, useReadPosts } from '../../lib/useReadPosts';
import BlogRow from '../blog/BlogRow';

/** Routes /backend-blogs/<section>; a missing or unknown section redirects to the first category. */
export default function BackendBlogsPage() {
  const { section: param } = useParams();
  const section = resolveSection(param, backendSections);
  if (section === undefined) return <p className="muted page" role="status">No posts yet.</p>;
  if (section !== param) return <Navigate replace to={backendBlogsUrl(section)} />;
  return <SectionPosts section={section} />;
}

function SectionPosts({ section }: { section: string }) {
  const navigate = useNavigate();
  const label = backendSections.find((s) => s.id === section)?.label ?? section;
  const posts = useMemo(() => postsOfSection(backendPosts, section), [section]);
  const [query, setQuery] = useState('');
  useEffect(() => {
    const previous = document.title;
    document.title = `Backend Blogs - ${label}`;
    return () => {
      document.title = previous;
    };
  }, [label]);
  const { read, markRead } = useReadPosts(BACKEND_BLOGS_READ_KEY);
  const filtered = useMemo(() => filterByQuery(posts, query), [posts, query]);
  const groups = useMemo(() => groupByTopic(filtered), [filtered]);
  const { repo } = backendBlogsSummary.source;

  const changeSection = (next: string) => {
    setQuery('');
    navigate(backendBlogsUrl(next), { replace: true });
    // The window is the scroll container; a shorter list must not stay scrolled past its end.
    window.scrollTo(0, 0);
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>Backend Blogs</h1>
        <p className="muted">
          {posts.length} posts in {label}, from awesome-scalability. Each opens in a new tab.
        </p>
      </header>
      <div className="toolbar">
        <label className="input-with-icon">
          <Search size={14} aria-hidden />
          <input
            type="search"
            placeholder="Filter by title, topic or company…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter posts"
          />
        </label>
        <Select value={section} onChange={(e) => changeSection(e.target.value)} aria-label="Category">
          {backendSections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label} ({s.count})
            </option>
          ))}
        </Select>
      </div>
      <p className="sr-only" role="status">
        {filtered.length ? `${filtered.length} posts` : 'No posts match'}
      </p>
      {groups.length === 0 ? (
        <p className="muted">No posts match.</p>
      ) : (
        groups.map((g) => (
          <section key={g.label} className="blog-month" aria-label={g.label || label}>
            {g.label && <h2 className="blog-month-title">{g.label}</h2>}
            <ul className="question-list">
              {g.posts.map((post) => (
                <li key={post.id}>
                  <BlogRow post={post} read={read.has(post.id)} onOpen={markRead} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <p className="muted">
        Curated by{' '}
        <a href={`https://github.com/${repo}`} target="_blank" rel="noopener noreferrer">
          {repo}
        </a>{' '}
        (MIT), synced {backendBlogsSummary.syncedAt.slice(0, 10)}
      </p>
    </div>
  );
}
