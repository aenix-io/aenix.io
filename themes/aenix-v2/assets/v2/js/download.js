/* Resource download card (layouts/partials/v2/resource/form.html), loaded by
   the v2-resource layout only. Figma "Resource download form" states:
   Default, Invalid email, Confirmation.

   With an endpoint (data/v2/resources/download.yaml → form.endpoint) the
   e-mail goes to the booking service, POST /api/v1/downloads of
   book.aenix.io (aenix-io/book, docs/api.md): it records the Pipedrive lead
   and answers with status.url, the /resources/<slug>/thank-you/ page with
   the file, where the visitor is sent. With no endpoint the Pipedrive embed
   keeps taking requests and this script does nothing, except on
   ?form=preview: then the site's own form replaces the embed, validates and
   shows the confirmation without sending anything. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* Cloudflare Turnstile, loaded once and only on pages that ask for it. */
let turnstileReady = null;
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!turnstileReady) {
    turnstileReady = new Promise((resolve) => {
      window.__aenixDlTs = () => resolve(window.turnstile);
      const sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__aenixDlTs&render=explicit";
      sc.async = true;
      sc.defer = true;
      document.head.append(sc);
    });
  }
  return turnstileReady;
}

/* A same-site path only (the thank-you page), never an arbitrary URL. */
function sitePath(u) {
  return typeof u === "string" && u.charAt(0) === "/" && u.charAt(1) !== "/" ? u : "";
}

function initDownload() {
  const card = document.querySelector("[data-dl-card]");
  if (!card) return;
  const form = card.querySelector("[data-dl-form]");
  if (!form) return;
  const endpoint = form.dataset.endpoint || "";
  const preview = !endpoint && new URLSearchParams(location.search).get("form") === "preview";
  if (!endpoint && !preview) return;

  const embed = card.querySelector("[data-dl-embed]");
  if (preview) {
    if (embed) embed.hidden = true;
    form.hidden = false;
    card.classList.add("dl-form--native");
  }

  const step = card.querySelector("[data-dl-step]");
  const done = card.querySelector("[data-dl-done]");
  const field = form.querySelector("[data-dl-field]");
  const input = form.querySelector('input[name="email"]');
  const error = form.querySelector(".dl-field__error");
  const status = form.querySelector("[data-dl-status]");
  const submit = form.querySelector(".dl-form__submit");
  const label = form.querySelector("[data-dl-label]");
  const idle = label.textContent;
  let tried = false;
  let token = "";

  const slot = form.querySelector("[data-dl-turnstile]");
  if (endpoint && slot && form.dataset.turnstile) {
    loadTurnstile().then((ts) => ts.render(slot, {
      sitekey: form.dataset.turnstile,
      appearance: "interaction-only",
      theme: document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark",
      callback: (t) => { token = t; },
      "expired-callback": () => { token = ""; },
      "error-callback": () => { token = ""; },
    })).catch(() => { /* the service answers 403 without a token; the form says so */ });
  }

  function resetChallenge() {
    if (window.turnstile && slot) { try { window.turnstile.reset(slot); } catch (e) { /* ignore */ } }
    token = "";
  }

  function mark(ok, text) {
    field.classList.toggle("is-invalid", !ok);
    if (ok) input.removeAttribute("aria-invalid");
    else input.setAttribute("aria-invalid", "true");
    error.textContent = ok ? "" : text || form.dataset.msgInvalid || "";
  }

  function check() {
    const ok = EMAIL.test(input.value.trim());
    mark(ok);
    return ok;
  }

  // Validate on submit first; after a failed try, re-check as the visitor types.
  input.addEventListener("input", () => { if (tried) check(); });

  function busy(on) {
    form.classList.toggle("is-sending", on);
    submit.disabled = on;
    submit.setAttribute("aria-busy", String(on));
    label.textContent = on ? form.dataset.msgSending || idle : idle;
  }

  function showDone() {
    step.hidden = true;
    done.hidden = false;
    card.setAttribute("aria-labelledby", "dl-done-title");
    done.querySelector("[data-dl-preview]").hidden = !preview;
    requestAnimationFrame(() => done.classList.add("is-in"));
    done.focus();
  }

  /* Only for a visitor who stays here: the thank-you page counts its own
     visitors (static/js/aenix-events.js), and a lead must count once. */
  function lead() {
    if (typeof window.gtag !== "function") return;
    try {
      window.gtag("event", "generate_lead", {
        form_type: "lead-magnet",
        method: "site_form",
        language: document.documentElement.lang || "en",
        page_path: location.pathname,
      });
    } catch (e) { /* never break the page */ }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    tried = true;
    status.hidden = true;
    if (!check()) { input.focus(); return; }
    busy(true);
    if (preview) {
      await new Promise((r) => setTimeout(r, 600));
      busy(false);
      showDone();
      return;
    }
    const utm = window.aenixUTM || null;
    const fd = new FormData(form);
    const resource = card.dataset.resource || "";
    const payload = {
      kind: "Download",
      spec: {
        email: input.value.trim(),
        resource,
        website: (fd.get("website") || "").toString(),
        source: {
          page: location.pathname,
          referrer: document.referrer || "",
          utm: utm ? { first: utm.first(), last: utm.last() } : {},
        },
      },
    };
    try {
      const headers = { "content-type": "application/json" };
      if (token) headers["x-turnstile-token"] = token;
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        credentials: "omit",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        // The service answers with the thank-you page that holds the file.
        const next = sitePath(data.status && data.status.url) || (resource ? `/resources/${resource}/thank-you/` : "");
        if (next) { location.assign(next); return; }
        lead();
        busy(false);
        showDone();
        return;
      }
      if (res.status === 422 && data.fields && data.fields.email) {
        busy(false);
        resetChallenge();
        mark(false, data.fields.email);
        input.focus();
        return;
      }
      throw new Error("send failed");
    } catch (err) {
      busy(false);
      resetChallenge();
      status.hidden = false;
    }
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initDownload);
else initDownload();
