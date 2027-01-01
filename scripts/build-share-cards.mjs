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
import { pages, cardName, cardCopy } from '../server/pages.mjs';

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
const manifest = {};
const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const [p, def] of wanted) {
    const c = cardCopy(p, def);
    const lang = def.webinar?.lang || def.guide?.lang || 'en';
    await page.setContent(html(c, logo, lang), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(OUT, `${cardName(p)}.png`);
    await page.screenshot({ path: file, type: 'png' });
    manifest[p] = c;
    console.log(`${path.basename(file)} — ${c.kicker}: ${c.title.slice(0, 54)}`);
  }
  // Only the cards just rendered: a partial run must not drop the rest.
  const existing = await fs.readFile(path.join(OUT, 'manifest.json'), 'utf8').catch(() => '{}');
  await fs.writeFile(
    path.join(OUT, 'manifest.json'),
    JSON.stringify({ ...JSON.parse(existing), ...manifest }, null, 2) + '\n',
  );
} finally {
  await browser.close();
}
console.log(`\n${wanted.length} cards in resources/public/share`);
