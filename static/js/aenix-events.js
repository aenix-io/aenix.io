/*
 * aenix-events.js — GA4 conversion events.
 *
 * Every event goes through window.gtag and only when it exists. gtag is the
 * Consent Mode queue set up by /js/consent.js: GA4 itself loads only after the
 * visitor accepts analytics, so nothing leaves the browser without consent.
 *
 *   generate_lead       a form sent. Each submission counts once: a form that
 *                       ends on a /thank-you/ page is counted there, a form
 *                       that stays on its page sends the event itself (the
 *                       contact form and the booking in v2/js/site.js)
 *   cta_click           a call to action clicked: a primary button, a button
 *                       of a page hero, or any link with data-cta
 *   outbound_click      a link to cozystack.io or GitHub clicked
 */
(function () {
  'use strict';

  function send(name, params) {
    if (typeof window.gtag !== 'function') return;
    params = params || {};
    params.page_path = location.pathname;
    try { window.gtag('event', name, params); } catch (e) { /* never break the page */ }
  }

  var lang = document.documentElement.lang || 'en';

  // ── Leads ──────────────────────────────────────────────────────────────
  // Pipedrive's loader posts {type: 6 /* REDIRECT */, payload: {url}} from the
  // form iframe after a successful submit when the form has a redirect URL.
  // When that URL is one of our /thank-you/ pages, the page counts the lead.
  var THANK_YOU = /\/thank-you\/?$/;
  function endsOnThankYou(url) {
    try {
      var u = new URL(url, location.href);
      return u.hostname === location.hostname && THANK_YOU.test(u.pathname);
    } catch (e) { return false; }
  }
  var leadSent = false;
  function lead(formType, how) {
    if (leadSent) return;
    leadSent = true;
    send('generate_lead', { form_type: formType || 'unknown', method: how, language: lang });
  }
  function formTypeOf(el) {
    var box = el && el.closest ? el.closest('.pipedrive-form') : null;
    if (!box) return '';
    var m = box.className.match(/pipedrive-form--([a-z-]+)/);
    return m ? m[1] : '';
  }
  window.addEventListener('message', function (e) {
    if (!/(^|\.)pipedrive\.com$/.test((e.origin || '').replace(/^https?:\/\//, ''))) return;
    var d = e.data;
    if (!d || typeof d !== 'object' || d.type !== 6) return;
    if (d.payload && d.payload.url && endsOnThankYou(d.payload.url)) return;
    var frame = null;
    document.querySelectorAll('.pipedriveWebForms iframe').forEach(function (f) {
      if (f.contentWindow === e.source) frame = f;
    });
    lead(formTypeOf(frame) || 'pipedrive', 'form_redirect');
  });
  // A reload or a return with the Back button is not a new lead.
  function freshVisit() {
    var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    return !nav || nav.type === 'navigate';
  }
  if (THANK_YOU.test(location.pathname) && freshVisit()) {
    var seg = location.pathname.split('/').filter(Boolean);
    lead(seg.length > 1 ? seg[seg.length - 2] : 'thank-you', 'thank_you_page');
  }

  // ── Clicks ─────────────────────────────────────────────────────────────
  // 2026 theme: .btn--primary and the secondary button of a hero. The featured
  // article button on /blog/ opens a post, so it is left out. Legacy pages:
  // .cta-primary, .nav-link--cta, .btn-primary.
  var HERO = 'main [class*="hero"]';
  var CTA = '.btn--primary:not(.blog-featured__cta), ' + HERO + ' .btn--secondary, '
    + '.cta-primary, .nav-link--cta, .btn-primary, [data-cta]';
  function positionOf(a) {
    var name = a.getAttribute('data-cta');
    if (name) return name;
    if (a.closest('.site-header, .mobile-menu')) return 'header';
    if (a.closest('footer')) return 'footer';
    if (a.closest(HERO)) return a.matches('.btn--secondary') ? 'hero-secondary' : 'hero';
    return 'body';
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.href || '';
    var host = '';
    try { host = new URL(href, location.href).hostname; } catch (err) { return; }
    if (/(^|\.)cozystack\.io$/.test(host) || /(^|\.)github\.com$/.test(host)) {
      send('outbound_click', { link_url: href, link_domain: host });
    }
    if (a.matches(CTA)) {
      send('cta_click', {
        link_url: href,
        link_text: (a.textContent || '').trim().slice(0, 100),
        cta_position: positionOf(a)
      });
    }
  }, true);
})();
