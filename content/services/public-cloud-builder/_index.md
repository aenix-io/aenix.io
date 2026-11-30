---
title: "Public cloud builder — launch a customer-facing cloud product on open-source foundation"
seo_title: "Public cloud builder: launch your own cloud product"
description: "Launch a customer-facing cloud product on Cozystack: multi-tenancy, self-service portal, WHMCS billing and the pricing and go-to-market design around it."
related_pages:
  - /products/public-cloud-platform/
  - /products/whmcs-integration/
  - /isp-calculator/
  - /products/cozystack/
  - /services/private-cloud-consulting/
language: "en"
quick_facts_style: "rows"
faq_style: "rows"
direct_answer: |
  **Public cloud building is the engineering and go-to-market work of launching a customer-facing cloud product — VMs, Kubernetes, managed databases, object storage, and GPU — that external customers buy on a self-service, multi-tenant basis. It is for regional hosting providers, telecom operators, and specialty or sovereign cloud operators who want to move up-market without depending on a hyperscaler. Ænix builds these products on Cozystack, an open-source, Kubernetes-native platform (Apache 2.0) that runs VMs and containers on one Kubernetes API via KubeVirt, with Cilium eBPF networking, LINSTOR/DRBD storage, and Tenant-CRD multi-tenancy. Ænix delivers architecture, WHMCS billing integration, a self-service customer portal, and pricing and go-to-market design on top of the productized Ænix Public Cloud Platform.**
quick_facts:
  - label: "What it is"
    value: "Consulting and delivery to launch a customer-facing, multi-tenant public cloud product on the open-source Cozystack platform"
  - label: "Licence"
    value: "Apache 2.0 (no per-CPU / per-core licensing)"
  - label: "Status"
    value: "Cozystack is a CNCF project (Sandbox since 2025-02-28; Incubating application in due diligence)"
  - label: "Who it's for"
    value: "Hosting providers, telecom operators, and regional / vertical / sovereign cloud operators — not hyperscalers"
  - label: "Core capability"
    value: "Multi-tenant architecture (Tenant CRD), self-service portal, service catalog (VMs, K8s, databases, S3, GPU), and WHMCS billing integration"
  - label: "Engagement timeline"
    value: "Free 30-minute discovery call and a 14- or 28-day readiness assessment. Provider scale: live in weeks once hardware is ready. Multi-region operator programmes: 3-6 month pilot, then 9-18 months."
  - label: "Productized option"
    value: "Ænix Public Cloud Platform — subscription from $1,250 per 10 nodes per month at provider scale; multi-region operator builds quoted per RFP"
faq:
  - q: "What does it take to launch a public cloud product on Cozystack?"
    a: "A multi-tenant architecture using the Tenant CRD, a self-service customer portal, a service catalog (VMs, Kubernetes, managed databases, S3, GPU), billing integration via WHMCS, and go-to-market design covering pricing, onboarding, and SLAs. Ænix delivers this through a discovery call and a 14- or 28-day readiness assessment; at provider scale the platform is live in weeks once the hardware is ready, while multi-region operator programmes run a 3-6 month pilot and then 9-18 months to full production."
  - q: "Who should build a customer-facing cloud product instead of reselling a hyperscaler?"
    a: "Regional operators where local data sovereignty is a competitive advantage, hosting providers moving up-market from VPS or dedicated servers, telecom operators launching enterprise cloud, and industry-specific clouds (financial, government, AI). Hyperscalers are not the target audience."
  - q: "How does billing work for a Cozystack-based cloud product?"
    a: "Ænix provides a production-ready WHMCS integration supporting two modes — WHMCS as the customer-facing front, or Cozystack Dashboard as the front with WHMCS as the billing back-end — and can implement custom billing where needed. This lets operators meter and invoice multi-tenant consumption of VMs, Kubernetes, databases, storage, and GPU."
  - q: "Is Cozystack open source and free of per-core licensing?"
    a: "Yes. Cozystack is licensed under Apache 2.0 with no per-CPU or per-core licensing. It runs VMs and containers on a single Kubernetes API via KubeVirt, with Cilium eBPF networking and LINSTOR/DRBD storage. Ænix sells the Ænix Public Cloud Platform subscription and services on top."
  - q: "What is the difference between this service and the Ænix Public Cloud Platform product?"
    a: "The Public Cloud Platform is the productized foundation — multi-tenancy, the Cozystack Dashboard, the Ænix billing system and WHMCS integration, the installer — bought as a subscription from $1,250 per 10 nodes per month. The public cloud builder service is the engineering and go-to-market work around it: architecture for your estate, product-readiness, pricing and onboarding design. Multi-region operator builds are quoted per RFP."
  - q: "How long until first customers are onboarded?"
    a: "At provider scale, the platform is live in weeks once the hardware is ready, through the productized installer; pricing, onboarding workflows and the first customer cohort follow in parallel. Multi-region operator programmes run a 3-6 month pilot and then 9-18 months to full production. Both start with a free 30-minute discovery call and a 14- or 28-day readiness assessment. An optional managed-services phase can cover the early ramp."
