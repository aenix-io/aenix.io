/* Resource download card (layouts/partials/v2/resource/form.html), loaded by
   the v2-resource layout only. Figma "Resource download form" states:
   Default, Invalid email, Confirmation.

   The e-mail goes to the aemarket form named like the resource
   (data/aemarket.yaml; fields email and the hidden asset), which records
   the lead. On success the visitor goes to /resources/<slug>/thank-you/,
   the page with the file, unless the form in aemarket sets its own
   redirect. ?form=preview checks the address and shows the confirmation
   without sending anything. */

import { session, collect, check, showErrors, mountTurnstile, safeUrl } from "./aemarket.js";

function initDownload() {
  const card = document.querySelector("[data-dl-card]");
  if (!card) return;
  const form = card.querySelector("[data-dl-form]");
  if (!form) return;
  const slug = form.dataset.aemarket || card.dataset.resource || "";
  const preview = new URLSearchParams(location.search).get("form") === "preview";

  const step = card.querySelector("[data-dl-step]");
  const done = card.querySelector("[data-dl-done]");
  const failed = form.querySelector("[data-dl-failed]");
  const submit = form.querySelector(".dl-form__submit");
  const label = form.querySelector("[data-dl-label]");
  const idle = label.textContent;
  const invalid = form.dataset.msgInvalid || "";
  const msgs = { required: invalid, email: invalid, url: invalid, choice: invalid, consent: invalid };
  const local = { fields: [{ key: "email", type: "email", required: true }] };
  const sess = session(slug);
  let challenge = { value: () => "", reset: () => {} };
  let tried = false;

  if (!preview) {
    sess.load().then((schema) => {
      if (schema.closed) { closed(schema.closed_message); return; }
      challenge = mountTurnstile(form.querySelector("[data-dl-turnstile]"), schema, { appearance: "interaction-only" });
    }).catch(() => { /* tried again on submit, which reports a failure */ });
  }

  const schemaNow = () => sess.schema || local;
  const validate = () => {
    const schema = schemaNow();
    const answers = collect(form, schema);
    return { answers, first: showErrors(form, check(schema, answers, msgs)) };
  };
  // Validate on submit first; after a failed try, re-check as the visitor types.
  form.addEventListener("input", () => { if (tried) validate(); });

  function busy(on) {
    form.classList.toggle("is-sending", on);
    submit.disabled = on;
    submit.setAttribute("aria-busy", String(on));
    label.textContent = on ? form.dataset.msgSending || idle : idle;
  }

  function closed(text) {
    const p = document.createElement("p");
    p.className = "dl-form__status";
    p.setAttribute("role", "status");
    p.textContent = text || "";
    form.replaceWith(p);
  }

  function showDone() {
    step.hidden = true;
    done.hidden = false;
    card.setAttribute("aria-labelledby", "dl-done-title");
    done.querySelector("[data-dl-preview]").hidden = !preview;
    requestAnimationFrame(() => done.classList.add("is-in"));
    done.focus();
  }

  function fail() {
    busy(false);
    challenge.reset();
    failed.hidden = false;
    failed.setAttribute("role", "alert");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    tried = true;
    failed.hidden = true;
    let { first } = validate();
    if (first) { first.focus(); return; }
    busy(true);
    if (preview) {
      await new Promise((r) => setTimeout(r, 600));
      busy(false);
      showDone();
      return;
    }
    let schema;
    try {
      schema = await sess.load();
    } catch (err) {
      fail();
      return;
    }
    if (schema.closed) { closed(schema.closed_message); return; }
    const honeypot = form.querySelector(`[name="${CSS.escape(schema.honeypot_field || "_website")}"]`);
    const answers = collect(form, schema);
    // The hidden asset names the resource; send this page's slug explicitly.
    if ((schema.fields || []).some((f) => f.key === "asset")) answers.asset = card.dataset.resource || slug;
    const res = await sess.submit(answers, { honeypot: honeypot ? honeypot.value : "", turnstile: challenge.value() });
    const b = res.body;
    if (res.status === 200 && b.ok) {
      // The thank-you page holds the file and counts the lead
      // (static/js/aenix-events.js), so this page sends no event.
      showDone();
      const next = safeUrl(b.redirect_url) || safeUrl(form.dataset.thankYou);
      if (next) location.assign(next);
      return;
    }
    if (res.status === 410) { closed((b.errors && b.errors._form) || schema.closed_message); return; }
    if (res.status === 422 && b.errors) {
      busy(false);
      challenge.reset();
      first = showErrors(form, b.errors);
      if (first) first.focus();
      return;
    }
    fail();
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initDownload);
else initDownload();
