---
layout: "v2-resource"   # 2026 design (Figma 12 · Resources): copy in `resource:` below + data/v2/resources/download.yaml; the markdown body is not rendered
title: "Sovereign AI Architecture Decision Guide — decision tree + reference architectures (free PDF)"
seo_title: "Sovereign AI Architecture Decision Guide"   # = the Figma H1 (owner's rule)
primary_keyword: "sovereign AI architecture guide"
secondary_keywords:
  - "sovereign AI decision guide"
  - "sovereign AI reference architecture"
  - "GPU sizing for private AI"
description: "A free 10-page decision guide for organizations evaluating sovereign AI infrastructure: seven decisions, four reference architectures, GPU sizing tables."
type: "page"
related_pages: ["/solutions/ai-cloud-platform/"]
language: "en"
quick_facts_style: "rows"
faq_style: "rows"
direct_answer: |
  **The Sovereign AI Architecture Decision Guide is a free 10-page PDF for organizations evaluating sovereign AI infrastructure - AI workloads run on infrastructure they control rather than on a hyperscaler API. It is aimed at AI infrastructure leads, CTOs, and platform engineering teams. A visual flowchart walks through seven decisions: trigger profile, regulatory scope (DORA, NIS2, sovereign-cloud mandates), open-weight model selection, GPU hardware sizing, multi-tenancy model, sovereignty controls, and operational model, then maps the answers to one of four architecture patterns. Ænix uses this framework when scoping sovereign AI engagements, and the output maps directly to Ænix AI Platform, which is built on Cozystack, a CNCF Sandbox project, and offers multi-tenant GPU scheduling with inference, fine-tuning, and RAG blueprints.**
quick_facts:
  - label: "What it is"
    value: "A free 10-page decision guide with a master decision tree for designing sovereign AI infrastructure, the same framework Ænix uses to scope sovereign AI engagements"
  - label: "Who it is for"
    value: "AI infrastructure leads, CTOs, architects, and platform engineering teams evaluating sovereign AI versus hyperscaler AI"
  - label: "What it covers"
    value: "Seven decisions plus four architecture patterns: single-tenant inference, multi-tenant inference fleet, inference + fine-tuning + RAG, and air-gapped sovereign deployment"
  - label: "Maps to"
    value: "Ænix AI Platform - multi-tenant GPU scheduling with inference, fine-tuning, and RAG blueprints"
  - label: "Format"
    value: "Free 10-page PDF delivered by email; typically 1-3 hours to work through with your team"
faq:
  - q: "What is sovereign AI infrastructure?"
    a: "Sovereign AI infrastructure runs AI workloads (inference, fine-tuning, RAG) on infrastructure an organization controls - on-premises or in a chosen jurisdiction - rather than on a hyperscaler AI API. It keeps data, models, and encryption keys under the operator's control to meet regulatory, residency, and auditability requirements."
  - q: "Who should download the Sovereign AI Decision Guide?"
    a: "AI infrastructure leads and CTOs at AI-heavy organizations, architects comparing sovereign AI against hyperscaler AI, platform engineering leads scoping AI infrastructure, and AI startup CTOs planning dedicated infrastructure. The guide gives them a structured framework for the key architecture decisions before committing to a build."
  - q: "Which AI models and GPUs does the guide cover?"
    a: "It covers open-weight model selection across families such as Llama, Mistral, Qwen, DeepSeek, Phi, and Gemma, and weighs open-weight versus proprietary. Hardware sizing covers NVIDIA data-centre GPU generations (A100, H100, H200, L40S, Blackwell) as sizing inputs, with practical sizing tables for common workload profiles. These are planning figures, not a list of tested hardware."
  - q: "How does the guide relate to Ænix AI Platform?"
    a: "The guide outputs an architecture pattern that maps directly to the deployment scope of Ænix AI Platform - turnkey AI infrastructure with multi-tenant GPU scheduling and blueprints for inference, fine-tuning, and RAG, built on Cozystack with sovereignty controls."
  - q: "How does Cozystack enable multi-tenant sovereign AI?"
    a: "Cozystack runs VMs and containers on one Kubernetes API via KubeVirt, uses Cilium (eBPF) for networking and LINSTOR/DRBD for storage, and isolates teams through a Tenant CRD. This supports namespace-per-team, cluster-per-tenant, and multi-tenant GPU scheduling under Apache 2.0 with no per-core licensing. GPUs are allocated through the NVIDIA GPU Operator: whole-GPU passthrough or NVIDIA vGPU (with the customer's NVIDIA vGPU licence) for VMs, and MIG partitions or time-sliced sharing via HAMi for pods in tenant Kubernetes clusters."
  - q: "How much does the decision guide cost?"
    a: "The decision guide is a free PDF download. Ænix AI Platform, the infrastructure it maps to, is quoted per RFP after an assessment, because GPU estate, models and operating model vary widely."

