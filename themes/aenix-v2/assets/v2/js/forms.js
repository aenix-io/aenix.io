/* The site's own forms sent to aemarket: the contact form
   (partials/v2/lead-form.html) and the forms of partials/v2/aemarket-form.html
   (partner application, course enrolment, architecture review). Markup:
   <form data-aemarket-form="<slug>">, fields as described in aemarket.js.

   ?form=preview checks the answers and sends nothing, so deploy previews,
   whose origin aemarket does not allow, can still show every state. */

import { session, syncFields, collect, check, showErrors, mountTurnstile, safeUrl, markupSchema } from "./aemarket.js";

const doc = document.documentElement;

function el(tag, attrs, text) {
  const e = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    e.setAttribute(k, v === true ? "" : v);
  });
  if (text) e.textContent = text;
  return e;
}

/* A field the markup lacks, in the markup of partials/v2/aemarket-form.html. */
function renderField(form, f) {
  const id = `${form.id || "af"}-${f.key}`;
  const req = () => {
    const s = el("span", { "aria-hidden": "true", "data-required-mark": true }, "*");
    s.hidden = !f.required;
    return s;
  };
  const err = el("p", { class: "lead-field__error", id: `${id}-err`, "data-error": true, "aria-live": "polite" });
  let box;
  if (f.type === "select" || f.type === "multiselect") {
    box = el("fieldset", { class: "lead-field lead-field--group lead-field--full", "aria-describedby": `${id}-err` });
    const lg = el("legend", { class: "lead-field__label" }, `${f.label || f.key} `);
    lg.appendChild(req());
    box.appendChild(lg);
    box.appendChild(el("div", { class: "lead-chips", "data-options": true }));
    choiceOptions(box, f);
  } else if (f.type === "checkbox" || f.type === "consent") {
    box = el("div", { class: "lead-field lead-field--full" });
    const lab = el("label", { class: "lead-check" });
    lab.appendChild(el("input", { type: "checkbox", name: f.key, value: "true", "aria-describedby": `${id}-err` }));
    const span = el("span", {}, `${f.label || f.key} `);
    span.appendChild(req());
    lab.appendChild(span);
    box.appendChild(lab);
  } else if (f.type === "speakers") {
    return null; // only the CFP page has co-speakers
  } else {
    const area = f.type === "textarea";
    box = el("div", { class: `lead-field${area ? " lead-field--full" : ""}` });
    const lab = el("label", { class: "lead-field__label", for: id }, `${f.label || f.key} `);
    lab.appendChild(req());
    box.appendChild(lab);
    const attrs = {
      class: `lead-field__control${area ? " lead-field__control--area" : ""}`, id, name: f.key,
      placeholder: f.placeholder, "aria-describedby": `${id}-err`, "aria-required": f.required ? "true" : null,
    };
    box.appendChild(area ? el("textarea", Object.assign(attrs, { rows: "3", maxlength: "3000" }))
      : el("input", Object.assign(attrs, { type: f.input_type || "text", inputmode: f.input_mode, autocomplete: f.autocomplete, maxlength: "200" })));
  }
  box.dataset.field = f.key;
  box.dataset.kind = f.type;
  if (f.required) box.dataset.required = "";
  box.appendChild(err);
  return box;
}

/* Options of a choice field as chips: radios for a select, checkboxes for
   a multiselect. Keeps what the visitor already picked. */
function choiceOptions(box, f) {
  const list = box.querySelector("[data-options]") || box.querySelector(".lead-chips");
  if (!list) return;
  const picked = new Set(Array.from(list.querySelectorAll("input:checked")).map((i) => i.value));
  list.textContent = "";
  const radio = f.type === "select";
  (f.options || []).forEach((o) => {
    const lab = el("label", { class: `lead-chip${radio ? " lead-chip--radio" : ""}` });
    lab.appendChild(el("input", { type: radio ? "radio" : "checkbox", name: f.key, value: o.value, checked: picked.has(o.value) }));
    lab.appendChild(el("span", {}, o.label || o.value));
    list.appendChild(lab);
  });
}

