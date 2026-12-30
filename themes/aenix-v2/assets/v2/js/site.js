/* Ænix 2026 — page behaviour. No dependencies; every feature is a progressive
   enhancement over server-rendered, usable HTML. */

const doc = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

/* ---------------------------------------------------------------------
   Theme toggle: dark default, light opt-in, stored per visitor.
   The switch grows as a circle from the toggle (View Transitions API);
   browsers without it, and reduced motion, switch instantly.
   ------------------------------------------------------------------ */
const THEME_COLORS = { dark: "#0b1020", light: "#ffffff" };

function applyTheme(theme) {
  doc.setAttribute("data-theme", theme);
  try { localStorage.setItem("aenix-theme", theme); } catch (e) { /* private mode */ }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", THEME_COLORS[theme]);
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(theme === "light"));
    btn.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
  });
}

function initTheme() {
  /* Legacy-theme pages carry the 2026 header without a toggle and are dark
     only: leave the stored choice alone there. */
  if (!document.querySelector("[data-theme-toggle]")) return;
  const current = doc.getAttribute("data-theme") === "light" ? "light" : "dark";
  applyTheme(current);
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = doc.getAttribute("data-theme") === "light" ? "dark" : "light";
      if (!document.startViewTransition || reduceMotion.matches) {
        applyTheme(next);
        return;
      }
      const r = btn.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      doc.classList.add("is-theme-switching");
      const vt = document.startViewTransition(() => applyTheme(next));
      vt.ready.then(() => {
        doc.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 560, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      });
      vt.finished.finally(() => doc.classList.remove("is-theme-switching"));
    });
  });
}

/* ---------------------------------------------------------------------
   Header: solid background once the page scrolls; dropdown panels;
   mobile sheet.
   ------------------------------------------------------------------ */
function initHeader() {
  const header = document.querySelector("[data-site-header]");
  if (!header) return;

  const sentinel = document.createElement("div");
  sentinel.setAttribute("aria-hidden", "true");
  sentinel.style.cssText = "position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none";
  document.body.prepend(sentinel);
  new IntersectionObserver(([entry]) => {
    header.classList.toggle("is-scrolled", !entry.isIntersecting);
  }).observe(sentinel);

  /* Disclosure dropdowns: click toggles, hover opens on fine pointers,
     Escape and outside clicks close. */
  const triggers = header.querySelectorAll("[data-menu-trigger]");
  let closeTimer;

  function close(trigger, focusBack) {
    const panel = document.getElementById(trigger.getAttribute("aria-controls"));
    trigger.setAttribute("aria-expanded", "false");
    if (panel) panel.dataset.open = "false";
    header.classList.remove("has-open-menu");
    doc.classList.remove("has-menu-open");
    if (focusBack) trigger.focus();
  }
  function closeAll(except) {
    triggers.forEach((t) => { if (t !== except && t.getAttribute("aria-expanded") === "true") close(t); });
  }
  function open(trigger) {
    closeAll(trigger);
    const panel = document.getElementById(trigger.getAttribute("aria-controls"));
    trigger.setAttribute("aria-expanded", "true");
    if (panel) panel.dataset.open = "true";
    header.classList.add("has-open-menu");
    doc.classList.add("has-menu-open");
  }

  triggers.forEach((trigger) => {
    const item = trigger.closest("[data-menu-item]");
    let hoverOpenedAt = 0;
    trigger.addEventListener("click", () => {
      const isOpen = trigger.getAttribute("aria-expanded") === "true";
      // A mouse that just opened the panel by hovering should not close it
      // with the click that naturally follows.
      if (isOpen && performance.now() - hoverOpenedAt < 600) return;
      isOpen ? close(trigger) : open(trigger);
    });
    if (item) {
      item.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        clearTimeout(closeTimer);
        if (trigger.getAttribute("aria-expanded") !== "true") hoverOpenedAt = performance.now();
        open(trigger);
      });
      item.addEventListener("pointerleave", (e) => {
        if (e.pointerType !== "mouse") return;
        closeTimer = setTimeout(() => close(trigger), 160);
      });
      item.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && trigger.getAttribute("aria-expanded") === "true") {
          e.stopPropagation();
          close(trigger, true);
        }
      });
      item.addEventListener("focusout", (e) => {
        if (!item.contains(e.relatedTarget)) close(trigger);
      });
    }
  });
  document.addEventListener("click", (e) => {
    // Anywhere outside the header, including the page scrim (body::after).
    if (!header.contains(e.target)) closeAll();
  });
  header.querySelectorAll("[data-menu-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = btn.closest(".nav-panel");
      const trigger = panel && header.querySelector(`[aria-controls="${panel.id}"]`);
      if (trigger) close(trigger, true);
    });
  });

  /* Mobile sheet uses <dialog> for focus trapping and Escape for free. */
  const sheet = document.querySelector("[data-mobile-menu]");
  const opener = header.querySelector("[data-mobile-open]");
  if (sheet && opener && typeof sheet.showModal === "function") {
    opener.addEventListener("click", () => {
      sheet.showModal();
      opener.setAttribute("aria-expanded", "true");
      doc.classList.add("has-modal");
    });
    const shut = () => {
      if (!sheet.open) return;
      sheet.dataset.closing = "true";
      const done = () => {
        sheet.removeAttribute("data-closing");
        sheet.close();
      };
      if (reduceMotion.matches) done();
      else setTimeout(done, 200);
    };
    sheet.addEventListener("close", () => {
      opener.setAttribute("aria-expanded", "false");
      doc.classList.remove("has-modal");
      opener.focus();
    });
    sheet.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
    sheet.querySelectorAll("[data-mobile-close]").forEach((b) => b.addEventListener("click", shut));
    sheet.addEventListener("click", (e) => { if (e.target === sheet) shut(); });
    sheet.querySelectorAll("a").forEach((a) => a.addEventListener("click", shut));
  }
}

