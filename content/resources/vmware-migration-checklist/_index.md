---
layout: "v2-resource"   # 2026 design (Figma 12 · Resources): copy in `resource:` below + data/v2/resources/download.yaml; the markdown body is not rendered
title: "VMware Migration Assessment Checklist — download free"
seo_title: "VMware Migration Assessment Checklist"   # = the Figma H1 (owner's rule)
description: "A free 25-point checklist for a VMware exit: inventory, dependencies, network and storage redesign, multi-tenancy, GPU, sovereignty and cost trajectory."
primary_keyword: "VMware migration checklist"
secondary_keywords:
  - "VMware exit checklist"
  - "VMware migration assessment"
type: "page"
related_pages:
  - /blog/2026/05/cozystack-vs-vmware-deep-dive/
  - /solutions/public-cloud-platform/
  - /solutions/enterprise-cloud-platform/
language: "en"
quick_facts_style: "rows"
faq_style: "rows"
direct_answer: |
  **The VMware Migration Assessment Checklist is a 25-point structured discovery framework for organizations evaluating a VMware exit, covering workload inventory, dependency mapping (vSAN, NSX, vCloud Director, vRealize), network and storage redesign, multi-tenancy modelling, AI/GPU workloads, sovereignty and compliance (DORA, NIS2), operational readiness, and cost trajectory. It is aimed at infrastructure leads, platform engineers, CIO offices, and procurement teams in early evaluation. Ænix uses the same checklist during its Platform Readiness Assessment (14 or 28 days) and offers it free as a downloadable PDF. The recommended destination is Cozystack, the Apache 2.0 CNCF Sandbox project Ænix created and co-maintains, which runs VMs and containers on one Kubernetes API via KubeVirt with Cilium networking and LINSTOR/DRBD storage.**
quick_facts:
  - label: "What it is"
    value: "A free 25-point checklist for evaluating a VMware exit, spanning inventory, dependencies, networking, storage, multi-tenancy, AI/GPU, sovereignty, and cost."
  - label: "Format"
    value: "Free PDF, 25 points in eight areas, delivered by email; typically 1-3 hours to work through"
  - label: "Who it's for"
    value: "Infrastructure leads, platform engineers, CIO offices, and procurement teams in early VMware-exit evaluation."
  - label: "How Ænix uses it"
    value: "It mirrors the structured discovery Ænix runs during its Platform Readiness Assessment (14 or 28 days, fixed price)."
  - label: "Destination platform"
    value: "Cozystack — VMs and containers on one Kubernetes API via KubeVirt, Cilium (eBPF) networking, LINSTOR/DRBD storage, Tenant CRD multi-tenancy."
  - label: "Compliance coverage"
    value: "Checklist items map VMware exit decisions to DORA and NIS2 alignment and key handling."
faq:
  - q: "What does the VMware migration checklist cover?"
    a: "Eight areas: workload inventory and criticality tiers, dependencies (vSAN, NSX, vCloud Director, vRealize), network and storage redesign, multi-tenancy modelling, AI/GPU workloads, sovereignty and compliance, operational readiness, and cost trajectory."
  - q: "How much does the checklist cost?"
    a: "It is free. The download is a lead magnet, so it asks for an email address but carries no charge or commitment."
  - q: "What platform does the checklist recommend migrating to?"
    a: "Cozystack, the Apache 2.0 CNCF Sandbox project Ænix created and co-maintains. It runs VMs and containers on one Kubernetes API using KubeVirt, with Cilium networking and LINSTOR/DRBD storage. vCloud Director organizations map to the Cozystack Tenant CRD."
  - q: "How does the checklist map vCloud Director multi-tenancy?"
    a: "It translates vCloud Director organizations to the Cozystack Tenant CRD, the native multi-tenancy primitive, so hosting providers can model existing tenant boundaries on the new platform."
  - q: "Can I get a deeper assessment than the checklist provides?"
    a: "Yes. The checklist supports internal discovery; for TCO modelling and architecture design, Ænix runs a fixed-price Platform Readiness Assessment of 14 or 28 days. The resulting build is quoted after the assessment; support tiers for self-run Cozystack start at $1,250 per 10 nodes per month."
  - q: "Does the checklist address AI and GPU workloads?"
    a: "Yes. It compares VMware vGPU to KubeVirt vGPU so teams running GPU-backed AI/ML workloads can plan how those map onto a Kubernetes-based platform after a VMware exit."

