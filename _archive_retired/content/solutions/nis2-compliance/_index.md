---
title: "NIS2 compliance for cloud infrastructure — make your architecture audit-ready"
seo_title: "NIS2 compliance for cloud infrastructure"
primary_keyword: "nis2 compliance cloud infrastructure"
description: "NIS2 had to be transposed by 17 October 2024. A fixed-price engagement that maps your cloud architecture to Article 21 measures and Article 23 reporting."
type: "page"
related_pages:
  - /solutions/dora-compliance/
  - /solutions/data-sovereignty/
  - /services/platform-readiness-assessment/
  - /solutions/enterprise-cloud-platform/
  - /products/cozystack/
language: "en"
quick_facts_style: "rows"
faq_style: "rows"
direct_answer: |
  **NIS2 compliance for cloud infrastructure means aligning your platform architecture with the EU NIS2 Directive (EU 2022/2555), which imposes cybersecurity risk-management (Article 21), incident reporting at 24-hour, 72-hour, and one-month timelines (Article 23), and ICT supply-chain risk obligations on essential and important entities and the ICT third parties serving them. Ænix runs NIS2-aligned platform readiness engagements that produce a control-level map, supply-chain mapping to the second hop, an incident-detection capability assessment, and an architecture-level remediation plan. The Ænix Private Cloud Platform is built to support NIS2 work, on Cozystack — an Apache 2.0 CNCF Sandbox project providing tenant isolation, Cilium (eBPF) network segmentation, opt-in volume encryption, and audit logging with configurable retention.**
quick_facts:
  - label: "What it is"
    value: "A NIS2-aligned platform readiness engagement that maps your cloud architecture against the EU NIS2 Directive (EU 2022/2555) and produces an architecture-level remediation plan."
  - label: "Licence"
    value: "Apache 2.0 (no per-CPU / per-core licensing)"
  - label: "Status"
    value: "Cozystack is a CNCF project (Sandbox since 2025-02-28; Incubating application in due diligence)"
  - label: "Who it is for"
    value: "Essential and important entities (energy, transport, banking, healthcare, digital infrastructure, public administration, and more) plus the ICT third parties serving them."
  - label: "Engagement timeline"
    value: "14-day focused NIS2 variant, or 28-day variant mapping NIS2 + DORA + GDPR in one engagement."
  - label: "Standard covered"
    value: "NIS2 Directive (EU) 2022/2555 — Articles 20 (governance and management-body accountability), 21 (risk-management measures, incl. supply-chain security at 21(2)(d)) and 23 (reporting obligations)."
  - label: "Key capability"
    value: "Cozystack provides tenant isolation, Cilium/NetworkPolicy segmentation, opt-in volume encryption, air-gapped installation and audit logging with configurable retention (30 days by default)."
faq:
  - q: "Has the NIS2 transposition deadline passed?"
    a: "Yes. Article 41 set a single transposition deadline of 17 October 2024 for all member states. Some member states transposed late, so check the status of your national law, but in-scope entities should treat the obligations as live."
  - q: "Is there a NIS2 certification we can obtain?"
    a: "No. NIS2 is outcome-based. National cybersecurity certification schemes may be referenced in implementing rules, but there is no single NIS2 stamp or certificate to achieve."
  - q: "How does NIS2 differ from DORA?"
    a: "DORA is sector-specific to financial services; NIS2 is sectoral but far broader. Many entities fall under both with overlapping but not identical requirements. The 28-day Ænix engagement variant maps both regulators, plus GDPR, in a single engagement."
  - q: "What does the Ænix NIS2 engagement produce?"
    a: "A NIS2 control-level map, supply-chain mapping to the second hop for critical-function ICT third parties, an incident detection and reporting capability assessment against the 24/72-hour and one-month timelines, a business continuity and vulnerability management posture review, and an architecture-level remediation plan."
  - q: "How does Cozystack support NIS2 requirements?"
    a: "Cozystack provides tenant isolation with Cilium (eBPF) and NetworkPolicy segmentation, opt-in volume encryption, air-gapped installation, and audit logging with configurable retention (30 days by default) that can be shipped to your own immutable store. These support the risk-management measures listed in Article 21(2) — access control, network security, business continuity, and the telemetry that makes Article 23 reporting windows achievable. What the platform does and does not provide by default is documented on the compliance evidence pages."
  - q: "Who delivers the engagement?"
    a: "Ænix engineers — engineering teams in the EU and Central Asia; EU contracts through AENIX s.r.o. (Czech Republic), which holds ISO/IEC 27001:2022 certification. Recommendations reflect technical fit and regulatory alignment, with no hyperscaler partnership bias."
---

<!-- BLOCK 1 -->


