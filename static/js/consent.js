/* consent.js — cookie consent banner + tracker gating for aenix.io.
 *
 * Behaviour:
 *  - Banner appears at bottom on first visit (no choice in localStorage).
 *  - Three categories: necessary (always on), analytics, marketing.
 *  - Choice is persisted with 13-month expiry (GDPR standard).
 *  - Nothing optional is ticked in advance.
 *  - Trackers (Ahrefs, Clarity, Hotjar, GTM) load ONLY after the
 *    corresponding category is accepted. So does GA in the "basic" mode below.
 *  - Google Consent Mode v2: consent is "denied" by default; the visitor's
 *    choice is sent as `gtag('consent', 'update', ...)`. Two modes, set in
 *    hugo.yaml (params.googleConsentMode, see layouts/partials/ga-mode.html):
 *      basic      GA loads only after analytics is accepted
 *      advanced   a visitor who rejects, or leaves without choosing, is
 *                 counted with one page view per page: no cookies, no query
 *                 string, no events. Nothing is sent before that moment.
 *  - "Turn off Google Analytics completely" is a separate opt-out on top of
 *    "reject": GA is not even loaded.
 *  - Withdrawing consent stops GA and Ahrefs at once and deletes their cookies;
 *    a page that ran Clarity reloads without it.
 *  What each state sends, parameter by parameter: docs/ANALYTICS_CONSENT.md.
 *  - Re-prompt available via window.AenixConsent.openSettings() — wire
 *    a footer link to it (e.g. "Cookie settings").
 *
 * Browser support: ES2017+ (no IE11). All evergreen browsers.
 */
