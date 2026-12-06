// Служба экзамена: обычный HTTP-обработчик на Node, без внешних зависимостей.
// The handler is built by createApp(cfg) so tests can run it without env or files;
// server.js reads the environment and starts listening.
import fs from "node:fs";
import nodeCrypto from "node:crypto";
import { buildForm, present, grade } from "./bank.js";
import { buildPayload, sign, certUrl, serial, expiryFrom, PROGRAM, SERIAL_RE,
         verifyToken, decodePayload, normalizeName } from "./cert.js";
import { urls, ob2Issuer, ob2BadgeClass, ob2Assertion, ob3Issuer, ob3Achievement, signOb3,
         publicJwkFromPkcs8, jwkFromRaw, bakePng } from "./badges.js";
import { shortLinkPage, notFoundPage } from "./pages.js";

const PASS_RATIO = 0.75;      // 45 из 60; на страницах не публикуется
const EXAM_MINUTES = 90;
const MAX_ATTEMPTS = 2;
const COOLDOWN_DAYS = 7;
const PERSIST_KEYS = ["accounts", "invites", "sessions", "answers", "certs", "creds"];

/** Simple per-IP token bucket: `capacity` requests, refilled at `perSec` per second. */
export function rateLimiter({ capacity = 20, perSec = 0.2 } = {}, clock = () => Date.now()) {
  const buckets = new Map();
  return (ip) => {
    const t = clock();
    if (buckets.size > 10000)                                   // drop full, idle buckets
      for (const [k, b] of buckets) if (b.tokens + ((t - b.at) / 1000) * perSec >= capacity) buckets.delete(k);
    const b = buckets.get(ip) || { tokens: capacity, at: t };
    b.tokens = Math.min(capacity, b.tokens + ((t - b.at) / 1000) * perSec); b.at = t;
    if (b.tokens < 1) { buckets.set(ip, b); return false; }
    b.tokens -= 1; buckets.set(ip, b); return true;
  };
}

