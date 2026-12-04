---
title: "Telco cloud modernization in 2026 — from legacy NFV to Kubernetes-native edge"
seo_title: "Telco cloud modernization: from NFV to Kubernetes edge"
description: "How tier-1 and tier-2 telecom operators modernize legacy NFV environments into Kubernetes-native sovereign cloud platforms — a guide for architects."
date: "2026-05-28"
cover_image: "/img/blog/covers/telco-cloud-edge-nfv-modernization.jpg"
author: "Timur Tukaev"
type: "article"
topics: ["Telco", "Sovereignty", "Multi-tenancy", "Cozystack", "Cloud", "AI and ML"]
language: "en"
companion_landing: "/industries/telco/"
companion_label: "See telco industry page →"
quiz:
  title: "Test yourself: telco cloud modernization"
  questions:
    - q: "How many parallel infrastructure environments does a typical tier-1 European telco operate in 2026?"
      options:
        - { text: "One unified hyperscaler estate", correct: false }
        - { text: "Three or four parallel environments", correct: true }
        - { text: "Legacy NFV plus a single edge stack", correct: false }
      explanation: "The post states tier-1 telcos operate three or four parallel environments: legacy NFV (2015-2020 vintage), IT cloud, edge compute, and AI/data lake/analytics."
    - q: "Where does the single-platform Cozystack vision require nuance rather than a straightforward fit?"
      options:
        - { text: "IT cloud workloads needing VMware separately", correct: false }
        - { text: "AI / data lake workloads that can't be sovereign", correct: false }
        - { text: "NFV, since VNF certification is vendor-bound", correct: true }
      explanation: "The article notes that the platform underneath can host KubeVirt-based VNFs, but VNF certification with vendor equipment remains vendor-managed and some VNFs are certified only on specific OpenStack distributions."
    - q: "What footprint does Cozystack support for typical telco edge sites?"
      options:
        - { text: "~3-node clusters federated to core", correct: true }
        - { text: "12-node minimum per MEC location", correct: false }
        - { text: "Single-node-only, no federation path", correct: false }
      explanation: "The post specifies that Cozystack supports edge deployment with reduced footprint, with ~3-node clusters at edge sites typical, federating to regional and core platforms under the same operational model."
    - q: "Why are sustained-utilisation AI workloads at telcos a good fit for the Ænix AI Cloud Platform rather than a hyperscaler?"
      options:
        - { text: "Hyperscalers cannot run inference at all", correct: false }
        - { text: "Dedicated GPU economics beat hyperscaler", correct: true }
        - { text: "Regulators forbid GPU usage in hyperscalers", correct: false }
      explanation: "The post explains that telco AI patterns (traffic prediction, anomaly detection, customer-facing AI) are dominated by sustained-utilisation profiles — exactly the case where dedicated GPU economics beat hyperscaler."
    - q: "How long does the multi-region cloud platform itself take in a tier-1 telco programme?"
      options:
        - { text: "A 3-6 month pilot, then 9-18 months to full multi-region", correct: true }
        - { text: "A few days, with no pilot", correct: false }
        - { text: "At least five years before any production use", correct: false }
      explanation: "The article follows the operator-scale pattern for the platform: a 3-6 month pilot, then 9-18 months to full multi-region operation. Edge expansion and NFV modernization run as longer parallel tracks."
primary_topic: "cloud-providers"
blog_topics: ["cloud-providers", "migration"]
cover_title: "Telco cloud modernization"
# dateModified as before the 2026 redesign (front-matter-only edits on
# 2026-12-03 are not content changes).
lastmod: "2026-10-09T07:27:00+05:00"
---


The telco cloud conversation in 2026 sits at an unusual intersection
of pressures that no other vertical faces simultaneously. NFV
deployments from 2015–2020 are aging out. NIS2 obligations apply
across the operator's infrastructure. Sovereign-cloud branded
products are commercially attractive (regional sovereignty
positioning is hard for hyperscalers to replicate). Edge-compute
demand for 5G/6G workloads is growing. AI for network operations
(traffic prediction, anomaly detection, customer-facing assistants)
is emerging.

The architectural answer is rarely "one platform for everything" —
telcos have multiple operational domains, each with its own
constraints. But the patterns that work across all of them have
converged on Kubernetes-native multi-site platforms with strong
multi-tenant isolation, sovereign operation, and edge-aware
scheduling.

## What modernization actually replaces

