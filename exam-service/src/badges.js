// Open Badges 2.0 (hosted verification) and 3.0 (VC-JWT) for issued certificates,
// plus PNG baking. Standard library only.
import nodeCrypto from "node:crypto";
import zlib from "node:zlib";
import { PROGRAM_TITLE, LEVEL_SHORT, b64uToBytes } from "./cert.js";

const B64U = (buf) => Buffer.from(buf).toString("base64url");
const OB2_CONTEXT = "https://w3id.org/openbadges/v2";
export const OB3_CONTEXT = ["https://www.w3.org/ns/credentials/v2",
  "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json"];

export const BADGE_NAME = `${PROGRAM_TITLE} (${LEVEL_SHORT})`;
const DESCRIPTION = "Awarded for passing the Fundamentals exam of the Ænix Certification for Cozystack: " +
  "60 questions on Cozystack architecture, tenants and access, the application catalog, " +
  "virtualization, networking, observability and backup, and cloud native basics.";
const CRITERIA_NARRATIVE = "Pass the Fundamentals exam (60 questions, 90 minutes) " +
  "under the programme rules and the candidate agreement.";

/** URLs of everything the service publishes; one place so tests and routes agree. */
export function urls(cfg, serial) {
  const S = cfg.serviceBase, c = serial ? `${S}/c/${serial}` : null;
  return {
    short: c,
    assertion: c && `${c}/assertion.json`,
    bakedPng: c && `${c}/badge.png`,
    ob3: c && `${c}/ob3.jwt`,
    ob3Id: c && `${c}/ob3`,
    subject: c && `${c}#holder`,
    issuer2: `${S}/ob/v2/issuer.json`,
    badgeClass: `${S}/ob/v2/badgeclass.json`,
    issuer3: `${S}/ob/v3/issuer.json`,
    achievement: `${S}/ob/v3/achievement.json`,
    jwks: `${S}/ob/v3/jwks.json`,
    key: (kid) => `${S}/ob/v3/keys/${encodeURIComponent(kid)}.json`,
    image: `${cfg.siteBase}/certification/badge-ccf.png`,
    criteria: `${cfg.siteBase}/certification/rules/`,
  };
}

// ---------- Open Badges 2.0 ----------

export function ob2Issuer(cfg) {
  const u = urls(cfg);
  return { "@context": OB2_CONTEXT, type: "Issuer", id: u.issuer2, name: cfg.issuerName,
    url: cfg.siteBase, email: cfg.issuerEmail, image: u.image,
    description: "Ænix runs the certification programme for Cozystack." };
}

export function ob2BadgeClass(cfg) {
  const u = urls(cfg);
  return { "@context": OB2_CONTEXT, type: "BadgeClass", id: u.badgeClass, name: BADGE_NAME,
    description: DESCRIPTION, image: u.image,
    criteria: { id: u.criteria, narrative: CRITERIA_NARRATIVE },
    issuer: u.issuer2, tags: ["Cozystack", "Kubernetes", "Cloud platform"] };
}

/**
 * Recipient identity. OB 2.0 requires one, and backpacks (Badgr/Canvas Credentials,
 * the 1EdTech validator) match it against identities the user has verified in the
 * backpack; email is the identity they all support. So the holder's email is used,
 * salted and hashed, when the journal has it. Certificates without an email (for
 * example, ones recovered by /admin/import) fall back to type "url" with the short
 * permalink: valid OB 2.0, verifiable by anyone, but a backpack will only accept it
 * if the user adds that URL to their profile.
 */
export function ob2Recipient(serial, email, shortUrl) {
  if (email) {
    const salt = serial;
    const hash = nodeCrypto.createHash("sha256").update(email.trim().toLowerCase() + salt).digest("hex");
    return { type: "email", hashed: true, salt, identity: `sha256$${hash}` };
  }
  return { type: "url", hashed: false, identity: shortUrl };
}

export function ob2Assertion(cfg, rec) {
  const u = urls(cfg, rec.serial);
  if (rec.status === "revoked")
    return { "@context": OB2_CONTEXT, type: "Assertion", id: u.assertion, revoked: true,
             revocationReason: "The certificate has been revoked." };
  return { "@context": OB2_CONTEXT, type: "Assertion", id: u.assertion,
    recipient: ob2Recipient(rec.serial, rec.email, u.short),
    badge: u.badgeClass, verification: { type: "hosted" },
    issuedOn: `${rec.issued}T00:00:00Z`, expires: `${rec.expires}T00:00:00Z`,
    image: u.bakedPng, evidence: rec.url };
}

// ---------- Open Badges 3.0 (VC-JWT) ----------

export function publicJwkFromPkcs8(pkcs8) {
  const priv = nodeCrypto.createPrivateKey({ key: Buffer.from(pkcs8), format: "der", type: "pkcs8" });
  const { kty, crv, x } = nodeCrypto.createPublicKey(priv).export({ format: "jwk" });
  return { kty, crv, x };
}

export function jwkFromRaw(rawB64u) {
  return { kty: "OKP", crv: "Ed25519", x: Buffer.from(b64uToBytes(rawB64u)).toString("base64url") };
}