/* ---------------------------------------------------------------------
   Tabs (WAI-ARIA tabs pattern) with a sliding indicator.
   ------------------------------------------------------------------ */
function initTabs() {
  document.querySelectorAll("[data-tabs]").forEach((root) => {
    const list = root.querySelector('[role="tablist"]');
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    const indicator = root.querySelector("[data-tab-indicator]");
    if (!list || !tabs.length) return;

    function moveIndicator(tab, instant) {
      if (!indicator) return;
      if (instant) indicator.style.transition = "none";
      indicator.style.width = `${tab.offsetWidth}px`;
      indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
      indicator.style.opacity = "1";
      if (instant) requestAnimationFrame(() => { indicator.style.transition = ""; });
    }

    function select(tab, focus) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) {
          panel.hidden = !on;
          if (on) panel.dataset.entering = "true";
        }
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduceMotion.matches ? "auto" : "smooth" });
      moveIndicator(tab);
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      if (panel) requestAnimationFrame(() => requestAnimationFrame(() => panel.removeAttribute("data-entering")));
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (e) => {
        let next;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });

    const active = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
    moveIndicator(active, true);
    root.classList.add("is-enhanced");
    new ResizeObserver(() => {
      const cur = tabs.find((t) => t.getAttribute("aria-selected") === "true");
      if (cur) moveIndicator(cur, true);
    }).observe(list);
  });
}

/* ---------------------------------------------------------------------
   Carousel: native scroll-snap track; buttons and dots drive it.
   ------------------------------------------------------------------ */
function initCarousels() {
  document.querySelectorAll("[data-carousel]").forEach((root) => {
    const track = root.querySelector("[data-carousel-track]");
    const slides = Array.from(track ? track.children : []);
    const prev = root.querySelector("[data-carousel-prev]");
    const next = root.querySelector("[data-carousel-next]");
    const dotsWrap = root.querySelector("[data-carousel-dots]");
    if (!track || slides.length < 2) return;

    const behavior = () => (reduceMotion.matches ? "auto" : "smooth");
    const step = () => slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
    const pageCount = () => Math.max(1, Math.round((track.scrollWidth - track.clientWidth) / step()) + 1);

    let dots = [];
    function buildDots() {
      if (!dotsWrap) return;
      const n = pageCount();
      if (dots.length === n) return;
      dotsWrap.innerHTML = "";
      dots = Array.from({ length: n }, (_, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "carousel__dot";
        b.setAttribute("aria-label", `Show quote ${i + 1} of ${n}`);
        b.addEventListener("click", () => track.scrollTo({ left: i * step(), behavior: behavior() }));
        dotsWrap.appendChild(b);
        return b;
      });
    }
    function sync() {
      const i = Math.round(track.scrollLeft / step());
      dots.forEach((d, j) => d.setAttribute("aria-current", j === i ? "true" : "false"));
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    }
    let raf;
    track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); }, { passive: true });
    prev && prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: behavior() }));
    next && next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: behavior() }));
    new ResizeObserver(() => { buildDots(); sync(); }).observe(track);
    buildDots();
    sync();
  });
}

/* ---------------------------------------------------------------------
   Card spotlight: a soft light follows the cursor (fine pointers only).
   ------------------------------------------------------------------ */
function initSpotlight() {
  if (!finePointer.matches) return;
  document.querySelectorAll("[data-spotlight]").forEach((card) => {
    let raf = 0;
    card.addEventListener("pointermove", (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
        raf = 0;
      });
    });
  });
}

/* ---------------------------------------------------------------------
   Sequence: steps light up one after another when the list scrolls in.
   ------------------------------------------------------------------ */
function initSequences() {
  const lists = document.querySelectorAll("[data-sequence]");
  if (!lists.length) return;
  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    lists.forEach((l) => l.classList.add("is-lit"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-lit");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.35 });
  lists.forEach((l) => { l.classList.add("is-armed"); io.observe(l); });
}

/* ---------------------------------------------------------------------
   Events: the page is built with the dates still ahead, but the site is
   not rebuilt daily. Hide what has ended since; when nothing is left,
   swap the list for the empty state.
   ------------------------------------------------------------------ */
function initEvents() {
  const root = document.querySelector("[data-events]");
  if (!root) return;
  const now = Date.now();
  const ended = (el) => {
    const t = Date.parse(el.dataset.eventEnd);
    return !Number.isNaN(t) && t <= now;
  };
  document.querySelectorAll("[data-event-end]").forEach((el) => {
    if (ended(el)) el.hidden = true;
  });
  const series = document.querySelector(".events-series");
  if (series && series.hidden) series.parentElement.classList.add("events-hero__grid--solo");
  const list = root.querySelector("[data-events-list]");
  if (list && !list.querySelector("[data-event-end]:not([hidden])")) {
    list.hidden = true;
    root.querySelector("[data-events-details]")?.setAttribute("hidden", "");
    root.querySelector("[data-events-empty]")?.removeAttribute("hidden");
  }
}

/* ---------------------------------------------------------------------
   Course enrolment: the Pipedrive form stays closed until asked for, so
   its loader (and reCAPTCHA) only run for people who want to enrol.
   Links to #enroll from other pages open it straight away.
   ------------------------------------------------------------------ */
function initEnrol() {
  const root = document.querySelector("[data-enrol]");
  if (!root) return;
  const btn = root.querySelector("[data-enrol-open]");
  const form = btn && document.getElementById(btn.getAttribute("aria-controls"));
  if (!form) return;
  const setOpen = (open) => {
    form.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  };
  btn.addEventListener("click", () => {
    const open = form.hidden;
    setOpen(open);
    if (open) {
      form.focus({ preventScroll: true });
      form.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "nearest" });
    }
  });
  const fromHash = () => { if (location.hash === `#${root.id}`) setOpen(true); };
  fromHash();
  window.addEventListener("hashchange", fromHash);
  // A second click on an in-page link to the section (e.g. "Become a
  // partner" → #apply) does not change the hash, so open on click too.
  document.querySelectorAll(`a[href="#${root.id}"]`).forEach((a) => {
    a.addEventListener("click", () => setOpen(true));
  });
}

