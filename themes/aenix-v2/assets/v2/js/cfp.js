/* The AenixCon call for proposals (static/con/cfp.html): the page's own form,
   sent to the aemarket form named in data-aemarket-cfp. Published by
   partials/v2/scripts.html as /con/cfp-form.js with the aemarket address of
   data/aemarket.yaml.

   Track, format and topics take their options from aemarket's description
   at runtime, so the page never offers a choice the form does not accept.
   After a submission the page shows the thank-you text and the private link
   to change the proposal until the deadline. A closed form shows its
   closed message instead of the fields. */

import { session, syncFields, collect, check, showErrors, mountTurnstile, safeUrl, markupSchema } from "./aemarket.js";

function el(tag, attrs, text) {
  const e = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    e.setAttribute(k, v === true ? "" : v);
  });
  if (text) e.textContent = text;
  return e;
}

function requiredMark(on) {
  const s = el("span", { class: "cf-req", "aria-hidden": "true", "data-required-mark": true }, "*");
  s.hidden = !on;
  return s;
}

function chips(box, f) {
  const list = box.querySelector("[data-options]");
  if (!list) return;
  const picked = new Set(Array.from(list.querySelectorAll("input:checked")).map((i) => i.value));
  list.textContent = "";
  const radio = f.type === "select";
  (f.options || []).forEach((o) => {
    const lab = el("label", { class: "cf-chip" });
    lab.appendChild(el("input", { type: radio ? "radio" : "checkbox", name: f.key, value: o.value, checked: picked.has(o.value) }));
    lab.appendChild(el("span", {}, o.label || o.value));
    list.appendChild(lab);
  });
}

/* A field aemarket has and the page lacks. */
function render(f) {
  if (f.type === "speakers") return null;
  const id = `cf-${f.key}`;
  const err = el("p", { class: "cf-error", id: `${id}-err`, "data-error": true, "aria-live": "polite" });
  let box;
  if (f.type === "select" || f.type === "multiselect") {
    box = el("fieldset", { class: "cf-field cf-field--wide", "aria-describedby": `${id}-err` });
    const lg = el("legend", { class: "cf-label" }, `${f.label || f.key} `);
    lg.appendChild(requiredMark(f.required));
    box.appendChild(lg);
    box.appendChild(el("div", { class: "cf-chips", "data-options": true }));
    chips(box, f);
  } else if (f.type === "checkbox" || f.type === "consent") {
    box = el("div", { class: "cf-field" });
    const lab = el("label", { class: "cf-check" });
    lab.appendChild(el("input", { type: "checkbox", name: f.key, value: "true", "aria-describedby": `${id}-err` }));
    const span = el("span", {}, `${f.label || f.key} `);
    span.appendChild(requiredMark(f.required));
    lab.appendChild(span);
    box.appendChild(lab);
  } else {
    const area = f.type === "textarea";
    box = el("div", { class: `cf-field${area ? " cf-field--wide" : ""}` });
    const lab = el("label", { class: "cf-label", for: id }, `${f.label || f.key} `);
    lab.appendChild(requiredMark(f.required));
    box.appendChild(lab);
    const attrs = { class: `cf-input${area ? " cf-input--area" : ""}`, id, name: f.key, placeholder: f.placeholder, "aria-describedby": `${id}-err` };
    box.appendChild(area ? el("textarea", Object.assign(attrs, { rows: "5", maxlength: "3000" }))
      : el("input", Object.assign(attrs, { type: f.input_type || "text", inputmode: f.input_mode, autocomplete: f.autocomplete, maxlength: "200" })));
  }
  box.dataset.field = f.key;
  box.dataset.kind = f.type;
  if (f.required) box.dataset.required = "";
  box.appendChild(err);
  return box;
}

/* Co-speakers: a list the visitor grows up to the form's max_items. Inputs
   are named co.<n>.name, co.<n>.email and co.<n>.bio, numbered in order. */
