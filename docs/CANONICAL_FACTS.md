# Canonical facts — aenix.io

The facts and wording every page (EN and DE, landing pages, blog posts, quizzes, `static/llms*.txt`, JSON-LD) must agree with. Where a page says something else, the page changes — or, if this file is wrong, this file changes first, in its own PR.

Rule of thumb: when unsure, claim less. Never invent a fact, price, customer, date or capability. Removing an unprovable claim is always allowed; adding a claim is allowed only if it is already stated on the site's evidence pages (`/compliance/*`, case studies) or here.

Parts of this file are enforced by `scripts/check-content-rules.py` (marked **[CI]**).

---

## Company

- **AENIX s.r.o.** — registered office U Trojice 2661/1e, České Budějovice 3, 370 04 České Budějovice, Czech Republic; IČO 21493871; DIČ CZ21493871; registered 22 April 2024 (Czech business register ARES). The old Buštěhrad address ("Sladkovského …") must not appear anywhere. **[CI]**
- **AENIX INC** — Delaware, USA. Write "Delaware, USA", never "(DE, USA)". **[CI]**
- CEO Andrei Kvapil; COO Timur Tukaev. Founders: Andrei Kvapil and Timur Tukaev (JSON-LD `founder` lists both).
- Team: "about 20 people, in the EU and Central Asia" (not "EU-based engineers only").
- Currency: contracts with AENIX s.r.o. are in EUR. The site states no prices (see Commercial terms), so no currency conversions either.
- The company's legal data in templates comes from `params.company` in `hugo.yaml`.

## Cozystack and vendor neutrality

- Cozystack is a CNCF Sandbox project; its CNCF Incubation application is in due diligence.
- Ænix **created and co-maintains** Cozystack, with maintainers from other companies. Never "Ænix's product", "the company/team behind Cozystack" or "our code". **[CI]**
- Avoid hard-coding the "current version" of Cozystack; if a version must be named, check the latest release.
- Community chat: **Kubernetes Slack #cozystack** (not "CNCF Slack") and Telegram. **[CI]**
- Open source in Cozystack (free): white-labelling/branding, air-gapped installs, GPU support (see below), multi-tenancy, the managed services catalogue. Paid tiers decide the *support scope* for these; they do not "unlock" them.
- Proprietary Ænix modules: the WHMCS integration and the Ænix billing/portal components where the site already says so. WHMCS is not "in Cozystack".
- Ænix sells a **subscription** (support + commercial modules + services), not a licence: no "licence fee", no "Ænix Platform licence". **[CI]**

## Products

- Three platforms: **Ænix Public Cloud Platform**, **Ænix Enterprise Cloud Platform** (includes developer self-service), **Ænix AI Cloud Platform**. Renamed in the 2026 redesign from "Private Cloud Platform" and "AI Platform"; the URLs (/products/private-cloud-platform/, /products/ai-platform/) are unchanged. The AI Cloud Platform is the third platform, not an add-on module.

## Certifications and conformance

- **ISO/IEC 27001:2022** held by AENIX s.r.o. (certificate № SIC.MS.008.ISO/IEC27001.5719, valid through 26 Feb 2027) — `/compliance/iso-27001/`. Mention it as one line + link on about, contact and the compliance hub. Do not call it IAF-accredited.
- No SOC 2. Platforms are not "certified".
- DORA / NIS2 / GDPR: "built to support" / "aligned with", never "compliant" / "konform"; never "pre-validated against ISO 27001 / SOC 2" ("vorvalidiert"). **[CI]**
- Cozystack is a **CNCF Certified Kubernetes distribution** (use this one form).
- **CNCF Kubernetes AI Conformance**: accepted September 2026. List it wherever certifications are listed (AI Cloud Platform, AI solutions, compliance hub, trust strips).
- **NVIDIA**: partner validation of the GPU Operator stack was submitted in October 2026 and is pending. No "NVIDIA-validated" badge or claim. **[CI]**

## GPUs

Source: Cozystack's CNCF AI Conformance submission (`cncf/k8s-ai-conformance`, `v1.35/cozystack/PRODUCT.yaml`) and cozystack.io/compliance/ai-conformance/.

- NVIDIA data-centre GPUs, supported through the **NVIDIA GPU Operator**.
- **Tenant Kubernetes clusters:** the GPU Operator exposes **MIG** partitions as schedulable resources on MIG-capable cards; **HAMi** provides time-sliced sharing and oversubscription. Both are available now — not roadmap. **[CI]** (MIG next to "roadmap"/"planned"/"geplant")
- **Virtual machines** (and VM worker nodes of tenant clusters): whole GPUs via **PCI passthrough**, or **NVIDIA vGPU** (ships since Cozystack 1.5) with the customer's NVIDIA vGPU licence.
- Do not claim MIG slices assigned to VMs (MIG-backed vGPU). Do not call anything "roadmap" unless a page names a concrete roadmap item backed by a source.
- No list of "validated" GPU models. No AMD/Intel accelerator claims beyond PCI passthrough to VMs.
- GPU billing: usage is measured per tenant; charging happens in the provider's billing system (WHMCS or its own). No promise beyond that.