/* ---------------------------------------------------------------------
   Search (Pagefind). The index is fetched only when the dialog opens.
   ⌘K / Ctrl+K or "/" opens it; arrows move through results, Enter opens.
   ------------------------------------------------------------------ */
function initSearch() {
  const dialog = document.querySelector("[data-search]");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const input = dialog.querySelector("[data-search-input]");
  const idle = dialog.querySelector("[data-search-idle]");
  const results = dialog.querySelector("[data-search-results]");
  const list = dialog.querySelector("[data-search-list]");
  const count = dialog.querySelector("[data-search-count]");
  const empty = dialog.querySelector("[data-search-empty]");
  const term = dialog.querySelector("[data-search-term]");
  const hint = dialog.querySelector("[data-search-hint]");
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  if (hint && !isMac) hint.textContent = "Ctrl K";
  let menuPages = [];
  try { menuPages = JSON.parse(dialog.querySelector("[data-search-pages]").textContent); } catch (e) { /* none */ }

  let pagefind = null;
  let failed = false;
  let opener = null;
  let active = -1;
  let seq = 0;

  async function loadIndex() {
    if (pagefind || failed) return pagefind;
    try {
      const url = "/pagefind/pagefind.js";
      pagefind = await import(url);
      await pagefind.options({ excerptLength: 0 });
      pagefind.init();
    } catch (e) {
      failed = true;
    }
    return pagefind;
  }

  function open(from) {
    opener = from || document.activeElement;
    dialog.showModal();
    doc.classList.add("has-modal");
    input.focus();
    input.select();
    loadIndex();
  }
  function shut() {
    if (!dialog.open) return;
    dialog.dataset.closing = "true";
    const done = () => { dialog.removeAttribute("data-closing"); dialog.close(); };
    if (reduceMotion.matches) done(); else setTimeout(done, 160);
  }
  dialog.addEventListener("close", () => {
    doc.classList.remove("has-modal");
    if (opener && opener.focus) opener.focus();
  });
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) shut(); });
  dialog.querySelectorAll("[data-search-close]").forEach((b) => b.addEventListener("click", shut));
  document.querySelectorAll("[data-search-open]").forEach((b) => b.addEventListener("click", () => open(b)));
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); dialog.open ? shut() : open(); }
    else if (e.key === "/" && !typing && !dialog.open) { e.preventDefault(); open(); }
  });

  function rows() { return Array.from(list.querySelectorAll(".search__row")); }
  function setActive(i) {
    const r = rows();
    if (!r.length) { active = -1; return; }
    active = (i + r.length) % r.length;
    r.forEach((el, j) => el.setAttribute("aria-selected", String(j === active)));
    r[active].scrollIntoView({ block: "nearest" });
    input.setAttribute("aria-activedescendant", r[active].id);
  }

  function render(items, q) {
    list.innerHTML = "";
    items.forEach((it, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "presentation");
      const a = document.createElement("a");
      a.className = "search__row";
      a.id = `search-row-${i}`;
      a.href = it.url;
      a.setAttribute("role", "option");
      a.setAttribute("aria-selected", "false");
      a.style.setProperty("--i", i);
      const span = document.createElement("span");
      span.textContent = it.title;
      a.appendChild(span);
      a.insertAdjacentHTML("beforeend", '<svg class="icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>');
      li.appendChild(a);
      list.appendChild(li);
    });
    const n = items.length;
    count.textContent = n === 1 ? "1 result" : `${n} results`;
    count.hidden = n === 0;
    empty.hidden = n !== 0;
    term.textContent = q;
    active = -1;
    input.removeAttribute("aria-activedescendant");
  }

  async function run(q) {
    const mine = ++seq;
    const query = q.trim();
    if (hint) hint.textContent = query ? "↵" : (isMac ? "⌘ K" : "Ctrl K");
    if (!query) { idle.hidden = false; results.hidden = true; return; }
    idle.hidden = true;
    results.hidden = false;
    const ql = query.toLowerCase();
    const seen = new Set();
    const found = [];
    menuPages.forEach((p) => {
      if (p.t.toLowerCase().includes(ql) && !seen.has(p.u)) { seen.add(p.u); found.push({ title: p.t, url: p.u }); }
    });
    const pf = await loadIndex();
    if (pf) {
      const search = await pf.debouncedSearch(query, {}, 140);
      if (search === null || mine !== seq) return;
      const data = await Promise.all(search.results.slice(0, 10).map((r) => r.data()));
      if (mine !== seq) return;
      data.forEach((d) => {
        const url = d.url.replace(/index\.html$/, "");
        if (seen.has(url)) return;
        seen.add(url);
        found.push({ title: (d.meta && d.meta.title) || url, url });
      });
    }
    render(found.slice(0, 8), query);
  }

  input.addEventListener("input", () => run(input.value));
  input.addEventListener("keydown", (e) => {
    // A search input spends Escape on clearing itself; here it closes.
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
    else if (e.key === "Enter") {
      const r = rows();
      const target = r[active >= 0 ? active : 0];
      if (target && !results.hidden) { e.preventDefault(); window.location.href = target.href; }
    }
  });
  dialog.querySelectorAll("[data-search-chip]").forEach((chip) => {
    chip.addEventListener("click", () => { input.value = chip.textContent.trim(); run(input.value); input.focus(); });
  });
}

/* ---------------------------------------------------------------------
   Lead form (the site's own; posts JSON to data/v2/contact.yaml
   form.endpoint). ?form=preview validates and sends nothing, so the form
   can be reviewed on deploy previews that have no API behind them.
   ------------------------------------------------------------------ */
