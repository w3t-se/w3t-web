// Renders each guide in resources/public/guides/index.json from its
// Markdown into a print-ready A4 PDF next to it.
//
//   npm run guides            all guides
//   npm run guides -- sv      only guides whose slug or lang matches
//
// The Markdown is the same file the site fetches, so the page and the
// PDF never drift apart. Playwright drives headless Chromium and is a
// devDependency: the site's own build does not need it, which is why
// the PDFs are committed.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(here, '../resources/public/guides');
const ROOT_IMAGES = path.resolve(here, '../resources/public/images');

// playwright-core ships no browser, so point it at one: CHROMIUM_PATH,
// else the first of the usual locations that exists.
const CHROMIUM = [
  process.env.CHROMIUM_PATH,
  '/opt/pw-browsers/chromium',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

async function browser() {
  const { chromium } = await import('playwright-core');
  for (const executablePath of CHROMIUM) {
    if (!existsSync(executablePath)) continue;
    return chromium.launch({ executablePath, args: ['--no-sandbox'] });
  }
  throw new Error(
    `No Chromium found. Set CHROMIUM_PATH to a Chrome or Chromium binary.\nLooked in: ${CHROMIUM.join(', ')}`,
  );
}

const escapeHtml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COPY = {
  en: { kicker: "Buyer's guide", tagline: 'Your Kubernetes, DevOps and operations partner',
        note: "A supplier's view · Free to share", footer: 'W3T · w3t.se' },
  sv: { kicker: 'Guide för köpare', tagline: 'Er partner inom Kubernetes, DevOps och drift',
        note: 'En leverantörs perspektiv · Fri att sprida', footer: 'W3T · w3t.se' },
};

const LOGO = 'data:image/png;base64,' + (await fs.readFile(
  path.join(ROOT_IMAGES, 'w3t-wordmark.png'))).toString('base64');

function document_(guide, css, bodyHtml) {
  const c = COPY[guide.lang] ?? COPY.en;
  return `<!doctype html>
<html lang="${guide.lang}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(guide.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<style>${css}</style>
</head>
<body>
<section class="cover">
  <img class="wordmark" src="${LOGO}" alt="W3T AB">
  <div class="kicker">${escapeHtml(c.kicker)} · ${new Date(guide.date).getFullYear()}</div>
  <h1>${escapeHtml(guide.title)}</h1>
  <div class="sub">${escapeHtml(guide.subtitle)}</div>
  <div class="rule-accent"></div>
  <div class="foot">
    <div><b>W3T AB</b>${escapeHtml(c.tagline)}</div>
    <div><b>w3t.se</b>${escapeHtml(c.note)}</div>
  </div>
</section>
<main class="guide-body">
${bodyHtml}
</main>
</body>
</html>`;
}

async function render(page, guide, css) {
  const md = await fs.readFile(path.join(DIR, `${guide.slug}.md`), 'utf8');
  const html = document_(guide, css, marked.parse(md));
  const tmp = path.join(DIR, `.${guide.slug}.tmp.html`);
  await fs.writeFile(tmp, html, 'utf8');
  try {
    await page.goto(`file://${tmp}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);

    const margin = { top: '17mm', bottom: '16mm', left: '16mm', right: '16mm' };
    const c = COPY[guide.lang] ?? COPY.en;
    const footer = `<div style="width:100%;font-family:'Plus Jakarta Sans',sans-serif;font-size:7pt;`
      + `color:#8f8f9b;padding:0 16mm;display:flex;justify-content:space-between;">`
      + `<span>${escapeHtml(c.footer)} · ${escapeHtml(guide.title)}</span>`
      + `<span class="pageNumber"></span></div>`;

    // The cover is page one, full bleed and without the running footer.
    const cover = await page.pdf({
      format: 'A4', printBackground: true, pageRanges: '1',
      margin: { top: '0', bottom: '0', left: '0', right: '0' },
    });
    const body = await page.pdf({
      format: 'A4', printBackground: true, pageRanges: '2-',
      displayHeaderFooter: true, headerTemplate: '<div></div>', footerTemplate: footer, margin,
    });
    return { cover, body };
  } finally {
    await fs.rm(tmp, { force: true });
  }
}

const { PDFDocument } = await import('pdf-lib');

async function join(cover, body) {
  const out = await PDFDocument.create();
  for (const bytes of [cover, body]) {
    const src = await PDFDocument.load(bytes);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }
  return Buffer.from(await out.save());
}

const filter = process.argv[2];
const guides = JSON.parse(await fs.readFile(path.join(DIR, 'index.json'), 'utf8'))
  .filter((g) => !filter || g.slug.includes(filter) || g.lang === filter);

if (guides.length === 0) {
  console.error(filter ? `No guide matches "${filter}".` : 'No guides in index.json.');
  process.exit(1);
}

const css = await fs.readFile(path.join(DIR, 'guide.css'), 'utf8');
const b = await browser();
const page = await b.newPage();
try {
  for (const guide of guides) {
    const { cover, body } = await render(page, guide, css);
    const pdf = await join(cover, body);
    const out = path.join(DIR, `${guide.slug}.pdf`);
    await fs.writeFile(out, pdf);
    const pages = (await PDFDocument.load(pdf)).getPageCount();
    console.log(`${guide.slug}.pdf — ${pages} pages, ${(pdf.length / 1024).toFixed(0)} KiB`);
    if (pages !== guide.pages) {
      console.warn(`  index.json says ${guide.pages} pages; update it to ${pages}.`);
    }
  }
} finally {
  await b.close();
}
