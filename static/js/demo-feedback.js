/*
 * Ænix Platform demo: feedback popup.
 *
 * The /demo/ landing opens the Marketplace demo (/demo-app/) in a new tab.
 * After a short look around, this asks whether the demo was useful and
 * offers two ways on: back to the site, or book a call. It can always be
 * closed (button or Esc) and stays closed for the rest of the tab session.
 *
 * Injected into static/demo-app/index.html and 404.html by
 * scripts/harden-static-apps.py, so a demo refresh keeps it. Self-contained:
 * the markup lives in a shadow root, so the app's CSS can't reach it and its
 * styles can't leak into the app.
 */
(function () {
  "use strict";

  var KEY = "aenix-demo-feedback";
  var DELAY_MS = 10000;
  var COPY = {
    title: "Did you like the demo?",
    close: "Close",
    home: { label: "Back to home", url: "/" },
    call: { label: "Book a call", url: "/contact/" }
  };

  if (window.top !== window) return; // embedded demo: no popup
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) { /* private mode */ }

  function remember() {
    try { sessionStorage.setItem(KEY, "1"); } catch (e) { /* private mode */ }
  }

  // Document-level pieces: @font-face and @property don't work inside a
  // shadow root, so they go into the page head once.
  function addGlobalStyles() {
    if (document.getElementById(KEY + "-global")) return;
    var s = document.createElement("style");
    s.id = KEY + "-global";
    s.textContent =
      '@font-face{font-family:"Aenix Popup Sans";font-style:normal;font-weight:200 1000;font-display:swap;' +
      'src:url("/v2/fonts/nunito-sans-var-latin.woff2") format("woff2");' +
      'unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}' +
      '@property --aenix-popup-angle{syntax:"<angle>";inherits:true;initial-value:0deg}';
    document.head.appendChild(s);
  }

  var CSS = [
    ":host{all:initial;position:fixed;right:24px;bottom:24px;z-index:9000;",
    "font-family:'Aenix Popup Sans',system-ui,-apple-system,'Segoe UI',sans-serif;",
    "--blue:#0971eb;--cyan:#01a5ff;--violet:#661be1;--night:#0a1022;--aenix-popup-angle:0deg}",
    ".card{position:relative;box-sizing:border-box;width:340px;max-width:calc(100vw - 32px);border-radius:18px;color:#fff;",
    "opacity:0;transform:translateY(16px) scale(.98);filter:blur(6px);",
    "transition:opacity .6s cubic-bezier(.16,1,.3,1),transform .8s cubic-bezier(.16,1,.3,1),filter .6s cubic-bezier(.16,1,.3,1)}",
    ".card.is-in{opacity:1;transform:none;filter:none}",
    ".card.is-out{opacity:0;transform:translateY(10px) scale(.98);transition-duration:.25s}",
    /* gradient ring + glow travelling around the card (Nordcraft prompt-bar recipe, brand colours) */
    ".card::before,.card::after{content:'';position:absolute;pointer-events:none;border-radius:inherit;",
    "background:conic-gradient(from var(--aenix-popup-angle),var(--cyan),var(--blue) 18%,rgba(102,27,225,.95) 32%,rgba(9,113,235,.18) 48%,rgba(9,113,235,.18) 78%,var(--cyan));",
    "animation:spin 6s linear infinite}",
    ".card::after{inset:0;padding:1.5px;z-index:1;",
    "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;",
    "mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}",
    ".panel{position:relative;padding:20px 20px 20px 22px;border-radius:inherit;",
    "background:rgba(10,16,34,.92);-webkit-backdrop-filter:blur(20px) saturate(1.6);backdrop-filter:blur(20px) saturate(1.6);",
    "box-shadow:0 18px 48px rgba(2,6,20,.55),0 2px 8px rgba(2,6,20,.35)}",
    ".card::before{inset:-14px;filter:blur(18px);opacity:.38;z-index:-1}",
    "@keyframes spin{to{--aenix-popup-angle:360deg}}",
    ".close{position:absolute;z-index:2;top:10px;right:10px;width:32px;height:32px;display:grid;place-items:center;",
    "border:0;border-radius:999px;background:transparent;color:rgba(255,255,255,.72);cursor:pointer;",
    "transition:background-color .2s,color .2s}",
    ".close:hover{background:rgba(255,255,255,.1);color:#fff}",
    ".close:focus-visible,.btn:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}",
    ".title{margin:0 40px 16px 0;font-size:19px;line-height:1.3;font-weight:800;letter-spacing:-.01em}",
    ".actions{display:flex;gap:10px;flex-wrap:wrap}",
    ".btn{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;",
    "border-radius:999px;font:inherit;font-size:15px;line-height:20px;font-weight:800;text-decoration:none;white-space:nowrap;",
    "transition:background-color .2s,border-color .2s,transform .2s cubic-bezier(.16,1,.3,1)}",
    ".btn:active{transform:scale(.97)}",
    ".btn--ghost{color:#fff;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.04)}",
    ".btn--ghost:hover{border-color:rgba(255,255,255,.4);background:rgba(255,255,255,.08)}",
    ".btn--primary{color:#fff;border:1px solid transparent;background:var(--blue);box-shadow:0 6px 18px rgba(9,113,235,.45)}",
    ".btn--primary:hover{background:#1a7ff5}",
    "@media (max-width:480px){:host{right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:16px}.card{width:auto;max-width:none}}",
    "@media (prefers-reduced-motion:reduce){.card{transform:none;filter:none;transition:opacity .3s linear}",
    ".card::before,.card::after{animation:none}.btn{transition:none}}"
  ].join("");

  var CLOSE_ICON =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
    'stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function show() {
    try { if (sessionStorage.getItem(KEY)) return; } catch (e) { /* private mode */ }
    addGlobalStyles();

    var host = document.createElement("div");
    host.id = KEY;
    var root = host.attachShadow({ mode: "open" });
    root.innerHTML =
      "<style>" + CSS + "</style>" +
      '<section class="card" role="dialog" aria-modal="false" aria-labelledby="t"><div class="panel">' +
      '<button class="close" type="button" aria-label="' + COPY.close + '">' + CLOSE_ICON + "</button>" +
      '<h2 class="title" id="t">' + COPY.title + "</h2>" +
      '<div class="actions">' +
      '<a class="btn btn--ghost" href="' + COPY.home.url + '">' + COPY.home.label + "</a>" +
      '<a class="btn btn--primary" href="' + COPY.call.url + '">' + COPY.call.label + "</a>" +
      "</div></div></section>";
    document.body.appendChild(host);

    var card = root.querySelector(".card");
    function dismiss() {
      remember();
      card.classList.remove("is-in");
      card.classList.add("is-out");
      setTimeout(function () { host.remove(); }, 300);
    }
    root.querySelector(".close").addEventListener("click", dismiss);
    root.querySelectorAll(".btn").forEach(function (a) { a.addEventListener("click", remember); });
    card.addEventListener("keydown", function (e) { if (e.key === "Escape") dismiss(); });

    requestAnimationFrame(function () { requestAnimationFrame(function () { card.classList.add("is-in"); }); });
  }

  function start() { setTimeout(show, DELAY_MS); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
