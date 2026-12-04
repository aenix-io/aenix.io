---
title: "Enterprise Cloud Platform for regulated cloud — DORA and NIS2 obligations mapped to running architecture"
seo_title: "Enterprise Cloud Platform: DORA and NIS2 architecture"
description: "Mapping DORA ICT-risk and third-party obligations and the NIS2 Article 21(2) measures onto a defensible cloud architecture for regulated enterprises."
date: "2026-05-10"
cover_image: "/img/blog/covers/enterprise-edition-dora-cloud-architecture.jpg"
author: "Timur Tukaev"
type: "article"
topics: ["DORA", "Financial Services", "Compliance", "Sovereignty", "Multi-tenancy", "Cozystack"]
language: "en"
companion_landing: "/solutions/enterprise-cloud-platform/"
companion_label: "See Enterprise Cloud Platform product details →"
quiz:
  title: "Test yourself: DORA architecture and third-party risk"
  questions:
    - q: "What are the NIS2 Article 23 incident reporting windows that detection telemetry must support?"
      options:
        - { text: "24-hour early warning, 72-hour notification, one-month report", correct: true }
        - { text: "1-hour early warning, 24-hour notification, 7-day final report", correct: false }
        - { text: "No fixed windows — the entity defines its own SLO", correct: false }
      explanation: "Detection must operate within the NIS2 Article 23 windows: 24-hour early warning, 72-hour incident notification, and one-month final report. DORA reporting under Article 19 follows deadlines fixed by the implementing standards; build detection to the tighter of the two."
    - q: "Why does the article say SaaS observability vendors create a DORA Article 28 risk?"
      options:
        - { text: "They charge in USD and breach FX exposure rules in DORA", correct: false }
        - { text: "Their data-processing default is US, so logs leave the perimeter", correct: true }
        - { text: "They refuse to sign EU Standard Contractual Clauses", correct: false }
      explanation: "Pattern 1 in the Article 28 section: SaaS observability tools default to US data processing, moving customer identifiers and protected data to a non-compliant jurisdiction every minute. Article 28 residency expectations apply to the entire ICT third-party arrangement."
    - q: "Article 28(8) requires a documented exit plan with what additional property that most entities lack?"
      options:
        - { text: "A notarised legal copy filed with the national supervisor", correct: false }
        - { text: "A second backup hyperscaler signed under contract", correct: false }
        - { text: "Tested feasibility — a rehearsal in the past 24 months", correct: true }
      explanation: "Pattern 2 in the Article 28 section explains that most entities have an exit plan on paper but few have rehearsed it, and supervisors are now asking for rehearsal within the last 24 months."
    - q: "What access model does the article describe for Ænix engineers in a Enterprise Cloud Platform engagement?"
      options:
        - { text: "The bank chooses: advisory and GitOps PR review need no cluster access; remote access is granted only with its approval", correct: true }
        - { text: "Ænix requires standing root access to every production cluster", correct: false }
        - { text: "The customer must hire its own consultancy for cluster changes", correct: false }
      explanation: "Access is the customer's choice. Advisory, runbooks and GitOps PR review need no access to production; where the support tier includes it, remote access to the clusters happens only with the customer's approval. That matters for banks where vendor-side access is a structural risk."
    - q: "After the 14- or 28-day Platform Readiness Assessment, how long does a Enterprise Cloud Platform build take?"
      options:
        - { text: "About one week", correct: false }
        - { text: "3 to 12 months, depending on scope", correct: true }
        - { text: "Five years or more", correct: false }
      explanation: "The engagement structure section states a 3-12 month build depending on scope, after a free discovery call and a 14- or 28-day assessment. TLPT readiness and supervisor-evidence work at a tier-1 bank continue after the platform is in production."
primary_topic: "compliance-sovereignty"
blog_topics: ["compliance-sovereignty"]
cover_title: "Enterprise Cloud Platform for regulated cloud"
# dateModified as before the 2026 redesign (front-matter-only edits on
# 2026-12-03 are not content changes).
lastmod: "2026-10-09T07:27:00+05:00"
---


Regulated-enterprise cloud architecture in 2026 is a different
conversation from what it was in 2022. DORA has applied since 17 January
2025. The NIS2 transposition deadline passed in October 2024. Supervisory
expectations are sharpening with each TLPT cycle. The pre-DORA pattern
— a hyperscaler region with a few contractual clauses — does not survive
realistic audit scrutiny.

## The ten measure areas — NIS2 Article 21(2), and where DORA meets them

NIS2 Article 21(2) requires "appropriate and proportionate technical,
operational and organisational measures" across ten enumerated areas.
DORA reaches most of the same ground by a different route: its ICT risk
management framework (Articles 5-16, and Article 6 in particular),
incident management and reporting (Articles 17-19), and ICT third-party
risk (Articles 28-30). A regulated enterprise in scope for both is not
running two architectures — it is running one, evidenced twice. The ten
areas below are the NIS2 enumeration, with the DORA article that governs
the same control named where it differs.

