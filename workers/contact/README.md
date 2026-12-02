# Contact form Worker

Receives the aenix.io contact form (`themes/aenix-v2` lead form) and creates
the lead in Pipedrive. Replaces the Pipedrive web-form embed, so the form can
follow the site design and both themes.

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

Then in `data/v2/contact.yaml` set `form.endpoint: /api/contact` and
`form.turnstile_sitekey: <public site key>`. The site switches from the
Pipedrive embed to its own form. Before that, the own form is visible only
with `/contact/?form=preview` and sends nothing.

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

## Test

```bash
node workers/contact/test.mjs
```

No network: Pipedrive is mocked. Covers validation, CORS, honeypot, dry run,
the full Pipedrive call sequence and an upstream failure.
