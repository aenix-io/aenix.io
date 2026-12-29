---
layout: "v2-legal"   # 2026 design: Figma "Privacy policy · /privacy-policy/" (447:7049); the legal text below is unchanged
title: "Privacy Policy"
description: "How AENIX INC and its subsidiary AENIX s.r.o. collect and use personal data on aenix.io: analytics, forms, cookies, processors, retention, transfers and your rights under the GDPR."
# Shown under the introduction as "Effective date: 23 December 2026". Update it
# whenever the policy changes (see "Changes to this policy"), and on the day
# Google Consent Mode "advanced" goes live: the ga-mode shortcodes below switch
# the text between the two modes (hugo.yaml, docs/ANALYTICS_CONSENT.md).
effective_date: "2026-12-23"
page_type: "flag-page"
url: "/privacy-policy/"
---

This policy explains what personal data we collect on [aenix.io](https://aenix.io), why, who processes it for us, how long we keep it, and what rights you have.

## Who is responsible {#controller}

Ænix is **AENIX INC** and its subsidiary in the Czech Republic, **AENIX s.r.o.**

**AENIX INC**  
131 Continental Drive, Suite 301  
Newark, Delaware 19713, USA  
Email: [privacy@aenix.io](mailto:privacy@aenix.io)

For contracts with US customers, AENIX INC is the contracting party and controls the data it needs for that contract.

**AENIX s.r.o.**, a subsidiary of AENIX INC  
U Trojice 2661/1e, České Budějovice 3  
370 04 České Budějovice, Czech Republic  
IČO 21493871, DIČ CZ21493871  
Email: [privacy@aenix.io](mailto:privacy@aenix.io)

AENIX s.r.o. is the controller for personal data processed through this website. Questions about either company go to the same address: [privacy@aenix.io](mailto:privacy@aenix.io).

We have not appointed a data protection officer.

## What we collect and why {#purposes}

| What | Purpose | Legal basis (GDPR) |
| --- | --- | --- |
| What you enter in our forms — name, work email, company, role, phone (optional), message, and the page and campaign you came from | Reply to your enquiry, arrange a call, send a requested document, register you for a workshop or webinar | Steps at your request before a contract (Art. 6(1)(b)); our legitimate interest in answering business enquiries (Art. 6(1)(f)) |
| Analytics data — pages visited, the website you came from, approximate location, device and browser type, clicks, scrolling and the fact that a form was sent (not what you entered), cookie identifiers | Measure traffic and improve the site | Your consent (Art. 6(1)(a)) |
| Recordings of visits — the pages as you saw them, clicks, scrolling, mouse movement and screen size, never what you type into a form | See where our pages are unclear or broken, and fix them | Your consent (Art. 6(1)(a)) |
| Advertising data — the identifier of the ad you clicked (gclid), Google's advertising cookies, the Microsoft Advertising identifiers that Clarity exchanges and, if you have allowed this in your Google account, Google Signals | Measure our ads and show you relevant ones | Your consent to marketing (Art. 6(1)(a)) |{{% ga-mode "advanced" %}}
| One page view per page without cookies — the page address without its parameters, the page title, the website you came from, the time and how long the page had been open, your consent choice and a random number that is new on every page | Estimate traffic when you have not accepted analytics | Our legitimate interest in measuring traffic to our website (Art. 6(1)(f)); you can turn it off in the cookie settings |{{% /ga-mode %}}
| Campaign parameters in the link you followed (utm_* and gclid) | Know which campaign or event brought an enquiry | Storing them for later: your consent (Art. 6(1)(a)). Attaching them to a form you send from the page you arrived on: our legitimate interest in measuring our own marketing (Art. 6(1)(f)) |
| Your cookie choice | Remember which categories you accepted or rejected | Necessary to honour your choice (Art. 6(1)(c) and (f)) |
| Server logs kept by our hosting provider — IP address, time, requested URL | Deliver the site and keep it secure | Our legitimate interest in running a secure website (Art. 6(1)(f)) |
| Business contact data from other sources (for example Apollo.io, LinkedIn or event attendee lists) — name, company, role, work email | Contact companies that may need our platforms, in a business-to-business context | Our legitimate interest in B2B marketing (Art. 6(1)(f)); you can object at any time |
| Certification programme data | Run the Cozystack certification exam | See [Certification programme](#certification) below |

We do not sell personal data, and we do not use it for automated decisions that have legal or similarly significant effects on you.

## Cookies and similar technologies {#cookies}

When you first visit, a banner asks which optional categories you accept: analytics, marketing, both or neither. Nothing is ticked in advance, and cookies of a category are set only after you accept it. The script that records visits loads only after you accept analytics. You can change your choice at any time:

<button type="button" data-aenix-consent-open class="btn btn--secondary">Open cookie settings</button>

The same control is available as **Cookie settings** in the footer of every page.

When you withdraw a category, its tracking stops at once and its cookies are deleted.

{{% ga-mode "basic" %}}**If you have not accepted analytics**, none of Google Analytics, Ahrefs Analytics and Microsoft Clarity loads.{{% /ga-mode %}}{{% ga-mode "advanced" %}}**If you reject analytics or leave without choosing**, Google Analytics still counts the page view, without cookies. The Google tag loads from Google's servers when you open a page. When you reject, or when you leave the page, it sends Google one message: the page address without its parameters, the page title, the website you came from (not the exact page), the time and how long the page had been open, your consent choice and a random number that is new on every page. It sends no clicks, no scrolling and nothing about forms. Like any request on the internet, the message reaches Google from your IP address, together with the browser, operating system and language that your browser names in every request. On a small share of pages the tag also sends Google a technical check of the tag itself, which contains the page address. Ahrefs Analytics and Microsoft Clarity do not load until you accept.

**To turn this off too**, open the cookie settings, tick **Turn off Google Analytics completely** and save. From the next page on, this browser does not load Google Analytics on aenix.io at all.{{% /ga-mode %}}

**On book.aenix.io**, where you book a call, the choice is asked separately. Google Analytics loads there only after you accept analytics, and Ahrefs Analytics never does. The page where you change or cancel a call has no analytics at all.

| Name | Type | Purpose | Lifetime |
| --- | --- | --- | --- |
| `aenix-consent-v1` | Browser storage (first party) | Remembers your cookie choice | 13 months, then we ask again |{{% ga-mode "advanced" %}}
| `aenix-ga-opt-out` | Browser storage (first party) | Remembers that you turned Google Analytics off completely | Until you accept analytics or clear it |{{% /ga-mode %}}
| `aenix_utm_first`, `aenix_utm_last` | Cookie (first party) | Store the campaign parameters of the link you arrived from, so a later form submission can be attributed — only after you accept analytics or marketing | 90 days |
| Google Analytics (`_ga`, `_ga_*`) | Cookie (first party, set by Google's script) | Traffic measurement — only after you accept analytics | Up to 2 years |
| Google Ads (`_gcl_au`, `_gcl_aw`) | Cookie (first party, set by Google's script) | Measure clicks on our ads — only after you accept marketing | 90 days |
| Ahrefs Analytics | Script (no advertising cookies) | Traffic measurement — only after you accept analytics | — |
| Microsoft Clarity (`_clck`, `_clsk`) | Cookie (first party, set by Microsoft's script) | Connect the pages of one visit, and repeat visits, in a recording — only after you accept analytics; deleted when you withdraw it | `_clck` 1 year, `_clsk` 1 day |

## Who processes data for us {#processors}

We use the following service providers. Each processes data on our behalf under a data processing agreement or the provider's standard terms for business customers.

| Provider | What it does on this site | Data involved | Where |
| --- | --- | --- | --- |
| Google Ireland Ltd. / Google LLC — **Google Analytics 4** | Traffic measurement after you accept analytics{{% ga-mode "advanced" %}}, and one page view per page without cookies before that{{% /ga-mode %}}; measuring our ads after you accept marketing | Analytics data, cookie identifiers (after consent), advertising data (after consent to marketing); IP addresses are not stored | EU and USA |
| **Ahrefs** Pte. Ltd. — Ahrefs Analytics | Traffic measurement, only after consent | Pages visited, referrer, device and browser type | Singapore and other countries |
| Microsoft Ireland Operations Ltd. / Microsoft Corporation — **Microsoft Clarity** | Recordings of visits and heatmaps, only after you accept analytics. Only if you also accept marketing, Clarity shares the data with Microsoft Advertising, and Microsoft sets its own cookies on clarity.ms (`MUID`, `CLID` and others) | Pages visited, clicks, scrolling, mouse movement, device and browser type, approximate location, cookie identifiers. Microsoft also uses the data as its own controller, see the [Microsoft Privacy Statement](https://www.microsoft.com/privacy/privacystatement) | EU and USA |
| **Pipedrive** OÜ — web forms and CRM | Hosts our contact, demo, partner, course, workshop and download forms, and stores the enquiries | Form contents, campaign parameters | EU, with sub-processors in other countries |
| Google — **reCAPTCHA** | Protects the Pipedrive forms against spam; loads together with a form when you scroll near it | IP address, browser and interaction data | USA |
| GitHub, Inc. — **GitHub Pages** | Hosts the website | Server logs (IP address, time, requested URL) | USA |
| Google — **YouTube** embeds | Shows talk recordings on some pages; YouTube loads when the page with the video is opened | IP address, device and browser data; YouTube's own cookies when you play a video | USA |
| zcal | Calendar booking, if you choose to book a call or a tour meeting through a zcal link | Name, email, chosen time, message | USA |

## International transfers {#transfers}

Some of the providers above are based in, or use sub-processors in, countries outside the European Economic Area, mainly the USA. Where a provider is certified under the EU–US Data Privacy Framework, transfers to it rely on the European Commission's adequacy decision; otherwise they rely on the European Commission's Standard Contractual Clauses. You can ask us for a copy of the relevant safeguards at [privacy@aenix.io](mailto:privacy@aenix.io).

## How long we keep data {#retention}

- **Form submissions and email correspondence** that do not lead to a contract: up to 24 months after our last contact with you, then deleted. If you ask us to delete them earlier, we do.
- **Data relating to a contract**: for the duration of the contract and afterwards for as long as Czech accounting and tax law requires (generally up to 10 years for accounting records).
- **Analytics data**: Google Analytics keeps individual events for 2 months, and data linked to your cookie identifier until 14 months after your last visit.
- **Recordings of visits**: Microsoft Clarity keeps recordings for 30 days, and heatmaps, a random sample of recordings and those we mark for up to 9 months.
- **Campaign and advertising cookies**: 90 days. **Your cookie choice**: 13 months.
- **Business contact data from other sources**: until you object, or when it is no longer relevant to our B2B marketing.

## Your rights {#your-rights}

Under the GDPR (Articles 15–22) you have the right to:

- **access** the personal data we hold about you and get a copy (Art. 15);
- **rectification** of inaccurate data (Art. 16);
- **erasure** (Art. 17);
- **restriction** of processing (Art. 18);
- **data portability** for data you gave us, where processing is based on consent or a contract (Art. 20);
- **object** to processing based on our legitimate interests, including direct marketing — for direct marketing we always stop (Art. 21){{% ga-mode "advanced" %}}, and you can stop the page view count without cookies yourself in the cookie settings{{% /ga-mode %}};
- not be subject to a decision based solely on automated processing that significantly affects you (Art. 22) — we make no such decisions.

Where processing is based on consent, you can withdraw it at any time with the cookie settings above, without affecting what happened before.

To exercise any right, write to [privacy@aenix.io](mailto:privacy@aenix.io). We answer within one month, as the GDPR requires. You also have the right to complain to a supervisory authority — in the Czech Republic, the Úřad pro ochranu osobních údajů ([uoou.gov.cz](https://uoou.gov.cz/)), or the authority in the EU country where you live or work.

**Visitors in US states with privacy laws, including California:** we do not sell or share personal information for cross-context behavioural advertising. You can ask us what we hold, ask us to correct or delete it, and opt out of analytics with the cookie settings above, by writing to [privacy@aenix.io](mailto:privacy@aenix.io).

## Changes to this policy {#changes}

When we change this policy, we update the effective date at the top of the page.

## Certification programme {#certification}

This section covers the Cozystack certification programme at
[aenix.io/certification](/certification/): the CCF exam, certificates and the
workshop labs badge.

**Who processes the data.** AENIX s.r.o., U Trojice 2661/1e, České Budějovice 3,
370 04 České Budějovice, Czech Republic, IČO 21493871. Write to
[privacy@aenix.io](mailto:privacy@aenix.io) with any question about this section.

**What we collect.** Your name in Latin script, e-mail address and company, given when
we issue your exam access. Your exam attempts: which questions you were shown, what you
answered, when, and the result. The serial number of any certificate issued to you. If
you upload a labs bundle, the file itself — check identifiers and their outcomes, with a
cluster identifier and platform version.

**Why we may do this.** To run the exam and issue the certificate you asked for, and to
keep the exam meaningful — which is why attempts are logged and why we can revoke a
certificate. We do not rely on consent here: consent can be withdrawn, and a signature
that has already been published cannot be recalled.

**How long we keep it.** The issuance record — serial number, name, dates, status — for
the certificate's validity plus twelve months, because without it we cannot revoke a
certificate or confirm one. Attempts and answers for twelve months, to set the pass mark
from real data. Labs bundles until the badge is decided, plus six months.

**What is public, and by whose hand.** A certificate is a link containing your name and
a signature over it. Nothing is published by us: you publish it, when and where you
choose. Once you have, it cannot be recalled from the internet — not by you and not by
us. What we can do is add its serial number to the revocation list, after which the
verification page reports it as revoked.

**The verification page carries no analytics.** Your name sits in that page's address,
and it must not travel onward. That page loads no third-party scripts at all, and our
build fails if it ever does.

**Your rights.** Ask us for a copy of what we hold, ask for corrections, ask for
deletion. Deletion means we remove your account, attempts and bundles, and add your
certificate to the revocation list — the published link itself is beyond anyone's reach,
including ours. You may also complain to the Czech data protection authority
(Úřad pro ochranu osobních údajů).
