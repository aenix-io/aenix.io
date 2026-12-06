// Выпуск и подпись сертификата.
const B64U = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// Название программы и эмитент — в одном месте, чтобы смена была правкой одной строки.
export const ISSUER = "AENIX Inc.";
export const PROGRAM = "Aenix Certification for Cozystack";
// Display names for share pages and Open Badges (the signed payload keeps PROGRAM).
export const PROGRAM_TITLE = "Ænix Certification for Cozystack";
export const LEVEL_SHORT = "Fundamentals";

/**
 * Запись пишется ПОЗИЦИОННЫМ списком, а не парами «ключ-значение»: так ссылка выходит
 * около 325 символов и помещается и в поле LinkedIn, и в QR-код. Порядок полей задан
 * первым элементом — версией формата.
 */
export function buildPayload({ kid, exam, level, platform, serial, name, issued, expires, beta }) {
  return [1, kid, ISSUER, exam, level, platform, serial, name, issued, expires, beta ? 1 : 0];
}

export async function sign(payload, privateKeyPkcs8) {
  const json = JSON.stringify(payload);
  const b64 = B64U(new TextEncoder().encode(json));
  const key = await crypto.subtle.importKey(
    "pkcs8", privateKeyPkcs8, { name: "Ed25519" }, false, ["sign"]);
  // Подписываются байты УЖЕ ЗАКОДИРОВАННОЙ строки — той самой, что уедет в ссылку.
  // Если подписывать разобранный объект, подпись обходится другой сериализацией.
  const sig = await crypto.subtle.sign({ name: "Ed25519" }, key, new TextEncoder().encode(b64));
  return `${b64}.${B64U(sig)}`;
}

export function certUrl(base, token) {
  return `${base}/certification/verify/#${token}`;
}

// Серийный номер: год + случайность. Человекочитаемый и не выдаёт числа выданных.
export function serial() {
  const r = new Uint8Array(5);
  crypto.getRandomValues(r);
  const s = Array.from(r).map((b) => "0123456789ABCDEFGHJKMNPQRSTVWXYZ"[b % 32]).join("");
  return `CCF-${new Date().getUTCFullYear()}-${s}`;
}

export function expiryFrom(issuedISO, months = 24) {
  const d = new Date(issuedISO);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export const SERIAL_RE = /^CCF-\d{4}-[0-9A-HJKMNP-TV-Z]{5}$/;

export function b64uToBytes(s) {
  return new Uint8Array(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64"));
}

/** Pulls the signed token out of a verify URL (after "#") or returns the token as is. */
export function extractToken(input) {
  const s = String(input || "").trim();
  const hash = s.indexOf("#");
  return hash >= 0 ? s.slice(hash + 1) : s;
}

/** Decodes the positional payload (see buildPayload) without checking the signature. */
export function decodePayload(payloadB64) {
  const d = JSON.parse(Buffer.from(b64uToBytes(payloadB64)).toString("utf8"));
  if (!Array.isArray(d) || d.length < 10 || d[0] !== 1) throw new Error("unknown payload format");
  return { ver: d[0], kid: d[1], issuer: d[2], exam: d[3], level: d[4], platform: d[5],
           serial: d[6], name: d[7], issued: d[8], expires: d[9], beta: !!d[10] };
}

/**
 * Verifies a certificate token against a key registry in the format of the site's
 * data/cert_keys.json: [{ kid, pub (raw Ed25519, base64url), not_before, not_after }].
 * Mirrors the browser check on /certification/verify/: the key is chosen by kid and the
 * issue date must fall inside the key's validity window.
 * Returns { ok: true, cert, key } or { ok: false, reason }.
 */
export async function verifyToken(token, keys) {
  const t = extractToken(token);
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t)) return { ok: false, reason: "malformed token" };
  const [payloadB64, sigB64] = t.split(".");
  let cert;
  try { cert = decodePayload(payloadB64); } catch { return { ok: false, reason: "unreadable payload" }; }
  const sig = b64uToBytes(sigB64);
  if (sig.length !== 64) return { ok: false, reason: "bad signature length" };
  const key = (keys || []).find((k) => k.kid === cert.kid);
  if (!key) return { ok: false, reason: `unknown key ${cert.kid}` };
  if ((key.not_before && cert.issued < key.not_before) || (key.not_after && cert.issued > key.not_after))
    return { ok: false, reason: "issue date outside the key validity window" };
  if (!SERIAL_RE.test(cert.serial)) return { ok: false, reason: "bad serial" };
  let ok = false;
  try {
    const k = await crypto.subtle.importKey("raw", b64uToBytes(key.pub), { name: "Ed25519" }, false, ["verify"]);
    ok = await crypto.subtle.verify({ name: "Ed25519" }, k, sig, new TextEncoder().encode(payloadB64));
  } catch { ok = false; }
  if (!ok) return { ok: false, reason: "signature does not match" };
  return { ok: true, cert, key, token: t };
}

/**
 * Normalises a full name for registry lookup: case, repeated spaces and diacritics do
 * not matter ("José  MÜLLER" finds "Jose Muller"), anything else has to match exactly.
 */
export function normalizeName(s) {
  const fold = { "ß": "ss", "æ": "ae", "œ": "oe", "ø": "o", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" };
  return String(s || "")
    .normalize("NFKD").replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[ßæœøłđðþı]/g, (c) => fold[c])
    .replace(/[‘’ʼ`]/g, "'").replace(/[‐-―]/g, "-")
    .replace(/\s+/g, " ").trim();
}
