// Run: node workers/contact/test-booking.mjs — no network; Google is mocked.
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import worker from "./src/index.js";
import { offsetMinutes, zonedToUtc, zonedParts } from "./src/time.js";
import { bookingConfig, workingSlots, withoutBusy } from "./src/slots.js";
import { bookingSlots, bookingCreate } from "./src/booking.js";
import { signJwt } from "./src/google.js";

let n = 0;
const t = async (name, fn) => { await fn(); n++; console.log("ok -", name); };
const cfg = bookingConfig({});
const iso = (ms) => new Date(ms).toISOString();

await t("Prague offsets across DST", () => {
  assert.equal(offsetMinutes(Date.UTC(2026, 0, 15, 12), "Europe/Prague"), 60);
  assert.equal(offsetMinutes(Date.UTC(2026, 6, 15, 12), "Europe/Prague"), 120);
  assert.equal(iso(zonedToUtc(2026, 3, 27, 9, 0, "Europe/Prague")), "2026-03-27T08:00:00.000Z"); // Fri, CET
  assert.equal(iso(zonedToUtc(2026, 3, 30, 9, 0, "Europe/Prague")), "2026-03-30T07:00:00.000Z"); // Mon, CEST
});

await t("working slots: Mon–Fri 09:00–17:30 Prague, 18 per day, 12 h notice", () => {
  const now = Date.UTC(2026, 11, 7, 6, 0); // Mon 7 Dec 2026, 07:00 Prague
  const day = workingSlots(Date.UTC(2026, 11, 8, 0), Date.UTC(2026, 11, 8, 23), now, cfg); // Tue
  assert.equal(day.length, 18);
  assert.equal(iso(day[0]), "2026-12-08T08:00:00.000Z");
  assert.equal(iso(day[17]), "2026-12-08T16:30:00.000Z");
  const today = workingSlots(Date.UTC(2026, 11, 7, 0), Date.UTC(2026, 11, 7, 23), now, cfg);
  assert.equal(today.length, 0, "everything today is inside the 12 h notice");
  const weekend = workingSlots(Date.UTC(2026, 11, 12, 0), Date.UTC(2026, 11, 13, 23), now, cfg);
  assert.equal(weekend.length, 0);
  const beyond = workingSlots(Date.UTC(2027, 1, 1, 0), Date.UTC(2027, 1, 2, 23), now, cfg);
  assert.equal(beyond.length, 0, "past the 30-day horizon");
});

await t("busy time removes overlapping slots plus a 15 min buffer", () => {
  const now = Date.UTC(2026, 11, 7, 6, 0);
  const day = workingSlots(Date.UTC(2026, 11, 8, 0), Date.UTC(2026, 11, 8, 23), now, cfg);
  const free = withoutBusy(day, [{ start: "2026-12-08T10:00:00Z", end: "2026-12-08T11:00:00Z" }], cfg);
  const gone = day.filter((s) => !free.includes(s)).map(iso);
  // 11:00–12:00 local busy → 10:30, 11:00, 11:30 and (buffer) 12:00 are gone
  assert.deepEqual(gone, ["2026-12-08T09:30:00.000Z", "2026-12-08T10:00:00.000Z", "2026-12-08T10:30:00.000Z", "2026-12-08T11:00:00.000Z"]);
});

const base = { ALLOWED_ORIGINS: "https://aenix.io" };
const NOW = Date.UTC(2026, 11, 7, 6, 0);

await t("GET slots: dry run without Google", async () => {
  const res = await bookingSlots(new Request("https://aenix.io/api/booking/slots?from=2026-12-07&to=2026-12-11"), base, null, NOW);
  const data = await res.json();
  assert.equal(data.dryRun, true); assert.equal(data.tz, "Europe/Prague"); assert.equal(data.slots.length, 18 * 4);
});
await t("GET slots rejects a range over 45 days", async () => {
  const res = await bookingSlots(new Request("https://aenix.io/api/booking/slots?from=2026-12-01&to=2027-03-01"), base, null, NOW);
  assert.equal(res.status, 400);
});
await t("router sends /api/booking/slots to the booking handler", async () => {
  const res = await worker.fetch(new Request("https://aenix.io/api/booking/slots?from=2026-12-07&to=2026-12-08", { headers: { origin: "https://aenix.io" } }), base);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), "https://aenix.io");
});

