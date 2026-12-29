// The webinar signup, as pure functions: validating a request, and the
// confirmation email and calendar invite it produces. No I/O here, so it
// is tested directly (signup.test.mjs).
import { createEvent } from 'ics';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The consent checkbox's text, as the form shows it. One source of
 *  truth: the page renders webinar.form.consent and this reads the same
 *  field, so what we store as consent is what the person read. */
export function consentText(webinar) {
  return webinar.form.consent;
}

function text(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

/**
 * Checks a signup body. Returns { ok: true, signup } or
 * { ok: false, status, error } with an error the form shows as is.
 * A filled honeypot (`website`) returns { ok: true, bot: true } so bots
 * see success and nothing is stored or sent.
 */
export function validateSignup(body, webinar) {
  const e = webinar.errors;
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, error: e.json };
  }
  if (text(body.website, 200)) return { ok: true, bot: true };

  const name = text(body.name, 120);
  const email = text(body.email, 254).toLowerCase();
  const company = text(body.company, 120);
  const role = text(body.role, 120);
  // Where the visitor came from (?src= on any page), e.g. "li-ads-a-cost".
  // Free text from the URL: kept only as a short tag, anything else dropped.
  const rawSrc = typeof body.src === 'string' ? body.src.trim().toLowerCase() : '';
  const src = /^[a-z0-9][a-z0-9-]{0,39}$/.test(rawSrc) ? rawSrc : '';

  if (!name) return { ok: false, status: 400, error: e.name };
  if (!EMAIL.test(email)) return { ok: false, status: 400, error: e.email };
  if (body.consent !== true) {
    return { ok: false, status: 400, error: e.consent };
  }
  return { ok: true, signup: { name, email, company, role, src } };
}

function utcParts(date) {
  return [
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
  ];
}

/**
 * Puts the join link on one webinar, read from the environment.
 *
 * Each entry in webinar.json is its own event on its own date, so they do
 * not share a room: the link comes from WEBINAR_JOIN_URL_<LANG> (chart:
 * app.webinarJoinUrls), and plain WEBINAR_JOIN_URL is the fallback for a
 * deployment that runs a single webinar. A webinar whose room is not set
 * yet gets an empty string, which joinUrl() reports as null.
 *
 * Every caller that loads webinar.json goes through this, so the link is
 * resolved the same way for the site, the reminders and the join mail.
 */
export function withJoinUrl(webinar, env = process.env) {
  const key = `WEBINAR_JOIN_URL_${String(webinar.lang || '').toUpperCase()}`;
  return { ...webinar, joinUrl: env[key] || env.WEBINAR_JOIN_URL || '' };
}

/**
 * Where to join, or null before it is set. The server puts it on the
 * webinar with withJoinUrl(), never from webinar.json: that file is
 * bundled into the public site.
 */
export function joinUrl(webinar) {
  const url = typeof webinar.joinUrl === 'string' ? webinar.joinUrl.trim() : '';
  return url || null;
}

/** The calendar invite (.ics text) for the webinar. */
export function webinarInvite(webinar, siteUrl) {
  const join = joinUrl(webinar);
  const { error, value } = createEvent({
    uid: `${webinar.id}@w3t.se`,
    title: `${webinar.email.eventTitle}${webinar.title}`,
    description: join
      ? `${webinar.summary}\n\n${webinar.email.join}: ${join}\n${siteUrl}${webinar.path}`
      : `${webinar.summary}\n\n${webinar.email.linkFollows}\n${siteUrl}${webinar.path}`,
    location: join || webinar.email.locationPending,
    url: join || `${siteUrl}${webinar.path}`,
    start: utcParts(new Date(webinar.start)),
    startInputType: 'utc',
    startOutputType: 'utc',
    duration: { minutes: webinar.durationMinutes },
    organizer: { name: 'W3T', email: 'info@w3t.se' },
    status: 'CONFIRMED',
    busyStatus: 'BUSY',
  });
  if (error) throw error;
  return value;
}

// --- Email layout ----------------------------------------------------------

/** Content id of the logo, which the mailer attaches inline. */
export const LOGO_CID = 'w3t-logo.png';

const P = 'margin:0 0 14px';

/**
 * Wraps an email body in the W3T layout: a black band with the logo, a
 * white card, a footer. Tables and inline styles only, since that is what
 * Gmail and Outlook render. The logo is `cid:` so it shows without the
 * reader allowing remote images.
 */
export function emailLayout(content, { footer = '' } = {}) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#f2f2f4">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f2f2f4">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px">
<tr><td bgcolor="#000000" style="background:#000000;padding:22px 28px;border-radius:8px 8px 0 0">
<a href="https://w3t.se"><img src="cid:${LOGO_CID}" width="84" height="25" alt="W3T" style="display:block;border:0;width:84px;height:25px"></a>
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:28px;border-radius:0 0 8px 8px;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#1a1a1a">
${content}
</td></tr>
<tr><td style="padding:16px 28px;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#7a7a85">
W3T AB · <a href="https://w3t.se" style="color:#7a7a85">w3t.se</a> · <a href="mailto:info@w3t.se" style="color:#7a7a85">info@w3t.se</a>${footer ? `<br>${footer}` : ''}
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

