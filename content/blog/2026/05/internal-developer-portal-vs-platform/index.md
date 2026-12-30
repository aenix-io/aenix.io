---
title: "Internal developer portal vs internal developer platform — and Backstage's place in 2026"
seo_title: "Internal developer portal vs platform in 2026"
description: "Portal and platform are not the same thing. Where Backstage actually fits, what the alternatives are, and how to decide whether you need a portal at all."
date: "2026-03-31"
url: "/blog/2026/05/internal-developer-portal-vs-platform/"
cover_image: "/img/blog/covers/internal-developer-portal-vs-platform-2.jpg"
images: ["/img/blog/covers/internal-developer-portal-vs-platform-2.jpg"]
author: "Timur Tukaev"
type: "article"
topics: ["Backstage", "Kubernetes", "Platform Engineering", "Compliance", "Observability"]
language: "en"
companion_landing: "/solutions/internal-developer-platform/"
quiz:
  title: "Test yourself: portal vs platform (and Backstage)"
  questions:
    - q: "In the article's framing, what is the right minimum scale to consider Backstage?"
      options:
        - { text: "Any size, even a single ten-person team", correct: false }
        - { text: "Around 200+ engineers and 100+ services", correct: true }
        - { text: "Around 50 engineers, before service sprawl", correct: false }
      explanation: "Backstage works well at: 200+ engineers, 100+ services, platform team has 5+ engineers who can dedicate time to maintenance, plugin ecosystem matches your tooling, and customisation is a priority. Below this, operational cost overshoots value."
    - q: "When does the article say a portal becomes valuable, regardless of choice?"
      options:
        - { text: "Always — every product team needs one from day one", correct: false }
        - { text: "Only when the budget allows a dedicated portal team", correct: false }
        - { text: "When service count crosses ~50 or audit demands a catalog", correct: true }
      explanation: "Portal becomes valuable when service count (50+) exceeds what engineers can hold in their heads, team size is large with non-platform-fluent engineers, cross-team service discovery is real, or compliance/audit requires a service catalog."
    - q: "For organisations that don't need a portal at all, what does the article suggest as adequate?"
      options:
        - { text: "A bespoke custom UI built in-house", correct: false }
        - { text: "IaC repo plus Markdown docs plus GitOps interface", correct: true }
        - { text: "A shared spreadsheet of services and owners", correct: false }
      explanation: "For under ~100 engineers (small services count, fluent platform team), no portal: IaC repo + Markdown docs + GitOps interface. Strengths: zero operational cost beyond Git. Weakness: discoverability scales poorly past 30-50 services."
    - q: "What is Port (port.io)'s positioning in the article?"
      options:
        - { text: "Open-source self-hosted alternative to Backstage", correct: false }
        - { text: "CI/CD pipeline runner with catalog features bolted on", correct: false }
        - { text: "SaaS internal developer portal, opinionated, quick to deploy", correct: true }
      explanation: "Port is SaaS — no self-hosting; quicker to deploy than Backstage; opinionated. Trade-offs: SaaS dependency (sovereignty implications); less customizable than Backstage. Best for mid-size orgs willing to use SaaS."
    - q: "What clean shorthand does the article use to describe the platform vs portal split?"
      options:
        - { text: "Platform alone works; portal alone is wallpaper", correct: true }
        - { text: "Portal is content, and platform is form", correct: false }
        - { text: "Both layers are equal and interchangeable", correct: false }
      explanation: "The article's memorable framing: \"A platform without a portal still works. A portal without a platform is wallpaper.\" Capability stack vs UI/catalog layer — confusing them is why so many Backstage-first projects stall."
primary_topic: "platform-operations"
blog_topics: ["platform-operations"]
cover_title: "Internal developer portal vs internal developer platform"
# dateModified as before the 2026 redesign (front-matter-only edits on
# 2026-12-03 are not content changes).
lastmod: "2026-10-09T07:27:00+05:00"
---


The "IDP" acronym is overloaded. It means both:

- **Internal developer platform** — the underlying capability stack (Kubernetes, IaC, observability, golden paths).
- **Internal developer portal** — the UI/catalog layer (Backstage, Port, custom).

