---
layout: "v2-resource"   # 2026 design (Figma 12 · Resources): copy in `resource:` below + data/v2/resources/download.yaml; the markdown body is not rendered
title: "Platform Engineering Maturity Assessment — score your organization (free PDF)"
seo_title: "Platform Engineering Maturity Assessment"   # = the Figma H1 (owner's rule)
primary_keyword: "platform engineering maturity assessment"
secondary_keywords:
  - "platform engineering maturity model"
  - "internal developer platform maturity"
description: "A free 8-dimension self-assessment that scores your platform engineering practice on a 5-stage maturity scale, with the full rubric and a scoring sheet."
type: "page"
related_pages: ["/solutions/internal-developer-platform/", "/solutions/enterprise-cloud-platform/"]
language: "en"
quick_facts_style: "rows"
faq_style: "rows"
direct_answer: |
  **The Platform Engineering Maturity Assessment is a free, 8-dimension self-assessment that scores an organization's platform engineering practice on a 5-stage rubric: pre-platform, shared infrastructure, self-service primitives, Internal Developer Platform, mature. The eight dimensions are workload portability, GitOps adoption, observability unification, secrets handling, identity model, multi-tenancy, disaster-recovery posture, and self-service depth. It is built for engineering managers, VP Engineering, platform leads, and CIOs/CTOs scoping platform investment. Ænix uses the same instrument in its paid Platform Readiness Assessment to baseline organizations before recommending follow-on work, and now offers it free as a downloadable PDF with the full rubric and a scoring sheet. Most outcomes point to the developer self-service layer of Ænix Private Cloud Platform, built on the open-source Cozystack platform, as the structured next step.**
quick_facts:
  - label: "What it is"
    value: "A free 8-dimension self-assessment that scores a platform engineering practice on a 5-stage maturity scale"
  - label: "Format"
    value: "Free 9-page PDF with the full rubric and a scoring sheet, delivered by email; typically 1-3 hours with your team"
  - label: "Dimensions scored"
    value: "Workload portability, GitOps adoption, observability unification, secrets handling, identity model, multi-tenancy, disaster-recovery posture, self-service depth"
  - label: "Who it's for"
    value: "Engineering managers, VP Engineering, platform engineering leads, and CIOs/CTOs scoping platform investment"
  - label: "Format"
    value: "Print-and-walk-through PDF with the full 8x5 rubric and a scoring sheet"
  - label: "Recommended next step"
    value: "The developer self-service layer of Ænix Private Cloud Platform — the Internal Developer Platform layer (GitLab, Argo CD, APIs, golden paths) on top of the Cozystack foundation"
faq:
  - q: "What does the Platform Engineering Maturity Assessment measure?"
    a: "It scores eight dimensions of a platform engineering practice (workload portability, GitOps adoption, observability unification, secrets handling, identity model, multi-tenancy, disaster-recovery posture, and self-service depth) against a 5-stage rubric: pre-platform, shared infrastructure, self-service primitives, Internal Developer Platform, and mature."
  - q: "Is the assessment free?"
    a: "Yes. Ænix uses the same instrument in its paid Platform Readiness Assessment, but the self-assessment itself is available free as a downloadable PDF containing the full rubric and a scoring sheet you can walk through with your team."
  - q: "Who should use this assessment?"
    a: "Engineering managers and VP Engineering, platform engineering leads, and CIOs or CTOs scoping platform investment. It is also useful for anyone building a platform engineering business case who needs a structured baseline to share with leadership."
  - q: "What is the recommended next step after completing it?"
    a: "Walk through the results with engineering leadership to identify priority dimensions. Most outcomes point to the developer self-service layer of Ænix Private Cloud Platform (the Internal Developer Platform layer on top of Cozystack), or to Ænix platform engineering and internal developer platform services for a deeper engagement."
  - q: "How does this relate to Cozystack and Ænix?"
    a: "Ænix created Cozystack, a CNCF Sandbox project licensed under Apache 2.0 that runs VMs and containers on one Kubernetes API, and co-maintains it with maintainers from other companies. Ænix Private Cloud Platform, which includes developer self-service, is built on it; Ænix also sells the services and assessments that help organizations adopt it."
  - q: "What do I receive when I download it?"
    a: "A PDF self-assessment you can print and walk through: the 5-stage rubric for each of the eight dimensions, a scoring sheet that totals into a maturity stage, and guidance on which dimensions to prioritize for investment."

