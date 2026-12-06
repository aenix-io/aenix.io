// Служба экзамена: точка входа. Reads the environment and mounted files, then serves
// the handler from app.js. Node standard library only, no dependencies.
import http from "node:http";
import fs from "node:fs";
import { createApp } from "./app.js";

const env = process.env;
const readJson = (p, fallback) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return fallback; } };
const readOpt = (p, enc) => { try { return fs.readFileSync(p, enc); } catch { return null; } };

const app = createApp({
  bank: readJson(env.BANK_PATH || "/bank/bank.json", []),
  keys: readJson(env.KEYS_PATH || "/app/keys/cert_keys.json", []),
  signingKey: env.SIGNING_KEY ? Uint8Array.from(Buffer.from(env.SIGNING_KEY, "base64")) : null,
  kid: env.SIGNING_KID || null,
  platform: env.PLATFORM_VERSION || "v1.6",
  siteBase: env.SITE_BASE || "https://aenix.io",
  serviceBase: env.SERVICE_BASE || "https://exam.cert.workshop.aenix.io",
  admin: env.ADMIN_TOKEN || "",
  html: readOpt(env.HTML_PATH || "/app/src/index.html", "utf8"),
  dataPath: env.DATA_PATH || "/data/store.json",
  badgePng: env.BADGE_PNG_PATH ? readOpt(env.BADGE_PNG_PATH) : null,
  revokedUrl: env.REVOKED_URL || `${env.SITE_BASE || "https://aenix.io"}/certification/revoked.json`,
  issuerEmail: env.ISSUER_EMAIL || "info@aenix.io",
  rateLimit: { capacity: Number(env.RATE_CAPACITY || 20), perSec: Number(env.RATE_PER_SEC || 0.2) },
});

const PORT = Number(env.PORT || 8080);
const server = http.createServer(app.handler).listen(PORT, () =>
  console.log(`exam service on :${PORT}, keys: ${app.keys.map((k) => k.kid).join(", ") || "none"}`));

// Flush the store on shutdown so a rolling restart does not lose the last 400 ms.
for (const sig of ["SIGTERM", "SIGINT"])
  process.on(sig, () => { app.flush(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
