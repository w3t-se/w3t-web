import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  validateSignup, webinarInvite, confirmationEmail, formatStart, rateLimiter, joinLinkEmail,
  reminderMessage, reminderDue, reminderTemplateHtml, reminderTemplate, withJoinUrl, joinUrl,
} from './signup.mjs';

const webinars = JSON.parse(fs.readFileSync(new URL('../webinar.json', import.meta.url), 'utf8'));
// The Swedish webinar is the default; the English one is its own event.
const webinar = webinars[0];
const english = webinars.find((w) => w.lang === 'en');
const good = { name: ' Ada Lovelace ', email: 'Ada@Example.com', company: 'Analytical', consent: true };

test('accepts a complete signup and normalises it', () => {
  const r = validateSignup(good, webinar);
  assert.equal(r.ok, true);
  assert.deepEqual(r.signup, { name: 'Ada Lovelace', email: 'ada@example.com', company: 'Analytical', role: '', src: '' });
});

test('refuses missing name, bad email and missing consent with a readable error', () => {
  // The Swedish page gets Swedish errors, the English page English ones.
  assert.equal(validateSignup({ ...good, name: '  ' }, webinar).error, 'Fyll i ditt namn.');
  assert.equal(validateSignup({ ...good, email: 'ada@' }, webinar).error, 'Fyll i en giltig e-postadress.');
  assert.match(validateSignup({ ...good, consent: 'yes' }, webinar).error, /Kryssa i rutan/);
  assert.equal(validateSignup({ ...good, name: '  ' }, english).error, 'Enter your name.');
  assert.match(validateSignup({ ...good, consent: 'yes' }, english).error, /Tick the box/);
  assert.equal(validateSignup(null, webinar).status, 400);
});

test('a filled honeypot looks like success and carries no signup', () => {
  const r = validateSignup({ ...good, website: 'http://spam' }, webinar);
  assert.deepEqual(r, { ok: true, bot: true });
});

test('the invite starts at 15:30 UTC on 21 January 2027 and lasts 45 minutes', () => {
  const ics = webinarInvite(webinar, 'https://w3t.se');
  assert.match(ics, /DTSTART:20270121T153000Z/);
  assert.match(ics, /DURATION:PT45M/);
  assert.match(ics, /UID:bare-metal-k8s-2027-01@w3t.se/);
});

test('the start reads in Stockholm time', () => {
  assert.equal(formatStart(webinar), 'torsdag 21 januari 2027, 16:30');
  assert.equal(formatStart(english), 'Thursday, 28 January 2027, 16:30');
});

test('the confirmation escapes the name in html', () => {
  const m = confirmationEmail(webinar, { name: '<b>Eve</b> X', email: 'e@x.io' }, 'https://w3t.se');
  assert.match(m.html, /&lt;b&gt;Eve&lt;\/b&gt;/);
  assert.match(m.text, /Hej <b>Eve<\/b>,/);
});

test('the limiter allows max hits per window, then resets', () => {
  let t = 0;
  const allow = rateLimiter({ max: 2, windowMs: 1000, now: () => t });
  assert.deepEqual([allow('a'), allow('a'), allow('a'), allow('b')], [true, true, false, true]);
  t = 1000;
  assert.equal(allow('a'), true);
});

const meet = 'https://meet.google.com/abc-defg-hij';

test('before a join link is set, the emails and invite say it follows', () => {
  const m = confirmationEmail(webinar, { name: 'Ada', email: 'a@b.co' }, 'https://w3t.se');
  assert.match(m.text, /Vi mejlar länken innan vi börjar/);
  assert.match(webinarInvite(webinar, 'https://w3t.se'), /LOCATION:Online. Länken mejlas innan start./);
  assert.match(webinarInvite(english, 'https://w3t.se'), /LOCATION:Online. The join link follows by email./);
  assert.throws(() => joinLinkEmail(webinar, 'https://w3t.se'), /no join link/);
});

test('with a join link, the confirmation, invite and list email carry it', () => {
  const w = { ...webinar, joinUrl: meet };
  const m = confirmationEmail(w, { name: 'Ada', email: 'a@b.co' }, 'https://w3t.se');
  assert.match(m.text, /Var: online, https:\/\/meet\.google\.com\/abc-defg-hij/);
  assert.match(m.html, /href="https:\/\/meet\.google\.com\/abc-defg-hij"/);
  assert.match(webinarInvite(w, 'https://w3t.se'), /LOCATION:https:\/\/meet\.google\.com\/abc-defg-hij/);
  const j = joinLinkEmail(w, 'https://w3t.se');
  assert.match(j.subject, /^Din länk: /);
  assert.match(j.text, /Länk: https:\/\/meet\.google\.com\/abc-defg-hij/);
  assert.match(joinLinkEmail({ ...english, joinUrl: meet }, 'https://w3t.se').subject, /^Your join link: /);
  assert.match(j.text, /%mailing_list_unsubscribe_url%/);
});

