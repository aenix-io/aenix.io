# Shortcodes reference — aenix.io

All Hugo shortcodes available in this site, with usage examples. Used in landings, blog posts, and content pages.

For partials (rendered automatically by layouts, not invoked manually), see [layout templates](../layouts/).

---

## Forms

### `{{< pipedrive-form type="..." >}}`

Renders one of the site's forms. The name is historical: the core forms are the site's own markup, sent to aemarket as a headless backend (`data/aemarket.yaml`, contract in aenix-io/aemarket `docs/forms-headless.md`). Only the workshop registrations are still Pipedrive embeds.

| `type` | What it is | aemarket form | Default placement |
|---|---|---|---|
| `discovery` | Contact form (`partials/v2/lead-form.html`) | `discovery` | `/contact/` |
| `demo` | Architecture review (`partials/v2/aemarket-form.html`) | `demo` | not placed yet |
| `partner` | Partner application (`partials/v2/aemarket-form.html`) | `partner` | `/partners/#apply` |
| `course` | Kubernetes Deep Dive enrolment (`partials/v2/aemarket-form.html`) | `course` | `/products/kubernetes-deep-dive/#enroll` |
| `lead-magnet` | Download card (`partials/v2/resource/form.html`); pass `resource="<slug>"` | the resource slug | resource pages |
| `workshop`, `workshop-online` | Pipedrive web form | — | workshop pages |

The copy of `demo`, `partner` and `course` is in `data/v2/forms.yaml`, the contact form's in `data/v2/contact.yaml`, the download card's in `data/v2/resources/download.yaml`. Field keys and option values must match the form in aemarket; the script fetches the form's description on every page view, swaps in aemarket's options if they differ, hides a field the form no longer has and adds one the copy lacks.

The aemarket forms need the 2026 theme's scripts (`v2/js/site.js`, or `v2/js/download.js` for the download card). Add `?form=preview` to a page URL to check a form on a deploy preview: it validates and sends nothing.

---

## Pull-out content (blog + landings)

### `{{< factoid number="..." label="..." source="..." >}}`

Big-number callout, brand-orange accent. Used to anchor an article with a single stat.

```markdown
{{< factoid number="92%" label="of EU financial entities had not completed DORA gap analysis as of January 2025" source="Aenix engagement notes, Q1 2026" >}}

{{< factoid number="3.5×" label="multi-tenant GPU utilisation gain after switching to per-tenant scheduling on Cozystack" >}}
```

The `source` attribute is optional; use it for citation when the number comes from external research.

### `{{< quote author="..." role="..." source="..." >}}...{{< /quote >}}`

Styled pull-quote. Different from markdown `>` blockquote (which we keep for inline quoting inside paragraphs).

```markdown
{{< quote author="Andrei Kvapil" role="Founder, Aenix" >}}
Cozystack is what we wish OpenStack had become — a cloud-in-a-box you can actually operate at scale, with Kubernetes-native ops and a fraction of the operational surface.
{{< /quote >}}
```

Body supports markdown formatting via `markdownify`. Optional `source` attribute renders as a link to original source.

### `{{< spoiler title="..." kind="..." >}}...{{< /spoiler >}}`

Collapsible `<details>` block. Used for term definitions, extended context, code-heavy explanations that casual readers can skip.

```markdown
{{< spoiler title="What is a Tenant CRD in Cozystack?" kind="term" >}}
The `Tenant` CRD carves a multi-tenant cloud into isolated buyer-namespaces with their own quotas, RBAC, and storage. Each tenant gets a Kubernetes namespace plus a budgeted slice of the underlying GPU / CPU / storage pool.
{{< /spoiler >}}
```

**Kinds:** `default`, `term`, `code`.

---

## Inline entity highlighting

### `{{% var "..." kind="..." %}}`

**Note: this is the `%-form` shortcode — used inline within a paragraph, not as a block.**

Coloured chip for variable names, system entities, CRDs, environment variables, file paths. Different colours signal what kind of thing it is.

```markdown
The {{% var "Tenant" kind="crd" %}} CRD is reconciled by the {{% var "cozystack-controller" kind="component" %}} component, which reads {{% var "kubevirt.io/v1" kind="api" %}} and watches manifests under {{% var "/etc/cozystack/" kind="path" %}}, switching mode based on {{% var "COZY_ENV" kind="env" %}}.
```

**Kinds:** `default` (teal), `crd` (purple), `api` (blue), `component` (red), `env` (cyan), `path` (green).

For plain inline code (commands, function names without semantic meaning), use markdown backticks `` `kubectl get pods` `` — not `var`.