aliases:
  - "/de/dienstleistungen/public-cloud-builder/"
---

**Hosting providers, telcos, and regional operators in 2026 face the question: how do we offer a credible cloud product to enterprise customers without becoming a hyperscaler? Demand for sovereign, regional, and specialty cloud is rising, but shipping one means solving multi-tenancy, billing, and self-service operations — not just standing up VMs.**

Ænix builds customer-facing public cloud products on Cozystack — the open-source Kubernetes-native platform that powers Ænix Public Cloud Platform deployments at regional hosting providers and several other regional cloud launches.

> **Pairs with:** **[Ænix Public Cloud Platform](/products/public-cloud-platform/)** — WHMCS-integrated, productized installer, from $1,250 per 10 nodes per month for regional providers; the same platform at multi-region operator scale is a programme quoted per RFP.

<div class="cta-row">
  <a class="cta-primary" href="/contact/">Book a call</a>
  <a class="cta-secondary" href="/blog/2026/05/launch-customer-facing-cloud-product/">Read playbook →</a>
</div>

---

<div class="band-fullbleed band-fullbleed--tint">
<div class="band-fullbleed__inner">

## Who builds a customer-facing cloud product

- **Hosting providers** moving up-market from VPS / dedicated servers
- **Telecom operators** launching enterprise cloud product
- **Regional operators** in jurisdictions where local sovereignty is a competitive advantage
- **Industry-specific clouds** — financial-services-specific, government-specific, AI-specific

If you're a hyperscaler — this isn't relevant. If you're regional / vertical / specialty — Cozystack-based foundation is the realistic path.

</div>
</div>

---

## What we cover

<div class="arch-section__fig">
<div class="diagram">
<div class="diagram__node"><b>Cozystack</b><div class="diagram__chips"><span>KubeVirt</span><span>Cilium eBPF</span><span>LINSTOR/DRBD</span></div></div>
<div class="diagram__conn">powers</div>
<div class="diagram__node diagram__node--brand"><b>Multi-tenant architecture</b><div class="diagram__chips"><span>Tenant CRD</span><span>Self-service portal</span><span>Service catalog</span></div></div>
<div class="diagram__conn">billed via</div>
<div class="diagram__node"><b>WHMCS billing</b><div class="diagram__chips"><span>Two modes</span></div></div>
<div class="diagram__conn">delivers</div>
<div class="diagram__node"><b>Customer-facing cloud product</b><div class="diagram__chips"><span>VMs</span><span>K8s</span><span>Databases</span><span>S3</span><span>GPU</span></div></div>
</div>
</div>

<div class="grid-2x2">

**1. Multi-tenant architecture**
Tenant CRD with per-customer isolation. Customer-facing portal (Cozystack Dashboard). Service catalog: VMs, K8s, managed databases, S3, GPU.

**2. Billing integration**
WHMCS production-ready integration (two modes). Custom billing if needed.

**3. Customer-facing operations**
Self-service portal, customer support workflows, multi-tenant observability with customer-scoped views.

**4. Go-to-market support**
Pricing model design, customer-onboarding workflow, SLA design, regulatory positioning per market.

</div>

---

## Engagement structure

- **Discovery call** (30 min, free)
- **Readiness assessment** (14 or 28 days, fixed price) — architecture plus product and go-to-market emphasis
- **Build** — at provider scale, live in weeks once the hardware is ready, with onboarding workflows and the first customer cohort following; for multi-region operator programmes, a 3-6 month pilot and then 9-18 months to full production
- **Phase 3 (optional)** — managed-services arrangement during early customer ramp

---

## Why Ænix

- **Cozystack-based deployments in production** at multiple regional cloud operators
- **WHMCS production integration** ready (two modes)
- **Multi-tenant operational expertise** — production cloud is operationally different from internal IT
- **EU + Central Asia teams** for regional alignment

---

## Providers running Ænix Public Cloud Platform

{{< clients >}}

The logos above are hosting providers running Ænix Public Cloud Platform in production. Written up in detail: [a Swiss provider's commercial public cloud across three data centres](/case-studies/sovereign-public-cloud/).

{{< quote-carousel >}}

---

<div class="cta-row">
  <a class="cta-primary" href="/contact/">Book a call</a>
</div>

- **[Customer-facing cloud product playbook](/blog/2026/05/launch-customer-facing-cloud-product/)**
- **[Industries — telco](/industries/telco/)** — telecom operator angle
- **[Cozystack](/products/cozystack/)** — the foundation
- **[Private cloud consulting](/services/private-cloud-consulting/)** — broader scope

---

*Ænix created [Cozystack](https://cozystack.io), a CNCF project and CNCF Certified Kubernetes distribution, and maintains it with maintainers from other companies. Ænix sells three platforms built on it — Public Cloud, Private Cloud and AI — plus support and services.*