const goodBooking = { start: "2026-12-08T09:00:00.000Z", name: "Jane Smith", email: "jane@example.com", company: "Acme", notes: "VMware exit", timeZone: "Asia/Almaty", consent: true, website: "" };
const post = (b) => new Request("https://aenix.io/api/booking", { method: "POST", body: JSON.stringify(b), headers: { "content-type": "application/json" } });

await t("POST booking validates the slot and fields", async () => {
  const res = await bookingCreate(post({ ...goodBooking, start: "2026-12-12T09:00:00.000Z", email: "x", consent: false }), base, null, NOW);
  const data = await res.json();
  assert.equal(res.status, 422);
  assert.deepEqual(Object.keys(data.errors).sort(), ["consent", "email", "start"]);
});
await t("POST booking dry run", async () => {
  const data = await (await bookingCreate(post(goodBooking), base, null, NOW)).json();
  assert.equal(data.ok, true); assert.equal(data.dryRun, true); assert.equal(data.end, "2026-12-08T09:30:00.000Z");
});

// Google mocked: real RS256 signature, freeBusy + insert.
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
const gEnv = { ...base, GOOGLE_SA_EMAIL: "booking@aenix.iam.gserviceaccount.com", GOOGLE_SA_KEY: privateKey, GOOGLE_IMPERSONATE: "team@aenix.io" };

await t("JWT is RS256-signed with the service-account claims", async () => {
  const jwt = await signJwt(gEnv, 1_800_000_000);
  const [h, p, s] = jwt.split(".");
  const claims = JSON.parse(Buffer.from(p, "base64url").toString());
  assert.equal(claims.sub, "team@aenix.io"); assert.equal(claims.scope, "https://www.googleapis.com/auth/calendar");
  const v = createVerify("RSA-SHA256"); v.update(`${h}.${p}`);
  assert.ok(v.verify(publicKey, Buffer.from(s, "base64url")));
});

function mockGoogle({ busy = [] } = {}) {
  const calls = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url); calls.push({ url: u, body: init.body });
    const ok = (d) => new Response(JSON.stringify(d), { status: 200 });
    if (u.startsWith("https://oauth2.googleapis.com/token")) return ok({ access_token: "tok", expires_in: 3600 });
    if (u.endsWith("/freeBusy")) return ok({ calendars: { primary: { busy } } });
    if (u.includes("/events?")) return ok({ id: "ev1", hangoutLink: "https://meet.google.com/abc-defg-hij", htmlLink: "https://calendar.google.com/x" });
    return new Response("{}", { status: 404 });
  };
  return { calls, restore: () => { globalThis.fetch = real; } };
}

await t("slots subtract Google busy time", async () => {
  const m = mockGoogle({ busy: [{ start: "2026-12-08T08:00:00Z", end: "2026-12-08T17:00:00Z" }] });
  try {
    const data = await (await bookingSlots(new Request("https://aenix.io/api/booking/slots?from=2026-12-08&to=2026-12-09"), gEnv, null, NOW)).json();
    assert.equal(data.dryRun, false);
    assert.ok(data.slots.every((s) => s.startsWith("2026-12-09")), "Tuesday fully busy");
  } finally { m.restore(); }
});
await t("booking creates a Meet event and invites the visitor", async () => {
  const m = mockGoogle();
  try {
    const data = await (await bookingCreate(post(goodBooking), gEnv, null, NOW)).json();
    assert.equal(data.ok, true); assert.equal(data.meetUrl, "https://meet.google.com/abc-defg-hij");
    const insert = m.calls.find((c) => c.url.includes("/events?"));
    assert.ok(insert.url.includes("conferenceDataVersion=1") && insert.url.includes("sendUpdates=all"));
    const ev = JSON.parse(insert.body);
    assert.equal(ev.attendees[0].email, "jane@example.com");
    assert.equal(ev.start.dateTime, "2026-12-08T09:00:00.000Z");
    assert.equal(ev.conferenceData.createRequest.conferenceSolutionKey.type, "hangoutsMeet");
  } finally { m.restore(); }
});
await t("a slot taken a moment ago returns 409", async () => {
  const m = mockGoogle({ busy: [{ start: "2026-12-08T09:00:00Z", end: "2026-12-08T09:30:00Z" }] });
  try {
    const res = await bookingCreate(post(goodBooking), gEnv, null, NOW);
    assert.equal(res.status, 409);
    assert.ok(!m.calls.some((c) => c.url.includes("/events?")), "no event created");
  } finally { m.restore(); }
});
console.log(`\n${n} passed`);
