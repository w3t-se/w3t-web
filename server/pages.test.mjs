import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { assetHeaders, cardCopy, cardName, headFor, pages, renderPage, robotsTxt, sitemapXml, webinarEvent } from './pages.mjs';

const webinars = JSON.parse(fs.readFileSync(new URL('../webinar.json', import.meta.url), 'utf8'));
const webinar = webinars[0];
const withWebinar = (w) => webinars.map((x) => (x.path === w.path ? w : x));
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const posts = JSON.parse(fs.readFileSync(new URL('../resources/public/blogs/index.json', import.meta.url), 'utf8'));
const site = { siteUrl: 'https://w3t.se', webinars, posts };

test('each page gets one title, one description and a canonical link', () => {
  for (const p of ['/', '/webinar', '/webinar/en', '/book']) {
    const { status, head } = headFor(p, site);
    const html = renderPage(index, head);
    assert.equal(status, 200);
    assert.equal(html.match(/<title>/g).length, 1, p);
    assert.equal(html.match(/<meta name="description"/g).length, 1, p);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://w3t.se${p}">`));
  }
  assert.match(headFor('/webinar', site).head, /<title>Kubernetes i svensk molntjänst eller på egna servrar \| W3T<\/title>/);
  assert.match(headFor('/webinar/en', site).head, /<title>Kubernetes in a European cloud or on your own servers \| W3T<\/title>/);
});

test('an unknown path is a noindex 404 without a canonical', () => {
  const { status, head } = headFor('/blog/old-post', site);
  assert.equal(status, 404);
  assert.match(head, /noindex/);
  assert.doesNotMatch(head, /canonical/);
});

test('the webinar page carries Event data until the webinar has started', () => {
  assert.match(headFor('/webinar', site).head, /"@type":"Event"/);
  assert.match(headFor('/webinar/en', site).head, /"@type":"Event"/);
  const past = { ...site, webinars: withWebinar({ ...webinar, start: '2020-01-01T10:00:00+01:00' }) };
  assert.doesNotMatch(headFor('/webinar', past).head, /"@type":"Event"/);
  const e = webinarEvent(webinar, 'https://w3t.se');
  assert.equal(e.startDate, '2027-01-21T16:30:00+01:00');
  assert.equal(e.endDate, '2027-01-21T16:15:00.000Z');
  assert.equal(e.location.url, 'https://w3t.se/webinar');
});

test('structured data cannot close its script tag', () => {
  const evil = { ...site, webinars: withWebinar({ ...webinar, title: '</script><b>x' }) };
  assert.doesNotMatch(headFor('/webinar', evil).head, /<\/script><b>/);
});

test('robots.txt points at the sitemap, which lists every page', () => {
  assert.match(robotsTxt('https://w3t.se'), /^Sitemap: https:\/\/w3t\.se\/sitemap\.xml$/m);
  const xml = sitemapXml('https://w3t.se', webinars);
  for (const p of ['/', '/webinar', '/webinar/en', '/book']) assert.ok(xml.includes(`<loc>https://w3t.se${p}</loc>`), p);
});

test('the blog and every post are pages; each post has a Markdown file and BlogPosting data', () => {
  assert.equal(headFor('/blog', site).status, 200);
  assert.ok(posts.length > 0);
  for (const post of posts) {
    assert.ok(fs.existsSync(new URL(`../resources/public/blogs/${post.slug}.md`, import.meta.url)), post.slug);
    const { status, head } = headFor(`/blog/${post.slug}`, site);
    assert.equal(status, 200, post.slug);
    assert.match(head, /<meta property="og:type" content="article">/);
    assert.match(head, /"@type":"BlogPosting"/);
  }
  const xml = sitemapXml('https://w3t.se', webinars, posts);
  assert.ok(xml.includes('<loc>https://w3t.se/blog/w8s-cloud</loc>'));
});

test('each webinar page points at the other language', () => {
  const sv = headFor('/webinar', site).head;
  const en = headFor('/webinar/en', site).head;
  assert.match(sv, /<link rel="alternate" hreflang="en" href="https:\/\/w3t\.se\/webinar\/en">/);
  assert.match(en, /<link rel="alternate" hreflang="sv" href="https:\/\/w3t\.se\/webinar">/);
  assert.match(sv, /<meta property="og:locale" content="sv_SE">/);
  assert.match(en, /<meta property="og:locale" content="en_GB">/);
  // Each page is canonical for itself, so the two do not compete.
  assert.match(sv, /<link rel="canonical" href="https:\/\/w3t\.se\/webinar">/);
  assert.match(en, /<link rel="canonical" href="https:\/\/w3t\.se\/webinar\/en">/);
});