# v2-resource copy (Figma). `form` is the lead-magnet key of the pipedrive-form shortcode.
resource:
  form: platform-engineering-maturity-assessment
  kicker: "Platform engineering · PDF"
  title: "Platform Engineering Maturity Assessment"
  lead: "Score your platform engineering practice against a five-stage rubric and identify where to invest next."
  inside:
    - icon: book
      title: "Eight dimensions"
      text: "Review portability, GitOps, observability, secrets, identity, tenancy, recovery and self-service."
    - icon: network
      title: "Scoring sheet"
      text: "Use the rubric with your team to identify your current stage and areas that need attention."
    - icon: check
      title: "Priorities"
      text: "Use your scores to decide where to focus your next platform investment."
---

**An 8-dimension self-assessment that scores your platform engineering practice on a 5-stage maturity scale. Used by Ænix during Platform Readiness Assessment to baseline organizations before recommending Phase 2 work. Now available free for self-assessment.**

> **Pairs with:** the developer self-service layer of **[Ænix Private Cloud Platform](/solutions/enterprise-cloud-platform/)** — the Internal Developer Platform layer (GitLab, Argo CD, APIs, golden paths) on top of the Cozystack cloud foundation. Most assessment outcomes point to that layer as the structured next step.

<div class="lead-magnet-form">
{{< pipedrive-form type="lead-magnet" resource="platform-engineering-maturity-assessment" >}}
<p class="lead-magnet-form__note">Download the maturity assessment (PDF)</p>
</div>

---

## What's assessed (8 dimensions)

1. **Workload portability** — IaC coverage, drift detection, environment parity
2. **GitOps adoption** — declarative ops, PR-driven changes, audit trail
3. **Observability unification** — single pane of glass, SLO discipline, alert hygiene
4. **Secrets handling** — central management, rotation, audit
5. **Identity model** — workforce ↔ workload identity federation
6. **Multi-tenancy** — namespace, project, or tenant CRD model
7. **Disaster-recovery posture** — backup, restore, DR-tested cadence
8. **Self-service depth** — golden paths, time-to-environment

For each dimension, the same 5-stage rubric: Pre-platform → Shared infrastructure → Self-service primitives → Internal Developer Platform → Mature.

<div class="arch-section__fig">
<div class="diagram">
<div class="diagram__node"><b>8-dimension self-assessment</b><div class="diagram__chips"><span>5-stage rubric</span><span>Free PDF</span></div></div>
<div class="diagram__conn">produces</div>
<div class="diagram__node"><b>Maturity report</b><div class="diagram__chips"><span>Maturity stage</span><span>Priority dimensions</span></div></div>
<div class="diagram__conn">points to</div>
<div class="diagram__node diagram__node--brand"><b>Ænix Private Cloud Platform — developer self-service layer</b><div class="diagram__chips"><span>GitLab</span><span>Argo CD</span><span>Golden paths</span></div></div>
</div>
</div>

---

## What you get

- **The full rubric** — all eight dimensions, five stages each, with the observable behaviour that defines every stage
- **A scoring sheet** — print and walk through with engineering leadership; scores total into a maturity stage
- **Prioritisation guidance** — which dimensions to invest in first at each stage

---

## Who uses this

- Engineering managers / VP Engineering
- Platform engineering leads
- CIOs / CTOs scoping platform investment
- Anyone preparing platform engineering business case

---

## After downloading

Walk through with engineering leadership. Identify priority dimensions. For deeper engagement see **[Internal Developer Platform](/solutions/internal-developer-platform/)**.

---

## Related resources

- **[Internal Developer Platform](/solutions/internal-developer-platform/)** — engagement details
- **[Internal developer platform](/solutions/internal-developer-platform/)** — IDP-specific
- **[VMware migration checklist](/resources/vmware-migration-checklist/)** — adjacent

---

*Ænix created Cozystack (a CNCF Sandbox project) and co-maintains it with maintainers from other companies. On top of it, Ænix offers three platforms — Public Cloud, Private Cloud and AI.*

<!-- Word count: ~400. -->
