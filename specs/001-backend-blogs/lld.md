# LLD: Backend Blogs from awesome-scalability

## 1. Summary
- Goal: one "Backend Blogs" link in the left sidebar opening a page of the links from https://github.com/binhnguyennus/awesome-scalability, with a category selector on the page. Links open in a new tab (same pattern as the Blog page).
- Source facts (README, 976 lines, MIT licensed): 10 categories with links, 916 posts after de-duplicating (57 are `http`), nesting up to 3 levels, a few space-indented lines. Per category, top-level bullets are either topics with nested posts (Scalability: 16 topics, 416 posts) or plain posts (Principle, Talk). Most titles read "X at Company"; 41 do not.
- No dates in the README, so no year grouping; posts group by topic.
- In scope: pinned-ref sync script to committed JSON, sidebar link + rail icon, `/backend-blogs/<section>` page with category select and search, palette entry, tests.
- Out of scope: iframes, a backend, scheduled sync, link-rot checking, merging into the dated Blog tab.

## 2. UX / UI
- Sidebar: a plain "Backend Blogs" leaf link with a total-count badge, after "Blog" (same `nav-leaf-row` + `TopicLink` pattern). Rail gets a Server icon linking to `/backend-blogs`. Active state via `parseRoute(pathname).kind === 'backend-blogs'`.
- Page `/backend-blogs/<section>`: header "Backend Blogs", subtitle "N posts in <Category>, from awesome-scalability. Each opens in a new tab."; toolbar with search input and a `Select` "Category" (label + count, README order); posts grouped under topic headings (`.blog-month-title`); rows are `BlogRow` (unread dot, company tag only when known, external icon).
- Footer line: "Curated by binhnguyennus/awesome-scalability (MIT), synced <date>" linking to the repo.
- `/backend-blogs` and unknown or malformed sections redirect (replace) to the first category. Changing category navigates with `replace`, keeps focus on the select (no remount), clears the query.
- States: empty filter shows "No posts match."; `role="status"` count; `document.title` = "Backend Blogs - <Category>". Lazy chunk uses the app's Suspense fallback.
- Mobile: same list, titles wrap; toolbar wraps. No colour literals.

## 3. Components / modules
- [NEW] `scripts/sync-backend-blogs.mjs`:
  - Constants `REPO`, `README_REF` (pinned commit `c9ca9f248d4dbbde63a8460188f6324f00f34ddd`); `BACKEND_BLOGS_REF` env overrides it (for example `master`) to pick up upstream changes.
  - Exports `parseReadme(md)`, `normalizeUrl(url)`, `slugify(label)`, `assertSafeUpdate(next, previous)`.
  - `main()` fetches `https://raw.githubusercontent.com/<REPO>/<ref>/README.md` (30 s timeout), writes both JSON files, prints counts per section, the http count and skipped lines.
