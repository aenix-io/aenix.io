---
name: aenix.io v2
description: Ænix 2026 redesign. Dark-first site with a light theme, Nunito Sans, one action blue, cyan-to-violet gradients.
---

# Design System: aenix.io v2

This file covers the 2026 redesign, the Hugo theme `themes/aenix-v2` (listed first in `hugo.yaml`: `theme: [aenix-v2, aenix]`). Pages that have not been redesigned yet still render with the legacy theme `themes/aenix` (dark only, Inter). This document does not cover that theme.

Sources of truth:
- **Layout, visuals and copy:** the Figma file `bRZJmxBrjLdghYBYHWQmDb` ("Ænix - Полный редизайн").
- **Values:** `themes/aenix-v2/assets/v2/css/tokens.css`. Every value below comes from that file, or from the component file named next to it.
- **Copy:** data files, one per page: `data/v2/<page>.yaml`, `data/v2/products/*.yaml` and `data/v2/cases/*.yaml`. Templates never hard-code copy.

## 1. Overview

**Creative North Star: "The Control Room"**

The site is a quiet night-navy instrument panel, and the claims on it are bold. Dark is the default. Light is a full peer theme behind the header toggle, and the visitor's choice is stored. Headlines are set in heavy Nunito Sans (800 to 900) with tight tracking, which makes the voice confident and engineered. Blue `#0971eb` is the one action colour. Cyan and violet appear only in gradient accent phrases, glows and diagram light.

Motion is expressive but purposeful. Every effect gives feedback, shows orientation, or shows the platform assembling. Examples: the press scale, the cursor spotlight on cards, scroll reveals, the sliding tab indicator, the hero diagram building layer by layer, the travelling light on the main CTA, the circular theme-switch reveal and cross-page View Transitions. All of it is switched off under `prefers-reduced-motion`.

The system rejects what PRODUCT.md calls "the generic SaaS landing page: template gradients, identical icon-heading-text card grids, hero-metric-CTA scaffolding". It also rejects emoji and hype copy.

**Key Characteristics:**
- Two themes from one set of semantic tokens. Components never read raw hex.
- Depth comes from tonal surfaces and 1px borders. Shadows are soft. Glow is reserved for the primary action.
- Kickers and gradient accent phrases are the designer's signature.
- Short button labels, at most 3 words.
- One icon set: Lucide, stroke 1.75, `currentColor`.

**Layout tokens**

| Token | Value | Use |
|---|---|---|
| `--container` | `1248px` | `.container` = `min(100% - 2 * var(--gutter), var(--container))` |
| `--gutter` | `clamp(24px, 5vw, 96px)` | Page side margin |
| `--section-y` | `clamp(64px, 3rem + 3.4vw, 96px)` | `.section` block padding |
| `--space-2xs` … `--space-3xl` | 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64px | Figma spacing steps. In use: `-s`, `-l` and `-3xl`. Page files mostly use Figma px values directly. |
| `scroll-padding-top` | `96px` | Anchor jumps clear the 84px sticky header |

Recurring breakpoints: 560px (header demo button appears, forms go two-column), 900px (footer four columns), 960px (split section heads), 1024px (desktop nav replaces the burger). Page sizes scale between the Figma 1440 and 390 frames with `clamp()`.

**Motion tokens**

| Token | Value | Use |
|---|---|---|
| `--dur-press` | 120ms | Press scale (`.btn` 0.97, `.icon-btn` 0.94) |
| `--dur-fast` | 180ms | Colour, border and background hovers, icon nudges |
| `--dur-base` | 260ms | Shadows, card transitions, theme colour fade, panel transform |
| `--dur-slow` | 420ms | Spotlight fade, FAQ height, mobile sheet, theme-toggle icon swap |
| `--dur-enter` | 720ms | Hero entrance, consent banner |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Default (quint) |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entrances: panels opening, sheet, hero rise |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Mobile sheet closing |

