---
title: "Cloud platform for telecom operators — sovereign, edge-ready, AI-aware"
seo_title: "Sovereign edge-to-core cloud for telecom operators"
description: "Sovereign edge-to-core cloud for telecom operators: SR-IOV and DPDK where the dataplane demands it, KubeVirt for VNFs, Cilium for everything else."
related_pages:
  - /solutions/sovereign-ai/
  - /solutions/data-sovereignty/
  - /solutions/cloud-repatriation/
  - /services/private-cloud-consulting/
  - /services/platform-readiness-assessment/
  - /products/public-cloud-platform/
  - /products/private-cloud-platform/
  - /products/cozystack/
language: "en"
quick_facts_style: "rows"
faq_style: "rows"
direct_answer: |
  **Ænix builds sovereign, edge-ready cloud platforms for telecom operators across the EU, DACH, and Central Asia, using Cozystack — the open-source (Apache 2.0) CNCF Sandbox project Ænix created and co-maintains with maintainers from other companies. The same platform is designed to run at core data centres, regional sites, and customer-edge locations under one operations model, replacing aging NFV environments with a Kubernetes-native foundation that runs VMs and containers on one API via KubeVirt. It supports 5G MEC and VNFs at the edge, multi-tenant customer-facing sovereign cloud products via the Tenant CRD, sovereign AI for telco-data analytics and customer-care workloads, and the NIS2 duties of essential entities with air-gapped installs and opt-in volume encryption. Ænix delivers this as a fixed-price Platform Readiness Assessment followed by a 3–6 month pilot, then 9–18 months to a full multi-site rollout, with no per-CPU licensing.**
quick_facts:
  - label: "What it is"
    value: "A sovereign, edge-to-core cloud platform for telecom operators, built on Cozystack and delivered with Ænix implementation services."
  - label: "Licence"
    value: "Apache 2.0 (no per-CPU / per-core licensing)"
  - label: "Status"
    value: "Cozystack is a CNCF project (Sandbox since 2025-02-28; Incubating application in due diligence)"
  - label: "Who it's for"
    value: "Telecom operators in the EU, DACH, and Central Asia running NFV-to-Kubernetes transitions, edge cloud, sovereign-cloud product launches, or telco AI infrastructure."
  - label: "Key capability"
    value: "One platform across core DC, regional, and customer-edge sites: KubeVirt for VMs and containers, Cilium (eBPF) networking, LINSTOR/DRBD storage, and Tenant CRD multi-tenancy for customer-facing offers."
  - label: "Regulation"
    value: "Built to support NIS2 for telecom essential entities: air-gapped installs, opt-in volume encryption, exportable audit logs. AENIX s.r.o. holds ISO/IEC 27001:2022 for its own ISMS."
  - label: "Engagement"
    value: "Fixed-price Platform Readiness Assessment (14 or 28 days) first; then a 3–6 month pilot, then 9–18 months to a full multi-site rollout."
faq:
  - q: "Can the same platform run at both core data centres and edge sites?"
    a: "Yes. Cozystack is designed to run at core data centres, regional sites, and customer-edge locations under one unified operations model, supporting 5G MEC and VNFs at the edge while sharing the same platform abstraction with the core."
  - q: "How does Ænix help telcos replace legacy NFV environments?"
    a: "Ænix transitions legacy NFV environments to Kubernetes-native equivalents on Cozystack, which runs both VMs and containers on a single Kubernetes API through KubeVirt — so VNFs and cloud-native workloads coexist on one platform."
  - q: "Is this suitable for launching customer-facing sovereign cloud products?"
    a: "Yes. Cozystack's Tenant CRD is designed for the service-provider, multi-tenant model, making it suitable for telcos that resell platform capability or launch customer-facing sovereign cloud products at multi-region scale."
  - q: "Does it support NIS2 compliance for telecom operators?"
    a: "Telecom is an essential entity under NIS2. The platform supports air-gapped installs, opt-in volume encryption, and audit logs you can ship to your own store, built to support NIS2 risk-management measures (Article 21), with telecom-specific NIS2 workstreams in the Platform Readiness Assessment."
  - q: "Is there per-CPU or per-core licensing?"
    a: "No. Cozystack is Apache 2.0 with no per-CPU or per-core licensing, which avoids vendor lock-in across the long hardware refresh cycles typical in telecom. Ænix sells platform subscriptions and services on top — not a licence."
  - q: "How long does a telecom platform engagement take?"
    a: "Ænix starts with a fixed-price 14- or 28-day Platform Readiness Assessment covering multi-site architecture, edge readiness, sovereign-cloud packaging, NIS2 controls, and telco AI use cases. Multi-site programmes then typically run a 3–6 month pilot, then 9–18 months to a full multi-site rollout."
