// Run: node workers/contact/test.mjs  — no network, Pipedrive is mocked.
import assert from "node:assert/strict";
import worker, { validate, corsHeaders, noteHtml } from "./src/index.js";

const good = {
  name: "Jane Smith", email: "Jane@Example.com", company: "Acme Cloud", title: "CTO",
  interests: ["ISP Edition", "Not sure yet", "Bogus"], size: "50–500",
  context: "Replacing VMware <script>", consent: true, website: "",
  page: "/contact/", referrer: "https://google.com/",
  utm: { first: { utm_source: "google", evil: "x" }, last: { utm_campaign: "vmware" } },
};
const req = (body, origin = "https://aenix.io", method = "POST") =>
  new Request("https://aenix.io/api/contact", { method, headers: { origin, "content-type": "application/json" }, body: method === "POST" ? JSON.stringify(body) : undefined });
const base = { ALLOWED_ORIGINS: "https://aenix.io,https://deploy-preview-*--aenix-website.netlify.app" };
let n = 0;
const t = async (name, fn) => { await fn(); n++; console.log("ok -", name); };

await t("validate trims, lowercases email, drops unknown options and UTM keys", () => {
  const { lead, errors } = validate(good);
  assert.equal(errors, undefined);
  assert.equal(lead.email, "jane@example.com");
  assert.deepEqual(lead.interests, ["ISP Edition", "Not sure yet"]);
  assert.deepEqual(lead.utm.first, { utm_source: "google" });
});
await t("validate reports every missing field", () => {
  const { errors } = validate({ email: "nope" });
  assert.deepEqual(Object.keys(errors).sort(), ["company", "consent", "email", "interests", "name", "size", "title"]);
});
await t("CORS allows the site and Netlify previews, blocks others", () => {
  assert.ok(corsHeaders("https://aenix.io", base.ALLOWED_ORIGINS));
  assert.ok(corsHeaders("https://deploy-preview-220--aenix-website.netlify.app", base.ALLOWED_ORIGINS));
  assert.equal(corsHeaders("https://evil.example", base.ALLOWED_ORIGINS), null);
  assert.equal(corsHeaders("https://deploy-preview-1--aenix-website.netlify.app.evil.io", base.ALLOWED_ORIGINS), null);
});
await t("note escapes HTML", () => assert.ok(!noteHtml(validate(good).lead).includes("<script>")));

await t("dry run without a token", async () => {
  const res = await worker.fetch(req(good), base);
  const data = await res.json();
  assert.equal(res.status, 200); assert.equal(data.dryRun, true);
});
await t("422 with field errors", async () => {
  const res = await worker.fetch(req({ ...good, size: "" }), base);
  assert.equal(res.status, 422); assert.ok((await res.json()).errors.size);
});
await t("honeypot looks like success and sends nothing", async () => {
  const res = await worker.fetch(req({ ...good, website: "http://spam" }), { ...base, PIPEDRIVE_API_TOKEN: "x" });
  assert.deepEqual(await res.json(), { ok: true });
});
await t("foreign origin is refused", async () => {
  const res = await worker.fetch(req(good, "https://evil.example"), base);
  assert.equal(res.status, 403);
});
await t("preflight from a Netlify preview", async () => {
  const res = await worker.fetch(req(null, "https://deploy-preview-220--aenix-website.netlify.app", "OPTIONS"), base);
  assert.equal(res.status, 204);
});

await t("Pipedrive flow: new org + person, lead with mapped fields, pinned note", async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(url); const path = u.pathname.replace(/^\/v1|^\/api\/v1/, "");
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ method: init.method, path, body, token: u.searchParams.get("api_token") });
    const ok = (data) => new Response(JSON.stringify({ success: true, data }), { status: 200 });
    if (path.endsWith("/search")) return ok({ items: [] });
    if (path === "/organizations") return ok({ id: 11 });
    if (path === "/persons") return ok({ id: 22 });
    if (path === "/leads") return ok({ id: "lead-uuid" });
    if (path === "/notes") return ok({ id: 33 });
    return new Response("{}", { status: 404 });
  };
  try {
    const env = { ...base, PIPEDRIVE_API_TOKEN: "secret", PIPEDRIVE_DOMAIN: "aenix", PIPEDRIVE_OWNER_ID: "7",
      PIPEDRIVE_FIELD_MAP: JSON.stringify({
        title: { entity: "person", key: "job_key" },
        interests: { entity: "lead", key: "int_key", options: { "ISP Edition": 1, "Not sure yet": 7 } },
        size: { entity: "lead", key: "size_key", options: { "50–500": 32 } },
        utm_campaign: { entity: "lead", key: "utm_key" },
      }) };
    const res = await worker.fetch(req(good), env);
    const data = await res.json();
    assert.equal(res.status, 200); assert.equal(data.leadId, "lead-uuid");
    assert.deepEqual(calls.map((c) => `${c.method} ${c.path}`), [
      "GET /organizations/search", "POST /organizations", "GET /persons/search", "POST /persons", "POST /leads", "POST /notes"]);
    assert.ok(calls.every((c) => c.token === "secret"));
    const person = calls[3].body, lead = calls[4].body, note = calls[5].body;
    assert.equal(person.job_key, "CTO"); assert.equal(person.org_id, 11);
    assert.deepEqual(lead.int_key, [1, 7]); assert.equal(lead.size_key, 32); assert.equal(lead.utm_key, "vmware");
    assert.equal(lead.owner_id, 7); assert.equal(lead.person_id, 22);
    assert.equal(note.lead_id, "lead-uuid"); assert.equal(note.pinned_to_lead_flag, 1);
    assert.ok(note.content.includes("Replacing VMware &lt;script&gt;"));
  } finally { globalThis.fetch = realFetch; }
});
await t("Pipedrive failure → 502, no crash", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ success: false, error: "Unauthorized" }), { status: 401 });
  try {
    const res = await worker.fetch(req(good), { ...base, PIPEDRIVE_API_TOKEN: "bad" });
    assert.equal(res.status, 502);
  } finally { globalThis.fetch = realFetch; }
});
console.log(`\n${n} passed`);