function initForm(form) {
  const slug = form.dataset.aemarketForm;
  const preview = new URLSearchParams(location.search).get("form") === "preview";
  const msg = (k) => form.dataset[`msg${k[0].toUpperCase()}${k.slice(1)}`] || "";
  const msgs = { required: msg("required"), email: msg("email"), url: msg("address") || msg("required"), choice: msg("choice") || msg("required"), consent: msg("consent") || msg("required") };
  const submit = form.querySelector("[type=submit]");
  const label = form.querySelector("[data-submit-label]") || submit;
  const idle = label.textContent;
  const done = form.dataset.done ? document.getElementById(form.dataset.done) : null;
  const slot = form.querySelector("[data-turnstile-slot]");
  const sess = session(slug);
  let challenge = { value: () => "", reset: () => {} };
  let tried = false;

  function closedNotice(text) {
    const p = el("p", { class: "lead-form__closed", role: "status" }, text);
    form.replaceWith(p);
  }

  if (!preview) {
    sess.load().then((schema) => {
      if (schema.closed) { closedNotice(schema.closed_message || msg("send")); return; }
      syncFields(form, schema, { render: (f) => renderField(form, f), options: choiceOptions });
      challenge = mountTurnstile(slot, schema);
    }).catch(() => { /* tried again on submit, which reports a failure */ });
  }

  const schemaNow = () => sess.schema || markupSchema(form);
  const recheck = () => {
    if (!tried) return;
    const schema = schemaNow();
    showErrors(form, check(schema, collect(form, schema), msgs));
  };
  form.addEventListener("input", recheck);
  form.addEventListener("change", recheck);

  function busy(on) {
    form.classList.toggle("is-sending", on);
    submit.disabled = on;
    submit.setAttribute("aria-busy", String(on));
    label.textContent = on ? msg("sending") || idle : idle;
  }

  function showDone(body) {
    form.hidden = true;
    if (!done) return;
    const server = done.querySelector("[data-done-server]");
    if (server && body && body.thank_you && !server.textContent) server.textContent = body.thank_you;
    const note = done.querySelector("[data-preview-note]");
    if (note) note.hidden = !preview;
    done.hidden = false;
    requestAnimationFrame(() => done.classList.add("is-in"));
    done.focus();
    if (!preview && typeof window.gtag === "function") {
      try {
        window.gtag("event", "generate_lead", { form_type: slug, method: "site_form", language: doc.lang || "en", page_path: location.pathname });
      } catch (e) { /* never break the page */ }
    }
  }

  function fail(text) {
    busy(false);
    challenge.reset();
    const status = form.querySelector("[data-form-status]");
    if (status) { status.textContent = text || msg("send"); status.focus(); }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    tried = true;
    let schema = schemaNow();
    let answers = collect(form, schema);
    const first = showErrors(form, check(schema, answers, msgs));
    if (first) { first.focus(); return; }
    busy(true);
    if (preview) {
      await new Promise((r) => setTimeout(r, 600));
      busy(false);
      showDone(null);
      return;
    }
    try {
      schema = await sess.load();
    } catch (err) {
      fail();
      return;
    }
    if (schema.closed) { closedNotice(schema.closed_message || msg("send")); return; }
    answers = collect(form, schema);
    const honeypot = form.querySelector(`[name="${CSS.escape(schema.honeypot_field || "_website")}"]`);
    const res = await sess.submit(answers, { honeypot: honeypot ? honeypot.value : "", turnstile: challenge.value() });
    const b = res.body;
    if (res.status === 200 && b.ok) {
      const next = safeUrl(b.redirect_url) || safeUrl(form.dataset.thankYou);
      if (next) { location.assign(next); return; }
      busy(false);
      showDone(b);
      return;
    }
    if (res.status === 410) {
      closedNotice((b.errors && b.errors._form) || schema.closed_message || msg("send"));
      return;
    }
    if (res.status === 422 && b.errors) {
      busy(false);
      challenge.reset();
      const bad = showErrors(form, b.errors, msg("send"));
      if (bad) bad.focus();
      return;
    }
    fail();
  });
}

export function initForms() {
  document.querySelectorAll("form[data-aemarket-form]").forEach(initForm);
}
