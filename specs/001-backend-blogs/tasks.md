# Tasks: Backend Blogs

- [x] T001 Sync script, frozen fixture, generated data and their tests
- [x] T002 Data modules, helpers, routes, filter and read-key parameter (after T001)
- [x] T003 BlogRow tweak and the Backend Blogs page (after T002)
- [x] T004 Sidebar, rail icon, App route and palette wiring (after T003)

Shared contract (T001 defines it, later tasks read the generated files): `content/backend-blogs/posts.json` is an array of `{id, title, url, company, section, topic?}`; `content/backend-blogs/summary.json` is `{total, source: {repo, ref}, syncedAt, sections: [{id, label, count}]}`. Section ids are slugs of the README `##` heading. Route builder name: `backendBlogsUrl(section?: string)`. Read key: `fp:backend-blogs:read`.

## T001 Sync script, frozen fixture, generated data and their tests
Agent: claude
Files:
- scripts/sync-backend-blogs.mjs
- test/scripts/fixtures/awesome-scalability.md
- test/scripts/syncBackendBlogs.test.js
- test/content/backendBlogs.test.js
- content/backend-blogs/posts.json
- content/backend-blogs/summary.json
- package.json
- CLAUDE.md
Do: LLD sections 3 (sync script, both JSON files, package.json and CLAUDE.md rows), 4 (parsing rules), 5 (guards), 9 (golden, parser, helper and data-integrity tests). Fetch the README at the pinned ref `c9ca9f248d4dbbde63a8460188f6324f00f34ddd` into the fixture, run the sync to generate the JSON, then assert per-section counts in the golden test. Add the `backend-blogs:sync` script. Keep comments to one line.
Check: `npx vitest run test/scripts/syncBackendBlogs.test.js test/content/backendBlogs.test.js && npx vitest run test/repo`

## T002 Data modules, helpers, routes, filter and read-key parameter
Agent: claude
Files:
- src/lib/content/backendBlogs.ts
- src/lib/content/backendBlogsSummary.ts
- src/lib/backendBlogs.ts
- src/lib/blogFilter.ts
- src/lib/useReadPosts.ts
- src/lib/routes.ts
- src/lib/icons.ts
- test/lib/backendBlogs.test.ts
- test/lib/blogFilter.test.ts
- test/lib/useReadPosts.test.ts
- test/lib/routes.test.ts
Do: LLD sections 3 (all `src/lib` items), 4, 6, 9 (helpers, `filterByQuery`, read-key, routes tests). `useReadPosts(key = 'fp:blog:read')` keeps its default. `blogFilter.filterPosts` stays unchanged; add `filterByQuery`. Add the `backend-blogs` route kind and `backendBlogsUrl`. Add the `backendBlogs` icon (lucide `Server`).
Check: `npx vitest run test/lib/backendBlogs.test.ts test/lib/blogFilter.test.ts test/lib/useReadPosts.test.ts test/lib/routes.test.ts && npm run build`

## T003 BlogRow tweak and the Backend Blogs page
Agent: claude
Files:
- src/features/blog/BlogRow.tsx
- src/features/backendBlogs/BackendBlogsPage.tsx
Do: LLD sections 2 and 3 (page, `BlogRow` prop type and tag-only-when-known), 5. Reuse `Select`, `.toolbar`, `.input-with-icon`, `.blog-month*`, `.question-list`. Category change uses `navigate(..., { replace: true })`, no remount, keeps focus, clears the query. Invalid or missing section redirects to the first category. Sets and restores `document.title`. Footer credit with the source link and synced date. No colour literals.
Check: `npm run build`

## T004 Sidebar, rail icon, App route and palette wiring
Agent: claude
Files:
- src/app/Sidebar.tsx
- src/app/App.tsx
Do: LLD sections 2 (sidebar, rail, palette) and 3 (Sidebar, App). Leaf `TopicLink` "Backend Blogs" with the total badge after "Blog"; rail icon linking to `backendBlogsUrl()`; active via `parseRoute(pathname).kind === 'backend-blogs'`. Lazy route `backend-blogs/:section?`, `backend-blogs/*` redirect, palette action `a:go-backend-blogs` and `jumpToItems`. Do not touch `SidebarPeek.tsx`.
Check: `npm run build && npx vitest run test/lib/routes.test.ts`

## T005 Keep parentheses in post URLs
Agent: claude
Files:
- scripts/sync-backend-blogs.mjs
- test/scripts/syncBackendBlogs.test.js
- test/scripts/fixtures/awesome-scalability.md
- content/backend-blogs/posts.json
- content/backend-blogs/summary.json
Do: Fix `LINK` so a URL with one level of balanced parentheses is kept whole (e.g. `.../dn271399(v=pandp.10)` and `..._(Range-based)`). Add a failing test first, plus fixture lines. Regenerate posts.json and summary.json from the fixture only (no network; the golden test must still equal posts.json). No post URL may end with an unbalanced `(`.
Check: `npx vitest run test/scripts/syncBackendBlogs.test.js test/content/backendBlogs.test.js`

## T006 Scroll to top on category change
Agent: claude
Files:
- src/features/backendBlogs/BackendBlogsPage.tsx
Do: In `changeSection`, reset scroll to the top of the page scroll container (find how BlogPage or the app shell scrolls) so a shorter list is not shown scrolled past its end. Focus must stay on the select.
Check: `npm run build`

- [x] T005 Keep parentheses in post URLs
- [x] T006 [P] Scroll to top on category change