/** The blue call-to-action button, as email clients render buttons. */
function button(href, label) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:6px 0 20px"><tr><td bgcolor="#2f6bff" style="border-radius:4px"><a href="${href}" style="display:inline-block;padding:12px 20px;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${label}</a></td></tr></table>`;
}

const UNSUBSCRIBE = 'You get this because you registered for the webinar. <a href="%mailing_list_unsubscribe_url%" style="color:#7a7a85">Unsubscribe</a>';

/** "Thursday, 21 January 2027, 16:30" in Stockholm time. */
export function formatStart(webinar) {
  const d = new Date(webinar.start);
  const day = d.toLocaleDateString(webinar.locale || 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm',
  });
  const time = d.toLocaleTimeString(webinar.locale || 'en-GB', {
    hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm',
  });
  return `${day}, ${time}`;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** The confirmation email: subject, text and html. */
export function confirmationEmail(webinar, signup, siteUrl) {
  const when = formatStart(webinar);
  const m = webinar.email;
  const first = signup.name.split(/\s+/)[0];
  const agenda = webinar.agenda.map(([t, d]) => `  ${t}  ${d}`).join('\n');
  const join = joinUrl(webinar);
  const where = join ? `${m.online}${join}` : m.onlineNoLink;
  const subject = `${m.subjectRegistered}${webinar.title}`;
  const textBody = `${m.hi} ${first},

${m.registeredFor} "${webinar.title}".

${m.when}: ${when} (${webinar.ui.tz}), ${webinar.durationMinutes} ${m.minutes}
${m.where}: ${where}

${m.inviteAttached}

${m.agendaTitle}
${agenda}

${m.cantMakeIt}

W3T
${siteUrl}
`;
  const html = emailLayout(`<p style="${P}">${escapeHtml(m.hi)} ${escapeHtml(first)},</p>
<p style="${P}">${escapeHtml(m.registeredFor)} <strong>${escapeHtml(webinar.title)}</strong>.</p>
<p style="${P}"><strong>${escapeHtml(m.when)}:</strong> ${escapeHtml(when)} (${escapeHtml(webinar.ui.tz)}), ${webinar.durationMinutes} ${escapeHtml(m.minutes)}<br>
<strong>${escapeHtml(m.where)}:</strong> ${join ? `${escapeHtml(m.online)}<a href="${escapeHtml(join)}" style="color:#2f6bff">${escapeHtml(join)}</a>` : escapeHtml(m.onlineNoLink)}</p>
${join ? button(escapeHtml(join), escapeHtml(m.joinButton)) : ''}<p style="${P}">${escapeHtml(m.inviteAttached)}</p>
<p style="margin:0 0 6px"><strong>${escapeHtml(m.agendaTitle)}</strong></p>
<ul style="margin:0 0 14px;padding-left:20px">${webinar.agenda.map(([t, d]) => `<li>${escapeHtml(t)}: ${escapeHtml(d)}</li>`).join('')}</ul>
<p style="margin:0">${escapeHtml(m.cantMakeIt)}</p>`);
  return { subject, text: textBody, html };
}

export function joinLinkEmail(webinar, siteUrl) {
  const join = joinUrl(webinar);
  if (!join) throw new Error('no join link: set app.webinarJoinUrl in the chart (WEBINAR_JOIN_URL)');
  const when = formatStart(webinar);
  const m = webinar.email;
  const subject = `${m.subjectJoin}${webinar.title}, ${when}`;
  const textBody = `${m.hi},

${m.joinIntro} "${webinar.title}".

${m.when}: ${when} (${webinar.ui.tz}), ${webinar.durationMinutes} ${m.minutes}
${m.join}: ${join}

${m.joinEarly}
${m.cantMakeIt}

W3T
${siteUrl}

${m.unsubscribeNote}%mailing_list_unsubscribe_url%
`;
  const html = emailLayout(`<p style="${P}">${escapeHtml(m.hi)},</p>
<p style="${P}">${escapeHtml(m.joinIntro)} <strong>${escapeHtml(webinar.title)}</strong>.</p>
<p style="${P}"><strong>${escapeHtml(m.when)}:</strong> ${escapeHtml(when)} (${escapeHtml(webinar.ui.tz)}), ${webinar.durationMinutes} ${escapeHtml(m.minutes)}<br>
<strong>${escapeHtml(m.join)}:</strong> <a href="${escapeHtml(join)}" style="color:#2f6bff">${escapeHtml(join)}</a></p>
${button(escapeHtml(join), escapeHtml(m.joinButton))}<p style="${P}">${escapeHtml(m.joinEarly)}</p>
<p style="margin:0">${escapeHtml(m.cantMakeIt)}</p>`, { footer: UNSUBSCRIBE });
  return { subject, text: textBody, html };
}