# v2-resource copy (Figma). `form` is the lead-magnet key of the pipedrive-form shortcode.
resource:
  form: vmware-migration-checklist
  kicker: "Migration · PDF"
  title: "VMware Migration Assessment Checklist"
  lead: "Use a 25-point checklist to inventory VMware workloads and identify what you need to validate before a migration."
  inside:
    - icon: book
      title: "Workload inventory"
      text: "Record VMs, operating systems, criticality and dependencies such as NSX and vSAN."
    - icon: network
      title: "Target architecture"
      text: "Flag networking, storage, tenant and GPU requirements that may need a redesign."
    - icon: check
      title: "Operational readiness"
      text: "Review recovery procedures, ownership and the cost inputs for your migration plan."
---

**A 25-point checklist for organizations evaluating a VMware exit. Covers inventory, dependencies, networking, storage, multi-tenancy, AI/GPU, sovereignty, and operational readiness. Used by Ænix during Platform Readiness Assessments (14 or 28 days) and offered free to teams in early evaluation.**

> **Pairs with:** **[Ænix Public Cloud Platform](/solutions/public-cloud-platform/)** for hosting providers exiting VMware Cloud Director; **[Private Cloud Platform](/solutions/enterprise-cloud-platform/)** for regulated enterprises exiting VCF.

<div class="lead-magnet-form">
{{< pipedrive-form type="lead-magnet" resource="vmware-migration-checklist" >}}
<p class="lead-magnet-form__note">Download the checklist (PDF)</p>
</div>

---

## What's in the checklist

- **Inventory** — workload count, OS mix, criticality tiers
- **Dependencies** — vSAN, NSX, vCD, vRealize, custom integrations
- **Network and storage redesign** — what maps directly, what needs new architecture
- **Multi-tenancy model** — vCD organizations to Cozystack Tenant CRD
- **AI/GPU workloads** — VMware vGPU vs KubeVirt vGPU
- **Sovereignty and compliance** — DORA/NIS2 alignment, key custody
- **Operational readiness** — runbooks, on-call, knowledge transfer
- **Cost trajectory** — TCO inputs, commitment expirations, repatriation candidates

<div class="arch-section__fig">
<div class="diagram">
<div class="diagram__node"><b>25-point checklist</b><div class="diagram__chips"><span>8 areas</span><span>Free PDF</span></div></div>
<div class="diagram__conn">feeds</div>
<div class="diagram__node diagram__node--brand"><b>Platform Readiness Assessment (14 or 28 days)</b><div class="diagram__chips"><span>TCO modelling</span><span>Architecture design</span></div></div>
<div class="diagram__conn">targets</div>
<div class="diagram__node"><b>Cozystack destination</b><div class="diagram__chips"><span>VMs + containers on one Kubernetes API</span></div></div>
</div>
</div>

---

## Who uses this

- Infrastructure leads in early evaluation phase
- Platform engineers preparing for assessment engagement
- CIO offices preparing board recommendation
- Procurement teams scoping RFP

---

## After downloading

The checklist gives you the structured discovery your organization can do internally. For deeper assessment with TCO modelling and architecture design, see **[Platform Readiness Assessment](/contact/)** or **VMware migration hub**.

---

## Related resources

- **[Cozystack vs VMware deep dive](/blog/2026/05/cozystack-vs-vmware-deep-dive/)** — head-to-head comparison
- **[Best VMware alternatives in 2026](/blog/2026/05/best-vmware-alternatives-2026-detailed-comparison/)** — market comparison
- **[Enterprise Cloud Platform](/solutions/enterprise-cloud-platform/)** — when VMware exit aligns with hyperscaler exit

---

*Ænix created Cozystack (a CNCF Sandbox project) and co-maintains it with maintainers from other companies. On top of it, Ænix offers three platforms — Public Cloud, Private Cloud and AI.*

<!-- SEO: title "VMware Migration Assessment Checklist (Free Download) | Ænix"
Description: "25-point checklist for VMware exit evaluation: inventory, dependencies, networking, storage, sovereignty, cost. Free PDF download."
Word count: ~400.
Lead magnet — primary metric: email captures, not direct conversions. -->
