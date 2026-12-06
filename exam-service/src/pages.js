// Short certificate permalink (/c/<SERIAL>): a tiny HTML page with OpenGraph and
// Twitter tags for link previews, which forwards the visitor to the full signed
// verify URL. The holder's name is user data: everything is escaped.
import nodeCrypto from "node:crypto";
import { PROGRAM_TITLE, LEVEL_SHORT } from "./cert.js";

export function escHtml(s) {
  return String(s ?? "").replace(/[&<>"'`]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" })[c]);
}

// JSON inside <script>: also neutralise "</script>", "<!--" and line separators.
function jsString(s) {
  return JSON.stringify(String(s)).replace(/</g, "\\u003c").replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

function fmtDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return isNaN(d) ? String(iso) : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

const STYLE = "body{margin:0;font:16px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;" +
  "background:#f8fafc;color:#0f172a}main{max-width:560px;margin:12vh auto;padding:0 20px}" +
  "h1{font-size:1.4rem;margin:0 0 8px}p{color:#475569}a{color:#0971EB}";

function page({ title, head = "", body, script = "", status = 200 }) {
  const hash = script ? `'sha256-${nodeCrypto.createHash("sha256").update(script).digest("base64")}'` : "'none'";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escHtml(title)}</title>` +
    `${head}<style>${STYLE}</style></head><body><main>${body}</main>` +
    (script ? `<script>${script}</script>` : "") + `</body></html>`;
  const csp = `default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; script-src ${hash}; base-uri 'none'; form-action 'none'`;
  return { status, html, csp };
}

/**
 * rec: { serial, name, issued, expires, status ("valid" | "revoked" | "expired"), url }.
 * lang: "ru" sends the visitor to the Russian verify page.
 */
export function shortLinkPage(cfg, rec, shortUrl, lang = "en") {
  const ogImage = `${cfg.siteBase}/certification/og-ccf.png`;
  const revoked = rec.status === "revoked";
  const title = `${rec.name} — ${PROGRAM_TITLE} (${LEVEL_SHORT})${revoked ? " [revoked]" : ""}`;
  const desc = revoked
    ? `Certificate ${rec.serial} has been revoked and is no longer valid.`
    : `Certificate ${rec.serial}, issued ${fmtDate(rec.issued)}, valid until ${fmtDate(rec.expires)}. ` +
      `Signed by AENIX Inc.; open the link to check the signature.`;
  const target = lang === "ru" && rec.url ? rec.url.replace("/certification/verify/", "/ru/certification/verify/") : rec.url;
  const meta = [
    ["og:type", "website"], ["og:site_name", "Ænix"], ["og:title", title], ["og:description", desc],
    ["og:url", shortUrl], ["og:image", ogImage], ["og:image:width", "1200"], ["og:image:height", "630"],
    ["og:image:alt", `${PROGRAM_TITLE} badge`],
  ].map(([p, c]) => `<meta property="${p}" content="${escHtml(c)}">`).join("") +
    [["twitter:card", "summary_large_image"], ["twitter:title", title], ["twitter:description", desc], ["twitter:image", ogImage]]
      .map(([n, c]) => `<meta name="${n}" content="${escHtml(c)}">`).join("") +
    `<meta name="description" content="${escHtml(desc)}"><link rel="canonical" href="${escHtml(shortUrl)}">`;

  if (revoked || !target) {
    return page({ title, head: meta + `<meta name="robots" content="noindex">`,
      body: `<h1>Certificate revoked</h1><p>Certificate <strong>${escHtml(rec.serial)}</strong> issued to ` +
        `<strong>${escHtml(rec.name)}</strong> has been revoked and is not valid.</p>` +
        (rec.url ? `<p><a href="${escHtml(rec.url)}">Open the verification page</a></p>` : "") });
  }
  const script = `location.replace(${jsString(target)});`;
  return page({ title,
    head: meta + `<meta http-equiv="refresh" content="0;url=${escHtml(target)}">`,
    body: `<h1>${escHtml(rec.name)}</h1><p>${escHtml(PROGRAM_TITLE)} (${escHtml(LEVEL_SHORT)}), ` +
      `certificate ${escHtml(rec.serial)}.</p><p><a href="${escHtml(target)}">Continue to the verification page</a></p>`,
    script });
}

export function notFoundPage(cfg) {
  return page({ status: 404, title: "Certificate not found · Ænix",
    head: `<meta name="robots" content="noindex">`,
    body: `<h1>Certificate not found</h1><p>There is no certificate with this number. Check the link, ` +
      `or search by the holder's full name or the certificate number on the ` +
      `<a href="${escHtml(cfg.siteBase)}/certification/verify/">verification page</a>.</p>` });
}