export function ob3Issuer(cfg) {
  const u = urls(cfg);
  return { "@context": OB3_CONTEXT, id: u.issuer3, type: ["Profile"], name: cfg.issuerName,
    url: cfg.siteBase, email: cfg.issuerEmail, image: { id: u.image, type: "Image" },
    description: "Ænix runs the certification programme for Cozystack." };
}

export function ob3Achievement(cfg) {
  const u = urls(cfg);
  return { id: u.achievement, type: ["Achievement"], achievementType: "Certification",
    name: BADGE_NAME, description: DESCRIPTION,
    criteria: { id: u.criteria, narrative: CRITERIA_NARRATIVE },
    image: { id: u.image, type: "Image", caption: BADGE_NAME },
    creator: { id: u.issuer3, type: ["Profile"], name: cfg.issuerName } };
}

export function ob3Credential(cfg, rec) {
  const u = urls(cfg, rec.serial);
  const identifier = [{ type: "IdentityObject", identityType: "name", hashed: false, identityHash: rec.name }];
  if (rec.email) {
    const salt = rec.serial;
    const h = nodeCrypto.createHash("sha256").update(rec.email.trim().toLowerCase() + salt).digest("hex");
    identifier.push({ type: "IdentityObject", identityType: "emailAddress", hashed: true, salt, identityHash: `sha256$${h}` });
  }
  return {
    "@context": OB3_CONTEXT,
    id: u.ob3Id,
    type: ["VerifiableCredential", "OpenBadgeCredential"],
    issuer: { id: u.issuer3, type: ["Profile"], name: cfg.issuerName, url: cfg.siteBase },
    validFrom: `${rec.issued}T00:00:00Z`,
    validUntil: `${rec.expires}T00:00:00Z`,
    name: `${BADGE_NAME}: ${rec.name}`,
    credentialSubject: {
      id: u.subject, type: ["AchievementSubject"], identifier,
      achievement: ob3Achievement(cfg),
    },
    evidence: [{ id: rec.url, type: ["Evidence"], name: "Signed certificate", narrative: `Certificate ${rec.serial}` }],
  };
}

/**
 * Signs the credential as a compact JWS following OB 3.0 section 8.2: the payload is the
 * credential itself plus iss/jti/nbf/exp/sub; the header carries only alg, kid and typ,
 * and kid dereferences to the public JWK (/ob/v3/keys/<kid>.json).
 */
export async function signOb3(cfg, rec) {
  const vc = ob3Credential(cfg, rec);
  const header = { alg: "EdDSA", kid: urls(cfg).key(cfg.kid), typ: "JWT" };
  const payload = { ...vc, iss: vc.issuer.id, jti: vc.id, sub: vc.credentialSubject.id,
    nbf: Math.floor(Date.parse(vc.validFrom) / 1000), exp: Math.floor(Date.parse(vc.validUntil) / 1000) };
  const input = `${B64U(JSON.stringify(header))}.${B64U(JSON.stringify(payload))}`;
  const key = await crypto.subtle.importKey("pkcs8", cfg.signingKey, { name: "Ed25519" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "Ed25519" }, key, new TextEncoder().encode(input));
  return `${input}.${B64U(sig)}`;
}

// ---------- PNG baking ----------

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
}

export function* pngChunks(png) {
  if (!png.subarray(0, 8).equals(PNG_SIG)) throw new Error("not a PNG");
  let off = 8;
  while (off + 12 <= png.length) {
    const len = png.readUInt32BE(off);
    const type = png.toString("latin1", off + 4, off + 8);
    yield { type, data: png.subarray(off + 8, off + 8 + len), raw: png.subarray(off, off + 12 + len) };
    off += 12 + len;
    if (type === "IEND") return;
  }
}

/**
 * Bakes an Open Badge into a PNG: an uncompressed iTXt chunk with keyword "openbadges"
 * whose text is the hosted assertion URL (OB 2.0) or a JWS (OB 3.0). Any earlier
 * openbadges chunk is dropped, and the new one goes right before IEND.
 */
export function bakePng(png, text) {
  const itxt = Buffer.concat([Buffer.from("openbadges\0", "latin1"), Buffer.from([0, 0]),
    Buffer.from("\0\0", "latin1"), Buffer.from(String(text), "utf8")]);
  const parts = [PNG_SIG];
  for (const c of pngChunks(png)) {
    if (c.type === "iTXt" && c.data.subarray(0, 11).toString("latin1") === "openbadges\0") continue;
    if (c.type === "IEND") parts.push(chunk("iTXt", itxt));
    parts.push(c.raw);
  }
  return Buffer.concat(parts);
}

/** Reads the openbadges iTXt text back (used by tests and handy for debugging). */
export function readBakedPng(png) {
  for (const c of pngChunks(png)) {
    if (c.type !== "iTXt") continue;
    const nul = c.data.indexOf(0);
    if (c.data.toString("latin1", 0, nul) !== "openbadges") continue;
    let p = nul + 3;                                        // keyword\0, flag, method
    p = c.data.indexOf(0, p) + 1;                           // language tag
    p = c.data.indexOf(0, p) + 1;                           // translated keyword
    return c.data.subarray(p).toString("utf8");
  }
  return null;
}