**The NIS2 Directive (EU 2022/2555) had to be transposed by 17 October 2024; some member states transposed late, so check your national law. For essential and important entities — energy, transport, banking, financial market infrastructures, healthcare, drinking water, digital infrastructure, public administration, postal, waste, ICT services, and several other sectors — NIS2 imposes specific cybersecurity and incident-management requirements that map directly to cloud architecture.**

Ænix runs NIS2-aligned platform readiness engagements for in-scope entities and the ICT third parties serving them. Output: a control-level map of where you stand today, where the gaps are, and what an architecture-level remediation plan looks like.

> **Pairs with:** **[Ænix Private Cloud Platform](/solutions/enterprise-cloud-platform/)** — built to support NIS2 work (Art. 21 risk-management measures, Art. 23 incident reporting, and a published vulnerability disclosure process — see Art. 12). Tenant isolation with NetworkPolicy / Cilium segmentation, opt-in volume encryption, audit logging with configurable retention. Free [NIS2 Compliance Checklist →](/resources/nis2-compliance-checklist/).

<div class="cta-row">
  <a class="cta-primary" href="/contact/">Book a call</a>
  <a class="cta-secondary" href="/resources/nis2-compliance-checklist/">Get the NIS2 checklist →</a>
</div>

<div class="trust-badges">
ISO/IEC 27001:2022 (AENIX s.r.o.) · Mutual NDA · No hyperscaler bias · Written deliverables</div>

<!-- /BLOCK 1 -->

---

<!-- BLOCK 2: WHO -->

## Who has NIS2 in scope

