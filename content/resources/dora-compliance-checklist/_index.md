---
layout: "v2-resource"   # 2026 design (Figma 12 · Resources): copy in `resource:` below + data/v2/resources/download.yaml; the markdown body is not rendered
title: "DORA Compliance Cloud Architecture Checklist — download free"
seo_title: "DORA Compliance Checklist"   # = the Figma H1 (owner's rule)
primary_keyword: "DORA compliance checklist"
secondary_keywords:
  - "DORA checklist"
  - "DORA cloud architecture checklist"
  - "DORA ICT third-party risk checklist"
description: "A free 35-point checklist for financial entities and ICT third-party providers evaluating the DORA compliance posture of their cloud infrastructure."
type: "page"
related_pages:
  - /solutions/enterprise-cloud-platform/
  - /resources/nis2-compliance-checklist/
language: "en"
quick_facts_style: "rows"
faq_style: "rows"
direct_answer: |
  **The DORA Compliance Cloud Architecture Checklist is a free 35-point assessment that financial entities and ICT third-party providers use to evaluate whether their cloud infrastructure meets the EU Digital Operational Resilience Act (Regulation EU 2022/2554). It maps across six sections — workload portability and exit-readiness, concentration risk, operational resilience, sovereignty and supervisory access, third-party risk and contracting, and risk management and incident handling (the ICT risk-management framework of Articles 5-16 and incident classification and reporting under Articles 17-19, with major-incident reporting under Article 19). Ænix uses it during DORA-aligned readiness engagements. It pairs with Ænix Private Cloud Platform, built on Cozystack (CNCF Sandbox project, Apache 2.0), which supplies opt-in volume encryption, API audit logging with configurable retention that you can ship to your own immutable store, Tenant CRD multi-tenancy you can align with ICT risk classification, and an exit you can rehearse because workloads stay standard Kubernetes objects and virtual machines. Ænix claims no DORA certification: none exists for a platform.**

quick_facts:
  - label: "What it is"
    value: "A free 35-point checklist for assessing cloud infrastructure against EU DORA (Regulation EU 2022/2554) requirements"
  - label: "Coverage"
    value: "Six checkpoint groups across the ICT risk-management framework (Articles 5-16), incident classification and reporting (Articles 17-19), resilience testing and TLPT (Articles 24-27), ICT third-party risk, exit strategies and key contractual provisions (Articles 28-30), encryption, and audit-readiness"
  - label: "Who it is for"
    value: "CISOs and cloud architects at financial entities and ICT third parties, plus compliance and procurement teams scoping DORA readiness"
  - label: "Format"
    value: "Free PDF, 35 control checkpoints in six sections, each mapped to the DORA article it serves; delivered by email"
  - label: "Time to complete"
    value: "Typically 1-3 hours with your security, architecture and procurement teams"
  - label: "Pairs with"
    value: "Ænix Private Cloud Platform — built to support DORA work: opt-in volume encryption, audit logging with configurable retention, an exit you can rehearse. Not a DORA certification, which does not exist for a platform."

faq:
  - q: "What is DORA and who must comply?"
    a: "DORA (the Digital Operational Resilience Act, Regulation EU 2022/2554) is EU legislation on ICT risk for the financial sector. It applies to financial entities such as banks, insurers, and payment firms. Their ICT third-party providers, including cloud and infrastructure vendors, are drawn in through the contract and third-party risk rules of Articles 28-30, and providers designated as critical are overseen directly under Articles 31-44."
  - q: "What does the checklist cover?"
    a: "It contains 35 control checkpoints across six groups: workload portability and exit-readiness (5), concentration risk (4), operational resilience (5), sovereignty and supervisory access (5), third-party risk and contracting (4), and risk management plus incident handling (12). Checkpoints carry the DORA article they map to - Articles 28(8) and 30(3)(f) for exit strategies, Article 29 for concentration risk, Articles 5-16 for the ICT risk-management framework, Articles 17-19 for incident classification and reporting, and Articles 26-27 for threat-led penetration testing."
  - q: "Is the checklist free to download?"
    a: "Yes. The checklist is a free PDF lead magnet. You request it through the form on this page and receive a download link. Ænix also uses the same checklist during paid DORA-aligned readiness engagements."
  - q: "How does Ænix Private Cloud Platform help with DORA compliance?"
    a: "It supplies platform-side controls a DORA programme leans on, not compliance itself — DORA binds financial entities, not platforms, and there is no DORA certificate to hold. Ænix Private Cloud Platform is built on Cozystack and gives you opt-in volume encryption, API audit logging with configurable retention (30 days by default) that you can ship to your own immutable store, Tenant CRD multi-tenancy you can map to ICT risk classification, an open supplier record, and an exit you can rehearse rather than one promised in a clause. The control-by-control detail, including what the platform does not provide, is on the DORA evidence page."
  - q: "Does the checklist replace a formal DORA audit?"
    a: "No. It is a self-assessment working surface to evaluate your current cloud architecture and prepare for supervisor dialog. For a full engagement, see the DORA compliance services page on aenix.io."
  - q: "Is Cozystack open source and what is its licensing model?"
    a: "Cozystack is open source under Apache 2.0 with no per-CPU or per-core licensing, and is a CNCF Sandbox project. Ænix Private Cloud Platform, built on it for regulated organisations, is quoted per RFP after a Platform Readiness Assessment; support tiers for self-run Cozystack start at $1,250 per 10 nodes per month."

