import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitName, hubspotSubmission, createHubspot } from './hubspot.mjs';

const signup = { name: 'Ada King Lovelace', email: 'ada@example.com', company: 'Analytical', role: '', src: 'li-ads-a-cost' };
const opts = { siteUrl: 'https://w3t.se', consentText: 'W3T may store my name and email.' };

test('the first word is the first name, the rest the last name', () => {
  assert.deepEqual(splitName('Ada King Lovelace'), { firstname: 'Ada', lastname: 'King Lovelace' });
  assert.deepEqual(splitName(' Ada '), { firstname: 'Ada', lastname: '' });
});

test('the submission carries contact fields, leaving out empty ones', () => {
  const body = hubspotSubmission(signup, opts);
  assert.deepEqual(body.fields.map((f) => [f.name, f.value]), [
    ['email', 'ada@example.com'], ['firstname', 'Ada'], ['lastname', 'King Lovelace'], ['company', 'Analytical'],
  ]);
  assert.ok(body.fields.every((f) => f.objectTypeId === '0-1'));
  assert.equal(body.legalConsentOptions.consent.consentToProcess, true);
  assert.equal(body.legalConsentOptions.consent.text, opts.consentText);
});

test('the webinar status becomes registered and its source gets the tag', () => {
  const webinar = { hubspot: { statusProperty: 'webinar_21jan_status', sourceProperty: 'webinar_21jan_source' } };
  const fields = Object.fromEntries(hubspotSubmission(signup, { ...opts, webinar }).fields.map((f) => [f.name, f.value]));
  assert.equal(fields.webinar_21jan_status, 'registered');
  assert.equal(fields.webinar_21jan_source, 'li-ads-a-cost');
  const direct = hubspotSubmission({ ...signup, src: '' }, { ...opts, webinar }).fields.map((f) => f.name);
  assert.ok(!direct.includes('webinar_21jan_source'));
});

test('webinar.json names the HubSpot properties for its webinar', async () => {
  const fs = await import('node:fs');
  const all = JSON.parse(fs.readFileSync(new URL('../webinar.json', import.meta.url), 'utf8'));
  for (const w of all) {
    assert.match(w.hubspot.statusProperty, /^webinar_\w+_status$/, w.lang);
    assert.match(w.hubspot.sourceProperty, /^webinar_\w+_source$/, w.lang);
  }
  // Each language is its own event, so the two must not share a list.
  assert.equal(new Set(all.map((w) => w.mailingList)).size, all.length);
  assert.equal(new Set(all.map((w) => w.hubspot.statusProperty)).size, all.length);
});

test('the page URI is the page they signed up on, with the source tag', async () => {
  assert.equal(hubspotSubmission(signup, opts).context.pageUri, 'https://w3t.se/webinar?src=li-ads-a-cost');
  assert.equal(hubspotSubmission({ ...signup, src: '' }, opts).context.pageUri, 'https://w3t.se/webinar');
  // The English webinar is its own page, and must not report the Swedish one.
  const fs = await import('node:fs');
  const all = JSON.parse(fs.readFileSync(new URL('../webinar.json', import.meta.url), 'utf8'));
  const en = all.find((w) => w.lang === 'en');
  assert.equal(hubspotSubmission(signup, { ...opts, webinar: en }).context.pageUri, 'https://w3t.se/webinar/en?src=li-ads-a-cost');
});

test('hutk is kept only when it looks like a HubSpot cookie', () => {
  const hutk = '0123456789abcdef0123456789abcdef';
  assert.equal(hubspotSubmission(signup, { ...opts, hutk }).context.hutk, hutk);
  assert.equal(hubspotSubmission(signup, { ...opts, hutk: 'x"; drop' }).context.hutk, undefined);
});

test('without portal and form ids there is no client', () => {
  assert.equal(createHubspot({}), null);
  assert.equal(createHubspot({ HUBSPOT_PORTAL_ID: '1' }), null);
});

test('submits to the portal and form, and throws on an error status', async () => {
  const calls = [];
  const ok = createHubspot({ HUBSPOT_PORTAL_ID: '145470136', HUBSPOT_FORM_GUID: 'abc-123' }, async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return { ok: true };
  });
  await ok.submit({ fields: [] });
  assert.equal(calls[0].url, 'https://api.hsforms.com/submissions/v3/integration/submit/145470136/abc-123');

  const bad = createHubspot({ HUBSPOT_PORTAL_ID: '1', HUBSPOT_FORM_GUID: 'f' }, async () => ({ ok: false, status: 400, text: async () => 'INVALID_EMAIL' }));
  await assert.rejects(bad.submit({}), /400: INVALID_EMAIL/);
});

test('the consent stored is the text that webinar.json shows on the form', async () => {
  const fs = await import('node:fs');
  const { consentText } = await import('./signup.mjs');
  const all = JSON.parse(fs.readFileSync(new URL('../webinar.json', import.meta.url), 'utf8'));
  for (const w of all) {
    // The page renders webinar.form.consent, so reading the same field is
    // what keeps the record and the checkbox from drifting apart.
    assert.equal(consentText(w), w.form.consent, w.lang);
    assert.ok(consentText(w).length > 40, `${w.lang} consent text looks empty`);
  }
  const page = fs.readFileSync(new URL('../src/main/webinar.cljs', import.meta.url), 'utf8');
  // The checkbox must render webinar.json's text, not a copy of its own.
  assert.match(page, /\(:consent \(f\)\)/, 'the form no longer renders the consent text from webinar.json');
  assert.doesNotMatch(page, /W3T (?:får spara|may store)/, 'consent text is hard-coded in webinar.cljs');
});
