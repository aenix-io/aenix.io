---
title: "NIS2 requirements for cloud infrastructure — a checklist for in-scope entities in 2026"
seo_title: "NIS2 requirements for cloud infrastructure explained"
description: "NIS2 mapped to cloud architecture controls: who is in scope, the incident thresholds for cloud providers, a working checklist and common failures."
date: "2026-03-18"
url: "/blog/2026/05/nis2-requirements-cloud-infrastructure-checklist/"
cover_image: "/img/blog/covers/nis2-requirements-cloud-infrastructure-checklist-2.jpg"
images: ["/img/blog/covers/nis2-requirements-cloud-infrastructure-checklist-2.jpg"]
author: "Timur Tukaev"
type: "article"
topics: ["NIS2", "Financial Services", "Compliance"]
language: "en"
companion_landing: "/solutions/enterprise-cloud-platform/"
quiz:
  title: "Test yourself: NIS2 for cloud infrastructure"
  questions:
    - q: "When was NIS2 transposition into national law due across EU member states?"
      options:
        - { text: "17 October 2024 (Member-State transposition into law)", correct: true }
        - { text: "17 January 2025 (commonly confused with DORA in-force date)", correct: false }
        - { text: "1 January 2026 (full ENISA reporting framework live)", correct: false }
      explanation: "NIS2 transposition was due by 17 October 2024 (some member states ran late). DORA — easy to confuse — went into force on 17 January 2025."
    - q: "In the NIS2 incident-reporting timeline (Article 23), what is the deadline for the first \"early warning\"?"
      options:
        - { text: "72 hours of becoming aware (Article 33 GDPR-aligned)", correct: false }
        - { text: "One month of becoming aware (final report deadline)", correct: false }
        - { text: "24 hours of becoming aware (early warning to CSIRT)", correct: true }
      explanation: "Three-stage process: early warning within 24h, incident notification within 72h, final report within one month of that notification. The 24h alert is usually the tightest constraint and forces investment in detection telemetry."
    - q: "Where do cloud and data-centre providers sit under NIS2?"
      options:
        - { text: "Annex I (Digital Infrastructure); essential or important depends on size (Article 3)", correct: true }
        - { text: "Annex II (Digital Providers); always important regardless of size", correct: false }
        - { text: "Out of scope (covered by sector regulators instead)", correct: false }
      explanation: "Annex I lists the sectors of high criticality, including Digital Infrastructure: IXPs, DNS service providers, TLD name registries, cloud providers, data-centre providers, CDN providers, trust service providers and public electronic communications. Under Article 3, large entities in these sectors are essential and medium-sized ones are important; DNS service providers and TLD registries are essential regardless of size."
    - q: "In Article 21 → architecture mapping, which control is named for service-to-service authentication?"
      options:
        - { text: "Username + password rotation (with PAM vaulting)", correct: false }
        - { text: "Workload identity (SPIFFE/SPIRE or equivalent)", correct: true }
        - { text: "Anonymous internal traffic (trusted-zone networking)", correct: false }
      explanation: "Under \"Access control / human resources\" the architecture mapping names workload identity (SPIFFE/SPIRE or equivalent) for service-to-service auth. Privileged access management, joiner-mover-leaver automation, and asset register completeness round out the control area."
    - q: "How does NIS2 typically apply for entities below the size threshold but in specific roles like DNS service providers?"
      options:
        - { text: "Always exempt (size thresholds override sector criteria)", correct: false }
        - { text: "Only when above 500 employees (per Article 2.1 thresholds)", correct: false }
        - { text: "In scope regardless of size (DNS, TLD registries, trust services)", correct: true }
      explanation: "Entity classification depends on size thresholds AND sector-specific criteria. Article 2(2) brings some entities in scope regardless of size, including DNS service providers, TLD registries, trust service providers and public electronic communications providers. Managed service providers are not on that list: the usual size threshold applies to them."
aliases:
  - /blog/2026/05/nis2-compliance-checklist-essential-entities/
primary_topic: "compliance-sovereignty"
blog_topics: ["compliance-sovereignty"]
cover_title: "NIS2 requirements for cloud infrastructure"
updated: "2026-12-15"
---