# v2-resource copy (Figma). `form` is the lead-magnet key of the pipedrive-form shortcode.
resource:
  form: dora-compliance-checklist
  kicker: "Compliance & sovereignty · PDF"
  title: "DORA Compliance Checklist"
  lead: "Review your cloud architecture against DORA with a 35-point checklist for security, platform and compliance teams."
  inside:
    - icon: book
      title: "ICT risk and resilience"
      text: "Review risk management, incident handling, continuity and resilience testing."
    - icon: network
      title: "Third-party and exit risk"
      text: "Check supplier dependencies, contracts, concentration risk and workload portability."
    - icon: check
      title: "Audit preparation"
      text: "Map each checkpoint to the relevant DORA provision and identify evidence gaps."
---

**A 35-point checklist for financial entities and ICT third-party providers evaluating DORA compliance posture for their cloud infrastructure. Covers the ICT risk-management framework (Articles 5-16), incident classification and reporting (Articles 17-19), resilience testing and TLPT (Articles 24-27), ICT third-party risk, exit strategies and key contractual provisions (Articles 28-30), encryption and audit-readiness. Used by Ænix during DORA-aligned readiness engagements.**

> **Pairs with:** **[Ænix Private Cloud Platform](/solutions/enterprise-cloud-platform/)** — built to supply the platform-side controls a DORA programme draws on: opt-in volume encryption, audit logging with configurable retention that you can ship to your own immutable store, Tenant CRD multi-tenancy you can align with ICT risk classification, an open supplier record, and an exit you can rehearse. See the [DORA evidence page](/certification/#security-compliance) for what it does and does not cover.

<div class="lead-magnet-form">
{{< pipedrive-form type="lead-magnet" resource="dora-compliance-checklist" >}}
<p class="lead-magnet-form__note">Download the DORA checklist (PDF)</p>
</div>

---

## What's in the checklist

6 sections covering 35 specific control checkpoints:

1. **Workload portability and exit-readiness** (5 checkpoints) — exit strategies under Articles 28(8) and 30(3)(f)
2. **Concentration risk** (4 checkpoints) — Articles 28 and 29
3. **Operational resilience** (5 checkpoints) — resilience testing under Articles 24-27, including threat-led penetration testing
4. **Sovereignty and supervisory access** (5 checkpoints)
5. **Third-party risk and contracting** (4 checkpoints) — Articles 28-30
6. **Risk management and incident handling** (12 checkpoints) — the ICT risk-management framework of Articles 5-16 (Article 6 in particular) and incident classification, reporting and handling under Articles 17-19

The PDF closes with architecture-level recommendations and a generic reference pattern; they describe what the Ænix platforms actually provide: volume encryption at rest is opt-in (LINSTOR and LUKS) with a passphrase you hold, and the key-management process is designed with you; audit logs have configurable retention (default 30 days) and can be shipped to your own immutable store; DR is backup and restore with Velero plus rehearsed runbooks, with no SRM-style orchestrated cross-site failover. The next step it offers is the [Platform Readiness Assessment](/contact/) of 14 or 28 days. The [DORA evidence page](/certification/#security-compliance) goes control by control.

<div class="arch-section__fig">
<div class="diagram">
<div class="diagram__node"><b>35-point self-assessment</b><div class="diagram__chips"><span>Articles 5-16 + 17-19</span><span>Free PDF</span></div></div>
<div class="diagram__conn">feeds</div>
<div class="diagram__node diagram__node--brand"><b>DORA-aligned readiness engagement</b><div class="diagram__chips"><span>Used by Ænix</span></div></div>
<div class="diagram__conn">prepares</div>
<div class="diagram__node"><b>Supervisor dialog</b><div class="diagram__chips"><span>Exit-readiness you can evidence</span></div></div>
</div>
</div>

---

## Who uses this

- CISOs at financial entities preparing supervisor dialog
- Cloud architects at ICT third parties serving financial sector
- Compliance teams scoping DORA-readiness engagements
- Procurement preparing RFI for DORA-aligned services

---

## After downloading

The checklist gives you the working surface to assess your current cloud architecture against DORA. For full DORA-aligned engagement see **[Enterprise Cloud Platform](/solutions/enterprise-cloud-platform/)**.

---

## Related resources

- **[Enterprise Cloud Platform](/solutions/enterprise-cloud-platform/)** — full engagement
- **[Security & compliance](/certification/#security-compliance)** — what the platform does and does not provide, control by control
- **[Bank case study](/cases/private-cloud-in-a-bank/)** — a private cloud with developer self-service at a bank

---

*Ænix created Cozystack (a CNCF Sandbox project) and co-maintains it with maintainers from other companies. On top of it, Ænix offers three platforms — Public Cloud, Private Cloud and AI.*
