# Contact Worker: form + booking

One Cloudflare Worker on `aenix.io/api/*` that serves the contact page:

- `POST /api/contact`: the site's own lead form → Pipedrive (replaces the Pipedrive embed).
- `GET /api/booking/slots`, `POST /api/booking`: the site's own scheduler on
  Google Calendar (replaces zcal).

Both follow the site design and both themes.

## What it does

1. `POST /api/contact` with JSON from the form.
2. Validates the same fields as the old Pipedrive form (name, work email,
   company, job title, interests, company size, context, consent).
3. Drops bots: hidden honeypot field, and Cloudflare Turnstile when
   `TURNSTILE_SECRET` is set.
4. In Pipedrive: reuses or creates the organization (exact name) and the
   person (exact email), creates a lead, and pins a note with everything the
   visitor sent, including first- and last-touch UTM, page and referrer.
5. Without `PIPEDRIVE_API_TOKEN` (or with `DRY_RUN = "true"`) it validates
   and answers `{ ok: true, dryRun: true }`, sending nothing.

## Go live (needs Cloudflare + Pipedrive access)

```bash
cd workers/contact
npx wrangler login
npx wrangler secret put PIPEDRIVE_API_TOKEN      # Pipedrive → Personal preferences → API
npx wrangler secret put TURNSTILE_SECRET         # Cloudflare → Turnstile → add site aenix.io
npx wrangler secret put PIPEDRIVE_FIELD_MAP      # optional, JSON below
npx wrangler deploy
```

The contact page already posts to `/api/contact` (`form.endpoint` in
`data/v2/contact.yaml`); there is no Pipedrive embed on it any more. Once
Turnstile is on, set `form.turnstile_sitekey: <public site key>` there.
Until this Worker is deployed the form shows its send error and the email
fallback. `/contact/?form=preview` validates and sends nothing, for deploy
previews without an API.

### Field map (optional)

Everything lands in the pinned note anyway. To fill Pipedrive custom fields
too, map them by key (Pipedrive → Settings → Data fields → the field's API
key). Multiple- and single-option fields need option ids:

```json
{
  "title":        { "entity": "person", "key": "<job title field key>" },
  "interests":    { "entity": "lead", "key": "<key>", "options": { "Public Cloud Edition": 1, "ISP Edition": 2, "Enterprise Edition": 3, "IDP Edition": 4, "AI/ML Edition": 5, "Pure Cozystack Support": 6, "Not sure yet": 7 } },
  "size":         { "entity": "lead", "key": "<key>", "options": { "1–50": 1, "50–500": 2, "500–5000": 3, "5000+ employees": 4 } },
  "utm_source":   { "entity": "lead", "key": "<key>" },
  "utm_campaign": { "entity": "lead", "key": "<key>" }
}
```

Other vars in `wrangler.toml`: `PIPEDRIVE_DOMAIN` (company subdomain),
`PIPEDRIVE_OWNER_ID`, `PIPEDRIVE_LABEL_IDS`, `ALLOWED_ORIGINS` (Netlify
previews are allowed by pattern).

## Booking (Google Calendar)

How it works: slots are working hours in the team's zone (`BOOKING_*` vars:
Mon–Fri 09:00–18:00 Europe/Prague, 30 min, 12 h notice, 30-day horizon, 15 min
buffer around busy time), minus busy time read with the Calendar freeBusy API.
Booking re-checks the slot, then creates the event with a Google Meet link and
`sendUpdates=all`, so Google sends the invite. If `PIPEDRIVE_API_TOKEN` is set,
a lead with a note is created too (best effort). A slot taken a moment ago
returns 409 and the page asks the visitor to pick another one.

Setup (Google Workspace admin):

1. Google Cloud console → new project → enable **Google Calendar API**.
2. Create a **service account**, add a JSON key, copy its `client_email` and
   `private_key`.
3. Workspace admin → Security → API controls → **Domain-wide delegation** →
   add the service account's client ID with scope
   `https://www.googleapis.com/auth/calendar`.
4. Pick the Workspace user whose calendar takes the bookings (for example a
   shared `team@aenix.io` user) and, optionally, the calendars whose busy time
   should block slots (each person on the call).

```bash
npx wrangler secret put GOOGLE_SA_KEY        # the private_key PEM
# in wrangler.toml [vars]:
#   GOOGLE_SA_EMAIL = "<client_email>"
#   GOOGLE_IMPERSONATE = "team@aenix.io"
#   GOOGLE_BUSY_CALENDARS = "andrei@aenix.io,timur@aenix.io"   (optional)
npx wrangler deploy
```

The contact page already asks `/api/booking` for times (`booking.endpoint`
in `data/v2/contact.yaml`); zcal is gone from it. Until this Worker is
deployed the calendar shows its load error and the email fallback.
`/contact/?booking=preview` shows demo slots and books nothing. Without the Google
settings the Worker answers in dry run: working-hour slots, no busy check,
no event.

## Test

```bash
node workers/contact/test.mjs           # form → Pipedrive (11 checks)
node workers/contact/test-booking.mjs   # booking → Google (12 checks)
```

No network: Pipedrive and Google are mocked (the JWT is signed with a
throwaway RSA key and verified). Covers validation, CORS, honeypot, dry run,
the Pipedrive call sequence, DST, working hours, busy buffers, the Meet event
and a slot taken between listing and booking.
