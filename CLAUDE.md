# CLAUDE.md — aenix.io content / Hugo site

**This file binds AI assistants (Claude Code, Cursor, Copilot, etc.) working on aenix.io. Read it completely before performing any non-trivial action.**

The site is a Hugo static site, published to GitHub Pages by `.github/workflows/hugo.yaml` on every push to `main`; Netlify builds deploy previews for pull requests. Source of truth: this Git repo. Theme: `themes/aenix/` (custom). Project-level overrides live in `/layouts/`, `/static/`, and `/content/`.

---

## Project mission

**aenix.io** is the commercial site for Aenix — the open-core company behind Cozystack (CNCF Sandbox project; its CNCF Incubating application is in due diligence). Site goals:

1. Capture organic search traffic for cloud-platform / sovereign-cloud / DORA / NIS2 / VMware-exit / AI infra queries
2. Be cited by AI search engines (ChatGPT, Perplexity, Google AI Overview, Claude, Gemini) when prospects ask cloud-architecture questions
3. Convert qualified visitors to discovery calls via the site's forms (sent to aemarket) and the booking calendar (book.aenix.io)

Every page should serve at least one of these goals.

---

## Current site state (as of 2026-05-11)

- **5 product editions** under `/products/aenix-platform/` — Public Cloud / ISP / Enterprise / IDP / AI/ML
- **8 solutions** under `/solutions/` — DORA / NIS2 / Data sovereignty / Sovereign AI / Cloud repatriation / Cost optimization / Hybrid cloud / Developer self-service
- **15 services** under `/services/`
- **12 industries** under `/industries/`
- **7 alternatives** under `/alternatives/` (vs VMware / OpenStack / Proxmox / OpenShift / Nutanix / Backstage)
- **4 compare** pages under `/compare/`
- **4 migration hubs** under `/migration/`
- **6 lead-magnet resources** under `/resources/`
- **DE locale withdrawn on 2026-12-03** (site owner's URL-map decision). Every former `/de/` URL is a redirect stub to its English counterpart, generated from `data/redirects/de.yaml` by `content/de/_content.gotmpl`. Do not add German pages; the German counts below are historical.
- **Blog** at `/blog/` — 108 posts, native Hugo blog (not Medium RSS pull):
  - 70 companion articles paired with landing pages (cannibalization-safe, shifted parent_topic)
  - 14 long-form companion articles (May 2026, ~2k words each)
  - 24 imported Medium archive posts (Aug 2024 – Apr 2026)
  - 12 stubs (`external_only: true`) waiting for Andrei Kvapil's Medium archive
  - 24 DE companion articles
- **80 quizzes** (5 questions × ~80 posts, EN + DE)
- **Site forms sent to aemarket** (headless backend, `data/aemarket.yaml`): contact (discovery), partner, course, demo, the six resource downloads and the AenixCon CFP (`static/con/cfp.html`). Workshop registrations are still Pipedrive web forms; call booking stays on book.aenix.io

---

## Preserved pages (DO NOT touch without explicit request)

These were on the legacy site before the redesign and remain authoritative:

- `/blog/` — Hugo native blog content (not the old Medium-RSS loader)
- `/oss-contribution/` — manually maintained OSS contribution report
- `/quiz/modern-cloud/` — existing standalone quiz (separate from blog quizzes)

Legacy content from before redesign is archived (not rendered) at `/home/.../aenix.io/_archive_legacy/` — git history preserved for reference.

---

## Hard rules — non-negotiable

### Rule 1 — Customer evidence requires permission

Tier-1 evidence (named customer + quote + logo) requires written permission. **No Tier-1 evidence is currently published.** Tier-1 European bank engagements: NDA-protected until **mid-2027** as NDAs expire.

Hosting customers publicly listed on aenix.io (GoHost.kz, HDReady, Beby Cloud, HiKube, UseTech, Cloupard, Cloudsy) require per-use Timur sign-off for new content. Don't assume permission from "publicly listed elsewhere."

**Beeline Kazakhstan / Hyper Cloud — Aenix did NOT participate.** Never reference under any framing.

Many landing pages contain literal `{{LOGOS}}`, `{{QUOTE_1}}`, `{{QUOTE_X}}`, `{{NAMED_CASE_STUDIES_LIST}}` placeholders. These are intentional — they will be filled by the design / content team when permissions land. Do not invent or remove them without instruction.

### Rule 2 — `{{ partial "seo/head.html" . }}` must stay invoked

`layouts/partials/hooks/head-end.html` MUST contain `{{ partial "seo/head.html" . }}`. This is the single entry point for canonical, JSON-LD, hreflang, OG / Twitter meta, and stylesheet links (including `aenix-seo-extensions.css`). Removing it silently breaks SEO across every page.

### Rule 3 — `static/llms.txt` and `static/llms-full.txt` are mandatory

The llms.txt files at site root are how AI search engines (Anthropic, OpenAI, Perplexity, Google AI Overview) discover what aenix.io is about. They are not optional. When adding a major new landing or top-30 blog post, update `static/llms.txt` to reflect it.

### Rule 4 — No German pages (DE locale withdrawn 2026-12-03)

The German site was withdrawn. `content/de/` holds only `_index.md` (the `/de/` → `/` redirect) and `_content.gotmpl`, which generates one redirect stub per former German URL from `data/redirects/de.yaml` (`from` = old German URL, `to` = the final English page, never another redirect). Do not add German pages or `hreflang_de`. When an English page that is a redirect target is withdrawn, update its rows in `data/redirects/de.yaml` too. The old DE slug map in `docs/CONTENT_OPERATIONS.md` is kept for reference only.

### Rule 5 — CNCF vendor neutrality (cozystack.io specifically)

This rule applies to the sister site `cozystack.io`, NOT aenix.io. But mentioned here for completeness: cozystack.io is a CNCF project, vendor-neutral. No funnel-links to aenix.io. No "talk to sales" CTAs. No commercial copy. aenix.io can link freely TO cozystack.io.

### Rule 6 — No emoji in headlines or body text

Aenix is enterprise B2B sales. Emoji break credibility for the audience (CIO / CTO / VP Engineering / compliance teams). Exception: status indicators in tooling scripts. Engineering team prefers concise prose over hype-driven copy.

### Rule 7 — Commit messages, PRs, and content in English only

The site itself is bilingual (EN + DE in `/content/` and `/content/de/`), but git history and developer comms are English. Never commit Russian to git. (Russian is fine in private chat with Timur.)

### Rule 8 — Never claim AI authorship in PRs or commits

Every commit carries exactly one trailer `Assisted-by: LLM` followed by `Signed-off-by` (`git commit -s`). Never add `Co-Authored-By: Claude`, model or vendor names, `Claude-Session` lines, or `🤖 Generated with Claude Code` headers — not in commits, PR descriptions, issues, comments, code or content.

### Rule 9 — Cannibalization-safe pairs

Every landing page that has a companion blog article must use a *shifted parent_topic*. Landing owns one head term; article owns adjacent / sub-topic / informational term. Existing pairs were validated through Ahrefs `keywords-explorer-overview` queries. When adding new pairs, run the same check (`parent_topic` field must differ).

### Rule 10 — GEO frontmatter on every new landing page (mandatory, automatic)

Site goal #2 is being cited by AI search engines. Every **new** landing page (`solution-landing`, `services-landing`, `industry-landing`, `compare`, `alternative`, `migration-hub`, `lead-magnet`, `product`) MUST ship with GEO frontmatter from the start — do this without being asked:

- `direct_answer:` — one bold, citation-ready paragraph (75-150 words): *what it is, who it's for, how Aenix helps*.
- `quick_facts:` — 5-7 `label`/`value` bullets (+ optional `quick_facts_source`).
- `faq:` — **minimum 4** `q`/`a` entries (powers visible FAQ **and** FAQPage JSON-LD from one source).
- `description:` ≤ 160 chars. `primary_keyword` + `secondary_keywords`. `images: ["img/og/<slug>.png"]` (generate via `scripts/generate-og-cards.py`).

**Rendering is automatic — do NOT hand-place the blocks.** `_default/single.html` and the theme `_default/list.html` auto-inject `direct_answer` + `quick_facts` (top of content) and `faq` (bottom) via partials `seo/geo-intro.html` + `seo/geo-faq.html`. The `{{< seo-blocks >}}` / `{{< seo-faq >}}` shortcodes are thin wrappers over the same partials — only for pages whose template doesn't auto-inject; using them on an auto-injected page double-renders.

**`page_type` is auto-assigned by section** via the `cascade` block in `hugo.yaml` (EN + DE slugs). New pages under an existing section inherit it; set `page_type` in frontmatter only for an exception or a new section (then add a cascade entry). FAQPage JSON-LD and validation live in `layouts/partials/seo/head.html`.

**Validation is HARD-FAIL (since the 2026-06 GEO backfill).** A landing-type page missing `direct_answer`, `quick_facts`, or `faq` (≥4) calls `errorf` → the Hugo build fails (the production deploy and the Netlify preview are blocked). This is intentional: the GEO standard cannot silently regress. So a new landing page WITHOUT these three fields will break the build — add them when you create the page. `page_type` (non-content kinds default to flag-page) and `description` length/absence remain warn-level. All EN (66) and DE (66) landing pages are backfilled; the only residual warnings are on the preserved pages `/oss-contribution`, `/quiz`, `/quiz/modern-cloud` (do not touch — see Preserved pages).

When a new top-30 page ships, also add it to `static/llms.txt` (Rule 3).

---

## Content rules (enforced by CI)

`scripts/check-content-rules.py` runs on every pull request (job "Content rules" in `.github/workflows/seo-validation.yml`). Errors fail the PR; warnings show up as annotations on the diff. Run it before you push:

```bash
python3 scripts/check-content-rules.py                  # whole site + warnings for files changed vs origin/main
python3 scripts/check-content-rules.py --base origin/x  # compare against another branch
```

1. **English only (locale parity retired).** Until 2026-12-03 every page shipped in English and German. The German site is withdrawn (Rule 4), so new pages and posts are English only and carry no `hreflang_de`; the locale-parity rule in the checker is off (`LOCALE_PARITY = False`) and `data/locale-parity-exceptions.yaml` is dormant.
2. **Authors.** Every blog post has `author:` from `data/authors.yaml`, the same in EN and DE; "Aenix Team" is not allowed.
   - **Timur Tukaev** — the paleocomputing series, "the inevitable future of Kubernetes", all news, business and SEO materials, release announcements.
   - **Andrei Kvapil** — deep technical articles.
3. **Canonical facts.** Pages follow **`docs/CANONICAL_FACTS.md`** (company and legal data, product names, certifications and conformance, GPU facts, commercial terms with `data/pricing.yaml` as the single source, timelines, wording). Ruled-out phrases fail CI ("NVIDIA-validated", "team behind Cozystack", "DORA/NIS2 compliant", "−20%" for annual billing, "CNCF Slack", the old address, …). For a legitimate use — a deliberately wrong quiz answer, an FAQ question answered "no" — mark the line: `<!-- content-rules: allow <rule-id> -->` in Markdown, `# content-rules: allow <rule-id>` at the end of a front-matter line.
4. **Quizzes.** Every question has exactly one `correct: true`.
5. **Warnings on changed files:** title (or `seo_title`) outside 30–65 characters, description outside 70–160.

For a new post or page, the project skill `.claude/skills/new-content/` walks through the whole flow.

---

## Content type taxonomy

Blog post `type:` frontmatter values (Hugo taxonomy `types`):

- **article** — long-form analytic / opinion / explainer (default for landing companions)
- **tutorial** — how-to / step-by-step / migration playbook
- **news** — event invitations, recognitions, release announcements, recurring updates
- **announcement** — version releases (Cozystack v1.0, v1.3, etc.) and major product / company news
- **case-study** — customer success story (placeholder — not in use until NDAs expire)
- **opinion** — POV / commentary (used sparingly)

**Quiz targeting:** quizzes go on `article` and `tutorial` posts only. `announcement` / `news` posts are excluded (events don't warrant a quiz). 9 posts were reclassified during the quiz pass — release announcements, webinar invites, recognitions moved from `article` to `news`.

Blog post `topics:` frontmatter values are open taxonomy. Current top topics: Cozystack, Kubernetes, Multi-tenancy, Sovereignty, NIS2, DORA, Platform Engineering, VMware, AI/ML, Observability, KubeVirt, CNCF, Talos, GPU, LINSTOR, Financial Services. See actual distribution at `/topics/`.

---

## Shortcodes (see docs/SHORTCODES.md for full reference)

**Forms:**
- `{{< pipedrive-form type="discovery" >}}` — discovery / demo / partner / course / lead-magnet: the site's own forms, sent to aemarket (`data/aemarket.yaml`); workshop types are still Pipedrive

**Pull-out content:**
- `{{< factoid number="92%" label="..." source="..." >}}` — big-number callout
- `{{< quote author="..." role="..." >}}...{{< /quote >}}` — styled pull-quote
- `{{< spoiler title="..." kind="term" >}}...{{< /spoiler >}}` — collapsible details block

**Inline:**
- `{{% var "Tenant" kind="crd" %}}` — colored entity-name chip. Kinds: default / crd / api / component / env / path

**Design-process:**
- `{{< design-note kind="illustration" >}}...{{< /design-note >}}` — hidden in production via `params.hide_design_notes: true` in `hugo.yaml`. Visible only when explicitly enabled.
- `{{< lorem-block size="medium" >}}` — lorem ipsum placeholder
- `{{< placeholder-image width="800" height="450" label="..." >}}` — SVG placeholder
- `{{< placeholder-quote >}}` — placeholder quote block
- `{{< placeholder-logos count="6" >}}` — placeholder logo strip

**Blog-only:**
- Quiz rendered automatically from frontmatter `quiz:` block — no shortcode needed
- Share bar / related posts / companion-landing back-link rendered automatically by `layouts/blog/single.html`

---

## Adding a new blog post

Quickest path (for native Hugo blog, NOT for Medium-republished content):

```bash
mkdir -p content/blog/$(date +%Y/%m)/your-slug-here/
$EDITOR content/blog/$(date +%Y/%m)/your-slug-here/index.md
```

Minimum frontmatter:
```yaml
---
title: "Your post title"
description: "150-160 character description for OG and search results"
date: 2026-05-11
author: "Timur Tukaev"  # or "Andrei Kvapil"; see "Content rules" above
type: "article"        # article / tutorial / news / announcement / case-study / opinion
topics: ["Cozystack", "Kubernetes", "..."]
language: "en"
companion_landing: "/products/aenix-platform/..."  # optional, renders back-link card
companion_label: "See ISP Edition →"               # optional, customises back-link text
cover_image: "..."     # optional; scripts/generate-blog-covers.py draws one if missing
---

Body in markdown. Use the shortcodes above for callouts.
```

For full conventions, see `docs/BLOG_AUTHORING.md`. For quiz authoring, see same doc § "Adding a quiz".

---

## Adding a new landing page

Two paths:

1. **Re-mapping from source folder**: source content lives in `/home/.../Загрузки/ahrefs research/aenix_seo_research_2026-05-08/pages/<pack>/landing.md`. Re-run `scripts/map-pages-to-content.py` (in the research folder) targeting this repo. This is the canonical source-of-truth path for landings.

2. **Direct authoring in Hugo content/**: create `content/<section>/<slug>/_index.md` with minimum frontmatter:
   ```yaml
   ---
   title: "..."
   description: "..."
   language: "en"
   related_pages: [...]
   ---
   ```

Path 1 keeps landing source-of-truth aligned with the SEO research repo; Path 2 is for ad-hoc / direct edits.

No German version: the DE locale was withdrawn on 2026-12-03 (Rule 4).

---

## Hugo build + preview

Local:
```bash
hugo server -D
# http://localhost:1313/
```

Production-like build:
```bash
hugo --gc --minify --logLevel info
```

Production: `.github/workflows/hugo.yaml` builds with Hugo 0.160.1 (the version pinned there; a newer local Hugo can behave differently) and deploys to GitHub Pages on every push to `main`. Netlify (`netlify.toml`) builds a deploy preview for each pull request; Netlify-only files such as `static/_redirects` have no effect in production, where redirects are Hugo `aliases:`.

---

## When you're stuck

- Schema / frontmatter question → `docs/FRONTMATTER_SCHEMA.md`
- Content authoring → `docs/BLOG_AUTHORING.md` and `docs/PAGE_CREATION_PLAYBOOK.md`
- Shortcode reference → `docs/SHORTCODES.md`
- DE locale operations → `docs/CONTENT_OPERATIONS.md`
- Customer evidence permission → ask Timur (CEO/COO, timur.tukaev@aenix.io)
- Architectural decision → ask Timur
- Cozystack technical question → docs at `cozystack.io/docs` or ask Andrei Kvapil

---

## Working with this repo using AI assistants

If you're a future Claude / GPT / Cursor agent picking this up:

1. **Read this file first** (you're here).
2. **Read `docs/CONTENT_OPERATIONS.md`** for the where-things-live map.
3. **Read `docs/SHORTCODES.md`** before using or adding shortcodes.
4. **Read `docs/BLOG_AUTHORING.md`** if writing blog content.
5. **Check `_archive_legacy/`** before adding anything that might have a predecessor.
6. **Don't push to `main`** — work on `feat/new-site-content` or feature branches off it.
7. **Don't invent customer logos / quotes.** Leave the `{{LOGOS}}` / `{{QUOTE_X}}` placeholders until permission lands.
8. **Don't claim AI authorship** anywhere. Commits end with the single trailer `Assisted-by: LLM` before `Signed-off-by`; no `Co-Authored-By: Claude`, no model or tool names.

---

*This file is the law for AI assistants. Engineers, please respect it too.*

*Maintained by the content workstream. Last updated 2026-05-11.*