## Security and disaster recovery

Align product pages with the compliance evidence pages.

- Volume encryption is opt-in, with a passphrase the customer holds. No "customer keys at every layer", no "keys under your control", no HSM claim unless the compliance page states it.
- Audit log retention is configurable (default 30 days). No "immutable 5-year logs"; say logs "can be shipped to your own immutable store".
- No automated cross-site VM failover. Stretched / multi-site designs exist (Hikube case). No "replaces SRM", no "survives the loss of a data centre automatically"; describe backup/restore and runbooks.
- No "used in defence" claims anywhere.

## Commercial terms

**The site states no Ænix prices** (site owner's decision, 2026-12-03: "we removed prices everywhere"). `/pricing/` (`data/v2/pricing.yaml`) is the model: the support tiers and what each includes, then "Request a quote" / "Book a call". Pages that mention cost link to `/pricing/` and say "quoted on request"; they never restate an amount.

- No Ænix list prices in any form: no tier prices ("$1,250", "Basic $1,250 · Standard $3,000 …"), no "from $… per 10 nodes", no monthly/annual amounts, no hourly rate for out-of-scope work, no indicative migration price, no course, workshop or certification fees as amounts (keep "free" where something is free), no discounts tied to our prices ("30% off"), no € equivalents. Also not in JSON-LD (`offers` with a price) or `static/llms*.txt`. The legacy `data/pricing.yaml` and the `pricing-table` shortcode were deleted. **[CI]** (rule `aenix-list-price`: "$1,250"-style tier prices and "$… per 10 nodes")
- Third-party and market prices stay where they are sourced: VMware/Broadcom per-core costs, hyperscaler GPU rates, competitor licences (e.g. Platform9 per core), and cost models of the customer's own economics.
- Support tiers: Basic, Standard, Plus and Enterprise, as `/pricing/` describes them. Every tier includes the commercial modules it lists (billing, WHMCS integration). The tiers are the Ænix Public Cloud Platform subscription; a team running self-run Cozystack buys the same subscription and may simply not use the commercial modules. Never say self-run support "comes without" the commercial layer.
- Enterprise Cloud Platform and AI Cloud Platform are quoted per RFP.
- Annual billing: never market it as "months free" or "−20%". **[CI]**
- Out-of-scope work is billed hourly (no rate on the site). No "pay-per-incident". **[CI]**
- Features and support hours per tier: only what `/pricing/` (`data/v2/pricing.yaml`) says.
- Remote access: "remote access to your clusters with your approval" — never "SSH" (Talos has no SSH).
- Migration: quoted after scoping; no indicative price on the site.

## Timelines

- **Platform Readiness Assessment:** fixed price, 14 days (focused) or 28 days (full).
- **Architecture reviews** of 5–10 days on consulting pages are separate, smaller services: call them "architecture review", never "assessment", and link the Platform Readiness Assessment.
- **Public Cloud Platform** at provider scale: productized installer, live in weeks once hardware is ready. Multi-region national/operator programmes: 3–6 month pilot, then 9–18 months to full multi-region.
- **Enterprise Cloud Platform:** free 30-minute discovery, 14–28 day assessment, then a 3–12 month build depending on scope.
- **VMware migration:** `/migration/vmware/` is the source — about 8–12 months for ~100 VMs, 18–24 months for ~1,000 VMs, including planning and waves. OpenStack / Proxmox / Nutanix: the respective `/migration/*` page is the source.
- Blog posts and quizzes follow these pages.

## Customers and evidence

- Customer names: only those already approved on the site (logos in `data/`, named case studies). See CLAUDE.md Rule 1.
- Case studies: use the real count on `/case-studies/` or avoid a count.
- Testimonials and logos from hosting providers do not appear on financial-services, insurance, DORA or public-sector pages, nor under headings that imply bank/regulated references.

## Site decisions

- Language switcher EN↔DE shows only where an hreflang pair exists.
- Every commercial landing page (products, solutions, industries, alternatives, compare, migration, services, calculators) has a primary CTA in the first screen (Book a call → `/contact/` or the discovery form; secondary: live demo).
- Events (`/workshops/`, `/webinars/`, `/tour-2026/`) and `/certification/` are reachable from navigation or footer.
- Buyer-facing copy contains no internal jargon (BOFU/MOFU, listicle, evidence tiers, "verify before publication", spec section references) and no designer/editor notes.
- `/quiz/modern-cloud/` keeps its email gate. `/styleguide/` is not rendered in production.

## Wording

- British "licence" for the noun; US "license" only inside proper names (Apache License 2.0).
- "Ænix" in copy; "AENIX s.r.o." / "AENIX INC" for the legal entities.
- No emoji in headings or body text (CLAUDE.md Rule 6).
- Blog authors: see "Content rules" in CLAUDE.md; never "Aenix Team". **[CI]**