(function () {
  'use strict';

  // -------------------------------------------------------------------
  // Config — read from data attributes on the consent root <div>
  // -------------------------------------------------------------------
  var root = document.getElementById('aenix-consent-root');
  if (!root) return;
  // Inside an iframe (the booking widget embedded from book.aenix.io): the
  // page around it asks for consent; no second banner, no trackers here.
  try { if (window.self !== window.top) return; } catch (e) { return; }

  var LANG = root.getAttribute('data-lang') || 'en';
  var STORAGE_KEY = 'aenix-consent-v1';
  var OPT_OUT_KEY = 'aenix-ga-opt-out';
  var EXPIRY_DAYS = 395; // ~13 months, GDPR-recommended max
  var GTM_ID = root.getAttribute('data-gtm-container') || '';
  var GA_ID = root.getAttribute('data-ga-id') || '';
  // Google's off switch (gaPause) takes the id of the GA4 data stream, not of
  // the tag. The default serves static/links/*, which set only data-ga-id.
  var GA_OFF = 'ga-disable-' + (root.getAttribute('data-ga-stream') || 'G-RLYRFMZ7F2');
  var AHREFS_KEY = root.getAttribute('data-ahrefs-key') || '';
  // The booking pages (aenix-io/book renders them from our template) stay in
  // basic mode, and the trackers get less there even after consent.
  var BOOKING = location.hostname === 'book.aenix.io';
  var ADVANCED = root.getAttribute('data-consent-mode') === 'advanced'
    && /^(www\.)?aenix\.io$/.test(location.hostname);
  var HOTJAR_ID = root.getAttribute('data-hotjar-id') || '';
  var CLARITY_ID = root.getAttribute('data-clarity-id') || '';

  // Where the path itself is private no tracker loads, whatever the choice:
  // book.aenix.io/m/<token> changes or cancels one guest's call, and an e-mail
  // address or a UUID points at a person. Reporting a cleaned address is not
  // enough: about one time in a hundred the Google tag also sends a diagnostic
  // request with the real path.
  var PRIVATE_PAGE = (BOOKING && /^\/m(\/|$)/.test(location.pathname))
    || /@|%40|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i.test(location.pathname);
  if (PRIVATE_PAGE) GA_ID = GTM_ID = AHREFS_KEY = HOTJAR_ID = CLARITY_ID = '';

  // -------------------------------------------------------------------
  // i18n
  // -------------------------------------------------------------------
  var T = {
    en: {
      heading: 'We respect your privacy',
      body: 'We use cookies and similar technologies to keep the site running, measure usage, and improve content. If you agree, we also record how visits go: clicks, scrolling and mouse movement. You can accept all, reject non-essential, or pick categories.',
      withoutConsent: 'If you reject or do not choose, Google Analytics still counts the page view, without cookies. You can turn that off too, under Customize.',
      acceptAll: 'Accept all',
      rejectAll: 'Reject non-essential',
      customize: 'Customize',
      save: 'Save preferences',
      catNecessaryName: 'Strictly necessary',
      catNecessaryDesc: 'Required for the site to function (cookie-consent state, language) and for the contact forms, which load from Pipedrive with Google reCAPTCHA spam protection when you scroll to a form. Always active.',
      catAnalyticsName: 'Analytics',
      catAnalyticsDesc: 'Helps us understand how visitors use the site (Google Analytics, Ahrefs Analytics, Microsoft Clarity). Google Analytics sets cookies and records visits, clicks, scrolling and sent forms; Clarity also records mouse movement. Neither records what you type.',
      catMarketingName: 'Marketing',
      catMarketingDesc: 'Lets Google and Microsoft use your visit to measure our ads and show you relevant ones (Google Ads, Google Signals, Microsoft Advertising through Clarity).',
      optOutName: 'Turn off Google Analytics completely',
      optOutDesc: 'Also stops the page view count without cookies. This browser then sends nothing to Google Analytics.',
      learnMore: 'Privacy policy',
      privacyUrl: '/privacy-policy/',
      footerSettings: 'Cookie settings'
    },
    de: {
      heading: 'Wir respektieren Ihre Privatsphäre',
      body: 'Wir verwenden Cookies und ähnliche Technologien, um die Seite zu betreiben, die Nutzung zu messen und Inhalte zu verbessern. Wenn Sie zustimmen, zeichnen wir auch auf, wie Besuche ablaufen: Klicks, Scrollen und Mausbewegungen. Sie können alle akzeptieren, nicht-wesentliche ablehnen oder Kategorien wählen.',
      withoutConsent: 'Wenn Sie ablehnen oder nicht auswählen, zählt Google Analytics den Seitenaufruf trotzdem, ohne Cookies. Auch das können Sie unter „Anpassen“ abschalten.',
      acceptAll: 'Alle akzeptieren',
      rejectAll: 'Nicht-wesentliche ablehnen',
      customize: 'Anpassen',
      save: 'Auswahl speichern',
      catNecessaryName: 'Unbedingt erforderlich',
      catNecessaryDesc: 'Erforderlich für den Betrieb der Website (Cookie-Consent-Status, Sprache) und für die Kontaktformulare, die beim Scrollen zum Formular von Pipedrive mit Google-reCAPTCHA-Spamschutz geladen werden. Immer aktiv.',
      catAnalyticsName: 'Analyse',
      catAnalyticsDesc: 'Hilft uns zu verstehen, wie Besucher die Seite nutzen (Google Analytics, Ahrefs Analytics, Microsoft Clarity). Google Analytics setzt Cookies und erfasst Besuche, Klicks, Scrollen und abgesendete Formulare; Clarity zeichnet zusätzlich Mausbewegungen auf. Ihre Eingaben erfasst keiner der Dienste.',
      catMarketingName: 'Marketing',
      catMarketingDesc: 'Erlaubt Google und Microsoft, Ihren Besuch zu nutzen, um unsere Werbung zu messen und Ihnen passende Anzeigen zu zeigen (Google Ads, Google-Signale, Microsoft Advertising über Clarity).',
      optOutName: 'Google Analytics vollständig abschalten',
      optOutDesc: 'Beendet auch die Zählung der Seitenaufrufe ohne Cookies. Dieser Browser sendet dann nichts mehr an Google Analytics.',
      learnMore: 'Datenschutzerklärung',
      privacyUrl: '/de/datenschutz/',
      footerSettings: 'Cookie-Einstellungen'
    }
  };
  var t = T[LANG] || T.en;

  // -------------------------------------------------------------------
  // Storage
  // -------------------------------------------------------------------
  function readChoice() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (c && c.expiry && Date.now() <= c.expiry) return c;
      // Consent has run out: ask again, and keep nothing it allowed.
      localStorage.removeItem(STORAGE_KEY);
      clearCookies(COOKIES.analytics);
      clearCookies(COOKIES.marketing);
      return null;
    } catch (e) {
      return null;
    }
  }
  function writeChoice(analytics, marketing) {
    var c = {
      necessary: true,
      analytics: !!analytics,
      marketing: !!marketing,
      // The banner names visit recordings since this version; an older "yes"
      // did not cover them.
      version: 2,
      timestamp: Date.now(),
      expiry: Date.now() + EXPIRY_DAYS * 24 * 60 * 60 * 1000
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (e) {}
    return c;
  }

  function readOptOut() {
    try { return localStorage.getItem(OPT_OUT_KEY) === '1'; } catch (e) { return false; }
  }
  function writeOptOut(on) {
    try {
      if (on) localStorage.setItem(OPT_OUT_KEY, '1');
      else localStorage.removeItem(OPT_OUT_KEY);
    } catch (e) {}
    return on;
  }

  var COOKIES = {
    analytics: /^_(ga$|ga_|gid$|gat|clck$|clsk$)/,
    marketing: /^_(gcl_|gac_|hj)/
  };
  function clearCookies(names) {
    var host = location.hostname.split('.');
    document.cookie.split(';').forEach(function (pair) {
      var name = pair.split('=')[0].trim();
      if (!names.test(name)) return;
      var gone = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      document.cookie = gone;
      // GA sets its cookies for .aenix.io, so every parent domain is tried.
      for (var i = 0; i < host.length - 1; i++) {
        document.cookie = gone + '; domain=.' + host.slice(i).join('.');
      }
    });
  }

  // -------------------------------------------------------------------
  // What the visitor allows right now
  // -------------------------------------------------------------------
  var may = { analytics: false, marketing: false };
  var optedOut = readOptOut();

  // -------------------------------------------------------------------
  // What GA is told about the page
  // -------------------------------------------------------------------
  // All that may stay of a query string: the campaign after analytics is
  // accepted, the ad click id only after marketing is.
  var CAMPAIGN = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];
  var AD_CLICK = ['gclid', 'gbraid', 'wbraid', 'dclid'];
  // Links that belong to one guest: the Google Meet room, the change/cancel page.
  var PRIVATE_LINK = /^https:\/\/(meet\.google\.com|book\.aenix\.io\/m)\//;

  function pageUrl() {
    // A form page briefly carries the stored utm_* in its URL for the Pipedrive
    // loader (layouts/partials/utm-capture.html); report the clean URL so that
    // GA4 does not open a new campaign session on every form view.
    var u = new URL((window.aenixUTM && window.aenixUTM.pendingCleanUrl) || location.href);
    var kept = new URLSearchParams();
    var names = may.analytics ? CAMPAIGN.concat(may.marketing ? AD_CLICK : []) : [];
    names.forEach(function (k) { if (u.searchParams.get(k)) kept.set(k, u.searchParams.get(k)); });
    return u.origin + u.pathname + (kept.toString() ? '?' + kept : '');
  }

  function referrerOrigin() {
    try {
      var u = new URL(document.referrer);
      return u.protocol + '//' + u.host + '/';
    } catch (e) { return ''; }
  }

  // Sent with every hit. Google Signals and ad personalisation follow the
  // marketing choice, also for a visitor who accepted analytics only.
  function gaFields() {
    var full = may.analytics;
    return {
      page_location: pageUrl(),
      page_referrer: referrerOrigin(),
      allow_google_signals: may.marketing,
      allow_ad_personalization_signals: may.marketing,
      language: full ? (navigator.language || '').toLowerCase() : '',
      screen_resolution: full ? screen.width + 'x' + screen.height : '',
      // What the GA switch "Granular location and device data collection" sets:
      // no device model, browser build or OS version, location by country only.
      redact_device_info: !full,
      geo_granularity: full ? undefined : true
    };
  }

  // -------------------------------------------------------------------
  // Google tag
  // -------------------------------------------------------------------
  window.dataLayer = window.dataLayer || [];
  function push() { window.dataLayer.push(arguments); }

  // Google's documented off switch: while it is on, the tag sends nothing and
  // sets no cookies. It is checked for every hit.
  function gaPause(on) { window[GA_OFF] = on; }

  // The tag also sends events of its own: scroll, link clicks, forms, time on
  // page. They are allowed only with consent, and never on the booking pages,
  // where they would carry a guest's private links.
  function automaticEvents() { return may.analytics && !BOOKING; }

  // Sends one event and nothing else: the switch is off just for this hit.
  var inFlight = 0;
  function sendOnly(name, params) {
    var done = false;
    inFlight += 1;
    gaPause(false);
    params.event_callback = function () {
      if (done) return;
      done = true;
      inFlight -= 1;
      if (!inFlight && !automaticEvents()) gaPause(true);
    };
    push('event', name, params);
  }

  // The site's own events (aenix-events.js, v2/js/*) all come through here.
  // Without analytics consent they are dropped, not kept for later.
  window.gtag = function (command, name, params) {
    if (command !== 'event') { push.apply(null, arguments); return; }
    if (!may.analytics) return;
    params = Object.assign({}, params);
    if (PRIVATE_LINK.test(params.link_url || '')) return;
    if (BOOKING) sendOnly(name, params);
    else push('event', name, params);
  };

  // -------------------------------------------------------------------
  // Tracker activation
  // -------------------------------------------------------------------
  var activated = { ga: false, clarity: false, gtm: false, hotjar: false };

  function loadScript(src, attrs) {
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    if (attrs) Object.keys(attrs).forEach(function (k) { s.setAttribute(k, attrs[k]); });
    document.head.appendChild(s);
    return s;
  }

  function loadGtag() {
    if (activated.ga || !GA_ID || optedOut) return;
    // The address of a page that does not exist can hold anything.
    if (!may.analytics && document.querySelector('[data-reroute]')) return;
    activated.ga = true;
    gaPause(true);
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID));
    push('js', new Date());
    push('set', gaFields());
    push('config', GA_ID, { send_page_view: false });
  }

  // One per page, as soon as it is clear which kind: the full one after
  // "accept", the limited one after "reject" or when the visitor leaves.
  // Waiting keeps the campaign of visitors who accept on their first page, and
  // Google gets no page view from them that they had not agreed to.
  var pageViewSent = false;
  function sendPageView() {
    if (pageViewSent || !activated.ga || optedOut) return;
    pageViewSent = true;
    if (automaticEvents()) { push('event', 'page_view'); return; }
    var params = {};
    // Two "create event" rules in GA turn a page view whose page_path starts
    // with /contact into conversions, right in the browser. Not without
    // consent. Can go once the rules are deleted in GA.
    if (!may.analytics && /^\/contact/.test(location.pathname)) params.page_path = '/no-consent' + location.pathname;
    sendOnly('page_view', params);
  }

  function updateGtagConsent() {
    push('consent', 'update', {
      analytics_storage: may.analytics ? 'granted' : 'denied',
      ad_storage: may.marketing ? 'granted' : 'denied',
      ad_user_data: may.marketing ? 'granted' : 'denied',
      ad_personalization: may.marketing ? 'granted' : 'denied'
    });
    push('set', gaFields());
  }

  function activateGTM() {
    if (activated.gtm || !GTM_ID) return;
    activated.gtm = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    loadScript('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID));
  }

  // Without its data-key the Ahrefs script sends nothing, so that attribute is
  // the way to stop a script that is already running. It reports full page and
  // link addresses, so it does not load on the booking pages at all.
  var ahrefs = null;
  function activateAhrefs() {
    if (!AHREFS_KEY || BOOKING) return;
    if (ahrefs) { ahrefs.setAttribute('data-key', AHREFS_KEY); return; }
    ahrefs = loadScript('https://analytics.ahrefs.com/analytics.js', { 'data-key': AHREFS_KEY });
  }
  function stopAhrefs() {
    if (ahrefs) ahrefs.removeAttribute('data-key');
  }

  // Microsoft Clarity: visit recordings and heatmaps. Not loaded without
  // consent at all, because after a "denied" signal it keeps recording without
  // cookies. aenix.io only: previews and the booking pages stay out.
  //
  // ad_Storage follows the marketing choice. It cannot be kept "denied" for a
  // visitor who accepted marketing: Clarity also listens to Google Consent
  // Mode and takes ad_storage from there, whatever we passed.
  function clarityConsent(analytics, marketing) {
    window.clarity('consentv2', {
      ad_Storage: marketing ? 'granted' : 'denied',
      analytics_Storage: analytics ? 'granted' : 'denied'
    });
  }
  function activateClarity() {
    if (!CLARITY_ID || !/^(www\.)?aenix\.io$/.test(location.hostname)) return;
    if (!activated.clarity) {
      activated.clarity = true;
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      loadScript('https://www.clarity.ms/tag/' + encodeURIComponent(CLARITY_ID));
    }
    clarityConsent(may.analytics, may.marketing);
  }
  // Its cookies go with the other analytics cookies. Only a page without the
  // script is a certain stop, so the caller reloads a page where it ran.
  function stopClarity() {
    if (!activated.clarity) return false;
    clarityConsent(false, false);
    window.clarity('stop');
    return true;
  }

  function activateHotjar() {
    if (activated.hotjar || !HOTJAR_ID) return;
    activated.hotjar = true;
    /* eslint-disable */
    (function (h, o, t, j, a, r) {
      h.hj = h.hj || function () { (h.hj.q = h.hj.q || []).push(arguments); };
      h._hjSettings = { hjid: parseInt(HOTJAR_ID, 10), hjsv: 6 };
      a = o.getElementsByTagName('head')[0];
      r = o.createElement('script'); r.async = 1;
      r.src = t + h._hjSettings.hjid + j + h._hjSettings.hjsv;
      a.appendChild(r);
    })(window, document, 'https://static.hotjar.com/c/hotjar-', '.js?sv=');
    /* eslint-enable */
  }

  function applyChoice(c) {
    may.analytics = !!c.analytics && !optedOut;
    may.marketing = !!c.marketing;
    var reload = false;
    updateGtagConsent();
    if (may.analytics) {
      loadGtag();
      if (automaticEvents()) gaPause(false);
      activateAhrefs();
      if (c.version >= 2) activateClarity();
    } else {
      gaPause(true);
      stopAhrefs();
      reload = stopClarity();
      clearCookies(COOKIES.analytics);
      if (ADVANCED) loadGtag();
    }
    sendPageView();
    if (may.marketing) {
      activateGTM();
      activateHotjar();
    } else {
      clearCookies(COOKIES.marketing);
      // These two cannot be stopped once loaded.
      if (activated.gtm || activated.hotjar) reload = true;
    }
    document.dispatchEvent(new CustomEvent('aenix:consent-changed', { detail: c }));
    if (reload) location.reload();
  }

  // A click on a private link is not reported: GA and Ahrefs both record the
  // address of a clicked link, so they pause for that click. Clarity sends it
  // even from a masked block and cannot pause, so its recording ends there.
  function onPrivateLink(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || !may.analytics || !PRIVATE_LINK.test(a.href)) return;
    if (activated.clarity) window.clarity('stop');
    gaPause(true);
    stopAhrefs();
    setTimeout(function () {
      if (!may.analytics) return;
      if (automaticEvents()) gaPause(false);
      activateAhrefs();
    }, 1000);
  }
  window.addEventListener('click', onPrivateLink, true);
  window.addEventListener('auxclick', onPrivateLink, true);

  // -------------------------------------------------------------------
  // Default consent state — Consent Mode v2 "denied" before banner choice
  // -------------------------------------------------------------------
  // No wait_for_update: a saved choice is read before the tag loads, and the
  // timer would make the tag report "sent" before the page view has left.
  push('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted'
  });
  // While ads are denied, Google drops ad click ids (gclid) from ad signals.
  push('set', 'ads_data_redaction', true);

  // -------------------------------------------------------------------
  // Banner UI
  // -------------------------------------------------------------------
  function buildBanner() {
    var html = ''
      + '<div class="aenix-consent-banner" role="dialog" aria-labelledby="aenix-consent-heading" aria-describedby="aenix-consent-body">'
      +   '<div class="aenix-consent-banner__inner">'
      +     '<div class="aenix-consent-banner__intro">'
      +       '<h2 id="aenix-consent-heading">' + t.heading + '</h2>'
      +       '<p id="aenix-consent-body">' + t.body + (ADVANCED ? ' ' + t.withoutConsent : '') + ' <a href="' + t.privacyUrl + '">' + t.learnMore + '</a>.</p>'
      +     '</div>'
      +     '<div class="aenix-consent-banner__actions">'
      +       '<button type="button" class="aenix-consent-btn aenix-consent-btn--secondary" data-action="customize">' + t.customize + '</button>'
      +       '<button type="button" class="aenix-consent-btn aenix-consent-btn--secondary" data-action="reject">' + t.rejectAll + '</button>'
      +       '<button type="button" class="aenix-consent-btn aenix-consent-btn--primary" data-action="accept">' + t.acceptAll + '</button>'
      +     '</div>'
      +     '<div class="aenix-consent-banner__settings" hidden>'
      +       '<div class="aenix-consent-cat">'
      +         '<label><input type="checkbox" checked disabled> <strong>' + t.catNecessaryName + '</strong></label>'
      +         '<p>' + t.catNecessaryDesc + '</p>'
      +       '</div>'
      +       '<div class="aenix-consent-cat">'
      +         '<label><input type="checkbox" id="aenix-consent-analytics"> <strong>' + t.catAnalyticsName + '</strong></label>'
      +         '<p>' + t.catAnalyticsDesc + '</p>'
      +       '</div>'
      +       '<div class="aenix-consent-cat">'
      +         '<label><input type="checkbox" id="aenix-consent-marketing"> <strong>' + t.catMarketingName + '</strong></label>'
      +         '<p>' + t.catMarketingDesc + '</p>'
      +       '</div>'
      + (ADVANCED ? ''
      +       '<div class="aenix-consent-cat">'
      +         '<label><input type="checkbox" id="aenix-consent-no-ga"> <strong>' + t.optOutName + '</strong></label>'
      +         '<p>' + t.optOutDesc + '</p>'
      +       '</div>' : '')
      +       '<button type="button" class="aenix-consent-btn aenix-consent-btn--primary" data-action="save">' + t.save + '</button>'
      +     '</div>'
      +   '</div>'
      + '</div>';
    root.innerHTML = html;
    // The panel shows the visitor's own saved choice; with none, nothing is ticked.
    var saved = readChoice();
    box('analytics').checked = !!(saved && saved.analytics) && !optedOut;
    box('marketing').checked = !!(saved && saved.marketing);
    var noGa = box('no-ga');
    if (!noGa) return;
    noGa.checked = optedOut;
    function sync() {
      if (noGa.checked) box('analytics').checked = false;
      box('analytics').disabled = noGa.checked;
    }
    noGa.addEventListener('change', sync);
    sync();
  }
  function box(name) { return document.getElementById('aenix-consent-' + name); }

  function decide(analytics, marketing) {
    // "Accept" lifts the opt-out; "reject" and "save" keep what the box says.
    var noGa = box('no-ga');
    optedOut = writeOptOut(!analytics && (noGa ? noGa.checked : optedOut));
    applyChoice(writeChoice(analytics, marketing));
    hideBanner();
  }

  // The root is rendered with the `hidden` attribute; toggle that, not
  // style.display, or the banner never becomes visible.
  function showBanner() {
    if (!root.firstChild) buildBanner();
    root.hidden = false;
  }
  function hideBanner() {
    root.hidden = true;
  }

  // -------------------------------------------------------------------
  // Wire interactions
  // -------------------------------------------------------------------
  root.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    if (action === 'accept') {
      decide(true, true);
    } else if (action === 'reject') {
      decide(false, false);
    } else if (action === 'customize') {
      var settings = root.querySelector('.aenix-consent-banner__settings');
      if (settings) settings.hidden = false;
      btn.style.display = 'none';
    } else if (action === 'save') {
      decide(box('analytics').checked, box('marketing').checked);
    }
  });

  // -------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------
  window.AenixConsent = {
    openSettings: function () {
      buildBanner();
      var settings = root.querySelector('.aenix-consent-banner__settings');
      if (settings) settings.hidden = false;
      var customizeBtn = root.querySelector('[data-action="customize"]');
      if (customizeBtn) customizeBtn.style.display = 'none';
      root.hidden = false;
    },
    getChoice: readChoice,
    reset: function () {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      showBanner();
    }
  };

  // Footer "Cookie settings" link wiring
  document.querySelectorAll('[data-aenix-consent-open]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      window.AenixConsent.openSettings();
    });
  });

  // -------------------------------------------------------------------
  // Boot: apply saved choice OR show banner
  // -------------------------------------------------------------------
  var existing = readChoice();
  if (optedOut) {
    gaPause(true);
    clearCookies(COOKIES.analytics);
  }
  if (existing) {
    applyChoice(existing);
    // Accepted before the banner named visit recordings: ask once more.
    if (existing.analytics && !existing.version && CLARITY_ID) showBanner();
  } else if (!PRIVATE_PAGE) {
    showBanner();
    if (ADVANCED) {
      loadGtag();
      window.addEventListener('pagehide', sendPageView);
    }
  }
})();