aliases:
  - "/de/branchen/telco/"
---

**Telecom operators in 2026 face an architectural inflection point: legacy NFV environments aging out, edge-compute demands growing, sovereign-cloud branded products launching across the sector, AI workloads on customer data, and NIS2 essential-entity compliance. The architectural answer is a coherent platform that runs at core data centres, regional sites, and customer edge — under one operations model.**

Ænix builds platforms for telecom operators across the EU, DACH, and Central Asia. Same platform, [Cozystack](/products/cozystack/), at core and edge. AENIX s.r.o. holds [ISO/IEC 27001:2022 certification](/compliance/iso-27001/) for its own ISMS; cloud leads can start with the [head of cloud guide](/for/head-of-cloud/).

> **Pairs with:** **[Ænix Public Cloud Platform](/products/public-cloud-platform/)** for telcos launching customer-facing sovereign cloud products at multi-region scale; **[Private Cloud Platform](/products/private-cloud-platform/)** for NIS2-aligned internal cloud and edge platforms.

<div class="cta-row">
  <a class="cta-primary" href="/contact/">Book a call</a>
  <a class="cta-secondary" href="/solutions/sovereign-ai/">Sovereign AI →</a>
</div>

---

<div class="band-fullbleed band-fullbleed--tint">
<div class="band-fullbleed__inner">

## What telecom operators come to us for

- **Sovereign cloud product launches** — operators offering customer-facing sovereign cloud (regional telco sovereign cloud products, member-state-specific sovereign products). See **[Data sovereignty](/solutions/data-sovereignty/)**.
- **NFV → Kubernetes platform transitions** — legacy NFV environments replaced with Kubernetes-native equivalents.
- **Edge cloud at scale** — central core + regional + customer-edge sites under unified operations.
- **Sovereign AI infrastructure** — telco-data analytics, customer-care AI, network-ops AI.
- **NIS2 compliance** — telecom is an essential entity under NIS2.
- **Hyperscaler exit** — sustained workloads where economics no longer fit.

</div>
</div>

---

## Why telco architecture is different

<div class="arch-section__fig">
<div class="diagram">
<div class="diagram__node"><b>Core data centre</b></div>
<div class="diagram__conn">extends to</div>
<div class="diagram__node"><b>Regional sites</b></div>
<div class="diagram__conn">extends to</div>
<div class="diagram__node"><b>Customer edge</b><div class="diagram__chips"><span>5G MEC</span><span>VNFs</span></div></div>
<div class="diagram__conn">runs on</div>
<div class="diagram__node diagram__node--brand"><b>Cozystack</b><div class="diagram__chips"><span>KubeVirt VMs + containers</span><span>Cilium (eBPF)</span><span>LINSTOR/DRBD</span><span>Tenant CRD</span></div></div>
</div>
</div>

- **Multi-site operations** — core DC + regional sites + edge sites + customer-premises equipment, under one platform abstraction.
- **5G + AI convergence** — network slicing, MEC, and AI inference at edge.
- **Regulatory complexity** — NIS2 essential-entity, sectoral telco regulators, sovereignty mandates per jurisdiction.
- **Customer-facing offers** — many telcos resell platform capability to enterprise customers; multi-tenant customer-facing model is structural.
- **Long depreciation cycles** — hardware refresh cycles longer than typical enterprise; platform must work on multiple hardware generations.