---

## Design notes (hidden in production)

### `{{< design-note kind="..." >}}...{{< /design-note >}}`

Visible "DESIGN NOTE" callout for instructions to designers / devs. Hidden in production via `params.hide_design_notes: true` in `hugo.yaml`. Re-enabled per-build with `HUGO_PARAMS_SHOW_DESIGN_NOTES=true` for design-handoff previews.

```markdown
{{< design-note kind="illustration" >}}
Replace this section with an isometric architecture diagram showing the three-tier deployment (HQ / regional / edge), with the OT/IT boundary marked in red.
{{< /design-note >}}
```

**Kinds:** `default`, `illustration`, `chart`, `callout`, `warning`. (Different border colour per kind.)

---

## Placeholders (for early-design content where real content is pending)

### `{{< lorem-block size="..." >}}`

Lorem ipsum paragraphs. Used as filler during early design.

**Sizes:** `short`, `medium`, `long`.

```markdown
{{< lorem-block size="medium" >}}
```

### `{{< placeholder-image width="800" height="450" label="..." >}}`

SVG placeholder with dimensions and optional label, dashed orange "PLACEHOLDER" tag.

```markdown
{{< placeholder-image width="1200" height="630" label="Sovereign AI architecture diagram" >}}
```

### `{{< case-diagram src="..." alt="..." >}}`

Architecture diagram in a case study. The images are drawn by `scripts/generate-case-diagrams.py` (one per case and language, `static/img/case-studies/<slug>-<lang>.webp`); edit the diagram there and re-run the script rather than replacing the file by hand. Put the full description of the architecture in `alt`.

```markdown
{{< case-diagram src="/img/case-studies/private-cloud-in-a-bank-en.webp" alt="Bank private cloud: ..." >}}
```

### `{{< placeholder-quote >}}`

Generic sample customer-quote block. Replaced with real `{{< quote >}}` (with `author=` + `role=`) when permission lands.

### `{{< placeholder-logos count="6" label="..." >}}`

Logo-strip placeholder grid. Replaced with real logos when permission lands.

```markdown
{{< placeholder-logos count="6" label="Customer logos (NDA-protected until mid-2027)" >}}
```

---

## Landing-page-specific shortcodes

### `{{< pairs-with-editions >}}`

Renders the "Pairs with editions" badge / callout / card on landing pages. Reads `pairs_with_editions:` frontmatter array.

**Styles:** `callout` (default), `badge`, `card`.

```markdown
{{< pairs-with-editions style="card" >}}
```

### `{{< cta-row >}}...{{< /cta-row >}}`

Styled CTA-button row. Two-button pattern (primary + secondary).

### `{{< customer-evidence ... >}}`

Renders customer-evidence block from frontmatter. Used on landings where customer-evidence frontmatter is set.

### `{{< seo-blocks >}}` and `{{< seo-faq >}}`

Render visible HTML for `direct_answer`, `quick_facts`, and `faq` frontmatter. Same fields are consumed by JSON-LD partials — single source of truth.

---

## Theme-supplied shortcodes (from `themes/aenix/`)

These exist for backward compatibility with the pre-redesign site. Used on `/about/`, `/oss-contribution/`, and other preserved pages.

- `{{< team >}}` — team grid
- `{{< products-grid >}}` — products grid
- `{{< features >}}` — features list
- `{{< partners >}}` — partner logos
- `{{< community-champions >}}` — community contributor list
- `{{< offices >}}` — office locations grid
- `{{< social-icons linkedin="..." x="..." telegram="..." >}}` — social icons
- `{{< two-cols >}}...{{< /two-cols >}}` — two-column layout
- `{{< spoiler >}}...{{< /spoiler >}}` — pre-existing spoiler (different from new blog spoiler)
- `{{< action-buttons >}}` — action button group
- `{{< cta >}}` — pre-existing CTA shortcode (theme-level)
- `{{< videos >}}` — embedded video grid
- `{{< product-card >}}` — product card

---

## Text that depends on the analytics mode

- `{{% ga-mode "advanced" %}}...{{% /ga-mode %}}` — shown only while that Google Consent Mode (`basic` or `advanced`) is in force. Used in the privacy policy; see [ANALYTICS_CONSENT.md](ANALYTICS_CONSENT.md)

---

## Sources

- New shortcodes: `/layouts/shortcodes/`
- Theme shortcodes: `/themes/aenix/layouts/shortcodes/`
- Partials (auto-rendered, not invoked manually): `/layouts/partials/`
- Styles: `/static/css/aenix-seo-extensions.css` + theme CSS