# v2-resource copy (Figma). `form` is the lead-magnet key of the pipedrive-form shortcode.
resource:
  form: sovereign-ai-decision-guide
  kicker: "AI & GPU · PDF"
  title: "Sovereign AI Architecture Decision Guide"
  lead: "Work through seven decisions and four reference architectures for running AI on infrastructure you control."
  inside:
    - icon: book
      title: "Model and GPU sizing"
      text: "Choose a model and estimate compute, memory and networking needs."
    - icon: network
      title: "Isolation and control"
      text: "Review tenant isolation, encryption, key custody and where data can be processed."
    - icon: check
      title: "Reference architectures"
      text: "Compare inference, fine-tuning, retrieval and air-gapped deployment patterns."
---

**A 10-page decision guide for organizations evaluating sovereign AI infrastructure. A master decision tree leads through 7 key decisions: trigger profile, regulatory scope, model selection, hardware sizing, multi-tenancy model, sovereignty controls, operational model. Used by Ænix during sovereign AI engagement scoping.**

> **Pairs with:** **[Ænix AI Platform](/solutions/ai-cloud-platform/)** — turnkey AI infrastructure with multi-tenant GPU scheduling, ready blueprints for inference + fine-tuning + RAG, sovereignty controls. The decision guide outputs an architecture pattern that maps directly to AI Platform deployment scope.

<div class="lead-magnet-form">
{{< pipedrive-form type="lead-magnet" resource="sovereign-ai-decision-guide" >}}
<p class="lead-magnet-form__note">Download the Sovereign AI Decision Guide (PDF)</p>
</div>

---

## What's in the guide

### Decision tree
Visual flowchart that walks you through:

1. **Trigger profile** — regulated data, inference economics, auditability, air-gap
2. **Regulatory scope** — DORA, NIS2, sectoral, sovereign-cloud mandate
3. **Model selection** — Llama, Mistral, Qwen, DeepSeek, Phi, Gemma; open-weight vs proprietary
4. **Hardware sizing** — NVIDIA data-centre GPU generations as sizing inputs; CPU/memory/network
5. **Multi-tenancy model** — Tenant CRD, namespace-per-team, cluster-per-tenant
6. **Sovereignty controls** — encryption and key handling, supplier transparency, audit-readiness
7. **Operational model** — customer-operated, vendor-operated, hybrid

### Q&A pages
For each decision, expanded Q&A with trade-offs.

### Architecture patterns
Four common patterns with annotated diagrams:
- Single-tenant inference cluster
- Multi-tenant inference fleet
- Inference + fine-tuning + RAG
- Air-gapped sovereign deployment

### Sizing reference
Practical sizing tables for common workload profiles.

<div class="arch-section__fig">
<div class="diagram">
<div class="diagram__node"><b>7 key decisions</b><div class="diagram__chips"><span>Trigger profile</span><span>Regulatory scope</span><span>Model + hardware sizing</span></div></div>
<div class="diagram__conn">maps to</div>
<div class="diagram__node"><b>Architecture pattern</b><div class="diagram__chips"><span>One of four patterns</span></div></div>
<div class="diagram__conn">deploys as</div>
<div class="diagram__node diagram__node--brand"><b>Ænix AI Platform</b><div class="diagram__chips"><span>Multi-tenant GPU scheduling</span><span>Inference + fine-tuning + RAG</span></div></div>
</div>
</div>

---

## Who uses this

- AI infrastructure leads / CTOs at AI-heavy organizations
- Architects evaluating sovereign AI vs hyperscaler AI
- Platform engineering leads scoping AI infrastructure
- AI startup CTOs scoping dedicated infrastructure

---

## After downloading

The guide gives you the architectural framework to make decisions. For specific engagement see **[AI Cloud Platform](/solutions/ai-cloud-platform/)**.

---

## Related resources

- **[AI Cloud Platform](/solutions/ai-cloud-platform/)** — engagement details
- **[Enterprise Cloud Platform](/solutions/enterprise-cloud-platform/)** — regulator-side trigger

---

*Ænix created Cozystack (a CNCF Sandbox project) and co-maintains it with maintainers from other companies. On top of it, Ænix offers three platforms — Public Cloud, Private Cloud and AI.*
