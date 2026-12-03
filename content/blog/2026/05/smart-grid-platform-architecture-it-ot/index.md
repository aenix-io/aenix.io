---
title: "Smart grid platform architecture — IT/OT convergence, edge, and AI on customer-controlled infrastructure"
seo_title: "Smart grid platform architecture: IT/OT, edge and AI"
description: "A smart-grid architectural reference for energy operators: IT/OT boundaries that work, NIS2 controls, AI on grid-operational data, and legacy migration."
date: "2026-05-26"
cover_image: "/img/blog/covers/smart-grid-platform-architecture-it-ot.jpg"
author: "Timur Tukaev"
type: "article"
topics: ["NIS2", "AI and ML", "GPU", "Compliance"]
language: "en"
companion_landing: "/industries/energy/"
quiz:
  title: "Test yourself: smart-grid platform architecture"
  questions:
    - q: "What three pressures converge on energy infrastructure modernization in 2026 according to the article?"
      options:
        - { text: "NIS2, grid AI, and substation edge compute", correct: true }
        - { text: "GDPR, M&A activity, and remote work shift", correct: false }
        - { text: "Hyperscaler outages, ESG reporting, and AGI", correct: false }
      explanation: "The piece names three pressures: NIS2 compliance pressure, AI demand for grid optimisation, and edge compute requirements at substation density. Combined, they push energy operators away from centralized SCADA architectures."
    - q: "In the IT/OT convergence pattern, what kind of boundary does the article recommend between IT and OT zones?"
      options:
        - { text: "No boundary — fully merged zones", correct: false }
        - { text: "Soft policy boundary with shared identity", correct: false }
        - { text: "Strict, air-gapped with controlled updates", correct: true }
      explanation: "The article rejects the \"merge IT and OT\" pattern as dangerous. The working pattern is \"convergence with boundaries\": OT zone is air-gapped or strictly restricted-egress, updates go through Harbor mirror or manual approval, identity is separate from workforce IT."
    - q: "Which AI use cases are listed as common at energy operators?"
      options:
        - { text: "Personalised marketing and LTV prediction", correct: false }
        - { text: "Forecasting, maintenance, and market pricing", correct: true }
        - { text: "Synthetic-data generation pipelines only", correct: false }
      explanation: "Common AI workloads named: load forecasting (short/medium/long-term), generation forecasting (renewables), predictive maintenance (transformer/line/substation health), demand response automation, market-price optimisation, grid topology optimisation, and customer-facing AI."
    - q: "What hardware sizing does the article suggest for a mid-size energy operator (5–10 GW generation portfolio) running grid-AI?"
      options:
        - { text: "2–4 GPUs for a starter pilot", correct: false }
        - { text: "16–64 GPUs with elastic burst", correct: true }
        - { text: "500+ GPUs as the minimum floor", correct: false }
      explanation: "For a 5–10 GW operator: 16–64 GPUs across H100 / L40S (forecasting + inference workloads) plus elastic burst capacity for re-training cycles."
    - q: "Why does the article argue that long platform horizon (decade-plus) suits Apache 2.0 + CNCF projects for energy operators?"
      options:
        - { text: "Faster vendor support tickets for outages", correct: false }
        - { text: "Cheaper per-CPU licensing terms", correct: false }
        - { text: "Vendor-roadmap risk dominates decade horizons", correct: true }
      explanation: "The long horizon argument: Apache 2.0 licence + CNCF Project community governance fits decade-plus operational planning. Grid hardware refresh cycles are decade-scale, so vendor roadmap risk — the dominant failure mode over 10–20 years — is minimised because the community can outlive any single vendor."
primary_topic: "compliance-sovereignty"
blog_topics: ["compliance-sovereignty", "ai-gpu"]
cover_title: "Smart grid platform architecture"
# dateModified as before the 2026 redesign (front-matter-only edits on
# 2026-12-03 are not content changes).
lastmod: "2026-10-09T07:27:00+05:00"
---


The energy sector's infrastructure-modernization conversation in 2026 sits at an unusual intersection: NIS2 compliance pressure, AI-driven grid-optimization demand, IT/OT convergence reality, edge compute requirements at substation density, and the irreducible operational fact that grid hardware refresh cycles are measured in decades. Few other sectors face this combination simultaneously.

## Three pressures converging on energy infrastructure

### Pressure 1: NIS2 compliance with operational reality
NIS2 Article 21 risk-management measures apply to energy operators (Annex I sector; essential or important entity depending on size). Article 23 incident reporting (24-hour / 72-hour / 1-month timelines) requires telemetry tuned for security, not just performance. Article 21(2)(d) supply-chain security requires mapping ICT third parties to the second hop at minimum.