function initLeadForm() {
  const card = document.querySelector("[data-contact-form]");
  if (!card) return;
  const form = card.querySelector("[data-lead-form]");
  const nativeBox = card.querySelector("[data-form-native]");
  if (!form || !nativeBox) return;
  const endpoint = form.dataset.endpoint || "";
  const preview = new URLSearchParams(location.search).get("form") === "preview";
  if (!endpoint && !preview) return;

  const msg = (k) => form.dataset[`msg${k[0].toUpperCase()}${k.slice(1)}`] || "";
  const status = form.querySelector("[data-lead-status]");
  const submit = form.querySelector(".lead-form__submit");
  const submitLabel = form.querySelector("[data-submit-label]");
  const done = card.querySelector("[data-lead-done]");
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let tried = false;
  let turnstileToken = "";

  // Cloudflare Turnstile (only when a site key is configured).
  const slot = form.querySelector("[data-turnstile-slot]");
  if (slot && form.dataset.turnstile) {
    loadTurnstile().then((ts) => ts.render(slot, {
      sitekey: form.dataset.turnstile,
      theme: doc.getAttribute("data-theme") === "light" ? "light" : "dark",
      callback: (tok) => { turnstileToken = tok; },
      "expired-callback": () => { turnstileToken = ""; },
    }));
  }

  function setError(name, text) {
    const field = form.querySelector(`[data-field="${name}"]`);
    if (!field) return;
    const err = field.querySelector(".lead-field__error");
    field.classList.toggle("is-invalid", !!text);
    field.querySelectorAll("input, textarea").forEach((el) => {
      if (text) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    });
    if (err) err.textContent = text || "";
  }

  function values() {
    const fd = new FormData(form);
    return {
      name: (fd.get("name") || "").toString().trim(),
      email: (fd.get("email") || "").toString().trim(),
      company: (fd.get("company") || "").toString().trim(),
      title: (fd.get("title") || "").toString().trim(),
      interests: fd.getAll("interests").map(String),
      size: (fd.get("size") || "").toString(),
      context: (fd.get("context") || "").toString().trim(),
      consent: fd.get("consent") === "yes",
      website: (fd.get("website") || "").toString(),
      timeZone: (Intl.DateTimeFormat().resolvedOptions().timeZone || ""),
    };
  }

  function validate(v) {
    const errors = {};
    ["name", "company", "title"].forEach((k) => { if (!v[k]) errors[k] = msg("required"); });
    if (!v.email) errors.email = msg("required");
    else if (!emailRe.test(v.email)) errors.email = msg("email");
    if (!v.size) errors.size = msg("size");
    if (!v.consent) errors.consent = msg("consent");
    ["name", "email", "company", "title", "interests", "size", "consent"].forEach((k) => setError(k, errors[k]));
    return errors;
  }

  form.addEventListener("input", () => { if (tried) validate(values()); });
  form.addEventListener("change", () => { if (tried) validate(values()); });

  function busy(on) {
    form.classList.toggle("is-sending", on);
    submit.disabled = on;
    submit.setAttribute("aria-busy", String(on));
    submitLabel.textContent = on ? msg("sending") : submitLabel.dataset.idle || submitLabel.textContent;
  }
  submitLabel.dataset.idle = submitLabel.textContent;

  function showDone() {
    form.hidden = true;
    done.hidden = false;
    done.querySelector("[data-lead-preview-note]").hidden = !preview;
    requestAnimationFrame(() => done.classList.add("is-in"));
    done.focus();
    if (!preview && typeof window.gtag === "function") {
      try { window.gtag("event", "generate_lead", { form_type: "discovery", method: "site_form", language: doc.lang || "en", page_path: location.pathname }); } catch (e) { /* never break */ }
    }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    tried = true;
    status.textContent = "";
    const v = values();
    const errors = validate(v);
    const first = Object.keys(errors)[0];
    if (first) {
      const el = form.querySelector(`[data-field="${first}"] input, [data-field="${first}"] textarea`);
      if (el) el.focus();
      return;
    }
    busy(true);
    if (preview) {
      await new Promise((r) => setTimeout(r, 700));
      busy(false);
      showDone();
      return;
    }
    const utm = window.aenixUTM || null;
    const payload = {
      kind: "Lead",
      spec: Object.assign({}, v, {
        source: { page: location.pathname, referrer: document.referrer || "", utm: utm ? { first: utm.first(), last: utm.last() } : {} },
      }),
    };
    try {
      const headers = { "content-type": "application/json" };
      if (turnstileToken) headers["x-turnstile-token"] = turnstileToken;
      const res = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify(payload), credentials: "omit" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { busy(false); showDone(); return; }
      if (res.status === 422 && data.fields) {
        Object.entries(data.fields).forEach(([k, t]) => setError(k, t));
      }
      throw new Error("send failed");
    } catch (err) {
      busy(false);
      status.textContent = msg("send");
      if (window.turnstile && slot) { try { window.turnstile.reset(slot); turnstileToken = ""; } catch (e2) { /* ignore */ } }
    }
  });
}

let turnstileReady = null;
function loadTurnstile() {
  if (!turnstileReady) {
    turnstileReady = new Promise((resolve) => {
      window.__aenixTs = () => resolve(window.turnstile);
      const sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__aenixTs&render=explicit";
      sc.async = true;
      document.head.appendChild(sc);
    });
  }
  return turnstileReady;
}

/* ---------------------------------------------------------------------
   Own booking (data/v2/contact.yaml booking.endpoint: GET {endpoint}/slots,
   POST {endpoint}). ?booking=preview shows demo slots and books nothing,
   for deploy previews that have no API behind them.
   ------------------------------------------------------------------ */
