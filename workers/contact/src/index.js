/**
 * Ænix contact form → Pipedrive (Cloudflare Worker).
 *
 * POST /api/contact  (JSON, sent by themes/aenix-v2 lead form)
 *   → validate → spam checks (honeypot, Cloudflare Turnstile)
 *   → Pipedrive: find-or-create organization and person, create a lead,
 *     pin a note with everything the visitor sent (+ UTM, page, referrer).
 *
 * Secrets / vars (see wrangler.toml and README.md):
 *   PIPEDRIVE_API_TOKEN   secret. Missing → dry run (validates, sends nothing).
 *   PIPEDRIVE_DOMAIN      e.g. "aenix" for aenix.pipedrive.com (optional; the
 *                         generic api.pipedrive.com host is used otherwise).
 *   PIPEDRIVE_FIELD_MAP   optional JSON, maps form values to custom fields:
 *     {"title":{"entity":"person","key":"<hash>"},
 *      "interests":{"entity":"lead","key":"<hash>","options":{"ISP Edition":12,...}},
 *      "size":{"entity":"lead","key":"<hash>","options":{"1–50":31,...}},
 *      "utm_source":{"entity":"lead","key":"<hash>"} ...}
 *     Without it everything still lands in the pinned note.
 *   PIPEDRIVE_OWNER_ID    optional user id that owns new leads.
 *   PIPEDRIVE_LABEL_IDS   optional comma-separated lead label UUIDs.
 *   TURNSTILE_SECRET      secret. Missing → no challenge check.
 *   ALLOWED_ORIGINS       comma-separated; "*" wildcards allowed, e.g.
 *                         "https://aenix.io,https://deploy-preview-*--aenix-website.netlify.app"
 *   DRY_RUN               "true" forces a dry run even with a token.
 */

import { bookingSlots, bookingCreate } from "./booking.js";

const INTERESTS = [
  "Public Cloud Edition", "ISP Edition", "Enterprise Edition", "IDP Edition",
  "AI/ML Edition", "Pure Cozystack Support", "Not sure yet",
];
const SIZES = ["1–50", "50–500", "500–5000", "5000+ employees"];
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "gclid"];
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("origin") || "";
    const cors = corsHeaders(origin, env.ALLOWED_ORIGINS);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: cors ? 204 : 403, headers: cors || {} });
    }
    const path = new URL(request.url).pathname.replace(/\/+$/, "");
    if (path.endsWith("/api/booking/slots") || path.endsWith("/api/booking")) {
      if (origin && !cors) return json({ ok: false, error: "origin" }, 403);
      return path.endsWith("/slots") ? bookingSlots(request, env, cors) : bookingCreate(request, env, cors);
    }
    if (request.method !== "POST") return json({ ok: false, error: "method" }, 405, cors);
    if (origin && !cors) return json({ ok: false, error: "origin" }, 403);

    let body;
    try {
      const text = await request.text();
      if (text.length > 20000) return json({ ok: false, error: "too_large" }, 413, cors);
      body = JSON.parse(text);
    } catch {
      return json({ ok: false, error: "bad_json" }, 400, cors);
    }

    // Honeypot: pretend success so bots learn nothing.
    if (typeof body.website === "string" && body.website.trim()) return json({ ok: true }, 200, cors);

    const { lead, errors } = validate(body);
    if (errors) return json({ ok: false, errors }, 422, cors);

    if (env.TURNSTILE_SECRET) {
      const ok = await verifyTurnstile(env.TURNSTILE_SECRET, body.turnstileToken, request.headers.get("cf-connecting-ip"));
      if (!ok) return json({ ok: false, error: "challenge" }, 403, cors);
    }

    const dryRun = env.DRY_RUN === "true" || !env.PIPEDRIVE_API_TOKEN;
    if (dryRun) return json({ ok: true, dryRun: true, lead }, 200, cors);

    try {
      const result = await sendToPipedrive(lead, env);
      return json({ ok: true, leadId: result.leadId }, 200, cors);
    } catch (err) {
      console.error("pipedrive", err && err.message);
      return json({ ok: false, error: "upstream" }, 502, cors);
    }
  },
};

/* ---------------------------------------------------------------------- */

export function validate(b) {
  const s = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const lead = {
    name: s(b.name),
    email: s(b.email).toLowerCase(),
    company: s(b.company),
    title: s(b.title),
    interests: Array.isArray(b.interests) ? b.interests.filter((x) => INTERESTS.includes(x)) : [],
    size: SIZES.includes(b.size) ? b.size : "",
    context: s(b.context, 3000),
    consent: b.consent === true,
    page: s(b.page, 300),
    referrer: s(b.referrer, 500),
    utm: pickUtm(b.utm),
  };
  const errors = {};
  for (const k of ["name", "company", "title"]) if (!lead[k]) errors[k] = "Fill in this field.";
  if (!lead.email) errors.email = "Fill in this field.";
  else if (!EMAIL_RE.test(lead.email)) errors.email = "Enter a work email like you@company.com.";
  if (!lead.interests.length) errors.interests = "Choose at least one option.";
  if (!lead.size) errors.size = "Choose your company size.";
  if (!lead.consent) errors.consent = "Tick the box so we can reply.";
  return Object.keys(errors).length ? { errors } : { lead };
}