For energy operators with legacy SCADA + DCS + GIS + energy-management systems integrated through years of one-off engineering, Article 21's "documented risk register per critical workload" is non-trivial.

### Pressure 2: AI for grid operations
Grid forecasting (load, generation, weather impact), demand response automation, predictive maintenance (transformer / line / substation health), market-price optimization — all increasingly use ML.

These are sustained workloads (24/7 model serving), where dedicated GPU infrastructure usually wins over hyperscaler GPU on economics. Combined with grid-operational data sensitivity (often legally protected), sovereign AI is the natural answer.

### Pressure 3: Edge compute at substation density
Modern grid operations distribute compute toward generation, distribution, and storage edges. Substations (10s-100s per operator), distributed generation sites, microgrids, EV charging clusters — each may host workloads that need local compute with intermittent central connectivity.

Traditional centralized SCADA architecture doesn't scale to this density. Modern smart-grid architecture distributes the platform.

## Smart-grid architectural reference

Bring the three pressures together and the architecture looks roughly like this:

```
HQ Cloud (Cozystack)
   ├── Energy management system (EMS)
   ├── Grid analytics + AI training
   ├── Forecasting models (load, generation, weather)
   ├── Market integration (ENTSO-E, market operators)
   ├── Customer billing + customer-facing portals
   └── Compliance + audit log aggregation
        ↓
Regional control sites (Cozystack)
   ├── SCADA aggregation
   ├── Regional grid management
   ├── AI inference (forecasting models)
   └── Disaster recovery
        ↓
Substation edge (Cozystack)
   ├── Local SCADA / RTU integration
   ├── Real-time grid-edge compute
   ├── IoT data ingestion (sensors, smart meters)
   └── Air-gapped OT boundary
```

Cozystack runs at all three layers under one operational model, with policy and identity federated, but the OT/IT boundary at the substation tier is intentionally restricted.

## IT/OT convergence — boundaries that work

The naive "merge IT and OT" pattern is dangerous. The working pattern in 2026 is **convergence with boundaries**:

### Strict boundary: OT zone
- Substation OT systems (SCADA, RTU, IEDs) live in the OT zone
- Air-gapped or strictly restricted egress to the IT zone
- Updates via controlled channels (Harbor mirror, manual approval)
- Cybersecurity tooling is OT-aware (not generic IT EDR)
- Identity model separate from workforce IT

### Permeable boundary: IT zone
- Grid analytics, AI inference, forecasting, customer-facing apps live in the IT zone
- Standard cloud-native operational model
- IT cybersecurity tools and identity federation
- Cloud-native observability + compliance tooling

### Bridge: data fabric
- Carefully controlled data flows from OT to IT (typically read-only or one-way)
- Data validation + sanitization at the boundary
- Audit-trail completeness at the boundary

The architectural pattern: Cozystack runs the IT zone and the bridge layer. The OT zone is its own dedicated infrastructure with controlled egress. Both can be deployed on Cozystack but with strict policy boundaries.

## Cozystack architectural advantages for energy

### 1. Multi-site under one operational model
Cozystack platforms federate across central + regional + substation tiers. Single operational model, single platform team, consistent observability, GitOps-driven changes.

### 2. Air-gap support for OT
Documented air-gap install workflow. Suitable for OT zones that cannot have internet egress. Updates via Harbor mirror or controlled channels.

### 3. AI infrastructure native
KubeVirt for legacy AI workloads, native Kubernetes for modern ML pipelines. Passthrough of whole GPUs or NVIDIA vGPU (requires your NVIDIA vGPU licence) for VM-bound workloads, and HAMi fractional sharing (GPU memory and compute cores) for containers sharing GPUs across forecasting models. NVIDIA data-centre GPUs are supported through the NVIDIA GPU Operator, which on MIG-capable cards can also hand containers hardware-separated MIG partitions.

### 4. Multi-tenant for cross-BU
The Tenant CRD model accommodates generation / transmission / distribution / retail BUs with separate isolation. For unbundled markets, this is non-optional.

### 5. Sovereign by architecture
Open-source platform on customer-controlled hardware. Opt-in volume encryption at rest (LINSTOR and LUKS) with a passphrase you hold. Audit-trail completeness in regulator-consumable formats. NIS2-aligned without bolt-on workarounds.

