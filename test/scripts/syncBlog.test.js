import { describe, expect, it } from 'vitest';
import { parseFeed } from '../../scripts/sync-blog.mjs';

const item = (title, link, date, company = 'Acme') =>
  `<item><title>${title}</title><link>${link}</link><description>Case study by ${company}</description><pubDate>${date}</pubDate></item>`;

const feed = (...items) => `<rss><channel><title>x</title>${items.join('')}</channel></rss>`;

describe('parseFeed', () => {
  it('keeps only the requested year, newest first', () => {
    const posts = parseFeed(
      feed(
        item('Old', 'https://a.dev/old', 'Mon, 03 Aug 2025 00:00:00 GMT'),
        item('Mid', 'https://a.dev/mid', 'Mon, 03 Aug 2026 00:00:00 GMT'),
        item('New', 'https://a.dev/new', 'Tue, 01 Dec 2026 00:00:00 GMT'),
      ),
      2026,
    );
    expect(posts.map((p) => p.title)).toEqual(['New', 'Mid']);
    expect(posts[0]).toMatchObject({ company: 'Acme', published: '2026-12-01', url: 'https://a.dev/new' });
  });

  it('drops duplicates, non-https links and bad dates', () => {
    const posts = parseFeed(
      feed(
        item('A', 'https://a.dev/x', 'Mon, 03 Aug 2026 00:00:00 GMT'),
        item('A again', 'https://a.dev/x', 'Mon, 03 Aug 2026 00:00:00 GMT'),
        item('Evil', 'javascript:alert(1)', 'Mon, 03 Aug 2026 00:00:00 GMT'),
        item('Http', 'http://a.dev/y', 'Mon, 03 Aug 2026 00:00:00 GMT'),
        item('No date', 'https://a.dev/z', 'not a date'),
      ),
      2026,
    );
    expect(posts.map((p) => p.title)).toEqual(['A']);
  });

  it('decodes entities and gives stable unique ids', () => {
    const [a, b] = parseFeed(
      feed(
        item('Tom &amp; Jerry &#39;26', 'https://a.dev/1', 'Mon, 03 Aug 2026 00:00:00 GMT'),
        item('Two', 'https://a.dev/2', 'Mon, 02 Aug 2026 00:00:00 GMT'),
      ),
      2026,
    );
    expect(a.title).toBe("Tom & Jerry '26");
    expect(a.id).not.toBe(b.id);
    expect(parseFeed(feed(item('Tom', 'https://a.dev/1', 'Mon, 03 Aug 2026 00:00:00 GMT')), 2026)[0].id).toBe(a.id);
  });

  it('returns an empty list for a malformed feed', () => {
    expect(parseFeed('<html>nope</html>', 2026)).toEqual([]);
  });

  it('keeps CDATA literal, and tolerates tag attributes', () => {
    const xml = feed(
      '<item><title type="html"><![CDATA[Fish &amp; Chips]]></title><link>https://a.dev/c</link>' +
        '<description>Case study by Acme</description><pubDate>Mon, 03 Aug 2026 00:00:00 GMT</pubDate></item>',
    );
    expect(parseFeed(xml, 2026)[0].title).toBe('Fish &amp; Chips');
  });

  it('survives out-of-range entities', () => {
    const [post] = parseFeed(feed(item('Bad &#99999999; entity', 'https://a.dev/e', 'Mon, 03 Aug 2026 00:00:00 GMT')), 2026);
    expect(post.title).toBe('Bad &#99999999; entity');
  });

  it('falls back to Unknown when the description is not "Case study by"', () => {
    const xml = feed(
      '<item><title>T</title><link>https://a.dev/u</link><description>Something else entirely</description>' +
        '<pubDate>Mon, 03 Aug 2026 00:00:00 GMT</pubDate></item>',
    );
    expect(parseFeed(xml, 2026)[0].company).toBe('Unknown');
  });

  it('uses the UTC year at the boundary', () => {
    const posts = parseFeed(feed(item('Edge', 'https://a.dev/y', '2026-12-31T23:30:00-05:00')), 2026);
    expect(posts).toEqual([]);
  });
});
