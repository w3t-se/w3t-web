// What search engines see: per-page <head> tags, robots.txt and the
// sitemap. The site renders in the browser, so the server fills in the
// head of index.html for each route; everything else stays client-side.

export function pages(webinars, posts = [], guides = []) {
  const blog = Object.fromEntries(posts.map((post) => [`/blog/${post.slug}`, {
    title: `${post.title} | W3T blog`,
    description: post.summary,
    post,
  }]));
  const guide = Object.fromEntries(guides.map((g) => [`/guides/${g.slug}`, {
    title: `${g.title} | W3T`,
    description: g.summary,
    guide: g,
  }]));
  return {
    '/': {
      title: 'W3T | Your Kubernetes, DevOps and operations partner',
      description: 'W3T is your Kubernetes, DevOps and operations partner in Sweden: bare metal Kubernetes, VMware exits and platform engineering.',
    },
    // One page per language, each its own event on its own date.
    ...Object.fromEntries(webinars.map((w) => [w.path, {
      title: `${w.title} | W3T`,
      description: w.summary,
      webinar: w,
    }])),
    '/book': {
      title: 'Book a call | W3T',
      description: 'Book a 30-minute call with W3T about Kubernetes, VMware exits or platform engineering.',
    },
    '/blog': {
      title: 'Blog | W3T',
      description: 'Case studies, products and notes from W3T: Kubernetes, OpenShift, platform engineering and w8s.cloud.',
    },
    '/guides': {
      title: 'Guides | W3T',
      description: 'Vendor-neutral guides from W3T for people who have to buy, specify or run a Kubernetes platform.',
    },
    ...blog,
    ...guide,
  };
}

const escapeHtml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// JSON inside <script> must not contain "</script>".
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

// Where else this company is, for search engines and for LinkedIn itself.
// Kept in step by hand with the footer's link in src/main/site.cljs.
export const SAME_AS = [
  'https://www.linkedin.com/company/80320606',
  'https://github.com/w3t-se',
];

export function organization(siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'W3T',
    legalName: 'W3T AB',
    url: `${siteUrl}/`,
    // The tile, not w3t-white.png: a white wordmark on transparency vanishes
    // wherever this is shown on a light background, which is most places.
    logo: `${siteUrl}/images/w3t-logo.png`,
    email: 'info@w3t.se',
    sameAs: SAME_AS,
  };
}

export function webinarEvent(webinar, siteUrl) {
  const start = new Date(webinar.start);
  const end = new Date(start.getTime() + webinar.durationMinutes * 60_000);
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: webinar.title,
    description: webinar.summary,
    // Keep the source's +01:00 offset: Google shows the time as written.
    startDate: webinar.start,
    endDate: end.toISOString(),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    inLanguage: webinar.lang,
    location: { '@type': 'VirtualLocation', url: `${siteUrl}${webinar.path}` },
    organizer: { '@type': 'Organization', name: 'W3T', url: `${siteUrl}/` },
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer', price: 0, priceCurrency: 'SEK', availability: 'https://schema.org/InStock',
      url: `${siteUrl}${webinar.path}`, validFrom: '2026-10-01T00:00:00+02:00',
    },
  };
}

export function blogPosting(post, siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    url: `${siteUrl}/blog/${post.slug}`,
    author: { '@type': 'Organization', name: 'W3T', url: `${siteUrl}/` },
    publisher: { '@type': 'Organization', name: 'W3T', url: `${siteUrl}/` },
  };
}

export function guideArticle(guide, siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.summary,
    datePublished: guide.date,
    inLanguage: guide.lang,
    url: `${siteUrl}/guides/${guide.slug}`,
    author: { '@type': 'Organization', name: 'W3T', url: `${siteUrl}/` },
    publisher: { '@type': 'Organization', name: 'W3T', url: `${siteUrl}/` },
    isAccessibleForFree: true,
  };
}

// The pages that are not a post, a guide or a webinar. Their og:title and
// og:description are written for search results, where the site name has to
// be repeated and the description carries everything; on a card the logo is
// already there, so the same words are split into a headline and a line
// under it instead of being shown twice.
const FIXED = {
  '/': { kicker: 'Kubernetes · DevOps · Operations',
         title: 'Your Kubernetes, DevOps and operations partner',
         sub: 'Bare metal Kubernetes, VMware exits and platform engineering. In Sweden.' },
  '/book': { kicker: 'Contact', title: 'Book a call',
             sub: 'Thirty minutes on Kubernetes, VMware exits or platform engineering.' },
  '/blog': { kicker: 'Blog', title: 'Case studies, products and notes',
             sub: 'Kubernetes, OpenShift, platform engineering and w8s.cloud.' },
  '/guides': { kicker: 'Guides', title: 'For the people who buy, specify and run Kubernetes',
               sub: 'Vendor-neutral guides from W3T.' },
};

