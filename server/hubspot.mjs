// HubSpot, through its Forms submission API: each webinar signup is also
// submitted to a HubSpot form, so HubSpot creates or updates the contact by
// email and records the form submission (lists and workflows start there).
// The endpoint needs no token; the portal and form ids are not secret.
//
// HUBSPOT_PORTAL_ID and HUBSPOT_FORM_GUID turn it on; without both,
// createHubspot() returns null and signups go to Mailgun only.

const HUTK = /^[0-9a-f]{32}$/;

/** Splits "Ada King Lovelace" into firstname "Ada", lastname "King Lovelace". */
export function splitName(name) {
  const [first, ...rest] = name.trim().split(/\s+/);
  return { firstname: first || '', lastname: rest.join(' ') };
}

/**
 * The Forms API body for a validated signup. `hutk` (the visitor's
 * hubspotutk cookie) ties the contact to their page views; it is only
 * there once the HubSpot tracking code has run, and dropped unless it
 * looks like one. The page URI carries the ?src= tag, so HubSpot shows
 * which campaign the conversion came from.
 */
export function hubspotSubmission(signup, { siteUrl, hutk = '', ipAddress = '', consentText, webinar = {} }) {
  const { firstname, lastname } = splitName(signup.name);
  // The webinar's own contact properties (webinar.json "hubspot"), hidden
  // fields on the form: its status becomes Registered, and its source
  // gets the ?src= tag.
  const { statusProperty, sourceProperty } = webinar.hubspot || {};
  const fields = [
    ['email', signup.email],
    ['firstname', firstname],
    ['lastname', lastname],
    ['company', signup.company],
    ['jobtitle', signup.role],
    [statusProperty, 'registered'],
    [sourceProperty, signup.src],
  ].filter(([name, value]) => name && value).map(([name, value]) => ({ objectTypeId: '0-1', name, value }));

  // The page they actually signed up on: the two webinars have their own.
  const path = webinar.path || '/webinar';
  const pageUri = `${siteUrl}${path}${signup.src ? `?src=${encodeURIComponent(signup.src)}` : ''}`;
  const context = { pageUri, pageName: 'Webinar signup' };
  if (HUTK.test(hutk)) context.hutk = hutk;
  if (ipAddress) context.ipAddress = ipAddress;

  return {
    submittedAt: String(Date.now()),
    fields,
    context,
    // The form's checkbox: consent to store name and email for the join
    // link and recording. Not consent to marketing email.
    legalConsentOptions: { consent: { consentToProcess: true, text: consentText } },
  };
}

/**
 * A HubSpot client, or null when it is not configured. HUBSPOT_DRY_RUN=1
 * logs the submission instead of sending it.
 */
export function createHubspot(env = process.env, fetchImpl = globalThis.fetch) {
  const portal = env.HUBSPOT_PORTAL_ID || '';
  const form = env.HUBSPOT_FORM_GUID || '';
  if (!portal || !form) return null;
  const base = (env.HUBSPOT_FORMS_URL || 'https://api.hsforms.com').replace(/\/$/, '');
  const url = `${base}/submissions/v3/integration/submit/${encodeURIComponent(portal)}/${encodeURIComponent(form)}`;

  return {
    async submit(body) {
      if (env.HUBSPOT_DRY_RUN === '1') {
        console.log(`[dry run] hubspot form ${form} <- ${JSON.stringify(body)}`);
        return;
      }
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        throw Object.assign(new Error(`HubSpot form submit ${res.status}: ${detail.slice(0, 500)}`), { status: res.status });
      }
    },
  };
}
