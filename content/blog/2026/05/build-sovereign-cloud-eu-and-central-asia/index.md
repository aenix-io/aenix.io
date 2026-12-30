---
title: "How to build a sovereign cloud — playbook for EU and Central Asia in 2026"
seo_title: "How to build a sovereign cloud in the EU and Central Asia"
description: "What sovereignty actually means in practice, the frameworks that define it, and the architectural patterns for a sovereign cloud in the EU and Central Asia."
date: "2026-04-29"
url: "/blog/2026/05/build-sovereign-cloud-eu-and-central-asia/"
cover_image: "/img/blog/covers/build-sovereign-cloud-eu-and-central-asia-2.jpg"
images: ["/img/blog/covers/build-sovereign-cloud-eu-and-central-asia-2.jpg"]
author: "Timur Tukaev"
type: "tutorial"
topics: ["DORA", "NIS2", "Sovereignty", "Financial Services", "Backup and DR", "Observability"]
language: "en"
companion_landing: "/solutions/public-cloud-platform/"
quiz:
  title: "Test yourself: building a sovereign cloud"
  questions:
    - q: "How many requirements define \"real\" sovereignty in the article?"
      options:
        - { text: "Eight criteria across residency, keys, and supply chain", correct: true }
        - { text: "Two criteria: residency and encryption", correct: false }
        - { text: "Three criteria: residency, keys, audit", correct: false }
      explanation: "Eight requirements: residency, customer-controlled keys, OSS foundation, supplier-chain transparency, air-gap option, audit completeness, no phone-home, sovereign operational independence. A product that doesn't satisfy all eight will fail under regulator audit."
    - q: "Which French sovereign-cloud certification is named?"
      options:
        - { text: "BSI C5 (German cloud security catalogue)", correct: false }
        - { text: "DORA (EU financial-sector regulation)", correct: false }
        - { text: "SecNumCloud (ANSSI certification)", correct: true }
      explanation: "SecNumCloud is France's strict sovereign requirement. BSI C5 is Germany's cloud security catalogue. EUCS is the proposed EU-wide scheme, with adoption still pending."
    - q: "What is the typical timeline for a national, multi-region sovereign cloud programme?"
      options:
        - { text: "A single weekend of installation", correct: false }
        - { text: "A 3-6 month pilot, then 9-18 months to full multi-region, with certification alongside", correct: true }
        - { text: "Five to ten years of phased build-out", correct: false }
      explanation: "After a 14- or 28-day assessment, a national or operator programme runs a 3-6 month pilot, then 9-18 months to full multi-region operation. Certification work runs alongside and can extend the date of the first certified service. A single provider at provider scale goes live much faster."
    - q: "Which property is NOT named as supporting sovereign-cloud builders?"
      options:
        - { text: "Mandatory phone-home telemetry", correct: true }
        - { text: "Tenant CRD multi-tenancy", correct: false }
        - { text: "WHMCS billing integration", correct: false }
        - { text: "Air-gap install support", correct: false }
      explanation: "Cozystack has no phone-home by default — telemetry is opt-in. The article explicitly lists this as a sovereign-friendly property. Tenant CRD, Cozystack Dashboard, air-gap, VictoriaMetrics + VictoriaLogs and Cilium are the named sovereign-friendly Cozystack features; WHMCS billing is an Ænix module on top."
    - q: "For Pattern 2 (managed sovereign cloud), what is the trade-off?"
      options:
        - { text: "Maximum sovereignty with maximum operational footprint", correct: false }
        - { text: "Operational simplification with substantive sovereignty", correct: true }
        - { text: "No real sovereignty guarantees, just marketing", correct: false }
      explanation: "Pattern 2: cloud-provider hardware + sovereign jurisdiction + customer-controlled keys + transparent supply chain. Operational simplification with substantive sovereignty. Right for most regulated enterprise workloads. Pattern 1 (full on-prem) is for the most sensitive workloads."
primary_topic: "compliance-sovereignty"
blog_topics: ["compliance-sovereignty", "cloud-providers"]
cover_title: "How to build a sovereign cloud"
# dateModified as before the 2026 redesign (front-matter-only edits on
# 2026-12-03 are not content changes).
lastmod: "2026-10-09T07:27:00+05:00"
---