Motion behaviours:
- **Hero rise:** each element rises 18px and un-blurs from 6px, staggered from 60 to 320ms.
- **Scroll reveal:** `[data-reveal]` children rise 24px and un-blur from 4px on `animation-timeline: view()`. Children 2 to 4 are offset by 6% of the entry range each. Content stays visible where scroll-driven animation is unsupported.
- **Page transitions:** `@view-transition { navigation: auto; }`. The old page fades out over 160ms. The new page rises 8px over 320ms. The header has its own `view-transition-name`, so it stays put.
- **Theme switch:** a circular `clip-path` reveal from the toggle, 560ms (site.js).
- **Reduced motion:** all animations and transitions drop to 0.01ms. View transitions are off. Smooth scroll applies only under `no-preference`. The theme switches instantly.

**Delivery:** `partials/v2/head.html` concatenates `tokens.css`, `base.css`, `header.css`, `footer.css` and the page files into one minified, fingerprinted `v2/css/site.css`. An inline script sets `<html data-theme>` before the stylesheet loads. It reads `localStorage["aenix-theme"]` and defaults to dark, so light visitors never see a dark flash. The latin Nunito woff2 file is preloaded. `meta[name=theme-color]` follows the theme: `#0b1020` in dark, `#ffffff` in light.

## 2. Colors

The palette is night navy and white, with one action blue. Cyan and violet live only in gradients and glows.

**Brand (theme-independent).** These are not used for UI roles, only for the selection tint and the window dots in product screenshots.

| Token | Value |
|---|---|
| `--brand-blue` | `#0971eb` |
| `--brand-cyan` | `#01a5ff` |
| `--brand-violet` | `#661be1` |

**Semantic roles.** Dark values are on `:root` and `:root[data-theme="dark"]`. Light values are on `:root[data-theme="light"]`.

| Role | Token | Dark (default) | Light |
|---|---|---|---|
| Page | `--surface-page` | `#0b1020` | `#ffffff` |
| Alternate section | `--surface-subtle` | `#101729` | `#f5f7fa` |
| Card | `--surface-card` | `#151d30` | `#ffffff` |
| Card hover | `--surface-card-hover` | `#19233a` | `#f8fbff` |
| Accent tint (icon tiles, date tiles, active tab) | `--surface-accent` | `#18314e` | `#eaf4ff` |
| Inset (unused) | `--surface-inset` | `#0d1426` | `#eef3fa` |
| Header glass | `--surface-header` | `rgb(11 16 32 / 0.72)` | `rgb(255 255 255 / 0.78)` |
| Border | `--border-default` | `#2a3750` | `#dce5f1` |
| Hairline | `--border-subtle` | `#1e2940` | `#e9eef5` |
| Border hover | `--border-strong` | `#3a4a68` | `#c6d2e3` |
| Headings | `--text-heading` | `#f1f5ff` | `#111b31` |
| Body | `--text-body` | `#b7c4dc` | `#4b5972` |
| Muted | `--text-muted` | `#8f9db8` | `#5d6981` |
| Link | `--text-link` / `--text-link-hover` | `#8fc8ff` / `#c2e0ff` | `#075dbf` / `#054a99` |
| Kicker, icon-tile glyph | `--text-accent` | `#3b9bff` | `#0971eb` |
| Icons | `--icon-default` / `--icon-muted` | `#dee9fc` / `#a7b5cd` | `#243451` / `#66728a` |
| Primary fill | `--action-primary` | `#0971eb` | `#0971eb` |
| Primary hover | `--action-primary-hover` | `#0969df` | `#095abb` |
| Primary press | `--action-primary-press` | `#0862cc` | `#0754b0` |
| On primary | `--on-primary` | `#ffffff` | `#ffffff` |
| Secondary fill | `--action-secondary-bg` | `var(--surface-card)` | `#ffffff` |
| Secondary border | `--action-secondary-border` | `#34445f` | `#cfd9e8` |
| Secondary, nav and menu hover | `--action-secondary-hover` | `rgb(241 245 255 / 0.06)` | `#f3f7fd` |
| Chip | `--chip-bg` / `--chip-text` | `#18314e` / `#8fc8ff` | `#eaf4ff` / `#075dbf` |
| Focus ring | `--focus-ring` | `#75b4ff` | `#0870e5` |
| Spotlight wash | `--spotlight` | `rgb(70 150 255 / 0.12)` | `rgb(9 113 235 / 0.06)` |
| Spotlight border | `--spotlight-border` | `rgb(120 185 255 / 0.45)` | `rgb(9 113 235 / 0.35)` |
| Blue glow | `--glow-blue` | `rgb(9 113 235 / 0.35)` | `rgb(9 113 235 / 0.18)` |
| Violet glow (unused) | `--glow-violet` | `rgb(102 27 225 / 0.35)` | `rgb(102 27 225 / 0.14)` |