export function pickUtm(u) {
  const out = { first: {}, last: {} };
  if (!u || typeof u !== "object") return out;
  for (const which of ["first", "last"]) {
    const src = u[which] && typeof u[which] === "object" ? u[which] : {};
    for (const k of UTM_KEYS) if (typeof src[k] === "string" && src[k]) out[which][k] = src[k].slice(0, 200);
  }
  return out;
}

export function corsHeaders(origin, allowed = "") {
  if (!origin) return null;
  const ok = allowed.split(",").map((x) => x.trim()).filter(Boolean).some((pattern) => {
    if (pattern === origin) return true;
    if (!pattern.includes("*")) return false;
    const re = new RegExp("^" + pattern.split("*").map((p) => p.replace(/[.+?^${}()|[\]\\/]/g, "\\$&")).join("[a-z0-9-]+") + "$");
    return re.test(origin);
  });
  if (!ok) return null;
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}

export async function verifyTurnstile(secret, token, ip) {
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  return data.success === true;
}

/* ---- Pipedrive -------------------------------------------------------- */

export async function sendToPipedrive(lead, env) {
  const base = env.PIPEDRIVE_DOMAIN ? `https://${env.PIPEDRIVE_DOMAIN}.pipedrive.com/api/v1` : "https://api.pipedrive.com/v1";
  const map = parseMap(env.PIPEDRIVE_FIELD_MAP);
  const api = async (method, path, payload) => {
    const url = `${base}${path}${path.includes("?") ? "&" : "?"}api_token=${encodeURIComponent(env.PIPEDRIVE_API_TOKEN)}`;
    const res = await fetch(url, {
      method,
      headers: payload ? { "content-type": "application/json" } : {},
      body: payload ? JSON.stringify(payload) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    // Log the path without its query: the query carries the company name or email.
    if (!res.ok || data.success === false) throw new Error(`${method} ${path.split("?")[0]} → ${res.status} ${data.error || ""}`);
    return data.data;
  };
  const custom = (entity) => {
    const out = {};
    for (const [field, cfg] of Object.entries(map)) {
      if (!cfg || cfg.entity !== entity || !cfg.key) continue;
      let v = field.startsWith("utm_") || field === "gclid" ? (lead.utm.last[field] || lead.utm.first[field]) : lead[field];
      if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue;
      if (cfg.options) {
        v = Array.isArray(v) ? v.map((x) => cfg.options[x]).filter((x) => x !== undefined) : cfg.options[v];
        if (v === undefined || (Array.isArray(v) && !v.length)) continue;
      }
      out[cfg.key] = v;
    }
    return out;
  };

  // Organization: reuse an exact name match.
  const orgHits = await api("GET", `/organizations/search?term=${encodeURIComponent(lead.company)}&exact_match=true&limit=1`);
  let orgId = orgHits && orgHits.items && orgHits.items[0] && orgHits.items[0].item.id;
  if (!orgId) orgId = (await api("POST", "/organizations", { name: lead.company, ...custom("organization") })).id;

  // Person: reuse by email.
  const personHits = await api("GET", `/persons/search?term=${encodeURIComponent(lead.email)}&fields=email&exact_match=true&limit=1`);
  let personId = personHits && personHits.items && personHits.items[0] && personHits.items[0].item.id;
  if (!personId) {
    personId = (await api("POST", "/persons", {
      name: lead.name,
      email: [{ value: lead.email, primary: true, label: "work" }],
      org_id: orgId,
      ...custom("person"),
    })).id;
  }

  const leadPayload = {
    title: `${lead.company} — website contact form`,
    person_id: personId,
    organization_id: orgId,
    ...custom("lead"),
  };
  if (env.PIPEDRIVE_OWNER_ID) leadPayload.owner_id = Number(env.PIPEDRIVE_OWNER_ID);
  if (env.PIPEDRIVE_LABEL_IDS) leadPayload.label_ids = env.PIPEDRIVE_LABEL_IDS.split(",").map((x) => x.trim()).filter(Boolean);
  const created = await api("POST", "/leads", leadPayload);

  await api("POST", "/notes", { content: noteHtml(lead), lead_id: created.id, pinned_to_lead_flag: 1 });
  return { leadId: created.id, personId, orgId };
}

function parseMap(raw) {
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function noteHtml(lead) {
  const rows = [
    ["Name", lead.name], ["Email", lead.email], ["Company", lead.company], ["Job title", lead.title],
    ["Interested in", lead.interests.join(", ")], ["Company size", lead.size],
    ["Consent to be contacted", lead.consent ? "yes" : "no"],
    ["Page", lead.page], ["Referrer", lead.referrer],
  ];
  for (const which of ["first", "last"]) {
    const u = lead.utm[which];
    const line = Object.entries(u).map(([k, v]) => `${k}=${v}`).join(" · ");
    if (line) rows.push([`UTM (${which} touch)`, line]);
  }
  const list = rows.filter(([, v]) => v).map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`).join("<br>");
  const context = lead.context ? `<p><b>Context:</b><br>${esc(lead.context).replace(/\n/g, "<br>")}</p>` : "";
  return `<p>Website contact form (aenix.io/contact/)</p><p>${list}</p>${context}`;
}

export function json(data, status = 200, extra) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...(extra || {}) },
  });
}
