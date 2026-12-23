/* aemarket as the headless backend of the site's forms (aenix-io/aemarket,
   docs/forms-headless.md). The site renders the form; this module fetches
   the form's description with a fresh token, collects the answers by field
   key, checks them, posts them and shows the server's errors next to the
   fields.

   The base URL comes from data/aemarket.yaml through js.Build params, so
   every bundle that imports this module talks to the same server.

   Markup contract, shared by the site's forms and the AenixCon CFP page:
   - every field sits in an element with data-field="<key>" and holds an
     element with data-error for its message;
   - inputs carry name="<key>" (a multiselect repeats the name; a co-speaker
     field uses "<key>.<n>.name|email|bio");
   - the form holds one element with data-form-status for messages that
     belong to no field, and an input named by the honeypot field. */

import * as params from "@params";

export const BASE = String(params.aemarket || "").replace(/\/+$/, "");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CHOICE = new Set(["select", "multiselect"]);
const FLAG = new Set(["checkbox", "consent"]);

/* An http(s) URL or nothing: server links go into href attributes and
   location.href, so a javascript: URL must never get through. */
export function safeUrl(u) {
  if (typeof u !== "string" || !u) return "";
  try {
    const url = new URL(u, location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch (e) {
    return "";
  }
}

/* Cloudflare Turnstile, loaded once per page even when several bundles
   (the site script and the download card) ask for it. */
export function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!window.__aenixTurnstile) {
    window.__aenixTurnstile = new Promise((resolve, reject) => {
      window.__aenixTsReady = () => resolve(window.turnstile);
      const sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__aenixTsReady&render=explicit";
      sc.async = true;
      sc.defer = true;
      sc.onerror = reject;
      document.head.appendChild(sc);
    });
  }
  return window.__aenixTurnstile;
}

/* Renders the widget in slot when the form asks for it. Returns the
   response getter and a reset for the next attempt (a response is good for
   one check only). */
export function mountTurnstile(slot, schema, options) {
  const ts = (schema && schema.turnstile) || {};
  let value = "";
  let id = null;
  if (!slot || !ts.required || !ts.site_key) {
    return { required: false, value: () => "", reset: () => {} };
  }
  loadTurnstile().then((t) => {
    id = t.render(slot, Object.assign({
      sitekey: ts.site_key,
      theme: document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark",
      callback: (v) => { value = v; },
      "expired-callback": () => { value = ""; },
      "error-callback": () => { value = ""; },
    }, options || {}));
  }).catch(() => { /* the server answers 422 without a response; the form says so */ });
  return {
    required: true,
    value: () => value,
    reset: () => {
      value = "";
      if (window.turnstile && id !== null) { try { window.turnstile.reset(id); } catch (e) { /* ignore */ } }
    },
  };
}

/* The campaign: the server reads utm_* from _page, but a visitor who came
   in on a campaign link and then moved around the site has lost it from the
   URL. The site keeps it in first-party cookies (partials/utm-capture.html). */
function campaign() {
  const out = {};
  const utm = window.aenixUTM && typeof window.aenixUTM.last === "function" ? window.aenixUTM.last() : null;
  if (!utm) return out;
  ["source", "medium", "campaign", "content", "term"].forEach((k) => {
    const v = utm[`utm_${k}`];
    if (v) out[`_utm_${k}`] = String(v);
  });
  return out;
}