The Network and Information Security Directive 2 (Directive (EU) 2022/2555 — NIS2) entered into force in January 2023 and replaced the original NIS Directive, which was repealed on 18 October 2024. Transposition into national law was due by 17 October 2024, and most member states ran late.

**Where transposition stands in December 2026.** [Public trackers](https://www.cybersecuritydatabase.org/en/reports/nis2/) count 24 of the 27 member states with a national NIS2 law in force. France, Ireland and Spain are still missing. In July 2026 the Commission [referred these three and the Netherlands to the Court of Justice](https://digital-strategy.ec.europa.eu/en/news/commission-refers-ireland-spain-france-and-netherlands-court-justice-failing-transpose-rules); the Dutch law, the [Cyberbeveiligingswet](https://www.ncsc.nl/cyberbeveiligingswet), has applied since 15 August 2026. If you operate in several countries, check the national law in each: registration portals, deadlines and supervisors differ.

For in-scope entities — and the ICT third parties serving them — the architectural work is concrete, even if the regulatory text is broad.

## Who is in scope

NIS2 applies to two categories of entities, with sectoral scoping:

### Annex I — sectors of high criticality
- Energy (electricity, gas, oil, district heating/cooling, hydrogen)
- Transport (air, rail, water, road)
- Banking
- Financial market infrastructures
- Healthcare
- Drinking water
- Wastewater
- **Digital infrastructure** — IXPs, DNS service providers, TLD name registries, cloud providers, datacenter providers, CDN providers, trust service providers, public electronic communications networks/services
- ICT service management (B2B) — MSPs, MSSPs
- Public administration (central; regional where a risk-based assessment shows a significant impact; local at the member state's discretion)
- Space

### Annex II — other critical sectors
- Postal and courier services
- Waste management
- Chemical (manufacture, production, distribution)
- Food production, processing, distribution
- Manufacturing of critical products (medical devices, computers, electronic equipment, machinery, motor vehicles)
- **Digital service providers** — online marketplaces, search engines, social networking platforms
- Research

Whether an entity is essential or important is decided by Article 3, not by the annex alone. Large entities in Annex I sectors are essential; medium-sized entities in Annex I sectors and entities in Annex II sectors are important, unless a member state designates them otherwise. Some entities are in scope regardless of size: DNS service providers, TLD registries and trust service providers, for example. Managed service providers are not among them, so the usual size threshold applies.

**Banks and other financial entities** follow DORA instead. Recital 28 of NIS2 names DORA as the sector-specific act for them, so its rules on ICT risk management and incident reporting apply in place of the NIS2 ones. Their cloud and managed service providers can still be in scope of NIS2 in their own right. See the **[DORA compliance checklist](/blog/2026/05/dora-compliance-checklist-cloud-architecture/)**.

## If you are a cloud, data-centre or managed service provider

A separate act applies to you directly, with no national transposition: [Commission Implementing Regulation (EU) 2024/2690](https://eur-lex.europa.eu/eli/reg_impl/2024/2690/oj/eng). It sets out the Article 21 measures in detail in its annex and defines when an incident is significant and has to be reported. It also covers DNS, TLD, CDN, managed security, trust service, marketplace, search and social platform providers.

| Provider | An incident is significant when |
|---|---|
| **Cloud computing** (Article&nbsp;7) | The service is completely unavailable for more than 30 minutes; or availability is limited for more than one hour for over 5% of EU users or over 1 million, whichever is smaller |
| **Data centre** (Article&nbsp;8) | The service is completely unavailable, for any length of time; or availability is limited for more than one hour; or physical access is compromised |
| **Managed and managed security services** (Article&nbsp;10) | The same availability thresholds as for cloud |

For all three, data compromised by a suspected malicious action counts as significant as well. So do the general criteria in Article 3, such as a direct financial loss above €500,000 or 5% of annual turnover, whichever is lower. Repeated smaller incidents with the same root cause within six months can add up to one significant incident. Scheduled maintenance does not count.

**What this means for the architecture:** a 30-minute threshold leaves little room for manual failover. Measure availability per service and per customer, not per cluster, and keep the number of affected EU users available to the on-call team. Without it nobody can tell whether the 24-hour clock has started.

## Article 21 — risk management measures

This is the substantive heart of NIS2's cybersecurity requirements. Member states must ensure essential and important entities take appropriate technical, operational, and organisational measures across:

1. Policies on risk analysis and information system security
2. Incident handling
3. Business continuity (backup management, disaster recovery, crisis management)
4. Supply chain security (including security-related aspects in relationships with direct suppliers and service providers)
5. Security in network and information systems acquisition, development, and maintenance (incl. vulnerability handling and disclosure)
6. Policies and procedures to assess the effectiveness of cybersecurity risk-management measures
7. Basic cyber hygiene practices and cybersecurity training
8. Policies and procedures regarding the use of cryptography and, where appropriate, encryption
9. Human resources security, access control policies, asset management
10. Use of multi-factor authentication / continuous authentication, secured voice/video/text comms, secured emergency comms

For cloud architecture, that maps to specific controls.

## Article 21 → architecture mapping

### Risk analysis and information system security
- Risk register documented per critical workload
- Annual threat-model review
- Network segmentation (zero-trust by default)
- Pod Security Standards / Kubernetes Network Policies enforced

### Incident handling
- 24×7 detection capability for critical workloads
- Documented incident response with named roles
- Blameless post-mortems with action items

### Business continuity
- Backup with tested recovery (Velero + per-app PITR for databases)
- DR site in a separate region or jurisdiction
- BCP exercises at least annually with documented results
- RTO/RPO documented and tested per critical workload

### Supply chain security
- ICT third-party inventory complete
- Critical-function dependencies mapped to the second hop
- Contractual security clauses in critical-function agreements
- Continuous monitoring of supplier security posture
- Concentration-risk position documented

### Acquisition, development, maintenance security
- SAST / DAST in CI
- Container image scanning + SBOM
- Vulnerability handling SLA defined and met
- Disclosure policy published

### Effectiveness assessment
- Annual external assessment recommended for essential entities
- Internal review quarterly
- Metrics tracked over time

### Cyber hygiene and training
- Mandatory cybersecurity training for all staff
- Phishing simulation
- Privileged-user training
- Management body cybersecurity training (Article 20)

### Cryptography
- TLS 1.2+ for transit
- Encryption at rest for sensitive data classes
- Customer-controlled keys for the most sensitive workloads
- Key rotation and emergency access documented

### Access control / human resources
- Workload identity (SPIFFE/SPIRE or equivalent)
- Privileged access management
- Joiner-mover-leaver process automated where possible
- Asset register complete and current

### MFA / secured comms
- MFA for all privileged accounts
- MFA for end-user access where reasonable
- Secured comms for incident response

## Article 23 — incident reporting

NIS2 mandates a three-stage incident reporting process for significant incidents:

- **Early warning** within 24 hours of becoming aware
- **Incident notification** within 72 hours, including initial assessment of severity, impact, and (where applicable) cross-border implications
- **Final report** within one month of the incident notification, with detailed description, type of threat or root cause, applied/ongoing mitigation, and (where applicable) cross-border impact

The CSIRT or authority can ask for an intermediate report in between. If the incident is still running when the final report is due, you send a progress report then and the final one within a month of handling the incident.

For cloud architecture this requires:
- Detection telemetry capable of recognizing significant incidents within a 24-hour timeline (often the bottleneck — alert fatigue masks signal)
- Incident classification process (what counts as significant?)
- Incident response procedures with clear escalation triggers
- Communication channels with national CSIRT / competent authority pre-established
- Documentation discipline so the 72-hour and one-month reports are evidence-based

## Articles 3, 26 and 27 — registration

Many essential and important entities must register with their national competent authority. Cloud, data-centre, CDN and managed service providers answer to one member state, the one where they have their main establishment (Article 26), and their data also goes into a registry kept by ENISA (Article 27). The architecture decision: ensure your registration data (including DNS, IP ranges, contact details) reflects what's actually deployed.

## Article 12 — coordinated vulnerability disclosure

Member states must designate a CSIRT to coordinate vulnerability disclosures. Entities should publish a vulnerability disclosure policy. Architecture: a structured CSAF feed (or equivalent) for security advisories, with named contact points.

## Articles 20 and 34 — who answers, and the fines

The management body approves the Article 21 measures, oversees them and can be held liable for infringements (Article 20). National laws must allow maximum fines of at least (Article 34, whichever is higher):

- **Essential entities:** €10 million or 2% of worldwide annual turnover
- **Important entities:** €7 million or 1.4% of worldwide annual turnover

## What may change next

Two proposals are on the table. Neither is law as of December 2026, so plan against the current text.

- **Targeted NIS2 amendments**, proposed in January 2026 with the revised Cybersecurity Act, are [in committee in the European Parliament](https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2026/0012(COD)), with a first-reading vote pencilled in for March 2027.
- **The Digital Omnibus**, [proposed in November 2025](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52025PC0837), would add a single entry point for incident reports under NIS2, GDPR, DORA and other acts. The NIS2 deadlines stay as they are.

## A working NIS2 cloud architecture checklist

Use this during architecture review or production-readiness assessment.

### Risk management
- [ ] Risk register documented per critical workload
- [ ] Annual risk review completed
- [ ] ICT asset register complete and current
- [ ] Threat model documented
- [ ] Cybersecurity policy approved by management body
- [ ] Registration data submitted to the competent authority and kept current

### Incident handling
- [ ] 24×7 detection capability for critical workloads
- [ ] Documented incident response with named roles
- [ ] Incident classification process documented
- [ ] Significant-incident thresholds monitored per service (Implementing Regulation 2024/2690, if it applies to you)
- [ ] Pre-established communication channels with CSIRT/authority
- [ ] Reporting templates aligned to 24/72-hour/one-month structure
- [ ] Annual incident-response exercise

### Business continuity
- [ ] BCP plan documented per critical workload
- [ ] RTO/RPO documented per critical workload
- [ ] Backup tested with recovery in the past 12 months
- [ ] DR site operational and tested
- [ ] BCP exercise within the past 12 months

### Supply chain
- [ ] ICT third-party inventory complete
- [ ] Critical-function dependencies mapped to the second hop
- [ ] Contractual security clauses in critical-function agreements
- [ ] Continuous supplier monitoring documented
- [ ] Concentration-risk position documented

### Cybersecurity hygiene
- [ ] MFA for privileged accounts (universal)
- [ ] MFA for end-user access where reasonable
- [ ] Cybersecurity training mandatory for all staff
- [ ] Management body trained
- [ ] Privileged-access management deployed
- [ ] Joiner-mover-leaver automated

### Vulnerability management
- [ ] CVE response SLA documented
- [ ] SAST/DAST in CI pipelines
- [ ] Container scanning + SBOM
- [ ] Disclosure policy published
- [ ] Coordinated vulnerability response process

### Cryptography
- [ ] TLS 1.2+ for transit
- [ ] Encryption at rest for sensitive data
- [ ] Customer-controlled keys where applicable
- [ ] Key rotation documented

### Audit and effectiveness
- [ ] Annual external assessment (essential entities)
- [ ] Quarterly internal review
- [ ] Audit log retention meets longest applicable requirement
- [ ] Metrics tracked over time
- [ ] Management body kept informed

## Common architectural failures

### Failure 1: detection telemetry tuned for performance, not security
Observability is built for SLO compliance, not tuned to alert on security-significant events. NIS2 requires the latter.

### Failure 2: BCP plan never tested
NIS2 requires business continuity planning. Most plans have never been exercised under realistic failure.

### Failure 3: supply chain visible only to the first hop
Article 21(2)(d) names direct suppliers and service providers, so the first hop is the legal minimum. An outage at your supplier's supplier still lands on you, which is why we recommend mapping critical functions to the second hop. Many entities have no such map.

### Failure 4: incident-reporting process undocumented
The 24-hour/72-hour/one-month timeline is tight. Without a pre-established process and templates, the first real incident becomes a scramble.

### Failure 5: management body untrained
Article 20 requires members of the management body to follow cybersecurity training. Many compliance programmes treat NIS2 as IT-only.

## How to assess where you stand

A structured NIS2 readiness assessment is the cheapest insurance before a regulator dialogue. Ænix runs this as part of the **[Platform Readiness Assessment](/contact/)** with the sovereignty/regulator workstream emphasized.

For details, see **[Enterprise Cloud Platform](/solutions/enterprise-cloud-platform/)**.

---

## Want to dig deeper?

- **[Enterprise Cloud Platform](/solutions/enterprise-cloud-platform/)** — engagement details
- **[Cozystack](/products/cozystack/)** — sovereign-by-architecture platform