function speakers(form, key) {
  const box = form.querySelector(`[data-field="${key}"]`);
  if (!box) return { setMax: () => {} };
  const list = box.querySelector("[data-speakers]");
  const add = box.querySelector("[data-speaker-add]");
  let max = 4;

  function renumber() {
    Array.from(list.children).forEach((group, i) => {
      group.querySelector("legend").textContent = `Co-speaker ${i + 1}`;
      group.querySelectorAll("[data-part]").forEach((sub) => {
        const part = sub.dataset.part;
        const id = `cf-${key}-${i}-${part}`;
        sub.dataset.field = `${key}.${i}.${part}`;
        const input = sub.querySelector("input, textarea");
        input.name = `${key}.${i}.${part}`;
        input.id = id;
        input.setAttribute("aria-describedby", `${id}-err`);
        sub.querySelector("label").setAttribute("for", id);
        sub.querySelector("[data-error]").id = `${id}-err`;
      });
      group.querySelector("[data-speaker-remove]").setAttribute("aria-label", `Remove co-speaker ${i + 1}`);
    });
    add.hidden = list.children.length >= max;
  }

  function part(name, label, type) {
    const sub = el("div", { class: `cf-field${name === "bio" ? " cf-field--wide" : ""}`, "data-part": name });
    sub.appendChild(el("label", { class: "cf-label" }, label));
    sub.appendChild(name === "bio"
      ? el("textarea", { class: "cf-input cf-input--area", rows: "3", maxlength: "2000" })
      : el("input", { class: "cf-input", type, maxlength: "200", autocomplete: "off", spellcheck: type === "email" ? "false" : null }));
    sub.appendChild(el("p", { class: "cf-error", "data-error": true, "aria-live": "polite" }));
    return sub;
  }

  add.addEventListener("click", () => {
    if (list.children.length >= max) return;
    const group = el("fieldset", { class: "cf-speaker" });
    group.appendChild(el("legend", { class: "cf-label" }));
    const grid = el("div", { class: "cf-grid" });
    grid.appendChild(part("name", "Name", "text"));
    grid.appendChild(part("email", "Email", "email"));
    grid.appendChild(part("bio", "Bio"));
    group.appendChild(grid);
    const remove = el("button", { class: "cf-remove", type: "button", "data-speaker-remove": true }, "Remove");
    remove.addEventListener("click", () => {
      group.remove();
      renumber();
      add.focus();
    });
    group.appendChild(remove);
    list.appendChild(group);
    renumber();
    group.querySelector("input").focus();
  });
  renumber();

  return { setMax: (n) => { max = n > 0 ? n : 4; renumber(); } };
}

function init() {
  const form = document.querySelector("form[data-aemarket-cfp]");
  if (!form) return;
  const slug = form.dataset.aemarketCfp;
  const msg = (k) => form.dataset[`msg${k[0].toUpperCase()}${k.slice(1)}`] || "";
  const msgs = { required: msg("required"), email: msg("email"), url: msg("address"), choice: msg("choice"), consent: msg("consent") };
  const submit = form.querySelector("[type=submit]");
  const idle = submit.textContent;
  const done = document.getElementById("cf-done");
  const status = form.querySelector("[data-form-status]");
  const co = speakers(form, "co");
  const sess = session(slug);
  let challenge = { value: () => "", reset: () => {} };
  let tried = false;

  function closed(text) {
    const p = el("p", { class: "cf-closed", role: "status" }, text || msg("send"));
    form.replaceWith(p);
  }

  sess.load().then((schema) => {
    if (schema.closed) { closed(schema.closed_message); return; }
    syncFields(form, schema, { render, options: chips });
    (schema.fields || []).forEach((f) => {
      if (f.type === "speakers") co.setMax(f.max_items);
      if (f.type === "consent" && f.label) {
        const label = form.querySelector(`[data-field="${f.key}"] [data-consent-label]`);
        if (label) label.textContent = f.label;
      }
    });
    challenge = mountTurnstile(form.querySelector("[data-turnstile-slot]"), schema, { theme: "dark" });
  }).catch(() => {
    status.textContent = msg("send");
  });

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
    submit.textContent = on ? msg("sending") : idle;
  }

  function fail() {
    busy(false);
    challenge.reset();
    status.textContent = msg("send");
    status.focus();
  }

  function showDone(b) {
    if (b.thank_you) done.querySelector("[data-done-text]").textContent = b.thank_you;
    const edit = safeUrl(b.edit_url);
    if (edit) {
      const text = done.querySelector("[data-edit-text]");
      text.textContent = b.edit_text || "";
      text.hidden = !b.edit_text;
      const a = done.querySelector("[data-edit-link]");
      a.href = edit;
      a.textContent = edit;
      done.querySelector("[data-edit]").hidden = false;
    }
    form.hidden = true;
    done.hidden = false;
    done.focus();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    tried = true;
    let schema = schemaNow();
    const first = showErrors(form, check(schema, collect(form, schema), msgs));
    if (first) { first.focus(); return; }
    busy(true);
    try {
      schema = await sess.load();
    } catch (err) {
      fail();
      return;
    }
    if (schema.closed) { closed(schema.closed_message); return; }
    const honeypot = form.querySelector(`[name="${CSS.escape(schema.honeypot_field || "_website")}"]`);
    const res = await sess.submit(collect(form, schema), { honeypot: honeypot ? honeypot.value : "", turnstile: challenge.value() });
    const b = res.body;
    if (res.status === 200 && b.ok) {
      // A proposal with an edit link stays here so the visitor can keep it.
      const next = !b.edit_url && safeUrl(b.redirect_url);
      if (next) { location.assign(next); return; }
      showDone(b);
      return;
    }
    if (res.status === 410) { closed((b.errors && b.errors._form) || schema.closed_message); return; }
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

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
