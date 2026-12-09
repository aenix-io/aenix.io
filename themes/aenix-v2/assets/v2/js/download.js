/* Resource download card (layouts/partials/v2/resource/form.html), loaded by
   the v2-resource layout only. Figma "Resource download form" states:
   Default, Invalid email, Confirmation.

   With no endpoint configured (data/v2/resources/download.yaml → form.endpoint)
   the Pipedrive form keeps taking requests and this script does nothing,
   except on ?form=preview: then the site's own form replaces the embed,
   validates and shows the confirmation without sending anything. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function initDownload() {
  const card = document.querySelector("[data-dl-card]");
  if (!card) return;
  const form = card.querySelector("[data-dl-form]");
  if (!form) return;
  const endpoint = form.dataset.endpoint || "";
  const preview = !endpoint && new URLSearchParams(location.search).get("form") === "preview";
  if (!endpoint && !preview) return;

  const embed = card.querySelector("[data-dl-embed]");
  if (preview) {
    if (embed) embed.hidden = true;
    form.hidden = false;
    card.classList.add("dl-form--native");
  }

  const step = card.querySelector("[data-dl-step]");
  const done = card.querySelector("[data-dl-done]");
  const field = form.querySelector("[data-dl-field]");
  const input = form.querySelector('input[name="email"]');
  const error = form.querySelector(".dl-field__error");
  const status = form.querySelector("[data-dl-status]");
  const submit = form.querySelector(".dl-form__submit");
  const label = form.querySelector("[data-dl-label]");
  const idle = label.textContent;
  let tried = false;

  function check() {
    const ok = EMAIL.test(input.value.trim());
    field.classList.toggle("is-invalid", !ok);
    if (ok) input.removeAttribute("aria-invalid");
    else input.setAttribute("aria-invalid", "true");
    error.textContent = ok ? "" : form.dataset.msgInvalid || "";
    return ok;
  }

  // Validate on submit first; after a failed try, re-check as the visitor types.
  input.addEventListener("input", () => { if (tried) check(); });

  function busy(on) {
    form.classList.toggle("is-sending", on);
    submit.disabled = on;
    submit.setAttribute("aria-busy", String(on));
    label.textContent = on ? form.dataset.msgSending || idle : idle;
  }

  function showDone() {
    step.hidden = true;
    done.hidden = false;
    card.setAttribute("aria-labelledby", "dl-done-title");
    done.querySelector("[data-dl-preview]").hidden = !preview;
    requestAnimationFrame(() => done.classList.add("is-in"));
    done.focus();
  }

  function lead() {
    if (typeof window.gtag !== "function") return;
    try {
      window.gtag("event", "generate_lead", {
        form_type: "lead-magnet",
        method: "site_form",
        language: document.documentElement.lang || "en",
        page_path: location.pathname,
      });
    } catch (e) { /* never break the page */ }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    tried = true;
    status.hidden = true;
    if (!check()) { input.focus(); return; }
    busy(true);
    if (preview) {
      await new Promise((r) => setTimeout(r, 600));
      busy(false);
      showDone();
      return;
    }
    const utm = window.aenixUTM || null;
    const fd = new FormData(form);
    const payload = {
      email: input.value.trim(),
      website: (fd.get("website") || "").toString(),
      resource: card.dataset.resource || "",
      page: location.pathname,
      referrer: document.referrer || "",
      utm: utm ? { first: utm.first(), last: utm.last() } : {},
    };
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "omit",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error("send failed");
      lead();
      // Same-site redirect only (the thank-you page), never an arbitrary URL.
      if (typeof data.redirect === "string" && data.redirect.charAt(0) === "/" && data.redirect.charAt(1) !== "/") {
        location.assign(data.redirect);
        return;
      }
      busy(false);
      showDone();
    } catch (err) {
      busy(false);
      status.hidden = false;
    }
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initDownload);
else initDownload();