/* Time zone picker: a button with the zone and its current time; a popover
   with a search field and every zone with its GMT offset and local time.
   Opens upwards when there is no room below (the widget may be framed). */
function tzPicker(host, value, onChange) {
  const btn = host.querySelector(".tzp__btn"), pop = host.querySelector(".tzp__pop");
  const input = host.querySelector(".tzp__search"), list = host.querySelector(".tzp__list");
  const all = (Intl.supportedValuesOf && Intl.supportedValuesOf("timeZone")) || [];
  if (!all.includes("UTC")) all.push("UTC");
  if (value && !all.includes(value)) all.unshift(value);
  const label = (z) => z.replace(/_/g, " ");
  const norm = (s) => s.toLowerCase().replace(/[_\s/]+/g, "");
  const clock = (z, ms) => new Intl.DateTimeFormat("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);
  const offset = (z, ms) => {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: z, timeZoneName: "longOffset" }).formatToParts(ms).find((x) => x.type === "timeZoneName");
    const o = p ? p.value : "GMT";
    return o === "GMT" ? "GMT+00:00" : o;
  };
  let rows = [], active = -1;

  function paint() {
    btn.querySelector(".tzp__name").textContent = label(value);
    btn.querySelector(".tzp__now").textContent = `(${clock(value, Date.now())})`;
  }
  function render(q) {
    const ms = Date.now(), nq = norm(q || "");
    rows = all.map((z) => ({ z, off: offset(z, ms) }))
      .filter((r) => !nq || norm(r.z).includes(nq) || norm(r.off).includes(nq));
    list.innerHTML = rows.map((r, i) => `<li role="option" id="tzp-${i}" data-i="${i}" aria-selected="${r.z === value}" class="tzp__opt${r.z === value ? " is-current" : ""}"><span class="tzp__z">${label(r.z)}<small>(${r.off})</small></span><span class="tzp__t">${clock(r.z, ms)}</span></li>`).join("")
      || `<li class="tzp__empty">No matching time zone</li>`;
    active = rows.findIndex((r) => r.z === value);
    highlight();
  }
  function highlight() {
    list.querySelectorAll(".is-active").forEach((el) => el.classList.remove("is-active"));
    const el = active >= 0 && list.querySelector(`[data-i="${active}"]`);
    if (el) { el.classList.add("is-active"); el.scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", el.id); }
  }
  function open() {
    pop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    const below = window.innerHeight - btn.getBoundingClientRect().bottom;
    host.classList.toggle("tzp--up", below < 340 && btn.getBoundingClientRect().top > below);
    input.value = label(value);
    render("");
    const cur = list.querySelector(".is-current");
    if (cur) cur.scrollIntoView({ block: "center" });
    input.focus();
    input.select();
    document.addEventListener("pointerdown", outside, true);
  }
  function close(focus) {
    pop.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outside, true);
    if (focus) btn.focus();
  }
  function outside(e) { if (!host.contains(e.target)) close(false); }
  function choose(i) {
    const r = rows[i];
    if (!r) return;
    close(true);
    if (r.z !== value) { value = r.z; paint(); onChange(value); }
  }
  btn.addEventListener("click", () => (pop.hidden ? open() : close(true)));
  input.addEventListener("input", () => render(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (rows.length) { active = (active + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length; highlight(); }
    } else if (e.key === "Enter") { e.preventDefault(); choose(active < 0 ? 0 : active); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "Tab") close(false);
  });
  list.addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) choose(+li.dataset.i); });
  paint();
  setInterval(paint, 30000);
}