> **The measured evidence behind these controls** — full CIS Kubernetes Benchmark results, Kubernetes conformance listings, and a plain statement of what Ænix does and does not claim — lives on the [compliance evidence pages](/certification/#security-compliance). Those pages are run output and reasoning, published so an assessor can check it. AENIX s.r.o. itself holds [ISO/IEC 27001:2022 certification](/compliance/iso-27001/) for its own ISMS.

> **Reading as a CISO?** The [CISO guide](/for/ciso/) summarises what the platform does and does not provide.

NIS2 applies broadly to:

- **Essential entities** — energy, transport, banking, financial market infrastructures, healthcare, drinking water, wastewater, digital infrastructure (IXPs, DNS, TLD, cloud providers, datacenter providers, CDN, MSPs, MSSPs, public electronic comms), public administration, space.
- **Important entities** — postal, waste management, chemical, food, manufacturing of critical products, digital service providers (online marketplaces, search engines, social platforms), R&D.
- **ICT third parties** serving in-scope entities.

If your sector is in scope or your customers are in scope, NIS2 architectural requirements apply.

<!-- /BLOCK 2 -->

---

<!-- BLOCK 3: WHAT NIS2 REQUIRES -->

<div class="band-fullbleed band-fullbleed--tint">
<div class="band-fullbleed__inner">

## What NIS2 requires of cloud architecture

<div class="grid-2x2">

**1. Risk management measures (Article 21)**
Documented cybersecurity risk-management practices covering policies on risk analysis, ICT asset management, incident handling, business continuity, supply chain security, vulnerability handling, security in network/IS acquisition.

**2. Incident reporting (Article 23)**
Incidents reported to CSIRT/competent authority within 24 hours (early warning), 72 hours (incident notification), and one month (final report). Architecture must support detection and reporting at these timelines.

**3. Supply-chain security (Article 21(2)(d))**
Risk-management measures must cover the security of the supply chain, including the relationships between the entity and its direct suppliers and service providers. In practice that means supplier mapping, exit readiness, and supplier monitoring — not a questionnaire on file.

**4. Management-body accountability (Article 20)**
Management bodies must approve the risk-management measures, oversee their implementation, and follow cybersecurity training — and can be held liable for failure to do so. Compliance is not delegated entirely to technical teams.

</div>

For a control-level checklist, see **[the NIS2 compliance checklist](/resources/nis2-compliance-checklist/)**.

</div>
</div>

<!-- /BLOCK 3 -->

---

<!-- BLOCK 4: WHERE COMMON SETUPS FAIL -->

## Where most cloud setups fail NIS2 audit

<div class="gap-cards-2">

**Incident detection too slow for 24-hour deadline**
Detection requires telemetry and monitoring tuned to recognize the kinds of events NIS2 considers reportable. Most cloud setups have observability for performance, not for incident detection at NIS2 timelines.

**ICT supply chain mapped only to first hop**
NIS2 requires visibility into the supply chain for critical-function ICT third parties. Most organizations cannot enumerate beyond their direct vendors.

**Backup and BCP works on paper, not in drill**
NIS2 requires business continuity. Most BCP plans are documents that have never been tested under realistic failure scenarios.

**Vulnerability management is reactive**
Patch cycles run on monthly cadence; critical vulnerabilities get emergency patches. NIS2 expects more proactive vulnerability handling for critical infrastructure.

</div>

<!-- /BLOCK 4 -->

---

<!-- BLOCK 5: HOW WE HELP -->

## How Ænix helps

<div class="arch-section__fig">
<div class="diagram">
<div class="diagram__node"><b>NIS2 obligations</b><div class="diagram__chips"><span>Art. 21 risk-management measures</span><span>Art. 23 incident reporting</span><span>Art. 21(2)(d) supply-chain security</span></div></div>
<div class="diagram__conn">mapped control-by-control by</div>
<div class="diagram__node diagram__node--brand"><b>Ænix engagement on Cozystack</b><div class="diagram__chips"><span>Tenant isolation</span><span>Cilium/NetworkPolicy segmentation</span><span>Opt-in volume encryption</span><span>Audit logging</span></div></div>
<div class="diagram__conn">produces</div>
<div class="diagram__node"><b>Audit-ready architecture</b><div class="diagram__chips"><span>Architecture-level remediation plan</span></div></div>
</div>
</div>

The NIS2 engagement runs as part of our **[Platform Readiness Assessment](/services/platform-readiness-assessment/)** with sovereignty + regulator-gap workstream emphasized. The 14- or 28-day engagement produces:

- **NIS2 control-level map** — control-by-control review of what your architecture demonstrates
- **Supply chain mapping** — to second hop for critical-function ICT third parties
- **Incident detection and reporting capability assessment** — telemetry and processes against the 24/72-hour/one-month timelines
- **Business continuity and vulnerability management posture**
- **Architecture-level remediation plan**

Delivered by Ænix engineers with regulator-dialog experience (engineering teams in the EU and Central Asia; EU contracts through AENIX s.r.o.). The same engineers also run [DORA compliance](/solutions/dora-compliance/) — the 28-day variant maps both regulators in one engagement.

<!-- /BLOCK 5 -->

---

<!-- BLOCK 6: WHY AENIX -->

## Why Ænix specifically

- **Engineers who build the platforms** — teams in the EU and Central Asia, with experience inside the same regulatory frameworks as your customers.
- **No hyperscaler bias.** Recommendations reflect technical fit and regulatory alignment, not partnership economics.
- **Open-source platform foundation.** [Cozystack](/products/cozystack/) supports air-gapped installation, opt-in volume encryption and audit logging; the [compliance evidence pages](/certification/#security-compliance) state what is and is not provided by default.
- **Cross-regulator engagement** — DORA + NIS2 + GDPR mapped together in 28-day variant.

<!-- /BLOCK 6 -->

---

<!-- BLOCK 7: TIMELINE -->

| When | What | Output |
|---|---|---|
| **Day 0** | 30-min discovery call (free) | Confirm fit, narrow NIS2 scope (which sectors / which obligations) |
| **Days 1-13 (or 1-27)** | Sovereignty + regulator-gap workstream | Daily updates, three checkpoints |
| **Day 14 (or 28)** | Executive readout (60-90 min) | Written report: NIS2 control map, supply-chain map, BCP/incident posture, remediation plan |

<!-- /BLOCK 7 -->

---

<!-- BLOCK 8: PROOF -->

## Case studies

Nine anonymised case studies are published on the [case studies page](/case-studies/), in anonymised form where the customer requires it. Reference calls are arranged under NDA where the customer agrees.

{{< quote-carousel >}}

<!-- /BLOCK 8 -->

---

<!-- BLOCK 9: PRICING -->

<div class="pricing-cards-2">

### 14-day (focused NIS2)
**On request**

### 28-day (NIS2 + DORA + GDPR overlay)
**On request**

</div>

<!-- /BLOCK 9 -->

---

<!-- BLOCK 10: FAQ -->

---

<!-- BLOCK 11: CTA -->

<a id="discovery"></a>
<div class="cta-row">
  <a class="cta-primary" href="/contact/">Book a call</a>
</div>

- **[NIS2 compliance checklist](/resources/nis2-compliance-checklist/)** — control-level checklist
- **[NIS2 requirements for cloud infrastructure](/blog/2026/05/nis2-requirements-cloud-infrastructure-checklist/)** — long-form explainer
- **[DORA compliance](/solutions/dora-compliance/)** — financial-services regulator
- **[Data sovereignty](/solutions/data-sovereignty/)** — adjacent trigger
- **[Cozystack](/products/cozystack/)** — sovereign-by-architecture platform

<!-- /BLOCK 11 -->

---

<!-- BLOCK 12: FOOTER -->

*Ænix created Cozystack — a CNCF Sandbox project and CNCF Certified Kubernetes distribution — and co-maintains it. AENIX s.r.o. holds ISO/IEC 27001:2022 certification.*

<!-- /BLOCK 12 -->

