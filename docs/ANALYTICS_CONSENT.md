# Analytics and consent

What Google Analytics (GA4) receives from aenix.io in each consent state, how the
code holds it to that, and what has to be set in the GA admin console.

**Status: advanced mode is built but not active.** Production runs basic mode
until `googleConsentModeApproved` in `hugo.yaml` names who approved advanced
mode and when. See [Turning advanced mode on](#turning-advanced-mode-on).

**This is not a compliance statement.** "No cookies" does not by itself satisfy
the GDPR or the ePrivacy rules. In advanced mode the Google tag loads, and
Google receives an IP address and a page view, without the visitor having agreed
to it. Whether that is allowed is for the legal assessment to decide.

| | |
| --- | --- |
| Code | [`static/js/consent.js`](../static/js/consent.js), mode: [`layouts/partials/ga-mode.html`](../layouts/partials/ga-mode.html) |
| Privacy policy | [`content/privacy-policy.md`](../content/privacy-policy.md); the `ga-mode` shortcode shows the text of the mode in force |
| Payloads | [`docs/analytics-consent-audit.json`](analytics-consent-audit.json): every parameter of every request to Google |
| Google tag / GA4 stream | `GT-NMCJ23L` / `G-RLYRFMZ7F2` |

## What is sent in each state

Audited on 2026-12-16 (see [How the audit was done](#how-the-audit-was-done)).

| State | Cookies | Requests to Google |
| --- | --- | --- |
| **Advanced, no choice yet** | none | The tag loads. Nothing else while the page is open. One limited page view when the visitor leaves. |
| **Advanced, rejected** | none | One limited page view per page. No events. |
| **Advanced, analytics only** | `_ga`, `_ga_*` | Full page view and events. Google Signals and ad personalisation off, no ad click id in the page address. |
| **Advanced, marketing only** | `_gcl_aw` after an ad click | One limited page view per page, with advertising signals allowed (also to `stats.g.doubleclick.net`). No events. |
| **Advanced, all accepted** | `_ga`, `_ga_*`, `_gcl_*` | Full page view and events, Google Signals on. |
| **Advanced, turned off completely** | none | None. The tag does not load. |
| **Consent withdrawn** | deleted at once | None for the rest of that page. After that, as "rejected". A page where Clarity ran reloads, and the reloaded page counts as the next one. |
| **Basic, no choice or rejected** | none | None. The tag does not load. |
| **Basic, accepted** | as accepted above | As accepted above. |
| **book.aenix.io, no choice or rejected** | none | None. Always basic. |
| **book.aenix.io, accepted** | `_ga`, `_ga_*` | Page view and our own events (a booked call). None of the tag's automatic events. |
| **book.aenix.io/m/…, whatever the choice** | unchanged | None. The tag does not load. |

"Full" events are `cta_click`, `outbound_click`, `generate_lead` and the events
the tag sends by itself (scroll, outbound clicks, form start and submit, file
downloads, video, time on page).

**Why the limited page view waits.** It is sent when the visitor rejects or
leaves, not on load. A visitor who accepts on their first page therefore sends
one page view, the full one, and it keeps the campaign (`utm_*`). Sent on load,
the first page view would have had the campaign removed, and most new visitors
would have shown up in GA without their source.

## The limited page view, complete

One request, as sent when a visitor rejects on `/pricing/`:

```
POST https://region1.google-analytics.com/g/collect
Origin: https://aenix.io
Referer: https://aenix.io/
User-Agent, sec-ch-ua, sec-ch-ua-mobile, sec-ch-ua-platform, Accept-Language: set by the browser
Cookie: none in the audit
```

### Parameters we remove or limit

| Parameter | Value | What was done |
| --- | --- | --- |
| `dl` page address | `https://aenix.io/pricing/` | Query string and fragment removed |
| `dr` referrer | `https://www.linkedin.com/` | Reduced to the origin |
| `dp` page path | `/no-consent/contact/`, only on `/contact/…` | Stops two GA rules from creating conversions, see [GA settings](#ga-admin-console) |
| `ul` language | empty | Emptied |
| `sr` screen size | not sent | Removed |
| `uaa` `uab` `uafvl` `uam` `uamb` `uap` `uapv` `uaw` device and browser details | not sent | Removed by `redact_device_info` |
| `_rdi`, `_geo` | `1` | Ask Google to drop device details and city-level location |
| `ngs` | `1` | Google Signals off |
| `npa` | `1` | No ad personalisation |
| `ep.*`, `epn.*`, `up.*` custom parameters, `uid` user id, `em` hashed e-mail | not sent | Nothing is set before consent |

`redact_device_info` and `geo_granularity` are the two fields that the GA setting
"Granular location and device data collection" switches. Google does not document
them for use in code. If Google drops them, the device parameters come back, so
repeat the audit after larger changes to the tag.

### Parameters Google adds that cannot be disabled

Google publishes no reference for most of them. The meanings below come from the
names in the tag's own code and from the audited values.

| Parameter | Value in the audit | Meaning |
| --- | --- | --- |
| `cid` | `500756039.1797443096` | A random number and the time. New on every page load, kept in memory only |
| `sid`, `sct`, `seg` | `1797443096`, `1`, `0` | Session: start time, number, engaged or not. New on every page load |
| `_p` | `1797443093381` | Id of this page load (a time in milliseconds) |
| `tfd` | `2771` | Milliseconds from opening the page to this request. As the page view waits, this is roughly the time spent on the page |
| `dt` | `Enterprise Support – Ænix` | Page title. Can be replaced, not removed. Our titles hold no personal data |
| `lps` | `1`, only when present | The page address contained an ad click id. The id itself is not sent |
| `gcs`, `gcd` | `G100`, `13q3q3q2q7l1` | The consent state |
| `dma`, `dma_cps`, `pscdl` | `1`, `-`, `denied` | The EU Digital Markets Act applies; nothing is shared with Google's core services; Chrome's third-party cookie label, `denied` without marketing consent |
| `_fv`, `_nsi`, `_ss`, `_ee` | `1` | First visit and session start flags. Set on every page, because there is no cookie |
| `ir` | `1`, only when present | Whether the referrer is ignored as a traffic source |
| `v`, `tid`, `gtm`, `tag_exp` | `2`, `G-RLYRFMZ7F2`, … | Protocol version, stream, tag version, Google's own experiments |
| `en`, `_s`, `frm`, `_eu`, `_tu`, `gaf`, `rcb` | `page_view`, `1`, `0`, … | Event name, request counter, "not in an iframe", internal flags |

### What Google receives besides the parameters

- **The IP address and the browser's headers**, with this request and with the
  download of the tag from `www.googletagmanager.com`. This happens in every
  state in which the tag loads, also before the visitor has chosen. GA4 states
  that it does not store IP addresses.
- **A check of the tag itself**, `www.googletagmanager.com/td`, on roughly one
  page in a hundred. It holds the tag's ids, a random number and the real host
  and path of the page, without the query string. It ignores both
  `page_location` and the off switch. That is why the tag does not load at all
  where the path itself is private.

## How the code does it

| Requirement | How |
| --- | --- |
| Page views only before consent | Google's [off switch](https://developers.google.com/tag-platform/security/guides/privacy) `ga-disable-<stream>` is on and opens for one page view only |
| Clean addresses | `page_location`, `page_referrer` are set by us. After consent the query keeps `utm_*`, and ad click ids (`gclid` and others) only with marketing consent |
| Events only after consent | `window.gtag` belongs to `consent.js` and drops every event until analytics is accepted. They are not kept for later |
| Google Signals, ad personalisation | Follow the marketing choice, also when only analytics was accepted |
| Complete opt-out | "Turn off Google Analytics completely" in the cookie settings. Stored in `aenix-ga-opt-out`, no expiry. "Accept all" lifts it |
| Withdrawal | Off switch on, Ahrefs stopped, `_ga*`, `_gid`, `_gat*`, `_clck`, `_clsk` deleted; `_gcl_*`, `_gac_*` with marketing; `aenix_utm_*` when both are off. A page where Clarity ran reloads without it |
| No ticked boxes | Nothing is ticked at first; later the panel shows the saved choice |
| Booking pages | Always basic. The tag's automatic events are blocked, Ahrefs and Clarity do not load. `/m/<token>` loads no tracker and shows no banner |
| Private links | A click on a Google Meet or change/cancel link is not reported, on any page |
| Pages not found | Not counted before consent: the address can contain anything |
| Addresses with an e-mail address or a UUID in the path | No tracker loads |

Ahrefs Analytics is outside this audit. It loads only after analytics is
accepted and then receives the full page address, including its parameters.

Microsoft Clarity (visit recordings) is outside this audit too, and the mode
does not change it: it loads only after analytics is accepted, on aenix.io only,
never on book.aenix.io or a private page. It gets its consent through
`consentv2`; `ad_Storage` follows the marketing choice, because Clarity also
reads Google Consent Mode and would take it from there anyway. Withdrawal sends
`denied` for both, stops it, deletes `_clck` and `_clsk` and reloads the page. A
click on a private link ends the recording of that page. Clarity sends the page
address with its parameters; hiding them is a setting in the Clarity project
(Masking → URL parameter masking).

## GA admin console

State on 2026-12-16, read from the tag and the console. **Nothing was changed.**

### Must be changed there

| Setting | Now | Change to | Why the code is not enough |
| --- | --- | --- | --- |
| Admin → Data display → Events: the created events `ads_conversion_Contact_Us_1` and `ads_conversion_Book_appointment_1` | Created from any page view of `/contact…` and marked as key events | Delete both rules, mark `generate_lead` as a key event. Tell whoever runs Google Ads first | The tag creates them in the browser. Before consent the code stops them with the `dp` workaround; after consent every visit to `/contact/` still counts as two conversions |
| Data streams → aenix.io → Configure tag settings: automatic detection of user-provided data | On in the tag for e-mail, phone and address; not turned on in the property | Off in the tag | With it on, the tag may look for personal data on our pages and forms. The audit found none sent, but only this setting rules it out |

Do not add new "create event" rules based on `page_view`: they run in the
browser and could create events before consent again.

### Recommended

| Setting | Now | Change to | Why |
| --- | --- | --- | --- |
| Data streams → Enhanced measurement → Form interactions | On | Off | After consent it sends the form's full address, including the page's parameters. We count sent forms ourselves |
| Data streams → Enhanced measurement, the rest | All on: page changes, scrolls, outbound clicks, site search, video, downloads | Keep what is used | Sent only after consent |
| Data streams → Redact data | E-mail on, URL parameters not set | Add `email`, `name`, `phone`, `token` | Second line of defence, after consent |
| Data collection → Google Signals | On in 307 of 307 regions | Off, unless the reports are used | The code keeps it off without marketing consent |
| Data collection → Granular location and device data | On in all regions | Decide per region | The code asks for this before consent only. Switching it off covers everyone, but Google warns that modelled conversions drop |
| Data retention | Events 2 months, users 14 months, restarted by each visit | Keep, or shorten | The privacy policy states these periods; change both together |
| Cross-domain measurement | `aenix.io`, `k.aenix.io`, `opc.aenix.io` | Remove what is not used | After consent the visitor id is added to links between these sites |

### Not checked, needs someone with access

- Admin → Data display → Reporting identity: only "Blended" shows modelled data.
- Account → Data sharing settings, and whether the data processing terms are accepted.

## Turning advanced mode on

1. The legal assessment approves it, including the legal basis named in the
   privacy policy for the limited page view.
2. Make the two "must be changed" settings above.
3. In `hugo.yaml` set `googleConsentModeApproved` to the name and date, and
   `effective_date` in `content/privacy-policy.md` to the day of the release.
   The banner and the privacy policy switch to the advanced text by themselves.
4. Repeat the audit on the live site.

To go back, empty `googleConsentModeApproved`.

GA adds modelled data to its reports only above
[its thresholds](https://support.google.com/analytics/answer/11161109): at least
1,000 events a day without consent for 7 days, and at least 1,000 daily users
with consent on 7 of the last 28 days. Below that, the limited page views do not
show up in the standard reports.

## German

The German edition was withdrawn on 2026-12-03 and `/de/datenschutz/` redirects
to the English policy, so no German policy is published. The German texts of the
banner in `consent.js` match the English ones. If a German policy returns, this
is the section that corresponds to "Cookies and similar technologies" in
advanced mode:

> **Wenn Sie die Analyse ablehnen oder die Seite ohne Auswahl verlassen**, zählt
> Google Analytics den Seitenaufruf trotzdem, ohne Cookies. Das Google-Tag wird
> beim Öffnen einer Seite von Servern von Google geladen. Wenn Sie ablehnen oder
> die Seite verlassen, sendet es eine einzige Nachricht an Google: die
> Seitenadresse ohne Parameter, den Seitentitel, die Website, von der Sie
> gekommen sind (nicht die genaue Seite), den Zeitpunkt und wie lange die Seite
> geöffnet war, Ihre Einwilligungsauswahl und eine Zufallszahl, die auf jeder
> Seite neu ist. Klicks, Scrollen und Angaben zu Formularen werden nicht
> gesendet. Wie jede Anfrage im Internet erreicht die Nachricht Google von Ihrer
> IP-Adresse aus, zusammen mit Browser, Betriebssystem und Sprache, die Ihr
> Browser bei jeder Anfrage nennt. Auf einem kleinen Teil der Seiten sendet das
> Tag außerdem eine technische Prüfung des Tags selbst an Google, die die
> Seitenadresse enthält. Ahrefs Analytics und Microsoft Clarity werden erst
> geladen, wenn Sie zustimmen.
>
> **Um auch das abzuschalten**, öffnen Sie die Cookie-Einstellungen, wählen Sie
> **Google Analytics vollständig abschalten** und speichern Sie. Ab der nächsten
> Seite lädt dieser Browser Google Analytics auf aenix.io nicht mehr.
>
> Wenn Sie eine Kategorie widerrufen, endet die Erfassung sofort und ihre Cookies
> werden gelöscht.

## How the audit was done

Headless Chrome 159 opened local builds of both modes under the real host names,
with the live Content-Security-Policy and Google's live tag (2026-12-16). Every
request was recorded before it left the browser. Requests that carry data to
Google were answered locally, so nothing reached the GA reports.

Each state started from an empty browser, on
`/contact/?utm_source=…&email=…&gclid=…#form` with a full referrer address. The
test then typed an e-mail address into a form, submitted it, clicked buttons and
outbound links, scrolled to the end, raised a `generate_lead` event and left the
page. The recorded requests were searched for the typed and passed e-mail
address, its SHA-256 hash, the referrer path, the Meet link and the booking
token: none was found in any request to Google.

Not covered: Safari and Firefox, real mobile devices, and what Google does with
the data after it arrives.