/** The short note W3T gets for each signup. */
export function notificationEmail(webinar, signup) {
  return {
    subject: `Webinar signup: ${signup.name}${signup.company ? ` (${signup.company})` : ''}`,
    text: `${signup.name} <${signup.email}>
Company: ${signup.company || '-'}
Role: ${signup.role || '-'}
Source: ${signup.src || '(direct)'}
Webinar: ${webinar.title}, ${formatStart(webinar)}
List: ${webinar.mailingList}
`,
  };
}

/** A fixed-window limiter: at most `max` hits per key per `windowMs`. */
export function rateLimiter({ max, windowMs, now = () => Date.now() }) {
  const hits = new Map();
  return (key) => {
    const t = now();
    const entry = hits.get(key);
    if (!entry || t - entry.start >= windowMs) {
      hits.set(key, { start: t, count: 1 });
      if (hits.size > 10000) {
        for (const [k, v] of hits) if (t - v.start >= windowMs) hits.delete(k);
      }
      return true;
    }
    entry.count += 1;
    return entry.count <= max;
  };
}

// --- Reminders -----------------------------------------------------------

/** The stored Mailgun template both reminders use. */
/** One stored Mailgun template per language. send-reminder.mjs creates
 *  or updates the one it needs before sending, so a new language needs
 *  no manual work in Mailgun. English keeps the original name. */
export function reminderTemplate(webinar) {
  return webinar.lang === 'en' ? 'webinar-reminder' : `webinar-reminder-${webinar.lang}`;
}

/**
 * The template's HTML (Handlebars), in the webinar's language.
 * Variables: lead ("is next week" / "is tomorrow"), title, when,
 * duration, join_url, page_url, agenda (a list of {time, topic}).
 * Mailgun fills %mailing_list_unsubscribe_url% per member, which works
 * only when sent to the list.
 */
export function reminderTemplateHtml(webinar) {
  const m = webinar.email;
  return emailLayout(`<p style="${P}">${escapeHtml(m.hi)},</p>
<p style="${P}">${escapeHtml(m.reminderIntro)} <strong>{{title}}</strong> {{lead}}.</p>
<p style="${P}"><strong>${escapeHtml(m.when)}:</strong> {{when}} (${escapeHtml(webinar.ui.tz)}), {{duration}} ${escapeHtml(m.minutes)}<br>
<strong>${escapeHtml(m.join)}:</strong> <a href="{{join_url}}" style="color:#2f6bff">{{join_url}}</a></p>
${button('{{join_url}}', escapeHtml(m.joinButton))}<p style="margin:0 0 6px"><strong>${escapeHtml(m.agendaTitle)}</strong></p>
<ul style="margin:0 0 14px;padding-left:20px">{{#each agenda}}<li>{{this.time}}: {{this.topic}}</li>{{/each}}</ul>
<p style="${P}">${escapeHtml(m.reminderEarly)}</p>
<p style="margin:0">${escapeHtml(m.reminderMore)}<a href="{{page_url}}" style="color:#2f6bff">{{page_url}}</a>.</p>`, { footer: UNSUBSCRIBE });
}

const REMINDERS = {
  week: { lead: 'weekLead', subject: 'weekSubject', before: 7 * 24, window: [6 * 24, 8 * 24] },
  day: { lead: 'dayLead', subject: 'daySubject', before: 24, window: [12, 36] },
};

export function reminderMessage(webinar, kind, siteUrl) {
  const r = REMINDERS[kind];
  if (!r) throw new Error(`unknown reminder "${kind}": use week or day`);
  const join = joinUrl(webinar);
  if (!join) throw new Error('no join link: set app.webinarJoinUrl in the chart (WEBINAR_JOIN_URL)');
  const when = formatStart(webinar);
  return {
    subject: `${webinar.email[r.subject]}: ${webinar.title}, ${when}`,
    variables: {
      lead: webinar.email[r.lead],
      title: webinar.title,
      when,
      duration: webinar.durationMinutes,
      join_url: join,
      page_url: `${siteUrl}${webinar.path}`,
      agenda: webinar.agenda.map(([time, topic]) => ({ time, topic })),
    },
  };
}

export function reminderDue(webinar, kind, now = Date.now()) {
  const r = REMINDERS[kind];
  if (!r) throw new Error(`unknown reminder "${kind}": use week or day`);
  const hours = (new Date(webinar.start).getTime() - now) / 3_600_000;
  return hours >= r.window[0] && hours <= r.window[1];
}