**Accent gradients.** These are the gradient phrases in headings, applied with `background-clip: text` and `padding-bottom: 0.06em` so descenders are not clipped. They are page-scoped tokens, declared per theme.

| Token (file) | Dark | Light | Used on |
|---|---|---|---|
| `--accent-gradient` (home.css) | `90deg, #6fd0ff 0%, #3d97ff 46%, #6a5cf2 100%` | `90deg, #0a9cf0 0%, #0971eb 50%, #5b2fe0 100%` | Home hero accent line |
| `--offer-accent` (product.css) | `100deg, #91dbeb 0%, #75bce4 30%, #4796ea 62%, #6080ef 80%, #796af4 100%` | `100deg, #0aa6d6 0%, #0a8fe0 30%, #0971eb 62%, #3f5fe6 80%, #5b40e0 100%` | Product, pricing, cases, events, and `.rs-accent` on resources, about, partners and certification |
| `--blog-accent` (blog.css) | `90deg, #4796ea 0%, #6080ef 48%, #796af4 100%` | `90deg, #367bd4 0%, #4477df 24%, #4158d4 48%, #3e3aca 76%, #3c1bbf 100%` | Blog featured title, article H1 |

Status colours are hard-coded in component files, not taken from tokens:
- Form errors: `#ff8a8a` (dark) and `#c62828` (light).
- Blog "no" marks: `#fca5a5` and `#b91c1c`.
- Blog "ok" marks: `#34d399` and `#047857`.

**The No-Orange Rule.** Orange, amber and other warm accents are forbidden anywhere on the site. Accents come from the brand blue, cyan and violet. Red is allowed only for errors and "no" marks.

**The Semantic-Token Rule.** Components read semantic tokens, never raw hex. A new page-scoped token, such as `--arch-*`, `--offer-*` or `--blog-*`, is declared twice at the top of its page file: once in the `:root, :root[data-theme="dark"]` block and once in the `:root[data-theme="light"]` block.

**The White-on-Blue Rule.** Every fill that carries white text keeps at least 4.5:1 contrast. The dark-theme `--action-primary-hover` is `#0969df`, not the UI Kit's `#2387f3`. White on `#2387f3` is only 3.6:1, while white on `#0969df` is 5.1:1. The hover goes a step darker, and the blue glow carries the lift. This deviation from the Figma UI Kit is deliberate; do not change it back. The light-theme hover `#095abb` matches the UI Kit.

## 3. Typography

**Font:** Nunito Sans, a variable font with weights 200–1000. It is self-hosted at `/v2/fonts/nunito-sans-var-latin.woff2` and `-latin-ext.woff2` with `font-display: swap`. Fallback: "Nunito Sans Fallback", which is local Arial with `size-adjust: 101%`, `ascent-override: 101%`, `descent-override: 35%` and `line-gap-override: 0%`, so the font swap does not shift lines. After that comes `system-ui`.
**Mono:** `ui-monospace, "SF Mono", "JetBrains Mono", Menlo, monospace`, used for code in articles.

**Character:** a rounded, friendly sans pushed to Black and ExtraBold, with tight negative tracking. It reads as approachable engineering, not corporate.

