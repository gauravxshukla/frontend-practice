// Refreshes content/blog/posts.json from the frontendcs.com RSS feed (all years from 2010).
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FEED_URL = 'https://frontendcs.com/rss.xml';
export const FROM = Number(process.env.BLOG_FROM) || 2010;
export const TO = Number(process.env.BLOG_TO) || new Date().getUTCFullYear();

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const codePoint = (n, fallback) => (Number.isInteger(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : fallback);

const decodeEntities = (s) =>
  s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, dec, hex, name) => {
    if (dec) return codePoint(Number(dec), m);
    if (hex) return codePoint(parseInt(hex, 16), m);
    return ENTITIES[name] ?? m;
  });

// A CDATA body is literal text, so only plain text gets its entities decoded.
const decode = (s) => {
  const cdata = s.trim().match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  return (cdata ? cdata[1] : decodeEntities(s)).trim();
};

const field = (block, tag) => {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
  return m ? decode(m[1]) : '';
};

const isHttps = (url) => {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
};

const companyOf = (description) => {
  const m = description.match(/^Case study by\s+(.{1,60})$/i);
  return m ? m[1] : 'Unknown';
};

/** Turns the feed XML into the posts dated within `from`..`to` (years), newest first, de-duplicated by URL. */
export function parseFeed(xml, { from = FROM, to = TO } = {}) {
  const seen = new Set();
  const posts = [];
  for (const [, block] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const url = field(block, 'link');
    const title = field(block, 'title');
    const date = new Date(field(block, 'pubDate'));
    if (!title || !isHttps(url) || Number.isNaN(date.getTime())) continue;
    const year = date.getUTCFullYear();
    if (year < from || year > to || seen.has(url)) continue;
    seen.add(url);
    posts.push({
      id: createHash('sha1').update(url).digest('hex').slice(0, 10),
      title,
      url,
      company: companyOf(field(block, 'description')),
      published: date.toISOString().slice(0, 10),
    });
  }
  return posts.sort((a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title));
}

async function main() {
  const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Feed request failed: HTTP ${res.status}`);
  const posts = parseFeed(await res.text());
  if (!posts.length) throw new Error(`No posts found for ${FROM}-${TO}; keeping the existing file.`);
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