const TEAM = { tz: "Europe/Prague", days: [1, 2, 3, 4, 5], start: 9 * 60, end: 18 * 60, slot: 30, noticeH: 12, horizonD: 30 };
function tzParts(ms, tz) {
  const p = {};
  new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(new Date(ms)).forEach(({ type, value }) => { p[type] = value; });
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute };
}
function tzToUtc(y, m, d, h, min, tz) {
  const guess = Date.UTC(y, m - 1, d, h, min);
  const off = (t) => { const p = tzParts(t, tz); return (Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - Math.floor(t / 60000) * 60000) / 60000; };
  let t = guess - off(guess) * 60000;
  return guess - off(t) * 60000;
}
const ymdOf = (p) => `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
function demoSlots(fromMs, toMs, now) {
  const out = [];
  const lo = Math.max(fromMs, now + TEAM.noticeH * 3600000);
  const hi = Math.min(toMs, now + TEAM.horizonD * 86400000);
  for (let t = lo - 86400000; t <= hi + 86400000; t += 86400000) {
    const p = tzParts(t, TEAM.tz);
    const wd = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() || 7;
    if (!TEAM.days.includes(wd)) continue;
    for (let mm = TEAM.start; mm + TEAM.slot <= TEAM.end; mm += TEAM.slot) {
      const s = tzToUtc(p.y, p.m, p.d, Math.floor(mm / 60), mm % 60, TEAM.tz);
      if (s >= lo && s <= hi && !out.includes(s)) out.push(s);
    }
  }
  return out.sort((a, b) => a - b);
}

function initOwnBooking() {
  const card = document.querySelector("[data-booking-card]");
  const own = card && card.querySelector("[data-booking-own]");
  const root = own && own.querySelector("[data-bk]");
  if (!root) return false;
  const endpoint = (root.dataset.endpoint || "").replace(/\/+$/, "");
  const page = root.dataset.page || "discovery";
  const minutes = Number(root.dataset.minutes) || 0;
  // On a guest's change/cancel page the widget moves an existing booking.
  const reschedule = root.dataset.reschedule || "";
  const preview = new URLSearchParams(location.search).get("booking") === "preview";
  if (!endpoint && !preview) return false;

  const $ = (sel) => root.querySelector(sel);
  const msg = (k) => root.dataset[`msg${k[0].toUpperCase()}${k.slice(1)}`] || "";
  const pick = $("[data-bk-pick]"), formEl = $("[data-bk-form]"), done = $("[data-bk-done]");
  const monthLabel = $("[data-bk-month]"), daysEl = $("[data-bk-days]"), slotsEl = $("[data-bk-slots]");
  const dayLabel = $("[data-bk-day]"), note = $("[data-bk-note]"), tzSel = $("[data-bk-tz]");
  const prevBtn = $("[data-bk-prev]"), nextBtn = $("[data-bk-next]");
  const status = $("[data-bk-status]"), submitLabel = $("[data-bk-submit]"), submitBtn = formEl.querySelector(".lead-form__submit");
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  let tz = Intl.DateTimeFormat().resolvedOptions().timeZone || TEAM.tz;

  const now = Date.now();
  const today = tzParts(now, tz);
  let view = { y: today.y, m: today.m };
  const slots = new Set();
  const loaded = new Set();
  let selectedDay = "";
  let selectedSlot = 0;
  let tsToken = "";

  const fmt = (opts) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...opts });
  const dayKey = (ms) => ymdOf(tzParts(ms, tz));
  function byDay() {
    const map = new Map();
    [...slots].sort((a, b) => a - b).forEach((s) => {
      const k = dayKey(s);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(s);
    });
    return map;
  }

  async function load(y, m) {
    const key = `${y}-${m}`;
    if (loaded.has(key)) return;
    loaded.add(key);
    const first = new Date(Date.UTC(y, m - 1, 0));
    const last = new Date(Date.UTC(y, m, 1));
    const from = first.toISOString().slice(0, 10), to = last.toISOString().slice(0, 10);
    root.classList.add("is-loading");
    try {
      let list;
      if (preview) {
        await new Promise((r) => setTimeout(r, 250));
        list = demoSlots(Date.UTC(y, m - 1, 0), Date.UTC(y, m, 1, 23, 59), now);
      } else {
        const dur = minutes ? `&duration=${minutes}` : "";
        const url = reschedule
          ? `${endpoint}/bookings/${encodeURIComponent(reschedule)}/slots?from=${from}&to=${to}`
          : `${endpoint}/pages/${encodeURIComponent(page)}/slots?from=${from}&to=${to}${dur}`;
        const res = await fetch(url, { credentials: "omit" });
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.items)) throw new Error("slots");
        list = data.items.map((s) => Date.parse(s.spec.start));
      }
      list.forEach((s) => slots.add(s));
      note.hidden = true;
    } catch (e) {
      loaded.delete(key);
      note.textContent = msg("load");
      note.hidden = false;
    } finally {
      root.classList.remove("is-loading");
    }
  }

  function render() {
    const map = byDay();
    monthLabel.textContent = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(view.y, view.m - 1, 1));
    const firstWd = new Date(Date.UTC(view.y, view.m - 1, 1)).getUTCDay() || 7;
    const len = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
    const todayKey = ymdOf(tzParts(Date.now(), tz));
    let html = "";
    for (let i = 1; i < firstWd; i++) html += '<span class="bk__pad" aria-hidden="true"></span>';
    for (let d = 1; d <= len; d++) {
      const k = ymdOf({ y: view.y, m: view.m, d });
      const n = (map.get(k) || []).length;
      const label = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(Date.UTC(view.y, view.m - 1, d));
      const cls = ["bk__date", n ? "is-open" : "", k === selectedDay ? "is-selected" : "", k === todayKey ? "is-today" : ""].filter(Boolean).join(" ");
      html += `<button type="button" class="${cls}" data-day="${k}" ${n ? "" : "disabled"} aria-pressed="${k === selectedDay}" aria-label="${label}${n ? `, ${n} times` : ", no times"}">${d}</button>`;
    }
    daysEl.innerHTML = html;
    const maxView = tzParts(now + (TEAM.horizonD + 1) * 86400000, tz);
    prevBtn.disabled = view.y < today.y || (view.y === today.y && view.m <= today.m);
    nextBtn.disabled = view.y > maxView.y || (view.y === maxView.y && view.m >= maxView.m);
    renderTimes(map);
  }

  function renderTimes(map = byDay()) {
    const list = map.get(selectedDay) || [];
    slotsEl.innerHTML = "";
    if (!selectedDay) { dayLabel.textContent = ""; return; }
    const [y, m, d] = selectedDay.split("-").map(Number);
    dayLabel.textContent = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(Date.UTC(y, m - 1, d));
    list.forEach((s, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button" class="bk__slot" data-slot="${s}" style="--i:${i}">${fmt({ hour: "2-digit", minute: "2-digit" }).format(s)}</button>`;
      slotsEl.appendChild(li);
    });
    if (!list.length) { note.textContent = msg("none"); note.hidden = false; } else if (note.textContent === msg("none")) note.hidden = true;
  }

  async function show(y, m, autoselect) {
    view = { y, m };
    render();
    await load(y, m);
    if (autoselect) {
      const map = byDay();
      const first = [...map.keys()].find((k) => k.startsWith(`${y}-${String(m).padStart(2, "0")}`));
      if (first) selectedDay = first;
      else if (autoselect === "next" && view.m === today.m && view.y === today.y) {
        const nm = m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
        return show(nm.y, nm.m, true);
      }
    }
    render();
  }

  daysEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-day]");
    if (!b || b.disabled) return;
    selectedDay = b.dataset.day;
    render();
    const firstSlot = slotsEl.querySelector("button");
    if (firstSlot && window.matchMedia("(max-width: 767px)").matches) firstSlot.scrollIntoView({ block: "nearest", behavior: reduceMotion.matches ? "auto" : "smooth" });
  });
  prevBtn.addEventListener("click", () => { const p = view.m === 1 ? { y: view.y - 1, m: 12 } : { y: view.y, m: view.m - 1 }; show(p.y, p.m, true); });
  nextBtn.addEventListener("click", () => { const n = view.m === 12 ? { y: view.y + 1, m: 1 } : { y: view.y, m: view.m + 1 }; show(n.y, n.m, true); });
  tzPicker(tzSel, tz, (z) => { tz = z; selectedDay = ""; show(view.y, view.m, true); });

  const chosen = $("[data-bk-chosen]"), chosenTz = $("[data-bk-chosen-tz]");
  function whenText(ms) {
    const end = ms + (minutes || TEAM.slot) * 60000;
    return `${fmt({ weekday: "short", day: "numeric", month: "short" }).format(ms)} · ${fmt({ hour: "2-digit", minute: "2-digit" }).format(ms)}–${fmt({ hour: "2-digit", minute: "2-digit" }).format(end)}`;
  }
  slotsEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-slot]");
    if (!b) return;
    selectedSlot = +b.dataset.slot;
    chosen.textContent = whenText(selectedSlot);
    chosenTz.textContent = ` (${tz.replace(/_/g, " ")})`;
    pick.hidden = true;
    formEl.hidden = false;
    formEl.classList.remove("is-in");
    requestAnimationFrame(() => formEl.classList.add("is-in"));
    if (reschedule) {
      formEl.classList.add("bk__details--move");
      if (root.dataset.msgMove) submitLabel.textContent = root.dataset.msgMove;
      submitBtn.focus();
      return;
    }
    formEl.querySelector("#bk-name").focus();
    const ts = formEl.querySelector("[data-bk-ts]");
    const key = own.dataset.turnstile;
    if (key && ts && !ts.dataset.done) {
      ts.dataset.done = "1";
      loadTurnstile().then((t) => t.render(ts, { sitekey: key, theme: doc.getAttribute("data-theme") === "light" ? "light" : "dark", callback: (tok) => { tsToken = tok; } }));
    }
  });
  $("[data-bk-back]").addEventListener("click", () => { formEl.hidden = true; pick.hidden = false; status.textContent = ""; });

  function setErr(name, text) {
    const f = formEl.querySelector(`[data-field="${name}"]`);
    if (!f) return;
    f.classList.toggle("is-invalid", !!text);
    f.querySelectorAll("input,textarea").forEach((el) => (text ? el.setAttribute("aria-invalid", "true") : el.removeAttribute("aria-invalid")));
    const err = f.querySelector(".lead-field__error");
    if (err) err.textContent = text || "";
  }
  const lf = document.querySelector("[data-lead-form]");
  const m2 = (k) => (lf && lf.dataset[`msg${k[0].toUpperCase()}${k.slice(1)}`]) || "Fill in this field.";
  async function move() {
    status.textContent = "";
    formEl.classList.add("is-sending"); submitBtn.disabled = true;
    try {
      const res = await fetch(`${endpoint}/bookings/${encodeURIComponent(reschedule)}/actions/reschedule`, {
        method: "POST", credentials: "omit", headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "Booking", spec: { start: new Date(selectedSlot).toISOString() } }),
      });
      if (res.ok) { location.reload(); return; }
      formEl.classList.remove("is-sending"); submitBtn.disabled = false;
      if (res.status === 409) {
        slots.delete(selectedSlot); formEl.hidden = true; pick.hidden = false; render();
        note.textContent = msg("taken"); note.hidden = false; return;
      }
      status.textContent = msg("error");
    } catch (err) {
      formEl.classList.remove("is-sending"); submitBtn.disabled = false;
      status.textContent = msg("error");
    }
  }

  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (reschedule) { move(); return; }
    const fd = new FormData(formEl);
    const v = {
      name: String(fd.get("name") || "").trim(), email: String(fd.get("email") || "").trim(),
      company: String(fd.get("company") || "").trim(), notes: String(fd.get("notes") || "").trim(),
      consent: fd.get("consent") === "yes", website: String(fd.get("website") || ""),
    };
    const errs = {};
    ["name", "company"].forEach((k) => { if (!v[k]) errs[k] = m2("required"); });
    if (!v.email) errs.email = m2("required"); else if (!emailRe.test(v.email)) errs.email = m2("email");
    if (!v.consent) errs.consent = m2("consent");
    ["name", "email", "company", "consent"].forEach((k) => setErr(k, errs[k]));
    const first = Object.keys(errs)[0];
    if (first) { const el = formEl.querySelector(`[data-field="${first}"] input`); if (el) el.focus(); return; }

    status.textContent = "";
    formEl.classList.add("is-sending"); submitBtn.disabled = true;
    const idle = submitLabel.textContent; submitLabel.textContent = msg("sending");
    const finish = () => { formEl.classList.remove("is-sending"); submitBtn.disabled = false; submitLabel.textContent = idle; };
    try {
      let data;
      if (preview) { await new Promise((r) => setTimeout(r, 700)); data = { status: { phase: "DryRun" } }; }
      else {
        const utm = window.aenixUTM;
        const headers = { "content-type": "application/json" };
        if (tsToken) headers["x-turnstile-token"] = tsToken;
        const res = await fetch(`${endpoint}/bookings`, {
          method: "POST", credentials: "omit", headers,
          body: JSON.stringify({ kind: "Booking", spec: {
            page, start: new Date(selectedSlot).toISOString(), duration: minutes || undefined,
            guest: { name: v.name, email: v.email, company: v.company, notes: v.notes, timeZone: tz },
            consent: v.consent, website: v.website,
            source: { page: location.pathname, referrer: document.referrer || "", utm: utm ? { first: utm.first(), last: utm.last() } : {} },
          } }),
        });
        data = await res.json().catch(() => ({}));
        if (res.status === 409) {
          finish(); slots.delete(selectedSlot); formEl.hidden = true; pick.hidden = false; render();
          note.textContent = msg("taken"); note.hidden = false; return;
        }
        if (res.status === 422 && data.fields) Object.entries(data.fields).forEach(([k, t2]) => setErr(k.replace(/^guest\./, ""), t2));
        if (!res.ok) throw new Error("book");
      }
      finish();
      formEl.hidden = true;
      done.hidden = false;
      $("[data-bk-done-when]").textContent = `${whenText(selectedSlot)} (${tz.replace(/_/g, " ")})`;
      $("[data-bk-done-email]").textContent = v.email;
      const meet = $("[data-bk-meet]");
      const st = data.status || {};
      if (st.meetUrl) { meet.href = st.meetUrl; meet.hidden = false; }
      const invite = $("[data-bk-done-invite]");
      if (st.phase === "Pending" && invite.dataset.pending) invite.textContent = invite.dataset.pending;
      const manage = $("[data-bk-manage]");
      if (manage && st.manageUrl) { manage.href = st.manageUrl; manage.hidden = false; }
      $("[data-bk-preview-note]").hidden = !preview;
      requestAnimationFrame(() => done.classList.add("is-in"));
      done.focus();
      if (!preview && typeof window.gtag === "function") {
        try { window.gtag("event", "generate_lead", { form_type: "booking", method: "site_booking", language: doc.lang || "en", page_path: location.pathname }); } catch (e2) { /* never break */ }
      }
    } catch (err) {
      finish();
      status.textContent = msg("error");
    }
  });

  show(today.y, today.m, "next");
  return true;
}

