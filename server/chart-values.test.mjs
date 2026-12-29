// Guards the chart values the server depends on. A YAML slip here once
// left the join link null, so every deploy shipped without it and the
// reminder CronJobs were never created.
//
// The webinars live in webinar.json but their rooms and reminder times
// live in the chart, so the two files have to agree: a webinar added to
// one and forgotten in the other silently sends nothing. These tests
// read the chart against webinar.json for exactly that reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const values = fs.readFileSync(new URL('../chart/w3t-web/values.yaml', import.meta.url), 'utf8');
const webinars = JSON.parse(fs.readFileSync(new URL('../webinar.json', import.meta.url), 'utf8'));

const MEET = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/;
const CRON = /^\S+ \S+ \S+ \S+ \S+$/;

/** Strips a trailing comment and surrounding quotes from a scalar. */
function scalar(raw) {
  return raw.replace(/\s+#.*/, '').trim().replace(/^"(.*)"$/, '$1');
}

function value(key) {
  const m = values.match(new RegExp(`^\\s+${key}:(.*)$`, 'm'));
  return m ? scalar(m[1]) : undefined;
}

/** The `key: value` pairs of a mapping block, by its indentation. */
function block(key) {
  const lines = values.split('\n');
  const start = lines.findIndex((l) => new RegExp(`^\\s+${key}:\\s*$`).test(l));
  assert.notEqual(start, -1, `${key}: not found in values.yaml`);
  const indent = lines[start].match(/^\s*/)[0].length;
  const out = {};
  for (const line of lines.slice(start + 1)) {
    if (!line.trim()) continue;
    if (line.match(/^\s*/)[0].length <= indent) break;
    const m = line.match(/^\s*([A-Za-z0-9_-]+):(.*)$/);
    if (m) out[m[1]] = scalar(m[2]);
  }
  return out;
}

/** reminders.schedules as a list of { lang, week, day }. */
function schedules() {
  const out = [];
  for (const line of values.split('\n')) {
    const item = line.match(/^\s+- lang:(.*)$/);
    if (item) { out.push({ lang: scalar(item[1]) }); continue; }
    if (!out.length) continue;
    const m = line.match(/^\s+(week|day):(.*)$/);
    if (m) out[out.length - 1][m[1]] = scalar(m[2]);
    else if (line.match(/^\s{0,4}\S/)) break;
  }
  return out;
}

test('every webinar has a join link entry, and any link set is a Meet URL', () => {
  const urls = block('webinarJoinUrls');
  for (const w of webinars) {
    assert.ok(w.lang in urls, `webinarJoinUrls has no entry for ${w.lang}`);
    // An empty entry is allowed: the room may not be booked yet, and the
    // chart then renders no reminders for it rather than mailing a link
    // to the wrong room.
    if (urls[w.lang]) assert.match(urls[w.lang], MEET);
  }
});

test('the two webinars never share a room', () => {
  const set = Object.values(block('webinarJoinUrls')).filter(Boolean);
  assert.equal(new Set(set).size, set.length, 'two webinars point at the same join link');
});

test('the fallback join link is empty while every webinar has its own', () => {
  assert.equal(value('webinarJoinUrl'), '');
});

test('every webinar has a week and a day reminder schedule', () => {
  const byLang = Object.fromEntries(schedules().map((s) => [s.lang, s]));
  for (const w of webinars) {
    const s = byLang[w.lang];
    assert.ok(s, `reminders.schedules has no entry for ${w.lang}`);
    assert.match(s.week ?? '', CRON);
    assert.match(s.day ?? '', CRON);
  }
});

test('each reminder is scheduled before its own webinar starts', () => {
  const byLang = Object.fromEntries(schedules().map((s) => [s.lang, s]));
  for (const w of webinars) {
    const start = new Date(w.start);
    const [, , dom, month] = byLang[w.lang].day.split(' ');
    // Cron has no year; the reminder is for the webinar's own year.
    const day = new Date(Date.UTC(start.getUTCFullYear(), Number(month) - 1, Number(dom)));
    assert.ok(day < start, `the ${w.lang} day reminder fires on or after the webinar starts`);
    assert.ok((start - day) / 86400000 < 3, `the ${w.lang} day reminder is more than 3 days early`);
  }
});

test('signups go to the HubSpot webinar form in the EU data centre', () => {
  assert.equal(value('formGuid'), '7accd109-270c-400f-9ab2-8ade106a5a4f');
  assert.equal(value('formsUrl'), 'https://api-eu1.hsforms.com');
});
