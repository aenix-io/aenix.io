/* consent.js — cookie consent banner + tracker gating for aenix.io.
 *
 * Behaviour:
 *  - Banner appears at bottom on first visit (no choice in localStorage).
 *  - Three categories: necessary (always on), analytics, marketing.
 *  - Choice is persisted with 13-month expiry (GDPR standard).
 *  - Trackers (GA gtag, Ahrefs, Clarity, Hotjar, GTM) load ONLY after the
 *    corresponding category is accepted.
 *  - Google Consent Mode v2: gtag is loaded but consent state is "denied"
 *    by default; on accept we send a `gtag('consent', 'update', ...)`.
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
  var EXPIRY_DAYS = 395; // ~13 months, GDPR-recommended max
  var GTM_ID = root.getAttribute('data-gtm-container') || '';
  var GA_ID = root.getAttribute('data-ga-id') || '';
  var AHREFS_KEY = root.getAttribute('data-ahrefs-key') || '';
  var HOTJAR_ID = root.getAttribute('data-hotjar-id') || '';
  var CLARITY_ID = root.getAttribute('data-clarity-id') || '';

  // -------------------------------------------------------------------
  // i18n
  // -------------------------------------------------------------------
  var T = {
    en: {
      heading: 'We respect your privacy',
      body: 'We use cookies and similar technologies to keep the site running, measure usage, and improve content. If you agree, we also record how visits go: clicks, scrolling and mouse movement. You can accept all, reject non-essential, or pick categories.',
      acceptAll: 'Accept all',
      rejectAll: 'Reject non-essential',
      customize: 'Customize',
      save: 'Save preferences',
      catNecessaryName: 'Strictly necessary',
      catNecessaryDesc: 'Required for the site to function (cookie-consent state, language) and for the contact forms, which load from Pipedrive with Google reCAPTCHA spam protection when you scroll to a form. Always active.',
      catAnalyticsName: 'Analytics',
      catAnalyticsDesc: 'Helps us understand how visitors use the site (Google Analytics, Ahrefs Analytics, Microsoft Clarity). Clarity records visits: pages, clicks, scrolling and mouse movement, never what you type.',
      catMarketingName: 'Marketing',
      catMarketingDesc: 'Used to measure ad performance and reach you with relevant content across platforms (Tag Manager, Microsoft Advertising through Clarity, future ad platforms).',
      learnMore: 'Privacy policy',
      privacyUrl: '/privacy-policy/',
      footerSettings: 'Cookie settings'
    },
    de: {
      heading: 'Wir respektieren Ihre Privatsphäre',
      body: 'Wir verwenden Cookies und ähnliche Technologien, um die Seite zu betreiben, die Nutzung zu messen und Inhalte zu verbessern. Wenn Sie zustimmen, zeichnen wir auch auf, wie Besuche ablaufen: Klicks, Scrollen und Mausbewegungen. Sie können alle akzeptieren, nicht-wesentliche ablehnen oder Kategorien wählen.',
      acceptAll: 'Alle akzeptieren',
      rejectAll: 'Nicht-wesentliche ablehnen',
      customize: 'Anpassen',
      save: 'Auswahl speichern',
      catNecessaryName: 'Unbedingt erforderlich',
      catNecessaryDesc: 'Erforderlich für den Betrieb der Website (Cookie-Consent-Status, Sprache) und für die Kontaktformulare, die beim Scrollen zum Formular von Pipedrive mit Google-reCAPTCHA-Spamschutz geladen werden. Immer aktiv.',
      catAnalyticsName: 'Analyse',
      catAnalyticsDesc: 'Hilft uns zu verstehen, wie Besucher die Seite nutzen (Google Analytics, Ahrefs Analytics, Microsoft Clarity). Clarity zeichnet Besuche auf: Seiten, Klicks, Scrollen und Mausbewegungen, niemals Ihre Eingaben.',
      catMarketingName: 'Marketing',
      catMarketingDesc: 'Wird verwendet, um die Werbewirkung zu messen und Sie plattformübergreifend mit relevanten Inhalten zu erreichen (Tag Manager, Microsoft Advertising über Clarity, zukünftige Werbeplattformen).',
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
      if (!c || !c.expiry || Date.now() > c.expiry) return null;
      return c;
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

  // -------------------------------------------------------------------
  // Tracker activation (called after consent is granted)
  // -------------------------------------------------------------------
  var activated = { ga: false, ahrefs: false, clarity: false, gtm: false, hotjar: false };

  function loadScript(src, attrs) {
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    if (attrs) Object.keys(attrs).forEach(function (k) { s.setAttribute(k, attrs[k]); });
    document.head.appendChild(s);
    return s;
  }

  function activateGtag() {
    if (activated.ga || !GA_ID) return;
    activated.ga = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = window.gtag || gtag;
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID));
    gtag('js', new Date());
    // A form page briefly carries the stored utm_* in its URL for the Pipedrive
    // loader (layouts/partials/utm-capture.html); report the clean URL so that
    // GA4 does not open a new campaign session on every form view.
    var cfg = { anonymize_ip: true };
    if (window.aenixUTM && window.aenixUTM.pendingCleanUrl) cfg.page_location = window.aenixUTM.pendingCleanUrl;
    gtag('config', GA_ID, cfg);
  }

  function updateGtagConsent(analytics, marketing) {
    if (!window.gtag) return;
    window.gtag('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: marketing ? 'granted' : 'denied',
      ad_user_data: marketing ? 'granted' : 'denied',
      ad_personalization: marketing ? 'granted' : 'denied'
    });
  }

  function activateGTM() {
    if (activated.gtm || !GTM_ID) return;
    activated.gtm = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    loadScript('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID));
  }

  function activateAhrefs() {
    if (activated.ahrefs || !AHREFS_KEY) return;
    activated.ahrefs = true;
    loadScript('https://analytics.ahrefs.com/analytics.js', { 'data-key': AHREFS_KEY });
  }

  // Microsoft Clarity: visit recordings and heatmaps. Not loaded without
  // consent at all, because after a "denied" signal it keeps recording without
  // cookies. aenix.io only: previews and the booking pages on book.aenix.io
  // stay out.
  //
  // ad_Storage follows the marketing choice. It cannot be kept "denied" for a
  // visitor who accepted marketing: Clarity also listens to Google Consent
  // Mode and takes ad_storage from there, whatever we passed.
  function clarityConsent(c) {
    window.clarity('consentv2', {
      ad_Storage: c.marketing ? 'granted' : 'denied',
      analytics_Storage: c.analytics ? 'granted' : 'denied'
    });
  }
  function activateClarity(c) {
    if (!CLARITY_ID || !/^(www\.)?aenix\.io$/.test(location.hostname)) return;
    if (!activated.clarity) {
      activated.clarity = true;
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      loadScript('https://www.clarity.ms/tag/' + encodeURIComponent(CLARITY_ID));
    }
    clarityConsent(c);
  }
  function withdrawClarity() {
    if (activated.clarity) {
      clarityConsent({ analytics: false, marketing: false });
      window.clarity('stop');
    }
    var host = location.hostname.split('.');
    ['_clck', '_clsk'].forEach(function (name) {
      var gone = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      document.cookie = gone;
      for (var i = 0; i < host.length - 1; i++) document.cookie = gone + '; domain=.' + host.slice(i).join('.');
    });
    // A page without the script is the only certain stop.
    if (activated.clarity) location.reload();
  }
  // Clarity sends the address of a clicked link, even from a masked block. The
  // Google Meet room and the change/cancel link of a booked call (/contact/)
  // belong to one guest, so the recording ends before such a click.
  window.addEventListener('click', function (e) {
    var a = activated.clarity && e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a && /^https:\/\/(meet\.google\.com|book\.aenix\.io\/m)\//.test(a.href)) window.clarity('stop');
  }, true);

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
    if (!c) return;
    updateGtagConsent(c.analytics, c.marketing);
    if (c.analytics) {
      activateGtag();
      activateAhrefs();
      if (c.version >= 2) activateClarity(c);
    }
    if (c.marketing) {
      activateGTM();
      activateHotjar();
    }
    document.dispatchEvent(new CustomEvent('aenix:consent-changed', { detail: c }));
    if (!c.analytics) withdrawClarity();
  }

  // -------------------------------------------------------------------
  // Default consent state — Consent Mode v2 "denied" before banner choice
  // -------------------------------------------------------------------
  // gtag exists from the start so that the consent update of a returning
  // visitor is queued before gtag.js loads, instead of being dropped.
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });

  // -------------------------------------------------------------------
  // Banner UI
  // -------------------------------------------------------------------
  function buildBanner() {
    // Nothing optional is ticked in advance; later the boxes show the saved choice.
    var saved = readChoice();
    var html = ''
      + '<div class="aenix-consent-banner" role="dialog" aria-labelledby="aenix-consent-heading" aria-describedby="aenix-consent-body">'
      +   '<div class="aenix-consent-banner__inner">'
      +     '<div class="aenix-consent-banner__intro">'
      +       '<h2 id="aenix-consent-heading">' + t.heading + '</h2>'
      +       '<p id="aenix-consent-body">' + t.body + ' <a href="' + t.privacyUrl + '">' + t.learnMore + '</a>.</p>'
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
      +         '<label><input type="checkbox" id="aenix-consent-analytics"' + (saved && saved.analytics ? ' checked' : '') + '> <strong>' + t.catAnalyticsName + '</strong></label>'
      +         '<p>' + t.catAnalyticsDesc + '</p>'
      +       '</div>'
      +       '<div class="aenix-consent-cat">'
      +         '<label><input type="checkbox" id="aenix-consent-marketing"' + (saved && saved.marketing ? ' checked' : '') + '> <strong>' + t.catMarketingName + '</strong></label>'
      +         '<p>' + t.catMarketingDesc + '</p>'
      +       '</div>'
      +       '<button type="button" class="aenix-consent-btn aenix-consent-btn--primary" data-action="save">' + t.save + '</button>'
      +     '</div>'
      +   '</div>'
      + '</div>';
    root.innerHTML = html;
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
      var c = writeChoice(true, true);
      applyChoice(c);
      hideBanner();
    } else if (action === 'reject') {
      var c2 = writeChoice(false, false);
      applyChoice(c2);
      hideBanner();
    } else if (action === 'customize') {
      var settings = root.querySelector('.aenix-consent-banner__settings');
      if (settings) settings.hidden = false;
      btn.style.display = 'none';
    } else if (action === 'save') {
      var a = !!document.getElementById('aenix-consent-analytics').checked;
      var m = !!document.getElementById('aenix-consent-marketing').checked;
      var c3 = writeChoice(a, m);
      applyChoice(c3);
      hideBanner();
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
  if (existing) {
    applyChoice(existing);
    // Accepted before the banner named visit recordings: ask once more.
    if (existing.analytics && !existing.version && CLARITY_ID) showBanner();
  } else {
    showBanner();
  }
})();