| Role | Class / token | Size (1440 → 390) | Line height | Tracking | Weight |
|---|---|---|---|---|---|
| Display | `.t-display` | `clamp(2.875rem, 1.95rem + 3.9vw, 4.75rem)` (76 → 46px) | 1.05 | -0.055em | 900 |
| Section | `.t-section` | `clamp(2.3125rem, 1.85rem + 1.95vw, 3.375rem)` (54 → 37px) | 1.07 | -0.037em | 800 |
| Card | `.t-card` | `clamp(1.375rem, 1.2rem + 0.7vw, 1.75rem)` (28 → 22px) | 1.18 | -0.021em | 800 |
| Lead | `.t-lead` | `clamp(1.0625rem, 0.98rem + 0.4vw, 1.25rem)` (20 → 17px) | 1.55 | — | 400 |
| Body | `--fs-body` | 1rem (16px) | 1.5625 (25px) | — | 400 |
| Small | `--fs-small` | 0.875rem | — | — | — |
| Caption | `.t-caption` | 0.8125rem (13px) | 1.46 | — | 700 |
| Label / kicker | `.t-label` | 0.75rem (12px), uppercase, `--text-accent` | 1.42 | 0.1375em | 800 |
| Nav | `--fs-nav` | 0.9375rem (15px) | 20px | — | 700 |
| Button | `--fs-button` | 0.9375rem (15px) | 20px | — | 800 |

Page heroes set local clamps between the Figma frames: events H1 runs from 32 to 44px, about H1 from 38 to 66px. Headings `h1`–`h4` use `text-wrap: balance`, while `p` and `li` use `pretty`. `html` sets `hanging-punctuation: first last`.

**The No-Split Hyphen Rule.** A hyphenated word never breaks at a line end. Pass headings, labels and short copy through `partial "v2/nobr.html"`. It escapes the text and wraps every `\S+-\S+` in `<span class="nobr">` (`white-space: nowrap`). Watch descendant selectors such as `h1 span { display: block }`, which would also catch these spans.

**The Signature Rule.** The kickers (small uppercase eyebrows) and gradient accent phrases are the designer's own handwriting. Keep every one that Figma has, and add none where Figma has none. Never strip them because a design skill calls them "AI slop". Kicker copy lives in data (`kicker:` keys). Some page families use the sentence-case `.rs-eyebrow` (13px, 800, 0.058em, `--text-link`) instead of `.t-label`.

## 4. Elevation

Elevation is a hybrid. Depth comes first from tonal layering: page, then subtle section, then card, card hover and accent tint, all separated by 1px borders. Shadows are long, soft and low-opacity. The light theme tints them with navy `rgb(16 32 64)`. Glow is reserved for the primary button and the signal ring.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--shadow-card` | `0 1px 0 rgb(255 255 255 / 0.03) inset, 0 12px 32px -18px rgb(0 0 0 / 0.6)` | `0 1px 2px rgb(16 32 64 / 0.04), 0 10px 28px -18px rgb(16 32 64 / 0.22)` | Every `.card` |
| `--shadow-float` | `0 24px 60px -20px rgb(0 0 0 / 0.7), 0 0 0 1px rgb(255 255 255 / 0.04)` | `0 24px 60px -24px rgb(16 32 64 / 0.28), 0 0 0 1px rgb(16 32 64 / 0.05)` | Dropdown panels, consent banner |
| Primary hover glow | `0 8px 24px -8px var(--glow-blue)` | same | `.btn--primary:hover` |

Stacking layers: `--z-raised` 1, `--z-sticky` 50 (header), `--z-dropdown` 60, `--z-overlay` 80, `--z-modal` 90, `--z-toast` 100 (skip link).

**The Floating Glass Rule.** Backdrop blur belongs only to things that float over content:
- The header, once the page scrolls or a menu is open: `--surface-header` with `blur(20px) saturate(1.5)`.
- The consent banner: card fill at 88% with `blur(18px) saturate(1.4)`.
- Dialog backdrops: `rgb(4 8 18 / 0.55)` with `blur(2px)`.
- The architecture-diagram layers that Figma draws as glass: `blur(6px–9.5px)` over `--arch-glass` gradients.

Content cards stay opaque.

## 5. Components

### Buttons
- **Shape:** `--radius-control` (10px). Minimum height 46px, padding 12px 20px, gap 8px. Label 15px/20px at weight 800, no wrapping. `.btn--sm` is 40px high with 16px side padding.
- **Primary:** `--action-primary` fill with `--on-primary` text. Hover switches to `--action-primary-hover` and adds the blue glow. Active uses `--action-primary-press`. Every `.btn` scales to 0.97 on press.
- **Secondary:** `--action-secondary-bg` fill with `--text-heading` label and a 1px `--action-secondary-border`. Hover uses `--action-secondary-hover` with `--border-strong`.
- **Signal (`.btn--primary.btn--signal`):** the signature CTA, a light travelling around the edge (the Nordcraft prompt-bar recipe, recoloured to Ænix blue).
  - `::before` is a 1px ring masked out of a conic gradient: `rgb(143 200 255 / 0.12)`, then `#8fd4ff` at 50°, `#5aa8ff` at 90°, then faint again. Opacity 0.85.
  - `::after` is the same gradient blurred 14px at `inset: -10px`. Opacity 0.22, rising to 0.45 on hover.
  - `@property --ring-angle` spins 360° in 6s, linear.
  - Used only on hero-level primaries: home hero, pricing, course and certification. Under reduced motion the ring stays as a static gradient.
