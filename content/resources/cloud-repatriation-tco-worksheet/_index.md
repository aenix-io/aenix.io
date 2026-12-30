---
layout: "v2-resource"   # 2026 design (Figma 12 · Resources): copy in `resource:` below + data/v2/resources/download.yaml; the markdown body is not rendered
title: "Cloud Repatriation TCO Worksheet — model your exit case (free PDF + CSV)"
seo_title: "Cloud Repatriation TCO Worksheet"   # = the Figma H1 (owner's rule)
primary_keyword: "cloud repatriation TCO worksheet"
secondary_keywords:
  - "cloud repatriation cost model"
  - "public cloud vs private cloud TCO template"
description: "A free worksheet that takes your actual public-cloud spend and turns it into an honest five-year TCO comparison against private cloud. PDF plus editable CSV."
type: "page"
related_pages: ["/solutions/enterprise-cloud-platform/"]
language: "en"
quick_facts_style: "rows"
faq_style: "rows"
direct_answer: |
  **The Cloud Repatriation TCO Worksheet is a free nine-page worksheet, delivered as a PDF plus an editable CSV that opens in Excel or Google Sheets, which compares the true total cost of ownership of staying on public cloud versus moving workloads to private cloud. It is built for CFOs, FinOps practitioners, platform engineering leads, and CIOs preparing a board recommendation. The worksheet captures often-missed costs on both sides: hyperscaler egress, idle and over-sized resources, reserved-instance underutilization, and managed-service premiums against destination hardware, colocation, storage, backup, DR, and platform-team capacity. Ænix uses it during the cost workstream of its Platform Readiness Assessment. The worksheet is vendor-neutral; the destination Ænix typically recommends is Ænix Private Cloud Platform, built on Cozystack, an open-source CNCF Sandbox project licensed under Apache 2.0.**

quick_facts:
  - label: "What it is"
    value: "A free nine-page TCO worksheet (PDF plus editable CSV) comparing public-cloud spend against private-cloud repatriation, including hidden costs on both sides."
  - label: "Format"
    value: "Free nine-page PDF plus an editable CSV for Excel or Google Sheets, delivered by email"
  - label: "Who it's for"
    value: "CFOs and finance partners, FinOps practitioners, platform engineering leads, and CIOs building a repatriation business case."
  - label: "What it models"
    value: "Public-cloud current state, destination architecture cost, per-workload classification, five-year cost trajectory, and a stay / partial / full repatriation decision framework."
  - label: "How Ænix uses it"
    value: "Drives the cost workstream of the Platform Readiness Assessment; full TCO modelling and architecture design follow as a paid engagement."
  - label: "Destination platform"
    value: "Ænix Private Cloud Platform (or Ænix Public Cloud Platform if you sell cloud), built on Cozystack: KubeVirt VMs and containers on one Kubernetes API, Cilium (eBPF) networking, LINSTOR/DRBD storage, Tenant CRD multi-tenancy. The worksheet itself is vendor-neutral and works for any destination."

faq:
  - q: "What is cloud repatriation TCO and why does it need its own worksheet?"
    a: "Cloud repatriation TCO is the all-in cost comparison of keeping workloads on public cloud versus running them on private infrastructure. A worksheet is needed because both sides hide costs: cloud bills understate egress and commitment waste, while naive private-cloud estimates omit datacenter, DR, and platform-team capacity. The template surfaces both honestly."
  - q: "Is the worksheet really free, and what format is it in?"
    a: "Yes. You get a nine-page PDF worksheet you can print and fill in, plus a CSV of the same line items that opens directly in Excel or Google Sheets so finance can total it in the tool they already use. Where a figure is calculated from others, the worksheet states the formula so you can reproduce it."
  - q: "Which hidden costs does the worksheet capture?"
    a: "On the cloud side: egress, idle and over-sized resources, reserved-instance and savings-plan underutilization, and hyperscaler managed-service premiums. On the destination side: hardware acquisition and 5-year refresh, colocation, network bandwidth, storage growth, backup and DR, identity and observability tooling, and platform-engineering capacity."
  - q: "Do I have to repatriate every workload to benefit?"
    a: "No. Section 3 classifies each workload as repatriate now, later, stay, or reassess, ranked by net repatriation ROI. The largest workloads usually account for the bulk of the cost case, so partial repatriation is a valid and common outcome."
  - q: "What is the repatriation destination Ænix recommends?"
    a: "A platform built on Cozystack, an Apache 2.0 CNCF Sandbox project. It runs virtual machines via KubeVirt and containers on a single Kubernetes API, with Cilium eBPF networking, LINSTOR/DRBD storage, and Tenant-CRD multi-tenancy. Which platform fits depends on buyer profile: Ænix Public Cloud Platform if you sell cloud to customers, Ænix Private Cloud Platform if you run it for your own organisation, with Ænix AI Platform added for GPU-heavy estates."
  - q: "What happens after I download and fill in the worksheet?"
    a: "The worksheet gives you the analytical foundation. For full TCO modelling and architecture design, Ænix offers Cloud repatriation services and a Platform Readiness Assessment, where the worksheet feeds the cost workstream."