Most discussions confuse these. The actual question — "do we need Backstage?" — has different answers depending on which IDP you're talking about.

## Platform vs portal

A platform without a portal still works. A portal without a platform is wallpaper.

**Platform** answers: "What capabilities can product teams self-serve?"
- Environment provisioning
- Application deployment
- Database / queue / cache provisioning
- Observability onboarding
- Secrets, identity, network access

**Portal** answers: "How do product teams discover and access those capabilities?"
- Service catalog
- Documentation entry point
- Self-service forms / actions
- Cost / SLO dashboards per service

The platform is required for self-service to work. The portal is required for discoverability when service count grows past what teams can hold in their heads.

## When you need a portal

A portal becomes valuable when:

- **Service count is large** — 50+ services where engineers can't navigate all of them.
- **Team size is large** — many engineers, many of whom aren't yet platform-fluent.
- **Cross-team service discovery is real** — engineers from team A consume services from team B.
- **Compliance / audit requires a service catalog** — regulator-ready service inventory.

When none of these hold (small org, small service count, fluent platform team), a portal adds maintenance cost without much benefit.

## Portal options compared

### Backstage (CNCF Incubating)

**What:** Open-source service catalog + plugin ecosystem. Originally built by Spotify, now a CNCF project.

**Strengths:** Mature, broad plugin ecosystem, customizable, strong community.

**Weaknesses:** Operational cost is real — running Backstage means maintaining plugins, integrating with internal tools, evolving with Backstage's release cadence. Underestimated by many adopters.

**Best for:** Mid-to-large engineering orgs (200+ engineers) with platform-team capacity to maintain Backstage as a product.

### Port (port.io)

**What:** SaaS internal developer portal.

**Strengths:** No self-hosting; quicker to deploy than Backstage; opinionated.

**Weaknesses:** SaaS dependency (sovereignty implications); less customizable than Backstage.

**Best for:** Mid-size orgs willing to use SaaS that want to skip Backstage's operational cost.

### Cortex / Compass / custom variants

Adjacent options with different trade-offs. Cortex is engineering-effectiveness-focused; Compass is Atlassian-native; custom is "build it yourself."

### No portal

**What:** IaC repository + Markdown documentation + GitOps interface.

**Strengths:** Zero operational cost beyond Git. No portal-specific maintenance.

**Weaknesses:** Discoverability scales poorly past 30-50 services.

**Best for:** Smaller orgs (under ~100 engineers) where the portal cost would exceed its value.

## Backstage's actual best fit

Backstage works well when:

- 200+ engineers, 100+ services
- Platform team has 5+ engineers who can dedicate time to maintenance
- Plugin ecosystem matches your tooling
- Customization is a priority (you'll write or extend plugins)

When those don't hold, the operational cost overshoots the value, and a lighter-weight option fits better.

## CNOE — the open-source platform-engineering reference

The CNOE (Cloud Native Operational Excellence) industry initiative is worth mentioning. It's an opinionated reference architecture combining Backstage, Argo CD, Crossplane, External Secrets, and other CNCF tools into a coherent platform pattern. For organizations that want a "platform-in-a-box" using CNCF projects, CNOE is the structured starting point.

CNOE is complementary to Cozystack: CNOE focuses on the developer portal + tooling layer; Cozystack focuses on the underlying multi-tenant Kubernetes-native platform with virtualization. Both can coexist.

## How to decide

A practical decision tree:

1. **Do you have a working platform underneath?** If not, build that first. Portal adoption assumes a platform exists.
2. **Service count over 50? Engineering org over 100?** If yes, a portal helps. If not, a portal is over-engineering.
3. **Backstage operational cost realistic?** If yes (large team, plugin-friendly culture), Backstage. If not, Port or Cortex.
4. **SaaS acceptable?** If yes, Port or Cortex. If not, Backstage or custom.
5. **Will you actually customize?** If yes, Backstage. If not, Port.

The decision is smaller than vendors make it sound. The bigger architectural decision is the platform underneath.