- **Labels:** at most 3 words, verb plus object ("Book a call", "Request a quote"). In-page demo buttons may keep the mockup wording ("Open the IDP demo"). The header CTA stays "Live demo".

### Links and chips
- **Arrow link (`.link-arrow`):** 13px at weight 800 in `--text-link`, with a 14px Lucide arrow. On hover, the up-right arrow moves 2px up and right; the `--forward` variant moves 3px right. Body links change colour from `--text-link` to `--text-link-hover` with no underline. Article prose underlines its links.
- **Chip (`.chip`):** pill (`--radius-pill`), padding 3px 9px, 11px/16px at weight 800, tracking 0.06em, `--chip-bg` with `--chip-text`.
- **Form choice chip (`.lead-chip`):** 38px pill on `--surface-subtle`. When checked it switches to `--surface-accent` and `--text-link` and draws a tick.

### Cards
- **Base (`.card`):** 1px `--border-default`, `--radius-card` (14px), `--surface-card` and `--shadow-card`, transitions at `--dur-base`. On `.card--link`, hover switches the border to `--border-strong`.
- **Cursor spotlight (`[data-spotlight]`):** approved by the owner as exactly the intended effect; do not tone it down. It runs on fine pointers only.
  - site.js writes `--mx` and `--my` on `pointermove`, throttled with `requestAnimationFrame`.
  - `::before` is the inner wash: `radial-gradient(420px circle …, var(--spotlight), transparent 60%)`.
  - `::after` is a 1px border light, `radial-gradient(260px circle …, var(--spotlight-border), transparent 65%)`, masked to a ring.
  - Both fade in over `--dur-slow`.
  - Add it to every new card surface.
- **Whole-card link:** put `.card__stretch` on the heading link. Its `::after` covers the card at `--z-raised`. Other links and buttons in the card sit at z-index 2 and stay clickable above the spotlight.
- **Icon tile (`.icon-tile`):** 36px, radius 9px, `--surface-accent`, 18px glyph in `--text-accent`. The `--lg` size is 45px with radius 10px and a 23px glyph. Inside nav panels, hover lifts the tile 1px and mixes 24% action blue into its fill.

### Section heads
`partial "v2/section-head.html"` renders an optional kicker (`.t-label`), a `.t-section` H2 with an id, and an optional `.t-lead` intro capped at 40ch. With an intro, from 960px the head becomes a split grid (`1fr minmax(280px, 400px)`) aligned to the bottom. Bottom margin is `clamp(32px, 3vw, 48px)`. Sections alternate between `--surface-page` and `.section--subtle`.

### Inputs (lead form)
- **Field:** minimum height 48px, padding 12px, 1px `--border-default`, `--radius-control`, `--surface-card` fill (`--surface-subtle` on the native contact form), 16px text.
- **Labels:** 15px at weight 700 in `--text-heading`. Placeholder text uses `--text-muted`.
- **Hover:** `--border-strong`.
- **Focus:** border switches to `--focus-ring`, plus a 3px ring of `--focus-ring` at 22%.
- **Error:** the error red, with a 260ms horizontal nudge.
- **Elsewhere:** `:focus-visible` draws a 2px `--focus-ring` outline at 3px offset.

