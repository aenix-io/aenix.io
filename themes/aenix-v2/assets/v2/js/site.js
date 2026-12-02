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
   Booking: the live zcal invite is framed only when the card comes near
   the viewport (zcal is slow to load); it fades in over a placeholder.
   The direct link under the card always works without it.
   ------------------------------------------------------------------ */
function initBooking() {
  document.querySelectorAll("[data-booking]").forEach((box) => {
    const load = () => {
      if (box.dataset.loaded) return;
      box.dataset.loaded = "true";
      const frame = document.createElement("iframe");
      frame.src = box.dataset.src;
      frame.title = "Book a discovery call with Ænix (zcal)";
      frame.loading = "lazy";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.addEventListener("load", () => box.classList.add("is-loaded"));
      box.appendChild(frame);
    };
    if (!("IntersectionObserver" in window)) { load(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); load(); }
    }, { rootMargin: "600px 0px" });
    io.observe(box);
  });
}

function init() {
  initTheme();
  initHeader();
  initTabs();
  initCarousels();
  initSpotlight();
  initSequences();
  initBooking();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