### 6. Long operational horizon
Apache 2.0 licence + CNCF Sandbox project community governance fits decade-plus grid operational planning. Vendor roadmap risk is minimized.

## NIS2-specific architecture controls

For each Article 21 sub-requirement that touches infrastructure:

- **Risk register per critical function** — workload-level mapping, including OT-zone boundaries
- **Incident detection within the 24-hour timeline** — telemetry tuned for security, not just performance
- **Business continuity tested** — annual exercises with documented results, including substation-tier failover
- **Supply-chain transparency to the second hop** — every ICT vendor + sub-contractor mapped
- **MFA for privileged accounts** — universal in IT zone; appropriate substitutes in OT zone (smart-card, dedicated KVM)
- **Cryptography with customer-controlled keys** — HSM-based for sensitive grid-operational data
- **Vulnerability management with CVE response SLA** — challenging in OT zone (long maintenance windows); architecture must support staged remediation

## AI workloads on grid-operational data

Common AI use cases at energy operators:

- **Load forecasting** — short-term (1-24 hours), medium-term (1-30 days), long-term (1-5 years)
- **Generation forecasting** — especially for renewables (wind, solar) where weather is decisive
- **Predictive maintenance** — transformer health, line condition, substation equipment
- **Demand response automation** — for flexible loads (industrial customers, EV charging, storage)
- **Market price optimization** — for participating in wholesale markets
- **Grid topology optimization** — power flow analysis, congestion management
- **Customer-facing AI** — chatbot, billing analysis, energy-advice AI

The data feeding these models is often legally protected (customer data, grid-operational data, market-sensitive data). Sovereign AI infrastructure on customer hardware is the natural deployment pattern.

Typical hardware sizing for a mid-size energy operator (5-10 GW generation portfolio): 16-64 GPUs across H100/L40S, with elastic burst capacity for re-training cycles.

## Migration patterns from legacy

Most energy-sector smart-grid platforms in 2026 are migrations from legacy mixes of:
- Vendor-specific SCADA platforms (often heavily customized)
- Legacy virtualization (VMware-heavy)
- Standalone forecasting systems (commercial software)
- Spreadsheet-based grid analytics (still surprisingly common)

Migration sequencing:
1. **Discovery** — workload inventory, OT/IT zone mapping, regulatory scope
2. **Cozystack foundation** — central tier first
3. **Regional tier rollout** — cohort by cohort
4. **AI workload migration** — from legacy forecasting to Kubernetes-native
5. **Edge tier rollout** — substation-by-substation, slowest tier due to operational risk
6. **Legacy decommission** — staged as cohorts complete

For a mid-size operator, the multi-site platform follows the operator-scale pattern: a 3-6 month pilot on the central tier, then 9-18 months to full multi-site operation. The substation rollout can run longer, paced by maintenance windows.

## Common pitfalls

### Pitfall 1: weak OT/IT boundary
"We'll converge OT and IT" without strict boundary controls produces operational risk. The cybersecurity model in OT is different; the boundary must be deliberate.

### Pitfall 2: hyperscaler-only AI
Putting grid-operational AI in a hyperscaler region. Often incompatible with NIS2 supplier-concentration requirements; sometimes legally problematic for customer-data-driven workloads.

### Pitfall 3: substation-tier underspecified
Treating the substation tier as "just SCADA" misses that modern smart-grid architecture distributes compute to substations. It needs platform-engineering treatment.

### Pitfall 4: skipping NIS2 architecture during platform build
"We'll add NIS2 controls in v2" produces retrofit costs that exceed doing it from the start.

### Pitfall 5: under-engineered DR for grid criticality
Grid operations have public-safety implications. DR posture must be tested and proven, not just documented.

## Where Ænix engages

The standard **[Platform Readiness Assessment](/services/platform-readiness-assessment/)** with energy-specific workstream emphasis covers the full picture. For details and engagement structure, see the **[energy industry page](/industries/energy/)**.

For specific triggers, see **[NIS2 compliance](/solutions/nis2-compliance/)**, **[Sovereign AI](/solutions/sovereign-ai/)**, **[Data sovereignty](/solutions/data-sovereignty/)**.

---

## Want to dig deeper?

- **[Energy industry page](/industries/energy/)** — engagement details
- **[NIS2 compliance](/solutions/nis2-compliance/)** — essential-entity regulation
- **[Sovereign AI](/solutions/sovereign-ai/)** — AI on grid data
- **[Platform Readiness Assessment](/services/platform-readiness-assessment/)** — methodology
- **[Cozystack](/products/cozystack/)** — open-source platform foundation