Most tier-1 European telcos in 2026 operate three or four parallel
infrastructure environments:

### 1. Legacy NFV environment (2015–2020 vintage)

Typically built on VMware Cloud Foundation, OpenStack-based vendor
distros (Red Hat OSP, Mirantis Cloud Platform, Wind River, etc.), or
vendor-specific NFVI (Ericsson CEE, Nokia CloudBand). Hosts VNFs from
network-equipment vendors with vendor-specific certification
requirements.

Modernization drivers: vendor distribution lifecycles (Red Hat OSP
EOL, Mirantis transition), Broadcom's VMware pricing, operational
complexity that compounds with team turnover. Most tier-1 operators
have parallel modernization programmes running.

### 2. IT cloud (separate from NFV)

For business workloads, customer-facing portals, billing, OSS/BSS.
Typically a separate VMware estate or hyperscaler-region deployment.
Same Broadcom pressure on VMware; sovereignty pressure on hyperscaler
deployments.

### 3. Edge compute (5G/6G era)

Distributed edge sites at substations, central offices, MEC nodes.
Smaller-footprint deployments with intermittent connectivity to the core.
Often built on a different stack from the core platform (legacy
small-footprint orchestration).

### 4. AI / data lake / network analytics

Newer environment for traffic prediction, anomaly detection and
customer-facing AI. Often hyperscaler-based today; under sovereignty pressure
to move on-prem for sensitive workload patterns.

## The single-platform vision (and where it works)

The architectural attraction of Cozystack-based modernization is a
unified platform across all four environments. One operational model,
one upgrade lifecycle, one observability stack, federated identity,
GitOps-driven changes.

Where this works:

- **IT cloud workloads** — straightforward Cozystack-based deployment.
  Most tier-1 telco IT cloud modernizations follow this pattern.
- **AI / data lake / analytics** — Ænix AI Cloud Platform workload
  patterns; sovereign by default; multi-tenant for cross-BU access.
- **Edge compute** — Cozystack supports small-footprint edge
  deployments with federation to the core. Standardized across sites.

Where it requires nuance:

- **NFV environment specifically** — VNF certification with vendor
  equipment is still vendor-managed. The Cozystack platform underneath
  can host KubeVirt-based VNFs, but the certification stack remains
  vendor-bound. Some VNFs are certified on specific OpenStack
  distributions and need a parallel modernization track.
- **Critical SCADA-style network OAM** — air-gapped network management
  systems with their own operational model. Cozystack can host them,
  but the OT-style operational discipline differs from IT cloud.

The practical pattern: Cozystack as the IT cloud platform + AI
platform + edge platform; NFV gets its own modernization track with
Cozystack-equivalent architecture where vendor certification allows.

## Multi-tenancy for telco

Telco operators have layered multi-tenancy needs:

- **Operational BU separation** — fixed broadband, mobile, enterprise,
  consumer; each BU has different operational ownership.
- **Customer-facing services** — the telco offers cloud capacity to its
  business customers (sovereign cloud product line); each customer
  is its own tenant.
- **Internal vs external workloads** — internal-only workloads (OAM,
  observability backends) versus customer-facing workloads (cloud
  product, customer portal).
- **Sectoral / regulated tenants** — telcos increasingly host
  regulated workloads (financial sector adjacencies, public-sector
  contracts) under sectoral tenant isolation.

Cozystack's Tenant CRD model with nested tenants supports all four
layers natively. A tier-1 telco typically operates 5–50 top-level
tenants with hundreds to thousands of nested tenants.

## Sovereignty positioning

For telcos, sovereignty is not just compliance — it's a commercial
differentiator. European customers increasingly view US-headquartered
hyperscaler dependencies as a structural risk. Telcos can offer sovereign
cloud products in their region that hyperscaler-managed offerings
cannot match on the substantive sovereignty criteria.

Cozystack-based architecture supports this commercially:

- **Encryption with a customer-held passphrase** — opt-in volume
  encryption at rest (LINSTOR and LUKS); the key-management process
  is designed with the telco, which provides operational support
- **Air-gap option** — for classified or restricted-egress use cases
- **Open-source substrate** — exit-readiness built in; the telco doesn't
  lock customers into a vendor relationship
- **EU jurisdiction** — the telco's EU presence + the Ænix EU contracting
  entity (AENIX s.r.o.)

For sovereign cloud commercial product lines, the Ænix Public Cloud
Platform is the typical pairing — multi-region, multi-DC,
service-catalog depth, brand-engineered customer portal.

