# Content operations — aenix.io

Where things live, how to add / change / translate content, and what scripts exist to automate it.

For day-to-day authoring conventions see [`BLOG_AUTHORING.md`](BLOG_AUTHORING.md) (blog posts) and [`PAGE_CREATION_PLAYBOOK.md`](PAGE_CREATION_PLAYBOOK.md) (landings).

---

## Where things live

### Repo layout

```
aenix.io/
├── content/                    # Hugo content tree
│   ├── _index.md              # Homepage (EN)
│   ├── about/                  # About page
│   ├── alternatives/           # 7 alternatives
│   ├── blog/                   # 84 EN blog posts under YYYY/MM/<slug>/
│   ├── case-studies/           # Case studies index
│   ├── compare/                # 4 head-to-head comparisons
│   ├── conferences/            # Conferences page
│   ├── contact/                # Contact page
│   ├── enterprise-support/     # Enterprise Support page
│   ├── industries/             # 12 industries
│   ├── kubernetes-deep-dive/   # Course page
│   ├── migration/              # 4 migration hubs
│   ├── partners/               # Partner Program page
│   ├── pricing/                # Pricing page
│   ├── products/               # Ænix Platform + 5 editions + Cozystack OSS
│   ├── resources/              # 6 lead-magnet resources
│   ├── services/               # 15 services
│   ├── solutions/              # 8 solutions
│   ├── 404.md                  # 404 page
│   ├── oss-contribution.md    # Preserved from legacy site
│   ├── quiz/modern-cloud/      # Preserved from legacy site
│   └── de/impressum/           # German impressum only; the German locale was retired on 2026-11-30
├── layouts/                    # Project-level overrides (these override theme)
│   ├── blog/
│   │   ├── list.html          # Blog index — filters + card grid
│   │   └── single.html        # Blog post — hero + share + body + quiz + related
│   ├── partials/
│   │   ├── blog/              # share-bar, related, quiz partials
│   │   ├── hooks/head-end.html  # entry-point for SEO partial
│   │   └── seo/               # JSON-LD, hreflang, OG, head, pairs-with-editions
│   ├── shortcodes/            # All custom shortcodes (see SHORTCODES.md)
│   ├── 404.html
│   ├── index.html             # Homepage layout (project-level override)
│   └── partials/header.html   # Header with grouped dropdown menu
├── static/
│   ├── css/aenix-seo-extensions.css   # All custom CSS (blog, quiz, factoid, etc.)
│   ├── js/blog-filter.js              # Blog listing filters
│   ├── js/blog-quiz.js                # Quiz interaction
│   ├── js/blog-share.js               # Copy-link button
│   ├── llms.txt                       # AI search index
│   ├── llms-full.txt                  # AI search full-content version
│   └── _redirects                     # Netlify 301s
├── themes/aenix/              # Custom theme (engine-level)
├── docs/                       # This documentation
│   ├── BLOG_AUTHORING.md      # Blog post authoring guide
│   ├── CONTENT_OPERATIONS.md  # This file
│   ├── EXAMPLE_solution_landing.md
│   ├── FRONTMATTER_SCHEMA.md
│   ├── PAGE_CREATION_PLAYBOOK.md
│   └── SHORTCODES.md
├── _archive_legacy/            # Pre-redesign content (not rendered)
├── scripts/validate-frontmatter.sh
├── CLAUDE.md                   # AI assistant binding rules
├── AGENTS.md                   # Same rules, Cursor/Copilot/Cody format
├── .cursorrules                # Same rules, Cursor format
├── hugo.yaml                   # Hugo config (menu, taxonomies, markup, params)
├── netlify.toml                # Netlify build config
└── README.md
```

### Sister repos / folders

- `~/Загрузки/ahrefs research/aenix_seo_research_2026-05-08/` — SEO research workstream
  - `pages/<pack>/landing.md` — source-of-truth for landings
  - `pages/<pack>/article.md` — source-of-truth for companion articles (70 packs)
  - `scripts/map-pages-to-content.py` — maps `pages/<pack>/landing.md` → `content/<path>/_index.md`
  - `scripts/map-articles-to-blog.py` — maps `pages/<pack>/article.md` → `content/blog/YYYY/MM/<slug>/index.md`
  - `scripts/scrape-medium-blog.py` — pulls latest 10 from blog.aenix.io RSS
  - `scripts/import-medium-archive.py` — parses Medium "Download your information" archive
  - `scripts/bootstrap-aenix-repo.sh` — one-shot install of SEO/GEO automation into this repo
- `cozystack.io` repo (sister site, separate GitHub repo) — vendor-neutral CNCF docs

---

## German locale (retired)

The German site was retired on 2026-11-30 (team decision of 2026-11-27). The German pages were deleted; each German URL lives on as an entry in `aliases` on its English twin, so old links and search results land on the English page. The impressum stays at `/de/impressum/` (`content/de/impressum/`, kept in place by a never-rendered `content/de/_index.md`). `scripts/check-content-rules.py` fails on any other page under `content/de/` and on `hreflang_de`.

The German slug map and the hreflang workflow that lived here are in git history (before 2026-11-30).

---

## Adding a new page (full workflow)

### For landings

1. **Author in the research folder**: `pages/<pack>/landing.md` (English only; the German locale was retired on 2026-11-30)
2. **Run mapper**: `python3 scripts/map-pages-to-content.py /path/to/aenix.io`
3. **Verify**: check `content/<section>/<slug>/_index.md` looks correct
4. **Commit + push** on feature branch

### For blog posts

See [`BLOG_AUTHORING.md`](BLOG_AUTHORING.md) — direct authoring in `content/blog/YYYY/MM/<slug>/index.md`.

---

## Adding a new menu item

Menu lives in `hugo.yaml` → `menus.main:` (top nav) and `menus.footer:` (footer). Three patterns:

**Flat menu item:**
```yaml
- name: Pricing
  url: /pricing/
  weight: 50
```

**Submenu (parent + children):**
```yaml
- name: Products
  url: /products/aenix-platform/
  identifier: products
  weight: 10
- name: Public Cloud Edition
  url: /products/aenix-platform/public-cloud-edition/
  parent: products
  weight: 2
```

**Grouped submenu with non-clickable section headings:**
```yaml
- name: Solutions
  url: /solutions/
  identifier: solutions
  weight: 20

- name: Regulatory                   # SECTION HEADING (non-clickable)
  identifier: solutions-regulatory
  parent: solutions
  weight: 10
  params: { heading: true }          # ← marks it as a heading

- name: DORA Compliance               # ACTUAL LINK under the heading
  url: /solutions/dora-compliance/
  parent: solutions-regulatory       # ← references the heading's identifier
  weight: 1
```

The `params.heading: true` flag is detected by `layouts/partials/header.html` (project-level override). Headings render as `<span class="dropdown-group-heading">`, not as `<a>`.

---

## Sovereignty for forms (DACH commercial team)

Pipedrive workspace is owned by Aenix. Five forms are pre-configured (Discovery / Demo / Partner / Course / Lead Magnet). All embed via the `pipedrive-form` shortcode — see [SHORTCODES.md](SHORTCODES.md#pipedrive-forms-live-embeds).

For DACH-specific form configuration (translated fields, regional disclaimers): contact sales@aenix.io. Pipedrive form fields are managed in Pipedrive UI, not in repo code.

---

## When in doubt

- Ask Timur (CEO/COO, timur.tukaev@aenix.io) for content / customer-evidence questions
- Ask Andrei Kvapil (founder) for technical / Cozystack questions
- See `cozystack.io` for technical docs about the underlying CNCF project