For platform engineers, the ten areas map to concrete architecture
decisions:

### 1. Policies on risk analysis and information system security

Architecture implication: every critical-function workload has a
documented risk register entry. Threat-model artifacts are stored
alongside the workload (not in a separate "compliance system" that
drifts). Pod Security Standards and Kubernetes Network Policies
enforce the technical controls the risk register names.

### 2. Incident handling

Detection must operate within the NIS2 Article 23 reporting windows:
24-hour early warning, 72-hour incident notification, one-month final
report. DORA sets its own regime in Articles 17-19 — classification
under Article 18, reporting of major ICT-related incidents to the
competent authority under Article 19 — on deadlines fixed by the
implementing standards rather than by the article text. Build detection
to the tighter of the two; the architecture is the same either way.
The bottleneck in practice is detection telemetry — alert fatigue
masks signal. Enterprise Cloud Platform ships with VictoriaMetrics +
VictoriaLogs and curated alert rules tuned for security, not just
performance.

### 3. Business continuity

RTO and RPO are documented per critical workload, *and tested annually*
with telemetry that proves the test outcome. Backup-only is
insufficient. Enterprise Cloud Platform includes Velero + per-application
patterns (PostgreSQL PITR, Kafka snapshots, etc.) plus chaos-engineering
hooks for controlled failure injection.

### 4. Supply chain security

The most demanding requirement in DORA's third-party chapter
(Articles 28-30): ICT third-party arrangements inventoried, classified
by criticality, with the sub-contracting chain mapped to the *second
hop* under Article 30(2)(a). Enterprise Cloud Platform gives you the
provider relationship Ænix can attest to (we are the platform vendor);
the open-source substrate (Cozystack) gives you transparency to the
upstream-component level. Beyond that, it is the customer's responsibility.

### 5. Security in acquisition, development and maintenance

SAST/DAST in CI, container scanning + SBOM, vulnerability handling
with a documented SLA, and a published disclosure policy. Enterprise Cloud Platform
provides the operator-side discipline; customer pipelines integrate.

### 6. Effectiveness assessment

Annual external assessment is the supervisor expectation for essential
entities. Enterprise Cloud Platform documentation aligns with the working
formats supervisors consume — control-level mapping, evidence
catalogue, audit-trail completeness.

### 7. Cyber hygiene and training

Out of scope for the platform itself; in scope for the customer's
operations team. Ænix can deliver the Kubernetes Deep Dive Course as
part of the engagement (separate product).

### 8. Cryptography

Supervisors expect customer-controlled encryption for production
storage, backups, observability data and audit logs, with key rotation
and emergency-access procedures documented. On Enterprise Cloud Platform,
volume encryption is opt-in per storage class, and the key-management
process — including integration with a key store or HSM you already
operate — is designed with you during the engagement.

### 9. Human resources security, access control, asset management

Workload identity via SPIFFE/SPIRE or equivalent. Privileged access
management. Joiner-mover-leaver process automated. Asset register
complete and current. Enterprise Cloud Platform ships with the cozystack-controller,
which maintains the asset register as a Kubernetes-native object — no
drift between policy and running state.

### 10. MFA / continuous authentication / secured comms

MFA on all privileged accounts at minimum, including any vendor access
you grant — Ænix support engineers included. Secured emergency comms
via the support channel itself.

## DORA Articles 28-30 — the supplier-risk dimension that breaks most setups

DORA's third-party chapter is where most banks and insurers we engage with have
the biggest gaps. Three patterns recur:

### Pattern 1 — observability data quietly leaving the regulator perimeter

The production database is hosted in an EU region matching the
regulatory mandate. The application running on top sends logs and
metrics to a SaaS observability vendor — Datadog, New Relic, Splunk
Cloud — whose data-processing region defaults to US. Application logs
containing transaction details, customer identifiers, and protected
data move to a non-compliant jurisdiction every minute the application
runs.

DORA's third-party requirements apply to the *entire ICT
third-party arrangement* — observability tools included. Supervisor
audits increasingly catch this; legacy "data classification policies"
do not. Enterprise Cloud Platform replaces SaaS observability with self-hosted
VictoriaMetrics + VictoriaLogs running on the same customer
infrastructure. That eliminates the most common residency leak.

### Pattern 2 — exit plans on paper, never tested

Article 28(8) requires a documented exit plan for critical-function
arrangements with *tested feasibility*. Most entities have a plan;
fewer have rehearsed it. Supervisors are now asking for the rehearsal
within the last 24 months.

Enterprise Cloud Platform's open-source substrate makes the exit test
mechanically simpler: the workloads are standard KubeVirt VMs and
Kubernetes resources. The exit destination can be "the same
Kubernetes API, different underlying hardware or provider" rather
than a wholesale migration. Ænix's engagement model includes a
documented exit-drill playbook customers run annually.

