import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Select } from '../../components/Select';
import { blogPosts } from '../../lib/content/blog';
import { companiesOf, filterPosts, groupByMonth } from '../../lib/blogFilter';
import { useReadPosts } from '../../lib/useReadPosts';
import BlogRow from './BlogRow';

const companies = companiesOf(blogPosts);

export default function BlogPage() {
  const [query, setQuery] = useState('');
  const [company, setCompany] = useState('all');
  const { read, markRead } = useReadPosts();
  const filtered = useMemo(() => filterPosts(blogPosts, { query, company }), [query, company]);
  const groups = useMemo(() => groupByMonth(filtered), [filtered]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>Blog 2026</h1>
        <p className="muted">{blogPosts.length} engineering posts, curated by frontendcs.com. Each opens in a new tab.</p>
      </header>
      <div className="toolbar">
        <label className="input-with-icon">
          <Search size={14} aria-hidden />
          <input
            type="search"
            placeholder="Filter by title or company…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter posts"
          />
        </label>
        <Select value={company} onChange={(e) => setCompany(e.target.value)} aria-label="Company">
          <option value="all">All companies</option>
          {companies.map((c) => (
            <option key={c} value={c}>
              {c}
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
          <section key={g.label} className="blog-month" aria-label={g.label}>
            <h2 className="blog-month-title">{g.label}</h2>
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
    </div>
  );
}