/* 404: "Find another route" switches the scene to its backup state (CSS
   does the animation) and hands focus to the first route link. */
function initReroute() {
  document.querySelectorAll("[data-reroute]").forEach((scene) => {
    const go = scene.querySelector("[data-reroute-go]");
    const list = scene.querySelector("[data-reroute-list]");
    const room = scene.querySelector("[data-label-backup]");
    if (!go || !list) return;
    go.addEventListener("click", () => {
      scene.dataset.state = "backup";
      if (room) room.setAttribute("aria-label", room.dataset.labelBackup);
      go.hidden = true;
      list.hidden = false;
      const first = list.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    });
  });
}

/* The guest's change/cancel page on book.aenix.io (layouts/_default/v2-book.html):
   the call's time in the visitor's zone, cancel with a confirmation, and the
   booking widget in reschedule mode. */
function initManage() {
  const root = document.querySelector("[data-manage]");
  if (!root) return;
  const $ = (sel) => root.querySelector(sel);
  const api = (root.dataset.api || "").replace(/\/+$/, "");
  const token = root.dataset.token || "";
  const when = $("[data-manage-when]");
  if (when && when.dataset.start) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const s = Date.parse(when.dataset.start), e = Date.parse(when.dataset.end);
      const f = (o) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...o });
      when.textContent = `${f({ weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(s)} · ${f({ hour: "2-digit", minute: "2-digit" }).format(s)}–${f({ hour: "2-digit", minute: "2-digit" }).format(e)} (${tz.replace(/_/g, " ")})`;
    } catch (e) { /* keep the server's text */ }
  }
  const actions = $("[data-manage-actions]"), confirm = $("[data-manage-confirm]"), status = $("[data-manage-status]");
  const picker = document.querySelector("[data-manage-picker]");
  const moveBtn = $("[data-manage-move]");
  if (moveBtn && picker) moveBtn.addEventListener("click", () => {
    picker.hidden = false;
    moveBtn.hidden = true;
    picker.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
  });
  const cancelBtn = $("[data-manage-cancel]");
  if (cancelBtn) cancelBtn.addEventListener("click", () => { actions.hidden = true; confirm.hidden = false; status.textContent = ""; });
  const keep = $("[data-manage-keep]");
  if (keep) keep.addEventListener("click", () => { confirm.hidden = true; actions.hidden = false; });
  const yes = $("[data-manage-cancel-yes]");
  if (yes) yes.addEventListener("click", async () => {
    yes.disabled = true;
    try {
      const res = await fetch(`${api}/bookings/${encodeURIComponent(token)}/actions/cancel`, { method: "POST", credentials: "omit" });
      if (!res.ok && res.status !== 409) throw new Error("cancel");
      $("[data-manage-live]").hidden = true;
      if (picker) picker.hidden = true;
      $("[data-manage-cancelled]").hidden = false;
    } catch (e) {
      yes.disabled = false;
      status.textContent = root.dataset.msgError || "";
    }
  });
}

