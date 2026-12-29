import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Search } from 'lucide-react';
import { Select } from '../../components/Select';
import { blogPosts, blogYears } from '../../lib/content/blog';
import { defaultYear, postsOfYear, resolveBlogYear } from '../../lib/blogYears';
import { blogUrl } from '../../lib/routes';
import { companiesOf, filterPosts, groupByMonth } from '../../lib/blogFilter';
import { useReadPosts } from '../../lib/useReadPosts';
import BlogRow from './BlogRow';

/** Routes /blog/<year>; /blog and unknown years redirect to the default year. */
export default function BlogPage() {
  const { year: param } = useParams();
  const fallbackYear = defaultYear(blogYears);
  if (fallbackYear === undefined) return <p className="muted page" role="status">No posts yet.</p>;
  const year = resolveBlogYear(param, blogYears);
  if (year === undefined) return <Navigate replace to={blogUrl(fallbackYear)} />;
  return <YearPosts year={year} />;
}

function YearPosts({ year }: { year: number }) {
  const navigate = useNavigate();
  const posts = useMemo(() => postsOfYear(blogPosts, year), [year]);
  const companies = useMemo(() => companiesOf(posts), [posts]);
  const [query, setQuery] = useState('');
  const [pickedCompany, setCompany] = useState('all');
  // A company chosen in another year may not exist in this one.
  const company = companies.includes(pickedCompany) ? pickedCompany : 'all';
  useEffect(() => {
    const previous = document.title;
    document.title = `Blog ${year}`;
    return () => {
      document.title = previous;
    };
  }, [year]);
  const { read, markRead } = useReadPosts();
  const filtered = useMemo(() => filterPosts(posts, { query, company }), [posts, query, company]);
  const groups = useMemo(() => groupByMonth(filtered), [filtered]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>Blog {year}</h1>
        <p className="muted">{posts.length} engineering posts, curated by frontendcs.com. Each opens in a new tab.</p>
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
        <Select value={year} onChange={(e) => navigate(blogUrl(Number(e.target.value)), { replace: true })} aria-label="Year">
          {blogYears.map((y) => (
            <option key={y.year} value={y.year}>
              {y.year} ({y.count})
            </option>
          ))}
        </Select>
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