### Pattern 3 — concentration risk treated as a procurement question

Concentration risk often gets flagged and then "mitigated" by contractual
diversity clauses. The substantive condition — workloads architecturally
diversified across multiple providers — typically isn't met. Article 29
assesses concentration risk on the substantive condition, not on the
procurement formality.

Enterprise Cloud Platform's architecture inherently breaks the concentration:
the cloud provider relationship becomes hardware and bandwidth, not
platform services. Sub-contractor mapping shortens dramatically. The
sovereignty story becomes architectural rather than contractual.

## What a regulated Enterprise Cloud Platform build adds

Several layers that matter specifically to regulated builds:

- **Air-gap install** documented and supported as a first-class
  deployment mode. Updates flow through controlled channels (Harbor
  mirror, customer-side artifact registry, manual approval). Suited to
  classified-data and the most sensitive banking workloads.
- **Multi-DC designs** — regulated builds typically span two or more
  datacentres, with cross-DC replication tuned for RTO/RPO targets.
  VM failover between sites is a rehearsed runbook, not an automatic
  switch.
- **Access on your terms** — advisory, runbooks and GitOps PR review
  need no access to your production cluster. Where your support tier
  includes it, remote access to your clusters happens only with your
  approval. Critical for banks where vendor-side access is a
  structural risk.
- **Audit-isolated environments** — separate clusters for production,
  audit, and forensic copy. Audit-log retention is configurable, and
  logs can be shipped to your own immutable store.
- **Compliance documentation deliverables** — at engagement close,
  the customer receives a control-by-control evidence catalogue
  aligned to DORA / NIS2 supervisor expectations.

## What stays the customer's responsibility

Enterprise Cloud Platform is *architecture-aligned with DORA / NIS2*. It is
not a certification. Several obligations remain on the customer:

- **Internal governance** — board reporting, RM committee, ICT risk
  function. Out of platform scope.
- **Sectoral overlays** — banking secrecy, insurance regulation,
  healthcare data laws. Customer's responsibility to interpret
  alongside DORA.
- **The audit itself** — Enterprise Cloud Platform gives you defensible
  architecture and evidence; running the audit cycle is your audit
  team's work.
- **Workload-specific risk decisions** — Enterprise Cloud Platform supplies
  the substrate; which workloads are critical, how they're classified,
  and what residual risk you accept is your call.

## When Enterprise Cloud Platform is the right answer

Strong fit:

- You operate in a regulated sector (financial services, public sector,
  healthcare, energy, telco) with DORA, NIS2, or sectoral overlay
  obligations.
- You have a board-level decision to bring critical-function workloads
  off hyperscalers.
- You can budget for a platform programme, sized at scoping.
- You have or can hire a 5-10 engineer platform team to operate the
  infrastructure.
- You have sectoral pressure on TLPT, supplier-chain audit, or
  exit-readiness in the next 12-18 months.

Marginal fit:

- Mid-size organisations where the regulatory pressure is real but
  the budget for a full programme isn't yet there. A narrower Enterprise
  Cloud Platform scope, or self-run Cozystack with Ænix enterprise
  support, may bridge the gap.

Poor fit:

- Organisations without regulatory pressure. Use self-run Cozystack
  with [Ænix enterprise support](/products/cozystack-enterprise-support/) — Enterprise Cloud Platform's
  compliance overhead doesn't pay back without the regulator driver.

## Engagement structure

- **Discovery call** (30 min, free)
- **Platform Readiness Assessment** (14- or 28-day, DORA / NIS2
  workstream emphasised) — control-level gap analysis against current
  architecture
- **Enterprise Cloud Platform build** (3-12 months, depending on scope) —
  starts with a defined pilot slice, then production-grade multi-DC
  deployment with compliance documentation
- **Support subscription** (ongoing) — advisory, runbooks, GitOps PR
  review and incident response; Plus or Enterprise tier for 24×7 (see
  [/pricing/](/pricing/))

TLPT readiness and the supervisor evidence work at a tier-1 bank
continue after the platform is in production; plan them as a separate
track rather than as part of the build.

## Where to dig deeper

- **[Enterprise Cloud Platform landing](/solutions/enterprise-cloud-platform/)** —
  feature list, product-specific FAQ, customer evidence
- **[DORA compliance services](/solutions/dora-compliance/)** —
  DORA-aligned engagement details
- **[NIS2 compliance services](/solutions/nis2-compliance/)** —
  NIS2-aligned engagement details
- **[DORA compliance checklist resource](/resources/dora-compliance-checklist/)** —
  free downloadable controls checklist
- **[A DORA compliance checklist for cloud infrastructure](/blog/2026/05/dora-compliance-checklist-cloud-architecture/)** —
  longer architecture-level DORA walkthrough