/* ---------------------------------------------------------------------
   Copy a value to the clipboard: [data-copy] buttons (brand guide swatches).
   The label inside ([data-copy-label]) says "Copied" for a moment and a
   polite live region ([data-copy-status]) announces it.
   ------------------------------------------------------------------ */
async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch (e) {
    /* Clipboard API missing or refused (embedded views, older browsers):
       fall back to a selected off-screen field. */
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;top:0;left:-9999px;opacity:0";
    document.body.append(field);
    field.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    field.remove();
    return ok;
  }
}

function initCopy() {
  const buttons = document.querySelectorAll("[data-copy]");
  if (!buttons.length) return;
  buttons.forEach((btn) => {
    const label = btn.querySelector("[data-copy-label]");
    const idle = label ? label.textContent : "";
    const scope = btn.closest("[data-copied]");
    const done = scope ? scope.dataset.copied : "Copied";
    const status = scope ? scope.querySelector("[data-copy-status]") : null;
    let timer;
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      if (!(await copyText(value))) return;
      btn.setAttribute("data-copied", "");
      if (label) label.textContent = done;
      if (status) status.textContent = `${done}: ${value}`;
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.removeAttribute("data-copied");
        if (label) label.textContent = idle;
      }, 1600);
    });
  });
}

function init() {
  initTheme();
  initHeader();
  initTabs();
  initCarousels();
  initSpotlight();
  initSequences();
  initEvents();
  initEnrol();
  initOwnBooking();
  initManage();
  initSearch();
  initLeadForm();
  initReroute();
  initCopy();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