### FAQ accordion
- **Structure:** `.faq-list` holds `<details class="faq-item">` rows separated by `--border-default` hairlines.
- **Question:** minimum height 64px, 17px at weight 800 in `--text-heading`, changing to `--text-link` on hover.
- **Icon:** a 28px round plus sign. When open it rotates 180° into a minus and fills with `--surface-accent`.
- **Answer:** capped at 72ch. Its height animates where `interpolate-size` is supported.
- **Variants:** `.faq-item--card` (contact), `.blog-faq` (articles), and the static, always-open `.price-faq` on /pricing/.

### Event rows
`.event-row` is a card row with radius 16px and padding 16px.
- **Date tile:** 60px wide (76px from 760px) on `--surface-accent`. The day number is `--text-link`, 32 → 42px, with tabular figures.
- **City:** 21 → 28px at weight 800.
- **Button:** sits above the spotlight layers.

### Navigation
- **Header:** sticky, with an 84px bar. It stays transparent until the page scrolls or a menu opens, then turns to glass. From 1024px it is a three-column grid: an 82px logo, the centred nav, and the actions (search, round theme toggle, and a "Live demo" `.btn--sm` from 560px).
- **Nav links:** 40px high, 15px at weight 700. Hover uses `--action-secondary-hover`. The current page is `--text-link`. Chevrons rotate 180° when a menu is open.
- **Dropdown panels:** `--surface-card`, `--border-default`, `--radius-panel` (16px), `--shadow-float`, padding 8px. A panel opens from `translateY(-6px) scale(0.98)` with expo easing. A 12px hover bridge keeps the pointer path open between trigger and panel.
- **Wide panels:** Solutions and Resources span the container, and their columns enter staggered in 30ms steps.
- **Theme toggle:** the sun and moon swap with a rotation and scale over `--dur-slow`.
- **Mobile (below 1024px):** a `<dialog>` sheet slides in from the right, `min(420px, 100vw)` wide and `100dvh` high. Its items slide in staggered by 40ms. Link rows are 52px high.
- **Footer:** `--surface-page` with a top hairline. A brand column sits beside four link columns from 900px (two below). Links are 14px at weight 700 in `--text-body` and change to `--text-heading` on hover. Legal links use `--text-link`.

### Icons
There is one icon set: Lucide (ISC licence), inlined by `partial "v2/icon.html"` on a 24px viewBox. Stroke is 1.75 with round caps and joins, colour is `currentColor`, and the default size is 20px. An unknown icon name fails the build. To add a glyph, add its path to the partial's dictionary.

## 6. Do's and Don'ts

### Do:
- **Do** take layout, copy and visuals from Figma `bRZJmxBrjLdghYBYHWQmDb`, and put copy in `data/v2/<page>.yaml`.
- **Do** keep dark as the default theme, and check every change in both themes.
- **Do** declare new page tokens for both themes, with dark on `:root` and `:root[data-theme="dark"]`.
- **Do** keep every Figma kicker and gradient accent phrase exactly where Figma puts it.
- **Do** run hyphenated headings and labels through `v2/nobr.html`.
- **Do** keep button labels to 3 words or fewer. In-page demo buttons are the only exception.
- **Do** put `data-spotlight` on new card surfaces, and keep its strength.
- **Do** keep content visible without animation. Gate new motion behind `prefers-reduced-motion: no-preference`, or rely on the global reduce override.
- **Do** hold white-on-fill and small text at 4.5:1 or better in both themes.

### Don't:
- **Don't** use orange, amber or any other warm accent. Red is only for errors and "no" marks.
- **Don't** set the dark primary hover back to the UI Kit's `#2387f3`.
- **Don't** tone down the cursor spotlight or the signal ring without asking the owner.
- **Don't** add kickers or gradient text where Figma has none.
- **Don't** put backdrop blur on content cards. Glass is for floating chrome only.
- **Don't** let a hyphenated word break at a line end.
- **Don't** build "the generic SaaS landing page: template gradients, identical icon-heading-text card grids, hero-metric-CTA scaffolding" (PRODUCT.md).
- **Don't** use emoji in headlines or body copy, and don't write hype.
- **Don't** add a second icon set, icon fonts or emoji icons.
- **Don't** hard-code new colours in components, and don't apply this system to legacy `themes/aenix` pages.