/* One form on the page: its description, its token, its submissions. */
export function session(slug) {
  let schema = null;
  let token = "";
  let loading = null;

  function load() {
    if (schema) return Promise.resolve(schema);
    if (!loading) {
      loading = fetch(`${BASE}/f/${encodeURIComponent(slug)}.json`, {
        headers: { Accept: "application/json" },
        credentials: "omit",
        cache: "no-store",
      }).then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok || !body || body.ok === false) {
          const err = new Error(`form ${slug}: ${res.status}`);
          err.status = res.status;
          throw err;
        }
        schema = body;
        token = body.token || "";
        return schema;
      }).catch((err) => {
        loading = null; // the next attempt fetches again
        throw err;
      });
    }
    return loading;
  }

  async function submit(answers, extra) {
    const s = await load();
    const body = Object.assign({}, answers, campaign(), {
      _page: location.href,
      _referrer: document.referrer || "",
    });
    body[s.token_field || "_token"] = token;
    body[s.honeypot_field || "_website"] = (extra && extra.honeypot) || "";
    if (s.turnstile && s.turnstile.required) {
      body[s.turnstile.response_field || "cf-turnstile-response"] = (extra && extra.turnstile) || "";
    }
    let res;
    try {
      res = await fetch(safeUrl(s.endpoint) || `${BASE}/f/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        credentials: "omit",
      });
    } catch (e) {
      // 403 (origin not allowed) and 404 come without CORS headers: the
      // browser blocks them and fetch rejects.
      return { status: 0, body: {} };
    }
    const out = await res.json().catch(() => ({}));
    if (out && out.token) token = out.token;
    return { status: res.status, body: out || {} };
  }

  return { load, submit, get schema() { return schema; } };
}

/* ---- Fields --------------------------------------------------------- */

export function fieldBox(form, key) {
  return form.querySelector(`[data-field="${CSS.escape(key)}"]`);
}

function named(form, name) {
  return form.querySelectorAll(`[name="${CSS.escape(name)}"]`);
}

/* The description as the markup gives it (data-field with data-kind and
   data-required): used before the real one has arrived and in preview. */
export function markupSchema(form) {
  const fields = [];
  form.querySelectorAll("[data-field][data-kind]").forEach((box) => {
    if (box.parentElement && box.parentElement.closest("[data-field]")) return;
    fields.push({ key: box.dataset.field, type: box.dataset.kind, required: box.hasAttribute("data-required") });
  });
  return { fields };
}

/* The schema's fields that the visitor fills in. */
export function visibleFields(schema) {
  return (schema.fields || []).filter((f) => f.type !== "hidden");
}

/* Brings the site's markup in line with the description: hides fields the
   form no longer has, adds the ones the markup lacks (render(f) returns the
   new field's element), replaces choice options that differ (options(box,
   f)) and marks required fields. Keeps the site's labels and layout. */
export function syncFields(form, schema, ui) {
  const keys = new Set((schema.fields || []).map((f) => f.key));
  form.querySelectorAll("[data-field]").forEach((box) => {
    if (box.parentElement && box.parentElement.closest("[data-field]")) return; // a co-speaker's sub-field
    if (!keys.has(box.dataset.field)) box.hidden = true;
  });
  const end = form.querySelector("[data-fields-end]");
  visibleFields(schema).forEach((f) => {
    let box = fieldBox(form, f.key);
    if (!box && ui && ui.render) {
      box = ui.render(f);
      if (!box) return;
      const consent = form.querySelector('[data-field][data-kind="consent"]');
      const before = f.type === "consent" ? end : (consent || end);
      if (before) before.parentNode.insertBefore(box, before);
      else form.appendChild(box);
    }
    if (!box) return;
    box.hidden = false;
    if (CHOICE.has(f.type) && ui && ui.options) {
      const have = Array.from(box.querySelectorAll(`input[name="${CSS.escape(f.key)}"], option`))
        .map((i) => i.value).filter(Boolean).join("\n");
      const want = (f.options || []).map((o) => o.value).join("\n");
      if (have !== want) ui.options(box, f);
    }
    box.querySelectorAll("[data-required-mark]").forEach((m) => { m.hidden = !f.required; });
  });
}

/* The answers keyed by field key, typed as the server expects them. */
export function collect(form, schema) {
  const out = {};
  (schema.fields || []).forEach((f) => {
    if (f.type === "hidden") { out[f.key] = f.default || ""; return; }
    const box = fieldBox(form, f.key);
    if (box && box.hidden) return;
    if (f.type === "speakers") {
      const people = {};
      form.querySelectorAll(`[name^="${CSS.escape(f.key)}."]`).forEach((el) => {
        const m = el.name.slice(f.key.length + 1).match(/^(\d+)\.(name|email|bio)$/);
        if (!m) return;
        people[m[1]] = people[m[1]] || { name: "", email: "", bio: "" };
        people[m[1]][m[2]] = el.value.trim();
      });
      out[f.key] = Object.keys(people).sort((a, b) => a - b).map((i) => people[i])
        .filter((p) => p.name || p.email || p.bio);
      return;
    }
    const els = named(form, f.key);
    if (!els.length) return;
    if (f.type === "multiselect") {
      out[f.key] = Array.from(els).filter((i) => i.checked).map((i) => i.value);
    } else if (FLAG.has(f.type)) {
      out[f.key] = !!els[0].checked;
    } else if (els[0].type === "radio") {
      const on = Array.from(els).find((i) => i.checked);
      out[f.key] = on ? on.value : "";
    } else {
      out[f.key] = els[0].value.trim();
    }
  });
  return out;
}

function isUrl(v) {
  try {
    const u = new URL(v);
    return (u.protocol === "https:" || u.protocol === "http:") && !!u.hostname;
  } catch (e) {
    return false;
  }
}

/* The checks the server makes too, so the visitor learns at once.
   msg: { required, email, url, choice, consent }. */
export function check(schema, answers, msg) {
  const errors = {};
  visibleFields(schema).forEach((f) => {
    if (!(f.key in answers)) return;
    const v = answers[f.key];
    if (f.type === "speakers") {
      v.forEach((p, i) => {
        if (!p.name) errors[`${f.key}.${i}.name`] = msg.required;
        if (!p.email) errors[`${f.key}.${i}.email`] = msg.required;
        else if (!EMAIL.test(p.email)) errors[`${f.key}.${i}.email`] = msg.email;
      });
      return;
    }
    const empty = Array.isArray(v) ? v.length === 0 : v === "" || v === false;
    if (empty) {
      if (f.required) errors[f.key] = FLAG.has(f.type) ? msg.consent : CHOICE.has(f.type) ? msg.choice : msg.required;
      return;
    }
    if (f.type === "email" && !EMAIL.test(v)) errors[f.key] = msg.email;
    if (f.type === "url" && !isUrl(v)) errors[f.key] = msg.url;
  });
  return errors;
}

/* Clears every message, then shows errors next to their fields in the
   order of the form. A message for a field the page does not show goes to
   the form's status line. Returns the element to focus. */
export function showErrors(form, errors, fallback) {
  form.querySelectorAll("[data-field]").forEach((box) => {
    box.classList.remove("is-invalid");
    const err = box.querySelector("[data-error]");
    if (err && err.closest("[data-field]") === box) err.textContent = "";
    box.querySelectorAll("input, select, textarea").forEach((el) => el.removeAttribute("aria-invalid"));
  });
  const status = form.querySelector("[data-form-status]");
  if (status) status.textContent = "";
  let first = null;
  const loose = [];
  Object.keys(errors || {}).forEach((key) => {
    const text = errors[key];
    if (!text) return;
    if (key === "_form") { loose.push(text); return; }
    const box = fieldBox(form, key);
    if (!box || box.hidden) { loose.push(text); return; }
    box.classList.add("is-invalid");
    const err = box.querySelector("[data-error]");
    if (err) err.textContent = text;
    const inputs = box.matches("input, select, textarea") ? [box] : Array.from(box.querySelectorAll("input, select, textarea"));
    inputs.forEach((el) => el.setAttribute("aria-invalid", "true"));
  });
  // Focus the first invalid field in the order of the form.
  const bad = form.querySelector(".is-invalid");
  if (bad) {
    first = bad.matches("input, select, textarea") ? bad : bad.querySelector("input:not([type=hidden]), select, textarea");
  }
  if (status && loose.length) status.textContent = loose.join(" ");
  else if (status && !first && fallback) status.textContent = fallback;
  return first || (status && status.textContent ? status : null);
}
