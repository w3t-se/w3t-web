// Serves the built site (SPA fallback to index.html) and the webinar
// signup API. Configuration is environment variables; see README.md.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';
import { createMailer } from './mailer.mjs';
import { createHubspot, hubspotSubmission } from './hubspot.mjs';
import {
  validateSignup, webinarInvite, confirmationEmail, notificationEmail, rateLimiter, consentText,
  withJoinUrl,
} from './signup.mjs';
import { headFor, renderPage, robotsTxt, sitemapXml } from './pages.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = process.env.SITE_DIR || path.resolve(here, '../dist');
const WEBINAR_FILE = process.env.WEBINAR_FILE || path.resolve(here, '../webinar.json');
const SITE_URL = (process.env.SITE_URL || 'https://w3t.se').replace(/\/$/, '');
const NOTIFY_TO = process.env.NOTIFY_TO ?? 'info@w3t.se';
const PORT = Number(process.env.PORT || 8080);

// One entry per language, each its own event with its own date, mailing
// list and HubSpot properties. The first is the default: Swedish.
// Not .map(withJoinUrl): map would pass the index as its env argument.
const webinars = JSON.parse(fs.readFileSync(WEBINAR_FILE, 'utf8')).map((w) => withJoinUrl(w));
const webinar = webinars[0];

/** The webinar a signup names, by id. Never trust the body: unknown ids
 *  fall back to the default rather than selecting nothing. */
function webinarById(id) {
  return webinars.find((w) => w.id === id) || webinar;
}
/** The language a request asks for, for errors raised before we can read
 *  which webinar the body names. */
function webinarByLang(lang) {
  return webinars.find((w) => w.lang === lang) || webinar;
}
const mailer = createMailer();
const hubspot = createHubspot();
const allow = rateLimiter({ max: 5, windowMs: 10 * 60 * 1000 });

if (!mailer) console.warn('MAILGUN_API_KEY is not set: webinar signups answer 503');
if (!hubspot) console.warn('HUBSPOT_PORTAL_ID or HUBSPOT_FORM_GUID is not set: signups are not sent to HubSpot');

// The blog's post list, as built into the site (resources/public/blogs).
const POSTS_FILE = path.join(SITE_DIR, 'blogs', 'index.json');
const posts = fs.existsSync(POSTS_FILE) ? JSON.parse(fs.readFileSync(POSTS_FILE, 'utf8')) : [];

// The guides, the same way (resources/public/guides).
const GUIDES_FILE = path.join(SITE_DIR, 'guides', 'index.json');
const guides = fs.existsSync(GUIDES_FILE) ? JSON.parse(fs.readFileSync(GUIDES_FILE, 'utf8')) : [];

// index.html as built; each route gets its own head from pages.mjs.
const indexHtml = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');

function page(res, pathname) {
  const { status, head } = headFor(pathname, { siteUrl: SITE_URL, webinars, posts, guides });
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(renderPage(indexHtml, head));
}

function text(res, type, body) {
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' });
  res.end(body);
}

const assets = sirv(SITE_DIR, {
  // A path that is not a file is a page (or a 404), rendered by page().
  onNoMatch: (req, res) => page(res, new URL(req.url, 'http://localhost').pathname),
  etag: true,
  setHeaders(res, pathname) {
    res.setHeader(
      'Cache-Control',
      pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    );
  },
});

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function clientIp(req) {
  return req.headers['cf-connecting-ip']
    || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    || req.socket.remoteAddress;
}

async function readJson(req, limit = 16 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('too large'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null');
  } catch {
    return null;
  }
}

async function signup(req, res, url) {
  // Before the body is read we only know the language the page asked
  // with; once it is read, the webinar it names decides the rest.
  const asked = webinarByLang(url.searchParams.get('lang'));

  let body;
  try {
    body = await readJson(req);
  } catch (err) {
    return json(res, err.status || 400, { error: asked.errors.tooLarge });
  }

  const w = webinarById(typeof body?.webinar === 'string' ? body.webinar : '');
  if (!allow(clientIp(req))) {
    return json(res, 429, { error: w.errors.rateLimit });
  }
  if (new Date(w.start).getTime() < Date.now()) {
    return json(res, 410, { error: w.errors.past });
  }
  if (!mailer) {
    return json(res, 503, { error: w.errors.closed });
  }

  const result = validateSignup(body, w);
  if (!result.ok) return json(res, result.status, { error: result.error });
  if (result.bot) return json(res, 200, { ok: true });

  const s = result.signup;
  try {
    await mailer.addToList(w.mailingList, {
      address: s.email,
      name: s.name,
      vars: { company: s.company, role: s.role, src: s.src, webinar: w.id, signed_up_at: new Date().toISOString() },
    }, `Webinar: ${w.title}`);
    const mail = confirmationEmail(w, s, SITE_URL);
    await mailer.send({
      to: s.email,
      ...mail,
      attachments: [{ filename: 'w3t-webinar.ics', data: webinarInvite(w, SITE_URL) }],
    });
  } catch (err) {
    console.error('signup failed:', err?.status || '', err?.message || err);
    return json(res, 502, { error: w.errors.failed });
  }

  // HubSpot is a copy for the CRM: the person is registered once Mailgun
  // has them, so a HubSpot failure is logged, not shown to them.
  if (hubspot) {
    const hutk = typeof body.hutk === 'string' ? body.hutk : '';
    hubspot.submit(hubspotSubmission(s, { siteUrl: SITE_URL, hutk, ipAddress: clientIp(req), consentText: consentText(w), webinar: w }))
      .catch((err) => console.error('hubspot submit failed:', err?.message || err));
  }
  if (NOTIFY_TO) {
    mailer.send({ to: NOTIFY_TO, ...notificationEmail(w, s) })
      .catch((err) => console.error('notification failed:', err?.message || err));
  }
  return json(res, 200, { ok: true });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end('ok\n');
  }
  if (url.pathname === '/api/webinar' && req.method === 'GET') {
    const pub = webinars.map(({ mailingList, joinUrl, ...rest }) => rest);
    return json(res, 200, { webinars: pub, signupOpen: Boolean(mailer) });
  }
  if (url.pathname === '/api/webinar/signup') {
    if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
    return signup(req, res, url).catch((err) => {
      console.error(err);
      json(res, 500, { error: webinarByLang(url.searchParams.get('lang')).errors.server });
    });
  }
  if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Not found.' });
  if (url.pathname === '/robots.txt') return text(res, 'text/plain; charset=utf-8', robotsTxt(SITE_URL));
  if (url.pathname === '/sitemap.xml') return text(res, 'application/xml; charset=utf-8', sitemapXml(SITE_URL, webinars, posts, guides));
  // One URL per page: /webinar/ and /webinar are the same page to a crawler.
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    res.writeHead(301, { Location: url.pathname.replace(/\/+$/, '') + url.search });
    return res.end();
  }
  // Pages are rendered here, not by sirv, which would serve index.html's
  // generic head for "/" and "/index.html".
  if (url.pathname === '/index.html') { res.writeHead(301, { Location: '/' }); return res.end(); }
  if (url.pathname === '/') return page(res, '/');
  return assets(req, res);
});

server.listen(PORT, () => console.log(`w3t-web on :${PORT}, site ${SITE_DIR}`));
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => server.close(() => process.exit(0)));
}
