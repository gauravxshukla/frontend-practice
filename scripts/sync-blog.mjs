// Refreshes content/blog/posts.json from the frontendcs.com RSS feed (2026 posts only).
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FEED_URL = 'https://frontendcs.com/rss.xml';
export const YEAR = 2026;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (s) =>
  s
    .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1')
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, dec, hex, name) => {
      if (dec) return String.fromCodePoint(Number(dec));
      if (hex) return String.fromCodePoint(parseInt(hex, 16));
      return ENTITIES[name] ?? m;
    })
    .trim();

const field = (block, tag) => {
  const m = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  return m ? decode(m[1]) : '';
};

const isHttps = (url) => {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
};

/** Turns the feed XML into the posts for `year`, newest first, de-duplicated by URL. */
export function parseFeed(xml, year = YEAR) {
  const seen = new Set();
  const posts = [];
  for (const [, block] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const url = field(block, 'link');
    const title = field(block, 'title');
    const date = new Date(field(block, 'pubDate'));
    if (!title || !isHttps(url) || Number.isNaN(date.getTime())) continue;
    if (date.getUTCFullYear() !== year || seen.has(url)) continue;
    seen.add(url);
    posts.push({
      id: createHash('sha1').update(url).digest('hex').slice(0, 10),
      title,
      url,
      company: field(block, 'description').replace(/^Case study by\s+/i, '') || 'Unknown',
      published: date.toISOString().slice(0, 10),
    });
  }
  return posts.sort((a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title));
}

async function main() {
  const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Feed request failed: HTTP ${res.status}`);
  const posts = parseFeed(await res.text());
  if (!posts.length) throw new Error(`No ${YEAR} posts found; keeping the existing file.`);
  const out = resolve(dirname(fileURLToPath(import.meta.url)), '../content/blog/posts.json');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(posts, null, 2)}\n`);
  console.log(`Wrote ${posts.length} posts to content/blog/posts.json`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
