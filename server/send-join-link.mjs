// Emails the webinar's join link to everyone on its Mailgun list.
// Run it in the w3t-web pod, which has the Mailgun key and the link:
//
//   kubectl -n w3t-web exec deploy/w3t-web -- node server/send-join-link.mjs --test you@w3t.se
//   kubectl -n w3t-web exec deploy/w3t-web -- node server/send-join-link.mjs --yes
//
// --test ADDRESS  sends one preview to ADDRESS (the unsubscribe link only
//                 works in the real send).
// --yes           sends to the whole list. Without it, nothing is sent.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMailer } from './mailer.mjs';
import { joinLinkEmail, joinUrl, withJoinUrl } from './signup.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const WEBINAR_FILE = process.env.WEBINAR_FILE || path.resolve(here, '../webinar.json');
const SITE_URL = (process.env.SITE_URL || 'https://w3t.se').replace(/\/$/, '');

function fail(msg) {
  console.error(`send-join-link: ${msg}`);
  process.exit(1);
}
/** Which webinar to act on: --lang sv (the default) or --lang en. The
 *  file holds one entry per language, each its own event. */
function selectWebinar(file, argv) {
  const all = JSON.parse(fs.readFileSync(file, 'utf8'));
  const i = argv.indexOf('--lang');
  const lang = i >= 0 ? argv[i + 1] : null;
  if (lang && !all.some((w) => w.lang === lang)) {
    fail(`unknown --lang "${lang}"; the file has: ${all.map((w) => w.lang).join(', ')}`);
  }
  const chosen = lang ? all.find((w) => w.lang === lang) : all[0];
  console.log(`webinar: ${chosen.title} (${chosen.lang}), ${chosen.start}`);
  return withJoinUrl(chosen);
}


const args = process.argv.slice(2);
const testIdx = args.indexOf('--test');
const test = testIdx >= 0 ? args[testIdx + 1] : null;
const yes = args.includes('--yes');
if (testIdx >= 0 && !test) fail('--test needs an address');
if (!test && !yes) fail('nothing sent: add --test ADDRESS for a preview, or --yes to send to the list');

const webinar = selectWebinar(WEBINAR_FILE, args);
if (!joinUrl(webinar)) fail(`no join link for ${webinar.lang}: set app.webinarJoinUrls.${webinar.lang} in the chart (WEBINAR_JOIN_URL_${webinar.lang.toUpperCase()})`);

const mailer = createMailer();
if (!mailer) fail('MAILGUN_API_KEY is not set');

const to = test || webinar.mailingList;
try {
  await mailer.send({ to, ...joinLinkEmail(webinar, SITE_URL) });
} catch (err) {
  fail(`Mailgun refused the send: ${err?.status || ''} ${err?.message || err}`);
}
console.log(`sent the join link (${joinUrl(webinar)}) to ${to}`);
