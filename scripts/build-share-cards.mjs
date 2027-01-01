// Renders one 1200x630 share card per page into resources/public/share.
//
//   npm run cards            every page
//   npm run cards -- webinar only paths containing "webinar"
//
// The cards are generated from pages() in server/pages.mjs, the same map
// that builds each page's head tags, so a card and its page cannot drift
// apart. Playwright drives headless Chromium and is a devDependency: the
// site's build does not need it, which is why the cards are committed.
//
// These are what LinkedIn, Slack and the rest show when someone posts a
// link. Without og:image they show a bare line of text instead.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages, cardName } from '../server/pages.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const OUT = path.join(ROOT, 'resources/public/share');
const W = 1200;
const H = 630;

const CHROMIUM = [
  process.env.CHROMIUM_PATH,
  '/opt/pw-browsers/chromium',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
].filter(Boolean);

const read = async (p) => JSON.parse(await fs.readFile(path.join(ROOT, p), 'utf8'));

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
function copy(p, page) {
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

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function html({ kicker, title, sub }, logo, lang) {
  // Long titles step down a size rather than overflow the card.
  const size = title.length > 78 ? 52 : title.length > 52 ? 62 : 74;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700&display=swap">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:${W}px;height:${H}px;background:#000;color:#fff;
       font-family:"Plus Jakarta Sans",system-ui,sans-serif;overflow:hidden}
  .card{position:relative;width:100%;height:100%;padding:68px 72px;
        display:flex;flex-direction:column;justify-content:space-between}
  .rule{position:absolute;inset:0 0 auto 0;height:8px;background:#f9a31a}
  .top{display:flex;align-items:center;justify-content:space-between}
  .logo{height:62px}
  .kicker{font-size:21px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#f9a31a}
  h1{font-size:${size}px;line-height:1.1;letter-spacing:-.035em;font-weight:700;
     text-wrap:balance;max-width:19ch}
  .sub{margin-top:22px;font-size:26px;line-height:1.45;color:#a3a3ad;font-weight:500;
       max-width:46ch;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .foot{font-size:23px;font-weight:600;color:#6b6b75}
</style></head><body><div class="card">
  <div class="rule"></div>
  <div class="top"><img class="logo" src="${logo}" alt=""><span class="kicker">${esc(kicker)}</span></div>
  <div><h1>${esc(title)}</h1><p class="sub">${esc(sub)}</p></div>
  <div class="foot">w3t.se</div>
</div></body></html>`;
}

const executablePath = CHROMIUM.find((p) => existsSync(p));
if (!executablePath) {
  console.error(`No Chromium found. Tried:\n  ${CHROMIUM.join('\n  ')}\nSet CHROMIUM_PATH.`);
  process.exit(1);
}

const [webinars, posts, guides] = await Promise.all([
  read('webinar.json'),
  read('resources/public/blogs/index.json'),
  read('resources/public/guides/index.json'),
]);

const logo = 'data:image/png;base64,' +
  (await fs.readFile(path.join(ROOT, 'resources/public/images/w3t-wordmark.png'))).toString('base64');

const filter = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const all = pages(webinars, posts, guides);
const wanted = Object.entries(all).filter(([p]) => !filter.length || filter.some((f) => p.includes(f)));

await fs.mkdir(OUT, { recursive: true });
const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const [p, def] of wanted) {
    const c = copy(p, def);
    const lang = def.webinar?.lang || def.guide?.lang || 'en';
    await page.setContent(html(c, logo, lang), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(OUT, `${cardName(p)}.png`);
    await page.screenshot({ path: file, type: 'png' });
    console.log(`${path.basename(file)} — ${c.kicker}: ${c.title.slice(0, 54)}`);
  }
} finally {
  await browser.close();
}
console.log(`\n${wanted.length} cards in resources/public/share`);