/** The kicker, the headline and the line under it, per kind of page. */
export function cardCopy(p, page) {
  const title = page.title.replace(/^W3T\s*\|\s*/, '').replace(/\s*\|\s*W3T(\s+blog)?$/, '');
  if (page.webinar) {
    const w = page.webinar;
    // The year is worth the room on an event card: these run into next year.
    const when = w.start
      ? new Date(w.start).toLocaleString(w.locale, {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
          hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm',
        })
      : w.ui.tbd;
    return { kicker: w.ui.pill, title, sub: `${when} · ${w.ui.tz}` };
  }
  if (page.guide) return { kicker: page.guide.tag || 'Guide', title, sub: page.guide.subtitle || '' };
  if (page.post) return { kicker: 'Blog', title, sub: page.post.summary || '' };
  return FIXED[p] || { kicker: 'W3T', title, sub: page.description || '' };
}

/**
 * The file name of a path's share card: / -> home, /webinar/en -> webinar-en.
 * scripts/build-share-cards.mjs writes these, walking the same pages() map,
 * so every page has one. pages.test.mjs checks that none is missing.
 */
export function cardName(path) {
  return path === '/' ? 'home' : path.replace(/^\//, '').replace(/\/$/, '').replace(/\//g, '-');
}

/** The page's language for Open Graph. Swedish where the content is
 *  Swedish; the rest of the site is English. */
function ogLocale(page) {
  const lang = page.webinar?.lang || page.guide?.lang || 'en';
  return lang === 'sv' ? 'sv_SE' : 'en_GB';
}

// The head tags for one path. `null` page means a 404: noindex, no canonical.
export function headFor(path, { siteUrl, webinars, posts = [], guides = [] }) {
  const page = pages(webinars, posts, guides)[path];
  if (!page) {
    return { status: 404, head: '<title>Page not found | W3T</title>\n<meta name="robots" content="noindex">' };
  }
  const url = `${siteUrl}${path}`;
  const tags = [
    `<title>${escapeHtml(page.title)}</title>`,
    `<meta name="description" content="${escapeHtml(page.description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="${page.post || page.guide ? 'article' : 'website'}">`,
    `<meta property="og:locale" content="${ogLocale(page)}">`,
    `<meta property="og:site_name" content="W3T">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${escapeHtml(page.title)}">`,
    `<meta property="og:description" content="${escapeHtml(page.description)}">`,
    // Without an image a shared link is a bare line of text in the feed.
    `<meta property="og:image" content="${siteUrl}/share/${cardName(path)}.png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${escapeHtml(page.title)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ];
  if (path === '/') tags.push(jsonLd(organization(siteUrl)));
  if (page.post) tags.push(jsonLd(blogPosting(page.post, siteUrl)));
  if (page.guide) tags.push(jsonLd(guideArticle(page.guide, siteUrl)));
  if (page.webinar) {
    // Each page points at the other language, for crawlers and for people.
    const other = webinars.find((w) => w.path === page.webinar.altPath);
    if (other) {
      tags.push(`<link rel="alternate" hreflang="${other.lang}" href="${siteUrl}${other.path}">`);
      tags.push(`<link rel="alternate" hreflang="${page.webinar.lang}" href="${url}">`);
    }
    if (new Date(page.webinar.start).getTime() > Date.now()) {
      tags.push(jsonLd(webinarEvent(page.webinar, siteUrl)));
    }
  }
  return { status: 200, head: tags.join('\n') };
}

// Replace index.html's own <title> and description with the page's tags.
export function renderPage(indexHtml, head) {
  return indexHtml
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace('</head>', `${head}\n</head>`);
}

export function robotsTxt(siteUrl) {
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}

export function sitemapXml(siteUrl, webinars, posts = [], guides = []) {
  const urls = Object.keys(pages(webinars, posts, guides))
    .map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/**
 * The headers a static asset is served with.
 *
 * Hashed files under /assets are immutable; everything else is revalidated,
 * so a new favicon or image reaches people without a hard refresh.
 *
 * sirv reads content types from mrmime, which has no entry for .ico, so the
 * favicon would otherwise go out with no Content-Type at all. Browsers sniff
 * it, but say what it is rather than rely on that.
 */
export function assetHeaders(pathname) {
  const headers = {
    'Cache-Control': pathname.startsWith('/assets/')
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
  };
  if (pathname.endsWith('.ico')) headers['Content-Type'] = 'image/x-icon';
  return headers;
}
