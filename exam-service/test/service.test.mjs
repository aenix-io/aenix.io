// Run from exam-service/: node --test
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import zlib from "node:zlib";
import nodeCrypto from "node:crypto";
import { createApp, rateLimiter } from "../src/app.js";
import { buildPayload, sign, certUrl, normalizeName, verifyToken } from "../src/cert.js";
import { bakePng, readBakedPng, pngChunks } from "../src/badges.js";
import { escHtml, shortLinkPage } from "../src/pages.js";

const SITE = "https://site.test", SERVICE = "https://exam.test", ADMIN = "admin-secret";

async function keypair(kid, window = ["2026-01-01", "2030-01-01"]) {
  const kp = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kp.privateKey));
  const raw = Buffer.from(await crypto.subtle.exportKey("raw", kp.publicKey)).toString("base64url");
  return { pkcs8, entry: { kid, alg: "Ed25519", pub: raw, not_before: window[0], not_after: window[1] } };
}

function tinyPng() {
  const chunk = (t, d) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(d.length);
    const td = Buffer.concat([Buffer.from(t), d]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  const idat = zlib.deflateSync(Buffer.from([0, 9, 113, 235]));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

const token = (key, kid, sn, name, issued = "2026-09-01", expires = "2028-09-01") =>
  sign(buildPayload({ kid, exam: "Aenix Certification for Cozystack", level: "Fundamentals (CCF)",
    platform: "v1.6", serial: sn, name, issued, expires, beta: true }), key);

async function start(extra = {}) {
  const old = await keypair("old-key");
  const cur = await keypair("new-key");
  const app = createApp({ siteBase: SITE, serviceBase: SERVICE, admin: ADMIN, keys: [old.entry, cur.entry],
    signingKey: cur.pkcs8, kid: "new-key", badgePng: tinyPng(), ...extra });
  const server = http.createServer(app.handler);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const req = async (method, path, { body, auth, headers = {} } = {}) => {
    const r = await fetch(base + path, { method, redirect: "manual",
      headers: { ...(body ? { "content-type": "application/json" } : {}), ...(auth ? { authorization: `Bearer ${auth}` } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined });
    const buf = Buffer.from(await r.arrayBuffer());
    let json = null; try { json = JSON.parse(buf.toString("utf8")); } catch {}
    return { status: r.status, headers: r.headers, buf, text: buf.toString("utf8"), json };
  };
  return { app, server, req, old, cur, close: () => new Promise((r) => server.close(r)) };
}

test("normalizeName ignores case, spacing and diacritics, nothing else", () => {
  assert.equal(normalizeName("  José   MÜLLER "), "jose muller");
  assert.equal(normalizeName("Ærøskøbing Straße"), "aeroskobing strasse");
  assert.equal(normalizeName("Jose Muller"), normalizeName("JOSÉ\tMüller"));
  assert.notEqual(normalizeName("Jose Mulle"), normalizeName("Jose Muller"));
});

test("rate limiter: bucket empties and refills", () => {
  let t = 0; const allow = rateLimiter({ capacity: 3, perSec: 1 }, () => t);
  assert.deepEqual([allow("a"), allow("a"), allow("a"), allow("a")], [true, true, true, false]);
  assert.equal(allow("b"), true);
  t = 1000; assert.equal(allow("a"), true); assert.equal(allow("a"), false);
});

test("import: accepts tokens signed by any known key, rejects bad ones", async () => {
  const s = await start();
  try {
    const t1 = await token(s.old.pkcs8, "old-key", "CCF-2026-AB12C", "Jose Muller");
    const t2 = await token(s.cur.pkcs8, "new-key", "CCF-2026-ZZ9X1", "Ann Lee");
    const stranger = await keypair("old-key");
    const forged = await token(stranger.pkcs8, "old-key", "CCF-2026-FFFFF", "Mallory Doe");
    const [p, sig] = t1.split(".");
    const tampered = Buffer.from(Buffer.from(p, "base64url").toString().replace("Jose", "Josh")).toString("base64url") + "." + sig;
    const unknownKid = await token(stranger.pkcs8, "nope", "CCF-2026-GGGGG", "Eve Doe");
    const outside = await token(s.old.pkcs8, "old-key", "CCF-2026-HHHHH", "Late Doe", "2031-01-01", "2033-01-01");

    assert.equal((await s.req("POST", "/admin/import", { body: { items: [t1] } })).status, 403);
    assert.equal((await s.req("POST", "/admin/import", { body: { items: [t1] }, auth: "wrong" })).status, 403);
    const r = await s.req("POST", "/admin/import", { auth: ADMIN, body: { items: [
      certUrl(SITE, t1), { token: t2, email: "ann@example.com" }, forged, tampered, unknownKid, outside, "garbage", t1] } });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.imported, ["CCF-2026-AB12C", "CCF-2026-ZZ9X1"]);
    assert.deepEqual(r.json.rejected.map((x) => x.index), [2, 3, 4, 5, 6]);
    assert.match(r.json.rejected[0].reason, /signature/);
    assert.equal(r.json.skipped[0].reason, "already recorded");
    assert.equal(s.app.store.certs.get("CCF-2026-ZZ9X1").email, "ann@example.com");

    const exp = await s.req("GET", "/admin/export", { auth: ADMIN });
    assert.equal(exp.status, 200);
    assert.equal(exp.json.certs.length, 2);
    assert.equal((await s.req("GET", "/admin/export")).status, 403);
  } finally { await s.close(); }
});

test("an empty ADMIN_TOKEN never grants access", async () => {
  const s = await start({ admin: "" });
  try { assert.equal((await s.req("GET", "/admin/export", { headers: { authorization: "Bearer " } })).status, 403); }
  finally { await s.close(); }
});

test("registry: full name or serial, no partial matches", async () => {
  const s = await start();
  try {
    const t = await token(s.cur.pkcs8, "new-key", "CCF-2026-AB12C", "Jose Muller");
    await s.req("POST", "/admin/import", { auth: ADMIN, body: { items: [t] } });
    for (const q of ["José  MÜLLER", "jose muller", "ccf-2026-ab12c", " CCF-2026-AB12C "]) {
      const r = await s.req("GET", `/registry?q=${encodeURIComponent(q)}`);
      assert.equal(r.status, 200, q);
      assert.equal(r.json.results.length, 1, q);
      const c = r.json.results[0];
      assert.equal(c.serial, "CCF-2026-AB12C");
      assert.equal(c.status, "valid");
      assert.equal(c.short_url, `${SERVICE}/c/CCF-2026-AB12C`);
      assert.equal(c.url, certUrl(SITE, t));
      assert.equal(c.email, undefined);
    }
    assert.equal((await s.req("GET", "/registry?q=Jose")).status, 400);
    assert.equal((await s.req("GET", "/registry?q=Jose%20Mull")).json.results.length, 0);
    assert.equal((await s.req("GET", "/cert?serial=CCF-2026-AB12C")).json.token, t);
  } finally { await s.close(); }
});

test("registry is rate-limited per IP", async () => {
  const s = await start({ rateLimit: { capacity: 2, perSec: 0.001 } });
  try {
    const codes = [];
    for (let i = 0; i < 3; i++) codes.push((await s.req("GET", "/registry?q=CCF-2026-AAAAA", { headers: { "x-real-ip": "1.1.1.1" } })).status);
    assert.deepEqual(codes, [200, 200, 429]);
    assert.equal((await s.req("GET", "/registry?q=CCF-2026-AAAAA", { headers: { "x-real-ip": "2.2.2.2" } })).status, 200);
  } finally { await s.close(); }
});

test("short link: OpenGraph tags, escaping, redirect, 404 and revoked", async () => {
  const s = await start();
  try {
    const evil = `Bob "</script><script>alert(1)</script>' <b>&`;
    const t = await token(s.cur.pkcs8, "new-key", "CCF-2026-XSS00", evil);
    await s.req("POST", "/admin/import", { auth: ADMIN, body: { items: [t] } });
    const r = await s.req("GET", "/c/CCF-2026-XSS00");
    assert.equal(r.status, 200);
    assert.ok(!r.text.includes("<script>alert"), "raw name must not appear");
    assert.ok(!r.text.includes("<b>"));
    assert.ok(r.text.includes(escHtml(evil)));
    assert.match(r.text, /<meta property="og:title" content="Bob &quot;&lt;\/script&gt;/);
    assert.match(r.text, /og:image" content="https:\/\/site\.test\/certification\/og-ccf\.png"/);
    assert.match(r.text, /og:url" content="https:\/\/exam\.test\/c\/CCF-2026-XSS00"/);
    assert.match(r.text, /og:description" content="Certificate CCF-2026-XSS00, issued 1 September 2026, valid until 1 September 2028/);
    assert.ok(r.text.includes(`http-equiv="refresh" content="0;url=${escHtml(certUrl(SITE, t))}"`));
    // The inline script is the only one, and the CSP allows exactly it.
    const scripts = r.text.match(/<script>([\s\S]*?)<\/script>/g);
    assert.equal(scripts.length, 1);
    const body = scripts[0].slice(8, -9);
    assert.ok(r.headers.get("content-security-policy").includes(nodeCrypto.createHash("sha256").update(body).digest("base64")));

    const ru = await s.req("GET", "/c/CCF-2026-XSS00", { headers: { "accept-language": "ru-RU,ru;q=0.9" } });
    assert.ok(ru.text.includes(`${SITE}/ru/certification/verify/#`));
    const lower = await s.req("GET", "/c/ccf-2026-xss00");
    assert.equal(lower.status, 301);

    const nf = await s.req("GET", "/c/CCF-2026-NOPE0");
    assert.equal(nf.status, 404);
    assert.match(nf.text, /Certificate not found/);

    s.app.store.certs.get("CCF-2026-XSS00").status = "revoked";
    const rv = await s.req("GET", "/c/CCF-2026-XSS00");
    assert.match(rv.text, /Certificate revoked/);
    assert.ok(!rv.text.includes("http-equiv=\"refresh\""));
    assert.equal((await s.req("GET", "/c/CCF-2026-XSS00/assertion.json")).status, 410);
    assert.equal((await s.req("GET", "/c/CCF-2026-XSS00/assertion.json")).json.revoked, true);
    assert.equal((await s.req("GET", "/c/CCF-2026-XSS00/ob3.jwt")).status, 410);
  } finally { await s.close(); }
});

test("shortLinkPage escapes in every context", () => {
  const p = shortLinkPage({ siteBase: SITE }, { serial: "CCF-2026-AAAAA", name: "<x>", issued: "2026-09-01",
    expires: "2028-09-01", status: "valid", url: `${SITE}/certification/verify/#a.b"<` }, `${SERVICE}/c/CCF-2026-AAAAA`);
  assert.ok(!p.html.includes("<x>"));
  assert.ok(!/<script>[^<]*"</.test(p.html), "url inside the script must be escaped");
});

test("Open Badges 2.0: issuer, badge class, assertion and baked PNG", async () => {
  const s = await start();
  try {
    const t = await token(s.cur.pkcs8, "new-key", "CCF-2026-0B2AA", "Ann Lee");
    await s.req("POST", "/admin/import", { auth: ADMIN, body: { items: [{ token: t, email: "Ann@Example.com" }] } });
    const iss = (await s.req("GET", "/ob/v2/issuer.json")).json;
    assert.equal(iss.type, "Issuer"); assert.ok(iss.name && iss.url && iss.email);
    const bc = (await s.req("GET", "/ob/v2/badgeclass.json")).json;
    assert.equal(bc.criteria.id, `${SITE}/certification/rules/`);
    assert.equal(bc.issuer, iss.id);
    const a = await s.req("GET", "/c/CCF-2026-0B2AA/assertion.json");
    assert.equal(a.status, 200);
    assert.equal(a.json.id, `${SERVICE}/c/CCF-2026-0B2AA/assertion.json`);
    assert.equal(a.json.badge, bc.id);
    assert.deepEqual(a.json.verification, { type: "hosted" });
    assert.equal(a.json.recipient.type, "email");
    const want = nodeCrypto.createHash("sha256").update("ann@example.com" + a.json.recipient.salt).digest("hex");
    assert.equal(a.json.recipient.identity, `sha256$${want}`);
    assert.equal(a.json.issuedOn, "2026-09-01T00:00:00Z");

    const png = await s.req("GET", "/c/CCF-2026-0B2AA/badge.png");
    assert.equal(png.headers.get("content-type"), "image/png");
    assert.equal(readBakedPng(png.buf), a.json.id);
    const types = [...pngChunks(png.buf)].map((c) => c.type);
    assert.deepEqual(types, ["IHDR", "IDAT", "iTXt", "IEND"]);
    // Re-baking replaces the chunk rather than adding a second one.
    const again = bakePng(png.buf, "https://other");
    assert.equal([...pngChunks(again)].filter((c) => c.type === "iTXt").length, 1);
    assert.equal(readBakedPng(again), "https://other");

    const t2 = await token(s.cur.pkcs8, "new-key", "CCF-2026-0B2BB", "No Mail");
    await s.req("POST", "/admin/import", { auth: ADMIN, body: { items: [t2] } });
    const a2 = (await s.req("GET", "/c/CCF-2026-0B2BB/assertion.json")).json;
    assert.deepEqual(a2.recipient, { type: "url", hashed: false, identity: `${SERVICE}/c/CCF-2026-0B2BB` });
  } finally { await s.close(); }
});

test("Open Badges 3.0: VC-JWT shape and signature round trip via the published JWK", async () => {
  const s = await start();
  try {
    const t = await token(s.old.pkcs8, "old-key", "CCF-2026-0B3AA", "Ann Lee");
    await s.req("POST", "/admin/import", { auth: ADMIN, body: { items: [t] } });
    const r = await s.req("GET", "/c/CCF-2026-0B3AA/ob3.jwt");
    assert.equal(r.status, 200);
    const [h, p, sig] = r.text.split(".");
    const header = JSON.parse(Buffer.from(h, "base64url"));
    const vc = JSON.parse(Buffer.from(p, "base64url"));
    assert.deepEqual(Object.keys(header).sort(), ["alg", "kid", "typ"]);
    assert.equal(header.alg, "EdDSA");
    assert.equal(header.kid, `${SERVICE}/ob/v3/keys/new-key.json`);
    assert.deepEqual(vc["@context"], ["https://www.w3.org/ns/credentials/v2",
      "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json"]);
    assert.deepEqual(vc.type, ["VerifiableCredential", "OpenBadgeCredential"]);
    assert.equal(vc.iss, vc.issuer.id); assert.equal(vc.jti, vc.id); assert.equal(vc.sub, vc.credentialSubject.id);
    assert.equal(vc.nbf, Date.parse(vc.validFrom) / 1000); assert.equal(vc.exp, Date.parse(vc.validUntil) / 1000);
    assert.equal(vc.validFrom, "2026-09-01T00:00:00Z"); assert.equal(vc.validUntil, "2028-09-01T00:00:00Z");
    assert.deepEqual(vc.credentialSubject.type, ["AchievementSubject"]);
    const ach = vc.credentialSubject.achievement;
    for (const f of ["id", "type", "name", "description", "criteria"]) assert.ok(ach[f], f);
    assert.equal(vc.credentialSubject.identifier[0].identityHash, "Ann Lee");

    // Dereference kid exactly as a verifier would and check the signature.
    const kidPath = new URL(header.kid).pathname;
    const jwk = (await s.req("GET", kidPath)).json;
    assert.equal(jwk.kty, "OKP"); assert.equal(jwk.crv, "Ed25519"); assert.equal(jwk.d, undefined);
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x }, { name: "Ed25519" }, false, ["verify"]);
    assert.ok(await crypto.subtle.verify({ name: "Ed25519" }, key, Buffer.from(sig, "base64url"), new TextEncoder().encode(`${h}.${p}`)));
    const jwks = (await s.req("GET", "/ob/v3/jwks.json")).json;
    assert.deepEqual(jwks.keys.map((k) => k.kid).sort(), [`${SERVICE}/ob/v3/keys/new-key.json`, `${SERVICE}/ob/v3/keys/old-key.json`]);
  } finally { await s.close(); }
});

test("startup refuses a signing key that does not match the registry", async () => {
  const a = await keypair("k1"), b = await keypair("k1");
  assert.throws(() => createApp({ keys: [a.entry], signingKey: b.pkcs8, kid: "k1" }), /does not match/);
  assert.throws(() => createApp({ keys: [], signingKey: b.pkcs8 }), /SIGNING_KID/);
  const v = await verifyToken(await token(a.pkcs8, "k1", "CCF-2026-AAAAA", "A B"), [a.entry]);
  assert.equal(v.ok, true);
});
