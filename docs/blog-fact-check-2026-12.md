# Blog fact check — May 2026 posts (proofread 2026-12-03)

The 53 posts published in May 2026 were proofread (grammar, markup, product
names, docs/CANONICAL_FACTS.md wording). Proofreading did not change facts.
The claims below could not be confirmed from the repo and need an owner
(Timur / engineering) to confirm, reword or remove. Paths are under
content/blog/2026/05/.

## Product and platform claims

| Post | Claim to check |
|---|---|
| ai-ml-edition-sustained-gpu-economics | "AI Platform includes both vLLM and Triton, pre-integrated"; "pre-deploys curated open-weight models"; the AMD MI300 remark (the fact sheet allows no AMD claims beyond PCI passthrough) |
| idp-edition-developer-velocity-economics | "Argo CD and Argo Workflows pre-integrated with the platform" (Cozystack uses Flux) |
| vmware-replacement-after-broadcom | "multi-cluster federation through Cluster API"; "OpenSSF Best Practices" (not in the fact sheet) |
| enterprise-edition-dora-cloud-architecture | "integration with a key store or HSM you already operate" (fact sheet: no HSM claims); "cozystack-controller … maintains the asset register"; "chaos-engineering hooks"; "exit-drill playbook customers run annually"; "most banks and insurers we engage with" |
| financial-services-cloud-tlpt-readiness | "External Secrets Operator backed by customer HSM"; "tamper-evident logging … the customer's audit team can replay"; "ships VictoriaMetrics + VictoriaLogs configured for security-grade telemetry by default"; "we provide an attested supplier-disclosure document" |
| hybrid-cloud-architecture-patterns-2026 | "Cozystack control plane managing public-cloud Kubernetes" and "the same control plane manages … public-cloud-region deployments and edge sites"; the "8–12 months for ~100 VMs" timeline reused for a hybrid programme |
| public-sector-sovereign-cloud-procurement | "HSM-backed" keys as a must-have; "Ænix never holds production credentials" vs the canonical "remote access … with your approval"; "SecNumCloud High" (SecNumCloud has no "High" level) |
| public-cloud-edition-multi-tenant-cloud-builder | "active/active across regions or datacentres" vs the canonical "no automated cross-site VM failover" |
| data-residency-requirements-2026 | "Customer-controlled key management … customer-operated HSM"; Tenant CRD "per-region scoping" |
| launch-customer-facing-cloud-product | managed-service list (MongoDB, Valkey, OpenSearch): matches what Cozystack ships? |
| cozystack-introduction-architecture | "the primary one in 2026 because Ænix is the largest contributor"; "Ænix is building Blockstor" (the repo is under the cozystack org) |
| kubernetes-cluster-setup-production-architecture | "Most multi-tenant deployments in 2026 use the Tenant CRD pattern" (no source) |
| sovereign-ai-architecture-decisions | "typically 3–12 months" for an AI platform build (not in the fact sheet's timelines) |
| private-llm-deployment-guide | "Best for: classified, defence-adjacent" (fact sheet: no defence positioning) |
| cloud-strategy-engagement-vendor-neutral | variants ("28-day strategic assessment", "8-week strategy engagement", quarterly) contradict /services/cloud-strategy-consultancy/; "Sovereign AI Architecture Review" exists nowhere else; links "seven disciplines" to a page listing eight |

## Numbers and prices

| Post | Claim to check |
|---|---|
| cloud-repatriation-tco-modeling-honest-numbers | ~~"$8,000 plus $140 per VM" migration price (came from the removed calculators; also in its FAQ)~~ **Resolved 2026-12-03:** removed from body and FAQ; migration is "quoted after scoping" (site owner: no prices on the site) |
| when-cozystack-fits-smb-and-mid-market | "about 1.3 full-time engineers for a 10-node platform" (no source) |
| msp-cloud-platform-modernization, when-cozystack-fits-smb-and-mid-market, isp-edition-economics-hosting-providers, transport-logistics-cloud-architecture-nis2 | ~~restate list prices ($1,250 / $3,000 / $5,500 per 10 nodes)~~ **Resolved 2026-12-03:** the site states no prices (owner's decision); these posts, and the other May posts that quoted tier prices (cloud-repatriation-tco-modeling-honest-numbers, k12-school-district-cloud-infrastructure, manufacturing-cloud-industry-40-edge, nutanix-vs-cozystack-vs-vmware, white-label-cloud-msp-reseller-playbook), now say "quoted on request" and link /pricing/. The isp-edition break-even figure (1,200–4,000 tenants) was computed with Standard support at the old list price and is kept as the author's model; owner to confirm |
| build-private-cloud-90-day-playbook | "pushed thousands of organizations" |
| vmware-migration-tools-and-strategy | "most customer engagements show a net positive after Year 2" |
| proxmox-vs-vmware-vs-cozystack-comparison | "2–5× price increases on renewal observed across our pipeline"; database table lists Redis and Valkey, the quiz only Valkey |
| private-cloud-architecture-2026, cloud-readiness-assessment-14-day-methodology | third-party statistics without links (Broadcom 53%, LSEG 84%, Nutanix) |

## Regulation and third-party facts

| Post | Claim to check |
|---|---|
| nis2-requirements-cloud-infrastructure-checklist | "replaced the original NIS Directive in 2023" (repealed October 2024) |
| data-residency-requirements-2026 | India DPDP Act described as mandating localisation; its rules were notified in Nov 2025 |
| dora-compliance-checklist-cloud-architecture | "From October 2024, the ESAs finalized a long set of RTS" (timing) |
| smart-grid-platform-architecture-it-ot | "NIS2 supplier-concentration requirements" and "Article 21(2)(d) … second hop" (not NIS2 wording); HSM-based keys |
| cloudstack-migration-cozystack-path | "cmdkit / SDK" (CloudStack's CLI is CloudMonkey, cmk); 9–24 vs 12–24 month timelines in the same post |
| best-vmware-alternatives-2026-detailed-comparison | "Image conversion (qcow2 to KubeVirt CDI)" (VMware disks are VMDK); "the open VMware ecosystem" |
| cloud-cost-optimization-strategies-2026 | "CloudHealth (VMware)" (now Broadcom); "Spot.io (NetApp)" (sold to Flexera in 2025); "GCP Cost Explorer" (not a Google product name) |
| kubernetes-cluster-setup-production-architecture | "Kubernetes minor versions every quarter" (about three a year) |
| private-cloud-providers-comparison | outdated product names: vRealize, Era, IBM Cloud Private |
| cozystack-vs-vmware-deep-dive, proxmox-vs-vmware-vs-cozystack-comparison | "vCloud Director" is now "VMware Cloud Director" |

## Status to confirm

- CNCF status: posts now say "CNCF Sandbox project" (docs/CANONICAL_FACTS.md, 2026-10-13: Sandbox, Incubation application in due diligence). If Cozystack is Incubating by launch, update the fact sheet and these posts together.

## Dates: batches after launch (owner's decision, 2026-12-03)

The May posts keep their publication date (`date`) and their pinned
`lastmod` until they are reworked. After launch they are reworked in
batches (new cover from the designer, this fact check, remove
`cover_placeholder` where set): in each batch set `lastmod` to the real
day of the edit, never a backdated one. Compare search traffic after the
first batch before doing the rest.