# v2-resource copy (Figma). `form` is the lead-magnet key of the pipedrive-form shortcode.
resource:
  form: cloud-repatriation-tco-worksheet
  kicker: "Cloud costs · PDF + editable CSV"
  title: "Cloud Repatriation TCO Worksheet"
  lead: "Compare five years of public-cloud spend with the cost of running workloads on infrastructure you control."
  inside:
    - icon: book
      title: "Current cloud spend"
      text: "Break down egress, idle capacity, service premiums and unused commitments."
    - icon: network
      title: "Private-cloud costs"
      text: "Estimate hardware, facilities, networking and the people needed to operate the platform."
    - icon: check
      title: "Workload decisions"
      text: "Use the editable CSV to compare staying, moving selected workloads or moving more broadly."
---

**A nine-page worksheet — PDF plus an editable CSV that opens in Excel or Google Sheets — that takes your actual public-cloud spend and produces an honest five-year TCO comparison against private cloud. Models hidden costs (egress, idle resources, commitment underutilization, hyperscaler-managed-service premiums) plus realistic destination costs (hardware, datacenter, platform-team capacity, ops). Used by Ænix during the cost workstream of a Platform Readiness Assessment.**

> **Pairs with:** any **[Ænix platform](/#solutions)** — the repatriation destination depends on buyer profile. If you sell cloud to customers → [Public Cloud Platform](/solutions/public-cloud-platform/). If you run it for your own organisation → [Private Cloud Platform](/solutions/enterprise-cloud-platform/). GPU-heavy either way → add the [AI Platform](/solutions/ai-cloud-platform/).

<div class="lead-magnet-form">
{{< pipedrive-form type="lead-magnet" resource="cloud-repatriation-tco-worksheet" >}}
<p class="lead-magnet-form__note">Download the TCO worksheet (PDF + editable CSV)</p>
</div>

---

## What's in the worksheet

### Section 1: Public-cloud current state
- Monthly bill breakdown by account / service / team
- Reserved Instances / Savings Plans utilization
- Egress costs (often missed)
- Idle / over-sized resources
- Hyperscaler-managed-service premium analysis
- Commitment expiration ladder

### Section 2: Destination architecture
- Hardware acquisition + 5-year refresh
- Datacenter / colocation
- Network bandwidth + egress between sites
- Storage tiering and growth
- Backup and DR infrastructure
- Identity, observability, platform tooling
- Platform-engineering capacity needed
- Software licences where applicable

### Section 3: Workload classification
- Per-workload: repatriate now / later / stay / reassess
- Ranked by net repatriation ROI
- The largest workloads usually carry the bulk of the cost case

### Section 4: Cost trajectory
- Year 0 through Year 5, with the break-even point
- Sensitivity analysis for occupancy assumptions
- CFO-grade summary

### Section 5: Decision framework
- Stay / partial repatriate / full repatriate
- Risk factors and dependencies

<div class="arch-section__fig">
<div class="diagram">
<div class="diagram__node"><b>TCO worksheet</b><div class="diagram__chips"><span>PDF + editable CSV</span><span>5 sections</span></div></div>
<div class="diagram__conn">feeds</div>
<div class="diagram__node diagram__node--brand"><b>Platform Readiness Assessment</b><div class="diagram__chips"><span>Cost workstream</span></div></div>
<div class="diagram__conn">outputs</div>
<div class="diagram__node"><b>Board recommendation</b><div class="diagram__chips"><span>Stay / partial / full repatriate</span></div></div>
</div>
</div>

---

## Who uses this

- CFOs and finance partners evaluating cloud cost
- Platform engineering leads scoping repatriation
- CIOs preparing board recommendation
- FinOps practitioners

---

## After downloading

The worksheet gives you the analytical foundation. For full TCO modelling and architecture design see **[Enterprise Cloud Platform](/solutions/enterprise-cloud-platform/)** or **[Platform Readiness Assessment](/contact/)**.

---

## Related resources

- **[Enterprise Cloud Platform](/solutions/enterprise-cloud-platform/)** — engagement details
- **[Ænix solutions](/#solutions)** — without architectural change
- **[VMware migration checklist](/resources/vmware-migration-checklist/)** — adjacent migration trigger

---

*Ænix created Cozystack (a CNCF Sandbox project) and co-maintains it with maintainers from other companies. On top of it, Ænix offers three platforms — Public Cloud, Private Cloud and AI.*

<!-- Word count: ~500. -->