Sovereign cloud is no longer a niche topic. EU member-state mandates, Kazakhstan procurement-portal sovereignty clauses, and several APAC initiatives have made sovereignty a market category. Hyperscaler "sovereign" regions try to address this but face structural limitations (US-vendor relationship, control-plane dependencies).

The opportunity for purpose-built sovereign cloud products is real — but the engineering, certification, and operational work is non-trivial.

## What sovereignty actually means

Sovereignty is more than data residency. The full requirements:

1. **Data residency at every layer** — production, backup, observability, CI/CD, telemetry
2. **Encryption with customer-controlled keys** — HSM, documented rotation, emergency access procedures
3. **Open-source platform foundation** — transparency and exit-readiness
4. **Supplier-chain transparency** — down to the second hop at minimum
5. **Air-gap option** for the most sensitive workloads
6. **Audit-trail completeness** in regulator-consumable formats
7. **No phone-home telemetry** — opt-in only
8. **Operational independence** — sovereign cloud team under sovereign jurisdiction

A "sovereign cloud" product that doesn't satisfy all of these substantively will fail under regulator audit.

## Specific sovereignty frameworks

Each jurisdiction has its own framework:

### EU
- **EUCS (EU Cybersecurity Certification Scheme for Cloud Services)** — emerging EU-wide framework
- **SecNumCloud** (France) — strict French sovereign requirement
- **BSI C5** (Germany) — German cloud security catalogue
- **DORA** — financial-services-specific, applies to cloud providers serving banks
- **NIS2** — broader cybersecurity; cloud providers are an Annex I sector (essential or important entities depending on size)

### Central Asia
- **Kazakhstan** — procurement-mandated sovereignty for public-sector workloads
- **Other CIS** — various national frameworks emerging

### Other regions
- **France SecNumCloud** — increasingly referenced outside France
- **APAC** — Singapore IM8, India MeitY, Australia IRAP, etc.

## Architectural patterns for sovereign cloud

### Pattern 1: full on-prem sovereign cloud
Customer hardware, customer-operated, customer-controlled at every layer. Maximum sovereignty; maximum operational footprint. Right for the most sensitive workloads (classified data, banking core).

### Pattern 2: managed sovereign cloud
Cloud-provider hardware + sovereign jurisdiction + customer-controlled keys + transparent supply chain. Operational simplification with substantive sovereignty. Right for most regulated enterprise workloads.

### Pattern 3: hybrid sovereign + non-sovereign
Critical-function workloads on a sovereign cloud; non-critical ones on a hyperscaler. A common pattern in financial services.

### Pattern 4: edge sovereign cloud
Sovereign cloud distributed to edge sites within the jurisdiction. Right for workloads that need both sovereignty and edge proximity (IoT, telco).

## Cozystack as a sovereign cloud foundation

Cozystack is open source (Apache 2.0) and a CNCF Sandbox project with a community-governed roadmap. It supports air-gap deployment and opt-in volume encryption at rest (LINSTOR and LUKS) with a passphrase you hold; audit logs have configurable retention (default 30 days) and can be shipped to your own immutable store.

Specifically for sovereign cloud builders:
- Multi-tenant Tenant CRD model — for a customer-facing sovereign cloud product
- Cozystack Dashboard — customer-facing self-service surface
- WHMCS billing integration — for a customer-facing subscription offering (an Ænix product on top of Cozystack, not an upstream component)
- Air-gap install supported and documented
- VictoriaMetrics + VictoriaLogs — self-hosted observability (no SaaS dependency)
- Cilium networking — sovereignty-friendly, no proprietary network platform dependency

## Implementation timeline

A sovereign cloud product takes longer to build than a non-sovereign one:

- **Discovery + assessment:** free 30-minute discovery call, then a fixed-price [Platform Readiness Assessment](/contact/) (14 or 28 days)
- **Single provider at provider scale:** platform live in weeks once hardware is ready, with the productized installer
- **National or operator programme:** a 3-6 month pilot, then 9-18 months to full multi-region operation
- **Certification work:** runs alongside the build; its scope can move the date of the first certified service
- **Customer onboarding:** ongoing

## Ænix engagement

Ænix builds sovereign cloud products end-to-end, with a team of about 20 people in the EU and Central Asia. Open-source foundation. Procurement-ready documentation.

For details, see **[Ænix Public Cloud Platform](/solutions/public-cloud-platform/)**.
