// Refreshes content/backend-blogs/*.json from the awesome-scalability README at a pinned ref.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = 'binhnguyennus/awesome-scalability';
export const README_REF = 'c9ca9f248d4dbbde63a8460188f6324f00f34ddd';
export const REF = process.env.BACKEND_BLOGS_REF || README_REF;
if (!/^[\w./-]+$/.test(REF)) throw new Error(`Invalid BACKEND_BLOGS_REF: ${REF}`);

const SKIPPED_SECTIONS = new Set(['content', 'a-piece-of-cake']);
const BULLET = /^([ \t]*)[*-][ \t]+(.*)$/;
const LINK = /\[(.+?)\]\(((?:[^()\s]|\([^()\s]*\))*)\)/;

export const slugify = (label) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Dedupe key only: lowercases the host and drops the fragment, utm_* params and a trailing slash; null when not http(s). */
export function normalizeUrl(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  u.hash = '';
  for (const key of [...u.searchParams.keys()]) if (key.toLowerCase().startsWith('utm_')) u.searchParams.delete(key);
  return `${u.origin}${u.pathname.replace(/\/+$/, '')}${u.search}`;
}

const companyOf = (title) => {
  const i = title.lastIndexOf(' at ');
  if (i < 0) return '';
  const company = title.slice(i + 4).trim();
  return company.length >= 1 && company.length <= 60 && !company.includes(' - ') ? company : '';
};

const indentWidth = (s) => s.replace(/\t/g, '    ').length;

/** Parses the README into posts (README order, de-duplicated by normalized URL), sections and skipped lines. */
export function parseReadme(md) {
  const sections = [];
  const skipped = [];
  let current = null;
  for (const line of md.split(/\r?\n/)) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      const id = slugify(heading[1]);
      current = SKIPPED_SECTIONS.has(id) ? null : { id, label: heading[1], items: [] };
      if (current) sections.push(current);
      continue;
    }
    const bullet = current && line.match(BULLET);
    if (!bullet) continue;
    const link = bullet[2].match(LINK);
    const key = link && normalizeUrl(link[2]);
    if (!key) {
      skipped.push(line.trim());
      // A linkless top-level bullet ends the current topic.
      if (indentWidth(bullet[1]) === 0) current.items.push({ top: true, reset: true });
      continue;
    }
    current.items.push({ top: indentWidth(bullet[1]) === 0, title: link[1].trim(), key, url: link[2] });
  }

  const seen = new Set();
  const posts = [];
  const counts = new Map();
  for (const section of sections) {
    const { items } = section;
    let topic;
    items.forEach((item, i) => {
      if (item.reset) {
        topic = undefined;
        return;
      }
      if (item.top) topic = items[i + 1] && !items[i + 1].top ? item.title : undefined;
      if (seen.has(item.key)) return;
      seen.add(item.key);
      const post = {
        id: createHash('sha1').update(item.key).digest('hex').slice(0, 10),
        title: item.title,
        url: item.url,
        company: companyOf(item.title),
        section: section.id,
      };
      if (topic) post.topic = topic;
      posts.push(post);
      counts.set(section.id, (counts.get(section.id) ?? 0) + 1);
    });
  }
  const kept = sections
    .filter((s) => counts.has(s.id))
    .map((s) => ({ id: s.id, label: s.label, count: counts.get(s.id) }));
  return { posts, sections: kept, skipped };
}

/** Refuses an empty result, a drop of more than 10% or a section that vanished from the existing file. */
export function assertSafeUpdate(next, previous) {
  if (next.posts.length === 0) throw new Error('Parsed zero posts; keeping the existing files.');
  if (!previous) return;
  if (next.posts.length < previous.total * 0.9) {
    throw new Error(`Parsed ${next.posts.length} posts but the file has ${previous.total}; keeping the existing files.`);
  }
  const ids = new Set(next.sections.map((s) => s.id));
  const gone = previous.sections.filter((s) => !ids.has(s.id)).map((s) => s.id);
  if (gone.length) throw new Error(`Sections vanished: ${gone.join(', ')}; keeping the existing files.`);
}

async function main() {
  const res = await fetch(`https://raw.githubusercontent.com/${REPO}/${REF}/README.md`, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`README request failed: HTTP ${res.status}`);
  const parsed = parseReadme(await res.text());
  const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../content/backend-blogs');
  const summaryPath = resolve(dir, 'summary.json');
  assertSafeUpdate(parsed, existsSync(summaryPath) ? JSON.parse(readFileSync(summaryPath, 'utf8')) : null);
  const summary = {
    total: parsed.posts.length,
    source: { repo: REPO, ref: REF },
    syncedAt: new Date().toISOString().slice(0, 10),
    sections: parsed.sections,
  };
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'posts.json'), `${JSON.stringify(parsed.posts, null, 2)}\n`);
  writeFileSync(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);
  for (const s of parsed.sections) console.log(`${s.label}: ${s.count}`);
  console.log(`Wrote ${summary.total} posts; ${parsed.posts.filter((p) => p.url.startsWith('http:')).length} http; ${parsed.skipped.length} skipped lines`);
  for (const line of parsed.skipped) console.log(`  skipped: ${line}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