export function createApp(cfg) {
  const BANK = cfg.bank || [];
  const SITE = cfg.siteBase || "https://aenix.io";
  const SERVICE = cfg.serviceBase || "https://exam.cert.workshop.aenix.io";
  const ob = { ...cfg, siteBase: SITE, serviceBase: SERVICE,
               issuerName: cfg.issuerName || "AENIX Inc.", issuerEmail: cfg.issuerEmail || "info@aenix.io" };
  const DATA_PATH = cfg.dataPath || null;
  const HTML = cfg.html || "<!doctype html><title>exam</title><p>frontend not mounted</p>";
  const now = cfg.now || (() => Math.floor(Date.now() / 1000));
  const allow = rateLimiter(cfg.rateLimit);

  // Verification keys: the site's registry (KEYS_PATH) plus the signing key itself, so
  // the service always knows the key it signs with. Lost keys stay here for checking.
  const KEYS = [...(cfg.keys || [])];
  let signingJwk = null;
  if (cfg.signingKey && cfg.signingKey.length) {
    if (!cfg.kid) throw new Error("SIGNING_KID is required when SIGNING_KEY is set");
    signingJwk = publicJwkFromPkcs8(cfg.signingKey);
    const listed = KEYS.find((k) => k.kid === cfg.kid);
    if (!listed) {
      console.warn(`signing key ${cfg.kid} is not in the key registry: add it to data/cert_keys.json before issuing`);
      KEYS.push({ kid: cfg.kid, pub: signingJwk.x });
    } else if (jwkFromRaw(listed.pub).x !== signingJwk.x) {
      throw new Error(`SIGNING_KEY does not match the public key registered for ${cfg.kid}`);
    }
  }

  // Хранилище: атомарный JSON-снапшот на PVC. Аккаунты, попытки, выданные сертификаты
  // и сессии переживают рестарт пода.
  const STORE = Object.fromEntries(PERSIST_KEYS.map((k) => [k, new Map()]));
  if (DATA_PATH) {
    try {
      const d = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
      for (const k of PERSIST_KEYS) if (Array.isArray(d[k])) STORE[k] = new Map(d[k]);
      console.log("store loaded:", STORE.accounts.size, "accounts,", STORE.certs.size, "certificates");
    } catch { /* first start: empty store */ }
  }
  let saveTimer = null;
  const dump = () => Object.fromEntries(PERSIST_KEYS.map((k) => [k, [...STORE[k]]]));
  function writeNow() {
    if (!DATA_PATH) return;
    try {
      fs.writeFileSync(DATA_PATH + ".tmp", JSON.stringify(dump()));
      fs.renameSync(DATA_PATH + ".tmp", DATA_PATH);
    } catch (e) { console.error("save failed:", e && e.message); }
  }
  function saveStore() {
    if (saveTimer || !DATA_PATH) return;
    saveTimer = setTimeout(() => { saveTimer = null; writeNow(); }, 400);
  }

  // Revocation: the store status plus the public list on the site, refreshed every 10 min.
  let revokedSite = new Set(), revokedAt = 0;
  async function refreshRevoked() {
    if (!cfg.revokedUrl || Date.now() - revokedAt < 600000) return;
    revokedAt = Date.now();
    try {
      const r = await fetch(cfg.revokedUrl, { signal: AbortSignal.timeout(3000) });
      const j = await r.json();
      if (Array.isArray(j.revoked)) revokedSite = new Set(j.revoked);
    } catch { /* keep the last known list */ }
  }

  // Public view of a journal record.
  function view(sn) {
    const rec = STORE.certs.get(sn);
    if (!rec) return null;
    let expires = rec.expires;
    if (!expires && rec.token) { try { expires = decodePayload(rec.token.split(".")[0]).expires; } catch {} }
    expires = expires || expiryFrom(rec.issued);
    const today = new Date(now() * 1000).toISOString().slice(0, 10);
    const status = rec.status === "revoked" || revokedSite.has(sn) ? "revoked" : expires < today ? "expired" : "valid";
    const email = rec.email || (rec.account && STORE.accounts.get(rec.account)?.email) || null;
    return { serial: sn, name: rec.name, issued: rec.issued, expires, status, email,
             url: rec.token ? certUrl(SITE, rec.token) : null, short_url: `${SERVICE}/c/${sn}` };
  }
  const publicView = (v) => ({ serial: v.serial, name: v.name, issued: v.issued, expires: v.expires,
                               status: v.status, url: v.url, short_url: v.short_url });

  const adminOk = (req) => {
    if (!cfg.admin) return false;
    const a = Buffer.from(req.headers.authorization || ""), b = Buffer.from(`Bearer ${cfg.admin}`);
    return a.length === b.length && nodeCrypto.timingSafeEqual(a, b);
  };
  const clientIp = (req) => String(req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown");

  function send(res, code, obj, type = "application/json; charset=utf-8") {
    const body = typeof obj === "string" || Buffer.isBuffer(obj) ? obj : JSON.stringify(obj);
    res.writeHead(code, { "content-type": type, "content-length": Buffer.byteLength(body),
                          "x-content-type-options": "nosniff" });
    res.end(body);
  }
  const sendLd = (res, code, obj) => {
    res.setHeader("access-control-allow-origin", "*");     // badge JSON is public by design
    send(res, code, obj, "application/ld+json; charset=utf-8");
  };
  const readJson = (req, limit = 1 << 20) => new Promise((ok) => {
    let b = "", size = 0;
    req.on("data", (c) => { size += c.length; if (size <= limit) b += c; });
    req.on("end", () => { try { ok(size > limit ? {} : JSON.parse(b || "{}")); } catch { ok({}); } });
  });

  let badgeBase = cfg.badgePng || null;
  async function baseBadge() {
    if (badgeBase) return badgeBase;
    const r = await fetch(urls(ob).image, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error("badge image unavailable");
    badgeBase = Buffer.from(await r.arrayBuffer());
    return badgeBase;
  }

  const routes = {
    // Фронтенд экзамена: одностраничное приложение отдаётся с того же origin.
    "GET /": async (req, res) => send(res, 200, HTML, "text/html; charset=utf-8"),

    // Выдача доступа админом: возвращает ЛОГИН и ПАРОЛЬ (их передают кандидату лично).
    // Имя латиницей фиксируется и кандидату не редактируется.
    "POST /admin/create": async (req, res) => {
      if (!adminOk(req)) return send(res, 403, { error: "нет доступа" });
      const { name, email } = await readJson(req);
      if (!name || !/^[A-Za-z .'-]{3,60}$/.test(name))
        return send(res, 400, { error: "имя нужно латиницей, как в загранпаспорте" });
      const account = crypto.randomUUID();
      STORE.accounts.set(account, { id: account, name, email: email || null,
        attempts_used: 0, last_attempt_at: 0, seen_ids: [] });
      const rnd = (n) => [...crypto.getRandomValues(new Uint8Array(n))]
        .map((b) => "0123456789abcdefghjkmnpqrstvwxyz"[b % 32]).join("");
      const login = "ccf-" + rnd(6);
      const password = rnd(5) + "-" + rnd(5);
      STORE.creds.set(login, { password, account });
      saveStore();
      send(res, 200, { account, name, login, password });
    },

    // Вход кандидата по логину и паролю.
    "POST /login": async (req, res) => {
      const { login, password } = await readJson(req);
      const rec = STORE.creds.get((login || "").trim());
      if (!rec || rec.password !== password) return send(res, 403, { error: "неверный логин или пароль" });
      const acc = STORE.accounts.get(rec.account);
      send(res, 200, { account: rec.account, name: acc ? acc.name : null });
    },

    // Выдача приглашения. Имя латиницей фиксируется здесь и кандидату не редактируется:
    // иначе один общий аккаунт выписывал бы сертификаты на весь отдел.
    "POST /admin/invite": async (req, res) => {
      if (!adminOk(req)) return send(res, 403, { error: "нет доступа" });
      const { name, email } = await readJson(req);
      if (!name || !/^[A-Za-z .'-]{3,60}$/.test(name))
        return send(res, 400, { error: "имя нужно латиницей, как в загранпаспорте" });
      const account = crypto.randomUUID();
      STORE.accounts.set(account, { id: account, name, email: email || null,
        attempts_used: 0, last_attempt_at: 0, seen_ids: [] });
      const token = [...crypto.getRandomValues(new Uint8Array(20))]
        .map((b) => "0123456789abcdefghjkmnpqrstvwxyz"[b % 32]).join("");
      STORE.invites.set(token, { account, name, expires_at: now() + 72 * 3600, used: false });
      saveStore();
      send(res, 200, { account, name, invite_url: `/enroll?t=${token}`, expires_in_hours: 72 });
    },

    // Пароля нет вовсе: ссылка живёт 72 часа и обменивается на аккаунт.
    "POST /enroll": async (req, res) => {
      const { token } = await readJson(req);
      const inv = STORE.invites.get(token);
      if (!inv || inv.used || inv.expires_at < now())
        return send(res, 403, { error: "ссылка недействительна или уже использована" });
      inv.used = true;
      saveStore();
      send(res, 200, { account: inv.account, name: inv.name });
    },

    "POST /exam/start": async (req, res) => {
      const { account } = await readJson(req);
      const acc = STORE.accounts.get(account);
      if (!acc) return send(res, 403, { error: "аккаунт не найден" });
      // Открытая сессия не убивается: вход со второго устройства подхватывает её.
      for (const [sid, s] of STORE.sessions)
        if (s.account === account && s.status === "open")
          return send(res, 200, { resumed: true, session: sid, deadline: s.deadline_at });
      if (acc.attempts_used >= MAX_ATTEMPTS)
        return send(res, 429, { error: "попытки исчерпаны, следующая выдача через 90 дней" });
      if (acc.last_attempt_at && now() - acc.last_attempt_at < COOLDOWN_DAYS * 86400)
        return send(res, 429, { error: "между попытками должна пройти неделя" });
      // Выдача без повторов: сначала вопросы, которых кандидат ещё не видел.
      const form = buildForm(BANK, acc.seen_ids, now());
      const sid = crypto.randomUUID();
      STORE.sessions.set(sid, { account, ids: form.map((q) => q.id), started_at: now(),
        deadline_at: now() + EXAM_MINUTES * 60, status: "open" });
      acc.attempts_used++; acc.last_attempt_at = now();
      acc.seen_ids = [...new Set([...acc.seen_ids, ...form.map((q) => q.id)])];
      saveStore();
      send(res, 200, { session: sid, deadline: now() + EXAM_MINUTES * 60, total: form.length });
    },

    "GET /exam/question": async (req, res, url) => {
      const s = STORE.sessions.get(url.searchParams.get("s"));
      if (!s || s.status !== "open") return send(res, 404, { error: "сессия не найдена" });
      const idx = Number(url.searchParams.get("idx") || 0);
      if (!Number.isInteger(idx) || idx < 0 || idx >= s.ids.length) return send(res, 400, { error: "нет такого вопроса" });
      const q = BANK.find((x) => x.id === s.ids[idx]);
      const seed = [...url.searchParams.get("s")].reduce((a, c) => a + c.charCodeAt(0), 0) + idx;
      const { view: qv } = present(q, seed);     // правильный ответ наружу не уходит никогда
      send(res, 200, { idx, total: s.ids.length, question: qv, deadline: s.deadline_at, server_now: now() });
    },

    // Ответ фиксируется в момент отправки, а не в конце: обрыв связи и закрытая
    // вкладка не стоят кандидату ничего.
    "POST /exam/answer": async (req, res) => {
      const { session, idx, choice } = await readJson(req);
      const s = STORE.sessions.get(session);
      if (!s || s.status !== "open") return send(res, 404, { error: "сессия не найдена" });
      if (now() > s.deadline_at + 30) return send(res, 409, { error: "время вышло" });
      STORE.answers.set(`${session}:${idx}`, choice);
      saveStore();
      send(res, 200, { ok: true });
    },

    "GET /exam/state": async (req, res, url) => {
      const sid = url.searchParams.get("s"); const s = STORE.sessions.get(sid);
      if (!s) return send(res, 404, { error: "сессия не найдена" });
      const answers = [...STORE.answers.entries()]
        .filter(([k]) => k.startsWith(sid + ":"))
        .map(([k, v]) => ({ idx: Number(k.split(":")[1]), choice: v }));
      send(res, 200, { deadline: s.deadline_at, server_now: now(), total: s.ids.length, answers });
    },

    "POST /exam/submit": async (req, res) => {
      const { session } = await readJson(req);
      const s = STORE.sessions.get(session);
      if (!s || s.status !== "open") return send(res, 404, { error: "сессия не найдена" });
      let right = 0; const byDomain = {};
      s.ids.forEach((qid, idx) => {
        const q = BANK.find((x) => x.id === qid);
        const seed = [...session].reduce((a, c) => a + c.charCodeAt(0), 0) + idx;
        const { map } = present(q, seed);
        const ok = grade(q, map, STORE.answers.get(`${session}:${idx}`));
        if (ok) right++;
        const d = byDomain[q.domain] = byDomain[q.domain] || { ok: 0, all: 0 };
        d.all++; if (ok) d.ok++;
      });
      const passed = right / s.ids.length >= PASS_RATIO;
      s.status = "done"; s.score = right; s.passed = passed;
      // По темам — полоса, а не баллы: разбивку программа не публикует, но человек
      // должен знать, что перечитать за неделю ожидания.
      const topics = Object.fromEntries(Object.entries(byDomain).map(([d, v]) => {
        const r = v.ok / v.all;
        return [d, r >= 0.8 ? "выше ожидаемого" : r >= 0.6 ? "на уровне" : "ниже ожидаемого"];
      }));
      if (!passed) { saveStore(); return send(res, 200, { passed: false, score: right, total: s.ids.length, topics }); }
      if (!cfg.signingKey || !cfg.signingKey.length) return send(res, 503, { error: "signing key is not configured" });
      const acc = STORE.accounts.get(s.account);
      const issued = new Date(now() * 1000).toISOString().slice(0, 10);
      const expires = expiryFrom(issued);
      let sn; do { sn = serial(); } while (STORE.certs.has(sn));
      const token = await sign(buildPayload({ kid: cfg.kid, exam: PROGRAM, level: "Fundamentals (CCF)",
        platform: cfg.platform || "v1.6", serial: sn, name: acc.name, issued, expires, beta: true }), cfg.signingKey);
      STORE.certs.set(sn, { account: s.account, name: acc.name, email: acc.email || null, issued, expires,
                            kid: cfg.kid, status: "valid", token });
      saveStore();
      send(res, 200, { passed: true, score: right, total: s.ids.length, topics,
                       serial: sn, url: certUrl(SITE, token), short_url: `${SERVICE}/c/${sn}` });
    },

    // Проверка по серийному номеру: реестр отдаёт полную подписанную ссылку.
    "GET /cert": async (req, res, url) => {
      if (!allow(clientIp(req))) return send(res, 429, { error: "too many requests" });
      await refreshRevoked();
      const sn = (url.searchParams.get("serial") || "").trim().toUpperCase();
      const v = view(sn);
      if (!v) return send(res, 404, { error: "сертификат с таким номером не найден" });
      send(res, 200, { ...publicView(v), token: STORE.certs.get(sn).token || null });
    },

    // Registry lookup by serial or by the holder's FULL name (normalised, exact match).
    // Deliberately no listing, prefix or partial search: the registry answers only
    // someone who already knows the name or the number.
    "GET /registry": async (req, res, url) => {
      if (!allow(clientIp(req))) return send(res, 429, { error: "too many requests" });
      await refreshRevoked();
      const q = (url.searchParams.get("q") || "").slice(0, 200);
      const sn = q.trim().toUpperCase();
      let found = [];
      if (SERIAL_RE.test(sn)) { const v = view(sn); if (v) found = [v]; }
      else {
        const n = normalizeName(q);
        if (n.length < 3 || !n.includes(" ")) return send(res, 400, { error: "enter the full name or the certificate number" });
        for (const [s, r] of STORE.certs) if (normalizeName(r.name) === n) found.push(view(s));
      }
      found.sort((a, b) => (a.issued < b.issued ? 1 : -1));
      send(res, 200, { query: q, results: found.map(publicView) });
    },

    // Реестр выданных (для аудита и отзыва). Только по ADMIN_TOKEN.
    "GET /admin/registry": async (req, res) => {
      if (!adminOk(req)) return send(res, 403, { error: "нет доступа" });
      send(res, 200, { count: STORE.certs.size,
        certs: [...STORE.certs].map(([sn, r]) => ({ serial: sn, name: r.name, issued: r.issued, kid: r.kid, status: r.status || "valid" })) });
    },

    // Full store for off-cluster backup.
    "GET /admin/export": async (req, res) => {
      if (!adminOk(req)) return send(res, 403, { error: "нет доступа" });
      res.setHeader("cache-control", "no-store");
      send(res, 200, { version: 1, exported_at: new Date().toISOString(), ...dump() });
    },

    // Journal recovery: accepts previously issued verify URLs or bare tokens, checks each
    // signature against every known key and records the valid ones.
    // Body: { items: [ "<url or token>" | { url | token, email? } ] }
    "POST /admin/import": async (req, res) => {
      if (!adminOk(req)) return send(res, 403, { error: "нет доступа" });
      const body = await readJson(req, 8 << 20);
      const items = Array.isArray(body.items) ? body.items : Array.isArray(body) ? body : null;
      if (!items) return send(res, 400, { error: "expected { items: [...] }" });
      const imported = [], skipped = [], rejected = [];
      for (const [i, it] of items.entries()) {
        const raw = typeof it === "string" ? it : (it && (it.url || it.token)) || "";
        const email = typeof it === "object" && it && typeof it.email === "string" ? it.email.trim() || null : null;
        const v = await verifyToken(raw, KEYS);
        if (!v.ok) { rejected.push({ index: i, reason: v.reason }); continue; }
        const c = v.cert, existing = STORE.certs.get(c.serial);
        if (existing) {
          if (existing.token === v.token) {
            if (email && !existing.email) { existing.email = email; imported.push(c.serial); }
            else skipped.push({ serial: c.serial, reason: "already recorded" });
          } else skipped.push({ serial: c.serial, reason: "serial already recorded with a different token" });
          continue;
        }
        STORE.certs.set(c.serial, { account: null, name: c.name, email, issued: c.issued, expires: c.expires,
          kid: c.kid, status: "valid", token: v.token, imported_at: new Date().toISOString() });
        imported.push(c.serial);
      }
      if (imported.length) saveStore();
      send(res, 200, { imported, skipped, rejected });
    },

    // ---------- Open Badges ----------
    "GET /ob/v2/issuer.json": async (req, res) => sendLd(res, 200, ob2Issuer(ob)),
    "GET /ob/v2/badgeclass.json": async (req, res) => sendLd(res, 200, ob2BadgeClass(ob)),
    "GET /ob/v3/issuer.json": async (req, res) => sendLd(res, 200, ob3Issuer(ob)),
    "GET /ob/v3/achievement.json": async (req, res) =>
      sendLd(res, 200, { "@context": ob3Issuer(ob)["@context"], ...ob3Achievement(ob) }),
    "GET /ob/v3/jwks.json": async (req, res) => {
      res.setHeader("access-control-allow-origin", "*");
      send(res, 200, { keys: KEYS.map((k) => ({ ...jwkFromRaw(k.pub), kid: urls(ob).key(k.kid), use: "sig", alg: "EdDSA" })) });
    },

    "GET /healthz": async (req, res) => send(res, 200, { ok: true, bank: BANK.length, certs: STORE.certs.size }),
  };

  // /c/<SERIAL>[/assertion.json|/badge.png|/ob3.jwt] and /ob/v3/keys/<kid>.json
  async function dynamic(req, res, url) {
    if (req.method !== "GET" && req.method !== "HEAD") return false;
    const k = url.pathname.match(/^\/ob\/v3\/keys\/([A-Za-z0-9._-]+)\.json$/);
    if (k) {
      const key = KEYS.find((x) => x.kid === k[1]);
      if (!key) { send(res, 404, { error: "unknown key" }); return true; }
      res.setHeader("access-control-allow-origin", "*");
      send(res, 200, { ...jwkFromRaw(key.pub), kid: urls(ob).key(key.kid), use: "sig", alg: "EdDSA" }, "application/jwk+json");
      return true;
    }
    const m = url.pathname.match(/^\/c\/([A-Za-z0-9-]{1,40})(\/assertion\.json|\/badge\.png|\/ob3\.jwt)?\/?$/);
    if (!m) return false;
    await refreshRevoked();
    const sn = m[1].toUpperCase();
    const v = SERIAL_RE.test(sn) ? view(sn) : null;
    const part = m[2] || "";
    if (!v) {
      if (part) { send(res, 404, { error: "certificate not found" }); return true; }
      const p = notFoundPage(ob);
      res.setHeader("content-security-policy", p.csp);
      send(res, 404, p.html, "text/html; charset=utf-8"); return true;
    }
    if (!part) {
      if (m[1] !== sn) { res.writeHead(301, { location: `/c/${sn}` }); res.end(); return true; }
      const lang = /^ru\b/i.test(req.headers["accept-language"] || "") ? "ru" : "en";
      const p = shortLinkPage(ob, v, v.short_url, lang);
      res.setHeader("content-security-policy", p.csp);
      res.setHeader("cache-control", "public, max-age=300");
      res.setHeader("vary", "Accept-Language");
      send(res, p.status, p.html, "text/html; charset=utf-8"); return true;
    }
    if (part === "/assertion.json") { sendLd(res, v.status === "revoked" ? 410 : 200, ob2Assertion(ob, v)); return true; }
    if (v.status === "revoked") { send(res, 410, { error: "certificate revoked" }); return true; }
    if (part === "/badge.png") {
      const png = bakePng(await baseBadge(), urls(ob, sn).assertion);
      res.setHeader("content-disposition", `attachment; filename="Aenix-${sn}-badge.png"`);
      send(res, 200, png, "image/png"); return true;
    }
    if (part === "/ob3.jwt") {
      if (!cfg.signingKey || !cfg.signingKey.length) { send(res, 503, { error: "signing key is not configured" }); return true; }
      res.setHeader("access-control-allow-origin", "*");
      res.setHeader("content-disposition", `attachment; filename="Aenix-${sn}-ob3.jwt"`);
      send(res, 200, await signOb3(ob, v), "application/vc+jwt"); return true;
    }
    return false;
  }

  async function handler(req, res) {
    const url = new URL(req.url, "http://x");
    // CORS: модалка «Начать экзамен» и страница проверки ходят кросс-origin. Отражаем
    // Origin для aenix.io (любой поддомен) и Netlify-превью; остальным — без CORS.
    const origin = req.headers.origin || "";
    if (/^https:\/\/([a-z0-9-]+\.)*aenix\.io$/.test(origin) || /\.netlify\.app$/.test(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    try {
      const fn = routes[`${req.method} ${url.pathname}`];
      if (fn) return await fn(req, res, url);
      if (await dynamic(req, res, url)) return;
      send(res, 404, { error: "not found" });
    } catch (e) {
      console.error(e);
      if (!res.headersSent) send(res, 500, { error: String((e && e.message) || e) });
    }
  }

  return { handler, store: STORE, keys: KEYS, signingJwk, flush: writeNow };
}
