# w3t-web

The W3T website, built with [Sqeave](https://www.npmjs.com/package/@w3t-ab/sqeave)
(SolidJS + squint-cljs, bundled by Vite), and a small Node server that serves
it and takes webinar signups.

## Develop

```console
npm install && (cd server && npm install)
MAILGUN_DRY_RUN=1 node server/index.mjs   # API on :8080, mails logged, not sent
npm run dev                                # site on :5173, /api proxied to :8080
npm run build                              # static site in dist/
(cd server && npm test)                    # signup validation, invite, limiter
```

Routes (`src/main/index.cljs`, `@solidjs/router`):

| Path | What | File |
|---|---|---|
| `/` | Home: hero, clients, services, work, contact | `site.cljs` |
| `/webinar` | The Swedish webinar, its countdown and the signup form | `webinar.cljs` |
| `/webinar/en` | The English webinar, a separate event a week later | `webinar.cljs` |
| `/book` | Book a call (HubSpot Meetings) | `book.cljs` |
| `/guides` | The guides, and one guide | `guide.cljs` |

- `webinar.json`: a list, one entry per language. Each is its own event with
  its own date, Mailgun list and HubSpot properties, and holds every string
  that page and its emails show, so nothing is hard-coded in two languages.
  The first entry is the default and the one the home page advertises. Each
  names the other in `altPath`, which is what the language link follows.
  Per-entry: title, start, agenda,
  properties. The site and the server both read it, so the date lives here only.
- `src/main/config.cljs`: the HubSpot Meetings link and contact details.
- `src/main/highlight.cljs`: syntax highlighting for YAML, Bash and
  Clojure(Script)/Squint, used by blog posts (name the language on the code
  fence) and the home page's panels (`:lang`). `npm test` tests it.
- `src/main/typewriter.cljs`: the hero's typewriter, using `typed.js`.
- The countdown is a Sqeave `defc` whose state is in the store under
  `[:webinar/id 0]` for the Swedish webinar, shared by the home page and
  `/webinar`, and `[:webinar/id 1]` for the English one.

## Prefilled signup links

The webinar form reads the visitor's details from the URL, so an invitation
can arrive with everything filled in but the email:

    /webinar?fn=Anna&ln=Lindqvist&co=SMHI&src=li-invite-a

| Parameter | Meaning |
| --- | --- |
| `fn`, `first`, `firstname` | Given name |
| `ln`, `last`, `lastname` | Family name |
| `name` | Full name, instead of `fn` and `ln` |
| `email` | Email, if you already have it |
| `co`, `company` | Company |
| `role`, `title` | Role |
| `src` | Campaign tag, kept with the signup |

Remember to URL-encode: a space is `%20`, so `role=Platform%20lead`.

When a link carries a name the form greets them by it, shows the details as
one line with a "Not you?" link rather than as fields, and puts the cursor in
the email box. Everything stays editable, and `server/signup.mjs` validates
the lot again, so a hand-edited link can only fill in the person's own form.
The values are kept in `sessionStorage` (`prefill.cljs`), so they survive a
click to another page and back.

## Guides

`resources/public/guides/` holds the guides the same way the blog holds
its posts: `index.json` lists them (slug, language, title, subtitle,
summary, page count), each guide's text is the Markdown file next to it,
and the server reads the same `index.json` for each guide's head tags
and the sitemap. A guide names its other language in `alt`, so the pages
link to each other.

`npm run guides` renders each guide's Markdown into the A4 PDF beside
it, cover and all, using `guide.css`. It needs `playwright-core` and a
Chromium: it looks for `CHROMIUM_PATH` first, then the usual locations.
The site's own build needs neither, which is why the PDFs are committed.
Pass a slug or a language to render just one:

```console
npm run guides          # every guide
npm run guides -- sv    # only the Swedish one
```

Page counts live in `index.json` and the script warns when they drift.

## Webinar signups

`POST /api/webinar/signup?lang=<sv|en>` (`server/index.mjs`) takes the
`webinar` id the form belongs to, plus name, email, optional
company and role, and a consent tick. It:

The id decides which webinar a signup is filed under: its list, its CRM
properties and the language of the confirmation. An unknown id falls back to
the default rather than selecting nothing. `?lang=` only picks the language
for errors raised before the body can be read.

1. adds the person to the Mailgun list in `webinar.json` (created on first
   use), with company, role and signup time as list variables;
2. emails them a confirmation with a calendar invite (`.ics`);
3. emails a short note to `NOTIFY_TO` (info@w3t.se).

Campaign tracking: a `?src=` tag on any page (e.g. `w3t.se/?src=li-ads-a-cost`)
is kept for the visitor's session and stored with their signup as the list
variable `src`, and shown in the note to info@w3t.se. Tags are lowercase
letters, digits and dashes, up to 40 characters; anything else is dropped.

Spam handling is a honeypot field and 5 signups per IP per 10 minutes. After
the start time the endpoint answers 410. Without a Mailgun key it answers 503
and the form says to email info@w3t.se.

### HubSpot

Each signup is also submitted to a HubSpot form through the Forms API
(`server/hubspot.mjs`), after Mailgun has it; a HubSpot failure is logged and
the person is still registered. HubSpot creates or updates the contact by
email (first and last name, company, job title) and records the submission,
with `/webinar?src=<tag>` as the page, so lists and workflows can start from
"submitted the webinar form". No token: `app.hubspot` in `chart/w3t-web/values.yaml` holds the portal, the
form and the EU endpoint. Empty, nothing goes to HubSpot.
`HUBSPOT_DRY_RUN=1` logs the submission instead.

Each webinar has its own contact properties in HubSpot, named in
`webinar.json` under `hubspot`: the signup sets `statusProperty` (e.g.
`webinar_21jan_status`) to Registered and `sourceProperty` to the `?src=`
tag. The form in HubSpot needs the fields email, firstname, lastname, company
and jobtitle, plus those two as hidden fields. For a new webinar, create its
properties in HubSpot, put their names in `webinar.json`, and add them to the
form as hidden fields.

LinkedIn outreach: send each person a tagged link such as
`w3t.se/webinar?src=li-dm`, and set their status to Invited, "invited via" to
LinkedIn message and "invited on" to the date. A signup through that link then
shows `li-dm` as its source. The signup sends the `hubspotutk` cookie when it exists, which ties
the contact to their page views; it exists only where the HubSpot tracking
code runs.

The consent tick covers the join link and the recording, not marketing email.

### The join link

Each webinar is its own event on its own date, so they must not share a
room. Set one link per language in `chart/w3t-web/values.yaml` under
`app.webinarJoinUrls` (keyed by the `lang` of the matching entry in
`webinar.json`, e.g. a Google Meet link) and push:

```yaml
  webinarJoinUrls:
    sv: https://meet.google.com/txf-hqyd-mmg
    en: ""
```

The server reads these as `WEBINAR_JOIN_URL_SV` and `WEBINAR_JOIN_URL_EN`,
falling back to `app.webinarJoinUrl` for any language with no entry of its
own. They stay server-side: never on the public site or in `/api/webinar`.
From then on, confirmation emails and calendar invites carry the right one.

A webinar whose room is not booked yet is left empty. Its reminder CronJobs
are then not rendered at all, and `send-join-link.mjs --lang en` refuses to
run, rather than mailing everyone a link to the wrong meeting.

To send the link to everyone who registered earlier, run this in the pod:

```console
kubectl -n w3t-web exec deploy/w3t-web -- node server/send-join-link.mjs --test you@w3t.se   # one preview
kubectl -n w3t-web exec deploy/w3t-web -- node server/send-join-link.mjs --yes               # the whole list
```

### Reminders

Each webinar gets its own pair of CronJobs, one week and one day before, from
`app.reminders.schedules` in `chart/w3t-web/values.yaml` (Stockholm time).
Entries are matched to `webinar.json` by `lang`, and each job passes that
`--lang` through to the script:

```yaml
    schedules:
      - lang: sv
        week: "0 10 14 1 *"
        day: "0 10 20 1 *"
```

Adding a webinar to `webinar.json` means adding its room and its schedules
here too, or it sends nothing. `server/chart-values.test.mjs` fails when the
two files disagree, and also when two webinars point at the same room or a
reminder is scheduled on or after its own webinar.

Reminders go out through a Mailgun template per language — `webinar-reminder`
for English and `webinar-reminder-sv` for Swedish.

Both `send-reminder.mjs` and `send-join-link.mjs` act on one webinar: the
first entry in `webinar.json` by default, or `--lang en` for another. They
print which one they picked before sending, so check that line first.

`server/send-reminder.mjs` creates or updates from `server/signup.mjs`, so the
template in the Mailgun dashboard is always what gets sent. A reminder only
goes out inside its window (week: 6 to 8 days before, day: 12 to 36 hours
before); a CronJob firing a year later sends nothing.

By hand, in the pod:

```console
kubectl -n w3t-web exec deploy/w3t-web -- node server/send-reminder.mjs week --test you@w3t.se   # preview, any day
kubectl -n w3t-web exec deploy/w3t-web -- node server/send-reminder.mjs day --yes                # list, if due
```

For anything else (the recording), send to the list address in Mailgun.

## Book a call

Set `hubspot-meetings-url` in `src/main/config.cljs` to your HubSpot meetings
link. Until then `/book` shows the email address.

## Build and deploy

CI is w8s (`.w8s/`). On every push to `main`:

1. `.w8s/pipeline/10-build.sh` builds the site, tests the server, and stages
   both under `/app`.
2. `.w8s/image.yaml` assembles them onto `node:22-alpine`.
3. `.w8s/pipeline/20-deploy.sh` writes the Mailgun key Secret and runs
   `helm upgrade --install` with `chart/w3t-web` on **w8s-frontend-cluster**
   (release and namespace `w3t-web`).

`wctl ci run` from a checkout of `main` runs it by hand.

### One-time setup

The deploy step needs two secrets. Without either, w8s refuses the run before
any step starts, and the run's reason names the missing one.

- `hub-kubeconfig`: a kubeconfig for the hub cluster. Add it to the
  environment pushes to `main` use, or add `w3t-se/w3t-web` to the
  `w8s.cloud/ci-repos` annotation of the Secret `hub-kubeconfig` in `w8s-ci`.
- `mailgun-api-key`: a Mailgun API key (EU region) that can send from
  `mg.w3t.se` and manage mailing lists. Add it to the same environment.

`mg.w3t.se` has to be a verified sending domain in Mailgun's EU region.

### Hostnames

The site is served as `w3t.se` and `www.w3t.se` (`httproute.hostnames` in
`chart/w3t-web/values.yaml`), through the hub's `w8s-gateway`. An empty list
creates no HTTPRoute at all: a route without hostnames would match every host
on the shared gateway.