- [NEW] `content/backend-blogs/posts.json`: flat array `{id, title, url, company, section, topic?}` in README order. `company` is `''` when unknown.
- [NEW] `content/backend-blogs/summary.json`: `{total, source: {repo, ref}, syncedAt, sections: [{id, label, count}]}`.
- [NEW] `src/lib/content/backendBlogs.ts`: `BackendPost` type, `backendPosts` (imported only by the lazy page).
- [NEW] `src/lib/content/backendBlogsSummary.ts`: typed summary, `backendBlogsTotal`, `backendSections` (small, eager; the sidebar reads only the total).
- [NEW] `src/lib/backendBlogs.ts`: pure `postsOfSection`, `groupByTopic` (keeps order; posts without a topic go in a group with an empty label), `resolveSection(param, sections)`.
- [NEW] `src/features/backendBlogs/BackendBlogsPage.tsx`: lazy page (validates the section, redirects, renders).
- [MODIFIED] `src/lib/routes.ts`: `backendBlogsUrl(section?)` returns `/backend-blogs` or `/backend-blogs/<id>`; `Route` gets `{kind: 'backend-blogs'; section?: string}`; parse accepts `[a-z0-9-]+` sections only.
- [MODIFIED] `src/lib/blogFilter.ts`: new `filterByQuery(posts, query)` (title, topic, company, case-insensitive). `filterPosts` unchanged.
- [MODIFIED] `src/lib/useReadPosts.ts`: `useReadPosts(key = 'fp:blog:read')`; Backend Blogs uses `fp:backend-blogs:read` so the two lists stay independent.
- [MODIFIED] `src/features/blog/BlogRow.tsx`: prop type `Pick<BlogPost, 'id'|'title'|'url'> & {company: string}`; renders the tag only when `company` is non-empty.
- [MODIFIED] `src/lib/icons.ts`: `backendBlogs: Server`.
- [MODIFIED] `src/app/Sidebar.tsx`: leaf link and rail icon.
- [MODIFIED] `src/app/App.tsx`: lazy route `backend-blogs/:section?`, `backend-blogs/*` redirect, palette action "Backend Blogs" (`a:go-backend-blogs`) and `jumpToItems`.
- [MODIFIED] `package.json`, `CLAUDE.md`: `backend-blogs:sync` script and command-table row.
- [UNCHANGED] `layout.css` (reuses `.blog-month*`, `.question-list`, `.toolbar`), `Select`.

## 4. State & data model
| State | Where | Notes |
| --- | --- | --- |
| section | URL param | validated against summary sections |
| query | `useState` in page | cleared on category change |
| read ids | `fp:backend-blogs:read` | independent of `fp:blog:read` |

Parsing rules (README markdown):
- `## <label>` starts a section. Skip `Content`, `A Piece of Cake`, and any section with no links. Section id = `slugify(label)`.
- A bullet starts with `*` or `-`. Indent width counts a tab as 4 spaces; width 0 is top level, anything deeper is nested (one level only matters).
- A top-level link followed by nested bullets is a topic: the topic title is its label and it is itself the first post of that topic. A top-level link with no nested bullets is a post with no topic. Nested links are posts of the nearest topic. Bullets with no link are ignored.
- URL: `http` or `https` only (anything else dropped). `normalizeUrl` lowercases the host, drops the fragment, `utm_*` params and a trailing slash. Id = first 10 hex of sha1 of the normalized URL. Dedupe by normalized URL, keep the first.
- Company: if the title contains " at " and the text after the last " at " is 1 to 60 characters with no " - ", it is the company; otherwise `''`.

## 5. Data flow
```mermaid
sequenceDiagram
  participant D as Dev
  participant S as sync script
  participant R as raw README @ ref
  participant A as App
  D->>S: npm run backend-blogs:sync
  S->>R: GET README (30 s timeout)
  S->>S: parseReadme, dedupe, assertSafeUpdate
  S-->>D: posts.json + summary.json, report (counts, http, skipped)
  A->>A: sidebar reads summary total only
  A->>A: page lazy-loads posts.json, filters by section and query
```
Guards (`assertSafeUpdate`): refuse zero posts; refuse a total drop of more than 10%; refuse if a section id from the existing file has disappeared.

## 6. Utilities
- `parseReadme`, `normalizeUrl`, `slugify`, `assertSafeUpdate` (pure, `scripts/`).
- `postsOfSection`, `groupByTopic`, `resolveSection` (pure, `src/lib/backendBlogs.ts`); `filterByQuery` (pure, `src/lib/blogFilter.ts`).

## 7. File map
```
scripts/sync-backend-blogs.mjs                  N
content/backend-blogs/posts.json                N
content/backend-blogs/summary.json              N
src/lib/content/backendBlogs.ts                 N
src/lib/content/backendBlogsSummary.ts          N
src/lib/backendBlogs.ts                         N
src/features/backendBlogs/BackendBlogsPage.tsx  N
src/lib/routes.ts, icons.ts, blogFilter.ts      M
src/lib/useReadPosts.ts                         M
src/features/blog/BlogRow.tsx                   M
src/app/Sidebar.tsx, App.tsx                    M
package.json, CLAUDE.md                         M
test/scripts/fixtures/awesome-scalability.md    N  frozen README at the pinned ref (MIT)
test/scripts/syncBackendBlogs.test.js           N
test/content/backendBlogs.test.js               N
test/lib/backendBlogs.test.ts                   N
test/lib/routes.test.ts, blogFilter.test.ts, useReadPosts.test.ts   M
```

