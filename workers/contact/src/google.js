// Google Calendar through a service account with domain-wide delegation.
// Secrets: GOOGLE_SA_EMAIL, GOOGLE_SA_KEY (PEM, PKCS#8), GOOGLE_IMPERSONATE
// (the Workspace user whose calendar takes the bookings), GOOGLE_CALENDAR_ID
// (default "primary"), GOOGLE_BUSY_CALENDARS (comma list; default = calendar).

const SCOPE = "https://www.googleapis.com/auth/calendar";
let cached = { token: "", exp: 0, key: "" };

const b64url = (buf) => {
  const bin = typeof buf === "string" ? buf : String.fromCharCode(...new Uint8Array(buf));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const utf8 = (s) => unescape(encodeURIComponent(s));

async function importKey(pem) {
  const body = pem.replace(/-----[^-]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
}

export async function signJwt(env, nowSec = Math.floor(Date.now() / 1000)) {
  const header = b64url(utf8(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claims = { iss: env.GOOGLE_SA_EMAIL, scope: SCOPE, aud: "https://oauth2.googleapis.com/token", iat: nowSec, exp: nowSec + 3600 };
  if (env.GOOGLE_IMPERSONATE) claims.sub = env.GOOGLE_IMPERSONATE;
  const payload = b64url(utf8(JSON.stringify(claims)));
  const key = await importKey(env.GOOGLE_SA_KEY);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${payload}`));
  return `${header}.${payload}.${b64url(sig)}`;
}

export async function accessToken(env) {
  const now = Date.now();
  const keyId = `${env.GOOGLE_SA_EMAIL}|${env.GOOGLE_IMPERSONATE}`;
  if (cached.token && cached.key === keyId && cached.exp - 60000 > now) return cached.token;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: await signJwt(env) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(`google token ${res.status} ${data.error || ""}`);
  cached = { token: data.access_token, exp: now + (data.expires_in || 3600) * 1000, key: keyId };
  return cached.token;
}

const calendarId = (env) => env.GOOGLE_CALENDAR_ID || "primary";

export async function busyIntervals(env, timeMin, timeMax) {
  const ids = (env.GOOGLE_BUSY_CALENDARS || calendarId(env)).split(",").map((s) => s.trim()).filter(Boolean);
  const res = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
    method: "POST",
    headers: { authorization: `Bearer ${await accessToken(env)}`, "content-type": "application/json" },
    body: JSON.stringify({ timeMin: new Date(timeMin).toISOString(), timeMax: new Date(timeMax).toISOString(), items: ids.map((id) => ({ id })) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`google freeBusy ${res.status}`);
  const out = [];
  for (const cal of Object.values(data.calendars || {})) {
    if (cal.errors && cal.errors.length) throw new Error("google freeBusy calendar error");
    out.push(...(cal.busy || []));
  }
  return out;
}

export async function createEvent(env, ev) {
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId(env))}/events?conferenceDataVersion=1&sendUpdates=all`;
  const res = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${await accessToken(env)}`, "content-type": "application/json" },
    body: JSON.stringify({
      summary: ev.summary,
      description: ev.description,
      start: { dateTime: new Date(ev.start).toISOString() },
      end: { dateTime: new Date(ev.end).toISOString() },
      attendees: [{ email: ev.email, displayName: ev.name }],
      guestsCanModify: false,
      conferenceData: { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`google insert ${res.status}`);
  return { id: data.id, meetUrl: data.hangoutLink || "", htmlLink: data.htmlLink || "" };
}

export function googleConfigured(env) {
  return !!(env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY && env.GOOGLE_IMPERSONATE);
}