## Edge compute realities

5G/6G drove distributed compute requirements that NFV-era architecture
didn't anticipate. Modern edge compute for telco operations spans:

- **MEC (Multi-access Edge Computing) nodes** at base-station or
  central-office locations for low-latency customer workloads
- **Distributed RAN intelligence** — vRAN / O-RAN workloads with
  real-time constraints
- **Customer-edge compute** — telco-managed edge instances on customer
  premises (factories, smart-grid sites, transport hubs)
- **Sectoral edge** — telco-operated edge for sectoral customers
  (financial branch offices, healthcare facilities, retail)

Cozystack supports reduced-footprint edge deployments (~3-node
clusters are typical at edge sites), with federation to regional and core
platforms. Same operational model; same observability; differentiated
service catalog per tier.

## AI for telco operations

The AI workload patterns at tier-1 telcos:

- **Traffic prediction and capacity planning** — 24/7 inference on
  network telemetry
- **Anomaly detection** — security and operational anomalies in
  real time
- **Customer-facing AI** — chatbots, billing assistance, customer
  service routing
- **Network optimization** — routing, traffic engineering, energy
  efficiency
- **Fraud detection** — transaction anomaly detection, identity
  validation
- **Sectoral AI services** — telco-hosted AI capacity for sectoral
  customers (banking AI, healthcare AI, public-sector AI)

Sustained-utilization workload profiles dominate; this is exactly the
case where dedicated GPU economics beat hyperscaler pricing. The Ænix AI
Cloud Platform fits.

## Phasing a tier-1 telco modernization

The cloud platform follows the operator-scale pattern: a 3–6 month
pilot, then 9–18 months to full multi-region operation. Edge expansion
and NFV modernization run as longer parallel tracks, paced by site
roll-outs and vendor lifecycles. Typical phasing:

### Phase 0 — Strategic engagement (start of the pilot)

Architecture review across all four environments. Commercial alignment
on the sovereign cloud product line, sectoral positioning, modernization
sequencing. Sponsor and workstream-lead identification.

### Phase 1 — IT cloud modernization

Ænix Enterprise Cloud Platform / Public Cloud Platform deployed. Internal
workloads migrated. Customer-facing portal launched for the sovereign
cloud product.

### Phase 2 — AI / data lake (parallel)

Ænix AI Cloud Platform deployed. Network analytics workloads moved
on-prem. Customer-facing AI services launched.

### Phase 3 — Edge expansion (ongoing, paced by site roll-out)

Edge sites stood up at MEC / central-office / customer-edge locations.
Federated identity and observability across sites.

### Phase 4 — NFV modernization (parallel, paced by vendor lifecycles)

Vendor-certified VNF replatforming where allowed. Greenfield deployments
of new VNFs on Cozystack-based architecture. Legacy NFV maintained
in parallel until the vendor lifecycle forces an upgrade.

Phase 5+ depends on customer-facing product growth: regional expansion,
sectoral SKUs, new service families.

## When this fits a telco

Strong fit:

- Tier-1 or tier-2 European telecom operator
- Active legacy NFV modernization programme
- Strategic intent to offer a sovereign cloud product line
- Multi-million-euro budget envelope across a multi-year programme
- Senior executive sponsorship (CIO / CTO / Cloud BU lead)

Marginal fit:

- Smaller operators (regional, MVNO-style) that sell cloud — Ænix
  Public Cloud Platform at provider scale, from the [published price
  list](/pricing/), rather than a full operator-scale programme
- Operators with deep OpenStack-based NFV investment that still
  works — modernization can wait for the vendor lifecycle to force it

## Where to dig deeper

- **[Telco industry page](/industries/telco/)** — commercial landing
- **[Public Cloud Platform product page](/solutions/public-cloud-platform/)** —
  the product for telcos that sell cloud services
- **[Sovereign cloud builder services](/services/sovereign-cloud-builder/)** —
  for sovereign cloud product line builds
- **[Sovereign AI services](/solutions/sovereign-ai/)** — for AI
  workload patterns
- **[Public Cloud Platform build phasing](/blog/2026/05/public-cloud-edition-multi-tenant-cloud-builder/)** —
  operator-scale build phasing
- **[Sovereign AI architecture decisions](/blog/2026/05/sovereign-ai-architecture-decisions/)** —
  seven decisions for sovereign AI