### The dataplane question

Everything above is true of any distributed estate. What makes telco different is that a share of the workload does not tolerate a generic Kubernetes dataplane, and a platform that cannot say how it handles that is not a telco platform.

- **SR-IOV and device passthrough.** Packet-processing functions want a VF bound directly to the workload, not a veth pair. Cozystack supports SR-IOV virtual functions and PCI passthrough into KubeVirt VMs, so a VNF that was certified on a VF keeps its VF. Where a function needs a whole NIC or an accelerator, it gets one.
- **DPDK and userspace networking.** Functions built on DPDK bypass the kernel network stack entirely; they need hugepages, CPU pinning, isolated cores and a NUMA-aware placement, not a best-effort scheduler slot. Those are node-level and pod-level settings on the platform, applied per workload class rather than cluster-wide, so a DPDK function and an ordinary microservice share a cluster without either compromising.
- **CNFs and the VNFs that are not ready to become CNFs.** Vendor network functions arrive as VMs with a support matrix, and the transition to containers happens on the vendor's schedule, not yours. Both run side by side on one platform: KubeVirt for the VM-packaged functions, containers for the cloud-native ones, one API, one lifecycle, one observability stack.
- **Cilium and eBPF for everything else.** Management, OSS/BSS, customer-facing services and MEC applications run on the eBPF dataplane, with network policy and observability that do not require a sidecar per pod.

The honest boundary: this is a platform for the estate around the network — MEC, edge applications, OSS/BSS, customer-facing cloud, AI inference, and the VNFs that live in a data centre. It is not a claim to replace a purpose-built packet core.

---

## How Ænix engages with telecom operators

Standard **[Platform Readiness Assessment](/services/platform-readiness-assessment/)** with telecom-specific workstreams: multi-site architecture, edge readiness, sovereign-cloud product packaging (where applicable), NIS2 controls, AI infrastructure for telco use cases.

Multi-site programmes typically run a 3–6 month pilot, then 9–18 months to a full multi-site rollout.

---

## Companies running platforms built with Ænix

{{< clients >}}

Hosting providers running Ænix Public Cloud Platform in production.

{{< quote-carousel >}}

Telecom customers are not named. The closest written-up case is [a telecom operator and integrator that built a corporate AI platform on Cozystack](/case-studies/ai-universal-installer/).

---

## Why Ænix specifically for telecom

- **Edge-to-core platform.** One Cozystack operational model for core data centres, regional sites, and edge.
- **Multi-tenant customer-facing model** — Tenant CRD designed for service-provider model, suitable for telco customer-facing cloud products.
- **Open-source foundation** — Apache 2.0 platform; no per-CPU pricing, no vendor lock-in across hardware refresh cycles.
- **Sovereignty-aligned** — air-gapped installs, opt-in volume encryption, audit logs for NIS2 evidence.
- **EU + Central Asia teams.** Engineering teams in the EU and Central Asia; EU contracts through AENIX s.r.o. (Czech Republic).

---

## How to start

<div class="cta-row">
  <a class="cta-primary" href="/contact/">Book a call</a>
</div>

- **[Sovereign AI](/solutions/sovereign-ai/)** — telecom AI use cases
- **[Data sovereignty](/solutions/data-sovereignty/)** — telco regulatory trigger
- **[Private cloud consulting](/services/private-cloud-consulting/)** — broader scope
- **[Platform Readiness Assessment](/services/platform-readiness-assessment/)**
- **[Cozystack](/products/cozystack/)**
- **[Head of cloud guide](/for/head-of-cloud/)**

---

*Ænix created Cozystack (CNCF Sandbox project, CNCF Certified Kubernetes distribution) and co-maintains it with maintainers from other companies. On top of it we offer three platforms — Public Cloud, Private Cloud and AI.*

