// Bookable slots: working hours in the team's zone, minus notice, horizon and busy time.
import { zonedParts, zonedToUtc, isoWeekday, addDays, ymd } from "./time.js";

export function bookingConfig(env = {}) {
  const int = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
  const [hs, he] = (env.BOOKING_HOURS || "09:00-18:00").split("-");
  const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + (m || 0); };
  return {
    tz: env.BOOKING_TZ || "Europe/Prague",
    days: (env.BOOKING_DAYS || "1,2,3,4,5").split(",").map(Number),
    startMin: hm(hs),
    endMin: hm(he),
    slotMin: int(env.BOOKING_SLOT_MIN, 30),
    stepMin: int(env.BOOKING_STEP_MIN, 30),
    bufferMin: int(env.BOOKING_BUFFER_MIN, 15),
    noticeMin: int(env.BOOKING_MIN_NOTICE_H, 12) * 60,
    horizonDays: int(env.BOOKING_HORIZON_D, 30),
  };
}

/** All slot starts (UTC ms) between two instants, before busy filtering. */
export function workingSlots(fromMs, toMs, nowMs, cfg) {
  const earliest = nowMs + cfg.noticeMin * 60000;
  const latest = nowMs + cfg.horizonDays * 86400000;
  const lo = Math.max(fromMs, earliest);
  const hi = Math.min(toMs, latest);
  if (hi <= lo) return [];
  const out = [];
  let day = zonedParts(lo - 86400000, cfg.tz);
  const lastDay = ymd(zonedParts(hi + 86400000, cfg.tz));
  for (let i = 0; i < 400 && ymd(day) <= lastDay; i++) {
    if (cfg.days.includes(isoWeekday(day.y, day.m, day.d))) {
      for (let t = cfg.startMin; t + cfg.slotMin <= cfg.endMin; t += cfg.stepMin) {
        const s = zonedToUtc(day.y, day.m, day.d, Math.floor(t / 60), t % 60, cfg.tz);
        if (s >= lo && s <= hi) out.push(s);
      }
    }
    day = addDays(day.y, day.m, day.d, 1);
  }
  return out;
}

/** Drop slots that touch a busy interval (with a buffer on both sides). */
export function withoutBusy(slots, busy, cfg) {
  const iv = busy.map((b) => [Date.parse(b.start), Date.parse(b.end)]).filter(([a, b]) => b > a);
  const pad = cfg.bufferMin * 60000;
  const len = cfg.slotMin * 60000;
  return slots.filter((s) => !iv.some(([a, b]) => s - pad < b && s + len + pad > a));
}

/** Is this exact instant a valid slot right now (ignoring busy)? */
export function isWorkingSlot(startMs, nowMs, cfg) {
  return workingSlots(startMs - 1, startMs + 1, nowMs, cfg).includes(startMs);
}
