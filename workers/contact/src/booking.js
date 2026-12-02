// Own booking: GET /api/booking/slots, POST /api/booking.
import { bookingConfig, workingSlots, withoutBusy, isWorkingSlot } from "./slots.js";
import { parseYmd, zonedToUtc, isValidZone } from "./time.js";
import { googleConfigured, busyIntervals, createEvent } from "./google.js";
import { json, verifyTurnstile, EMAIL_RE, pickUtm, sendToPipedrive } from "./index.js";

const MAX_RANGE_DAYS = 45;

export async function bookingSlots(request, env, cors, now = Date.now()) {
  if (request.method !== "GET") return json({ ok: false, error: "method" }, 405, cors);
  const cfg = bookingConfig(env);
  const q = new URL(request.url).searchParams;
  const from = parseYmd(q.get("from"));
  const to = parseYmd(q.get("to"));
  if (!from || !to) return json({ ok: false, error: "range" }, 400, cors);
  const fromMs = zonedToUtc(from.y, from.m, from.d, 0, 0, cfg.tz);
  const toMs = zonedToUtc(to.y, to.m, to.d, 23, 59, cfg.tz);
  if (toMs < fromMs || toMs - fromMs > MAX_RANGE_DAYS * 86400000) return json({ ok: false, error: "range" }, 400, cors);

  let slots = workingSlots(fromMs, toMs, now, cfg);
  const dryRun = env.DRY_RUN === "true" || !googleConfigured(env);
  if (!dryRun && slots.length) {
    try {
      const busy = await busyIntervals(env, slots[0] - cfg.bufferMin * 60000, slots[slots.length - 1] + (cfg.slotMin + cfg.bufferMin) * 60000);
      slots = withoutBusy(slots, busy, cfg);
    } catch (err) {
      console.error("booking slots", err && err.message);
      return json({ ok: false, error: "upstream" }, 502, cors);
    }
  }
  return json({ ok: true, dryRun, tz: cfg.tz, slotMinutes: cfg.slotMin, slots: slots.map((s) => new Date(s).toISOString()) }, 200, {
    ...(cors || {}), "cache-control": "no-store",
  });
}

export function validateBooking(b, cfg, now) {
  const s = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const start = Date.parse(b.start || "");
  const v = {
    start,
    name: s(b.name),
    email: s(b.email).toLowerCase(),
    company: s(b.company),
    notes: s(b.notes, 2000),
    timeZone: isValidZone(b.timeZone) ? b.timeZone : cfg.tz,
    consent: b.consent === true,
    page: s(b.page, 300),
    utm: pickUtm(b.utm),
  };
  const errors = {};
  if (!Number.isFinite(start) || !isWorkingSlot(start, now, cfg)) errors.start = "Pick an available time.";
  if (!v.name) errors.name = "Fill in this field.";
  if (!v.company) errors.company = "Fill in this field.";
  if (!v.email) errors.email = "Fill in this field.";
  else if (!EMAIL_RE.test(v.email)) errors.email = "Enter a work email like you@company.com.";
  if (!v.consent) errors.consent = "Tick the box so we can send the invite.";
  return Object.keys(errors).length ? { errors } : { booking: v };
}

export async function bookingCreate(request, env, cors, now = Date.now()) {
  if (request.method !== "POST") return json({ ok: false, error: "method" }, 405, cors);
  let body;
  try { body = JSON.parse(await request.text()); } catch { return json({ ok: false, error: "bad_json" }, 400, cors); }
  if (typeof body.website === "string" && body.website.trim()) return json({ ok: true }, 200, cors);

  const cfg = bookingConfig(env);
  const { booking, errors } = validateBooking(body, cfg, now);
  if (errors) return json({ ok: false, errors }, 422, cors);
  if (env.TURNSTILE_SECRET) {
    const ok = await verifyTurnstile(env.TURNSTILE_SECRET, body.turnstileToken, request.headers.get("cf-connecting-ip"));
    if (!ok) return json({ ok: false, error: "challenge" }, 403, cors);
  }
  const end = booking.start + cfg.slotMin * 60000;
  const dryRun = env.DRY_RUN === "true" || !googleConfigured(env);
  if (dryRun) return json({ ok: true, dryRun: true, start: new Date(booking.start).toISOString(), end: new Date(end).toISOString() }, 200, cors);

  try {
    // Re-check right before creating: someone may have taken it a moment ago.
    const busy = await busyIntervals(env, booking.start - cfg.bufferMin * 60000, end + cfg.bufferMin * 60000);
    if (!withoutBusy([booking.start], busy, cfg).length) return json({ ok: false, error: "taken" }, 409, cors);

    const who = booking.company ? `${booking.name}, ${booking.company}` : booking.name;
    const event = await createEvent(env, {
      summary: `${env.BOOKING_TITLE || "Ænix discovery call"} — ${booking.company || booking.name}`,
      description: [
        `Booked on aenix.io by ${who} <${booking.email}>.`,
        booking.notes ? `\nWhat they want to discuss:\n${booking.notes}` : "",
        `\nVisitor time zone: ${booking.timeZone}`,
      ].join("\n"),
      start: booking.start, end, email: booking.email, name: booking.name,
    });

    if (env.PIPEDRIVE_API_TOKEN && env.DRY_RUN !== "true") {
      // Best effort: the meeting stands even if the CRM call fails.
      const lead = {
        name: booking.name, email: booking.email, company: booking.company, title: "",
        interests: [], size: "", consent: true, page: booking.page, referrer: "", utm: booking.utm,
        context: `Discovery call booked for ${new Date(booking.start).toISOString()} (${booking.timeZone}).${booking.notes ? `\n\n${booking.notes}` : ""}`,
      };
      try { await sendToPipedrive(lead, env); } catch (err) { console.error("booking pipedrive", err && err.message); }
    }
    return json({ ok: true, start: new Date(booking.start).toISOString(), end: new Date(end).toISOString(), meetUrl: event.meetUrl }, 200, cors);
  } catch (err) {
    console.error("booking create", err && err.message);
    return json({ ok: false, error: "upstream" }, 502, cors);
  }
}