## 8. Cross-cutting
- Security: `rel="noopener noreferrer"` on every link, only http(s) kept, section param validated by regex and against the summary.
- Performance: about 750 posts in one JSON (measure gzip; expected under 100 KB), own lazy chunk, one category rendered at a time (at most about 250 rows).
- Reproducibility: the pinned ref makes the sync repeatable; the golden test runs on a frozen fixture of the same ref.
- Backward compatibility: Blog tab, `/blog`, `fp:blog:read` untouched; `useReadPosts()` default key unchanged.
- Risks: README links rot and are not verified; upstream renames or reorders only matter when someone bumps the ref, and the guards flag vanished sections. License is MIT, so credit and a link are shown on the page and the fixture keeps the upstream notice.

## 9. Test plan
| Item | Test |
| --- | --- |
| Golden: fixture yields the expected section list and per-section post and topic counts (Scalability 16 topics) | `syncBackendBlogs.test.js` |
| Parser: tab and 2/4-space indents, `*` and `-`, topic with no link, nested depth 3, dedupe by normalized URL, http kept, non-http dropped, " at " company edge cases | `syncBackendBlogs.test.js` |
| `normalizeUrl`, `slugify`, `assertSafeUpdate` (zero, shrink, vanished section) | `syncBackendBlogs.test.js` |
| Data integrity: unique ids and urls, http(s) only, every section non-empty, summary counts match posts, ids stable | `backendBlogs.test.js` |
| `postsOfSection`, `groupByTopic`, `resolveSection` edge cases | `backendBlogs.test.ts` |
| `filterByQuery` | `blogFilter.test.ts` |
| `useReadPosts` custom key (parse helper unchanged) | `useReadPosts.test.ts` |
| Routes `/backend-blogs`, `/backend-blogs/x`, trailing slash, bad section | `routes.test.ts` |
| Browser at 390/768/1280: sidebar link and rail icon, section switch keeps focus, redirect, search, new-tab links, no overflow or console errors | browser-verify |

## 10. Risks and order
1. Sync script, fixture, data, sync tests.
2. Content modules, helpers, routes, read-key parameter, filter, tests.
3. Page, `BlogRow` tweak, sidebar, App wiring, icon, docs, browser-verify.
Rollback: revert the merge; data is plain JSON.

## Decisions
- D-001 Sidebar is one "Backend Blogs" link with a category selector on the page, not an accordion. Reason: keeps the sidebar and phone drawer short, less code. Rejected: accordion with 11 children.
- D-002 Keep the 59 `http` links. Reason: they open in a new tab like any link and dropping them loses about 7% of posts. Rejected: https only.
- D-003 Separate page, not merged into the dated Blog tab. Reason: no dates in the source.
- D-004 Include the Talk and Principle categories as they are in the README.
- D-005 Category switcher is a `Select` (like the Blog year select), not tab buttons. Reason: 11 tabs overflow on a phone. Lead decision.
- D-006 Separate read-state key `fp:backend-blogs:read`. Reason: independent lists, no cross-pruning. Rejected: sharing `fp:blog:read`.
- D-007 Pinned README ref with `BACKEND_BLOGS_REF` override, normalized-URL ids, vanished-section guard. Reason: reproducible sync and stable ids and bookmarks.
- D-008 Hand-rolled parser plus golden test on a frozen fixture, no markdown dependency. Reason: the README format is simple and a dependency is not worth it.
- D-009 No link-rot checker now; the summary stores `syncedAt` and the page shows it.
- D-010 One JSON file with new `filterByQuery`; `filterPosts` stays strict for the Blog page.

## Open
None.