const at = (iso) => new Date(iso).getTime();

test('the week reminder is due 6 to 8 days before, the day reminder 12 to 36 hours before', () => {
  // Start: 2027-01-21 16:30 Stockholm (15:30 UTC).
  assert.equal(reminderDue(webinar, 'week', at('2027-01-14T09:00:00Z')), true);
  assert.equal(reminderDue(webinar, 'week', at('2027-01-18T09:00:00Z')), false);
  assert.equal(reminderDue(webinar, 'day', at('2027-01-20T09:00:00Z')), true);
  assert.equal(reminderDue(webinar, 'day', at('2027-01-21T09:00:00Z')), false);
  // The CronJob fires again a year later: nothing is due.
  assert.equal(reminderDue(webinar, 'week', at('2028-01-14T09:00:00Z')), false);
  assert.throws(() => reminderDue(webinar, 'month'), /unknown reminder/);
});

test('reminder variables carry the join link and agenda, and match the template', () => {
  const r = reminderMessage({ ...webinar, joinUrl: meet }, 'day', 'https://w3t.se');
  assert.match(r.subject, /^I morgon: Kubernetes i svensk/);
  assert.equal(r.variables.join_url, meet);
  assert.equal(r.variables.agenda.length, 5);
  const html = reminderTemplateHtml(webinar);
  for (const name of Object.keys(r.variables)) {
    assert.ok(html.includes(`{{${name}}}`) || html.includes(`{{#each ${name}}}`), name);
  }
  assert.throws(() => reminderMessage(webinar, 'week', 'https://w3t.se'), /no join link/);
});

test('the source tag is kept when it is a short tag, dropped otherwise', () => {
  assert.equal(validateSignup({ ...good, src: 'li-ads-a-cost' }, webinar).signup.src, 'li-ads-a-cost');
  assert.equal(validateSignup({ ...good, src: 'Mattias-Email' }, webinar).signup.src, 'mattias-email');
  assert.equal(validateSignup({ ...good, src: '<script>' }, webinar).signup.src, '');
  assert.equal(validateSignup({ ...good, src: 'x'.repeat(41) }, webinar).signup.src, '');
});

test('each language has its own reminder template, in its own language', () => {
  assert.equal(reminderTemplate(english), 'webinar-reminder');
  assert.equal(reminderTemplate(webinar), 'webinar-reminder-sv');
  // Distinct names matter: one name would overwrite the other in Mailgun.
  assert.notEqual(reminderTemplate(webinar), reminderTemplate(english));
  assert.match(reminderTemplateHtml(webinar), /Program/);
  assert.match(reminderTemplateHtml(english), /Agenda/);
});

test('a signup is validated against the webinar it names, not the default', () => {
  // The two events have different dates, lists and CRM properties, so
  // picking the wrong one would file the person under the wrong webinar.
  assert.notEqual(webinar.id, english.id);
  assert.notEqual(webinar.mailingList, english.mailingList);
  assert.notEqual(webinar.start, english.start);
  assert.equal(validateSignup(good, english).ok, true);
  assert.equal(validateSignup({ ...good, consent: false }, english).error, english.errors.consent);
});

// The two webinars are separate events on separate dates, so a shared
// room would put everyone in the wrong meeting at the wrong time.
test('each webinar takes its join link from its own language variable', () => {
  const env = {
    WEBINAR_JOIN_URL_SV: 'https://meet.google.com/aaa-bbbb-ccc',
    WEBINAR_JOIN_URL_EN: 'https://meet.google.com/ddd-eeee-fff',
  };
  assert.equal(joinUrl(withJoinUrl(webinar, env)), 'https://meet.google.com/aaa-bbbb-ccc');
  assert.equal(joinUrl(withJoinUrl(english, env)), 'https://meet.google.com/ddd-eeee-fff');
});

test('a webinar with no language variable falls back to the shared one', () => {
  const env = { WEBINAR_JOIN_URL: 'https://meet.google.com/ggg-hhhh-iii' };
  assert.equal(joinUrl(withJoinUrl(english, env)), 'https://meet.google.com/ggg-hhhh-iii');
});

test('a language variable wins over the shared one', () => {
  const env = {
    WEBINAR_JOIN_URL: 'https://meet.google.com/ggg-hhhh-iii',
    WEBINAR_JOIN_URL_EN: 'https://meet.google.com/ddd-eeee-fff',
  };
  assert.equal(joinUrl(withJoinUrl(english, env)), 'https://meet.google.com/ddd-eeee-fff');
  // The Swedish webinar has no variable of its own here, so it still
  // falls back rather than borrowing the English room.
  assert.equal(joinUrl(withJoinUrl(webinar, env)), 'https://meet.google.com/ggg-hhhh-iii');
});

test('a webinar with no room at all reports no join link', () => {
  assert.equal(joinUrl(withJoinUrl(english, {})), null);
});