test('each Event carries its own language, date and page', () => {
  const [sv, en] = webinars.map((w) => webinarEvent(w, 'https://w3t.se'));
  assert.equal(sv.inLanguage, 'sv');
  assert.equal(en.inLanguage, 'en');
  assert.equal(sv.location.url, 'https://w3t.se/webinar');
  assert.equal(en.location.url, 'https://w3t.se/webinar/en');
  assert.notEqual(sv.startDate, en.startDate);
});

test('hashed assets are immutable and everything else revalidates', () => {
  assert.equal(
    assetHeaders('/assets/index-abc123.js')['Cache-Control'],
    'public, max-age=31536000, immutable',
  );
  assert.equal(assetHeaders('/favicon.ico')['Cache-Control'], 'no-cache');
  assert.equal(assetHeaders('/images/w3t.png')['Cache-Control'], 'no-cache');
});

test('the favicon is served as an icon, which mrmime does not know', () => {
  // sirv takes content types from mrmime, which has no .ico entry, so
  // without this the favicon goes out with no Content-Type at all.
  assert.equal(assetHeaders('/favicon.ico')['Content-Type'], 'image/x-icon');
  assert.equal(assetHeaders('/images/w3t.png')['Content-Type'], undefined);
});

test('each card says what its page says now, not what it said when drawn', () => {
  // The card is a picture: nothing at build time notices when the title it
  // was drawn from changes, so the copy each was rendered from is recorded.
  const posts = JSON.parse(fs.readFileSync(new URL('../resources/public/blogs/index.json', import.meta.url), 'utf8'));
  const guides = JSON.parse(fs.readFileSync(new URL('../resources/public/guides/index.json', import.meta.url), 'utf8'));
  const drawn = JSON.parse(fs.readFileSync(new URL('../resources/public/share/manifest.json', import.meta.url), 'utf8'));
  const stale = Object.entries(pages(webinars, posts, guides))
    .filter(([p, def]) => JSON.stringify(drawn[p]) !== JSON.stringify(cardCopy(p, def)))
    .map(([p]) => p);
  assert.deepEqual(stale, [], `share card copy is out of date for: ${stale.join(', ')} — run: npm run cards`);
});

test('every page carries a share card, so a shared link is never bare text', () => {
  const posts = JSON.parse(fs.readFileSync(new URL('../resources/public/blogs/index.json', import.meta.url), 'utf8'));
  const guides = JSON.parse(fs.readFileSync(new URL('../resources/public/guides/index.json', import.meta.url), 'utf8'));
  const missing = Object.keys(pages(webinars, posts, guides)).filter(
    (p) => !fs.existsSync(new URL(`../resources/public/share/${cardName(p)}.png`, import.meta.url)),
  );
  assert.deepEqual(missing, [], `no share card for: ${missing.join(', ')} — run: npm run cards`);
});

test('a path becomes its card name', () => {
  assert.equal(cardName('/'), 'home');
  assert.equal(cardName('/webinar'), 'webinar');
  assert.equal(cardName('/webinar/en'), 'webinar-en');
  assert.equal(cardName('/blog/w8s-cloud'), 'blog-w8s-cloud');
});

test('the head points at that card, large enough for a feed card', () => {
  const { head } = headFor('/webinar/en', { siteUrl: 'https://w3t.se', webinars });
  assert.match(head, /<meta property="og:image" content="https:\/\/w3t\.se\/share\/webinar-en\.png">/);
  assert.match(head, /<meta property="og:image:width" content="1200">/);
  assert.match(head, /<meta name="twitter:card" content="summary_large_image">/);
});

test('the home page tells search engines where else W3T is', () => {
  const { head } = headFor('/', { siteUrl: 'https://w3t.se', webinars });
  const ld = JSON.parse(head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld['@type'], 'Organization');
  assert.ok(ld.sameAs.some((u) => u.includes('linkedin.com/company/')), 'a LinkedIn page');
  assert.ok(ld.sameAs.some((u) => u.includes('github.com/')), 'a GitHub org');
  // A white-on-transparent wordmark disappears on the light backgrounds this
  // logo is shown against, so it must be the tile.
  assert.match(ld.logo, /w3t-logo\.png$/);
});
