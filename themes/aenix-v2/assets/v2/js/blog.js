/* Ænix blog (Figma "02 · Blog"): the format filter and numbered
   pages on /blog/ and the topic pages, the mobile topic picker, and on
   articles the "On this page" box, scrolling tables and the quiz. Bundled by
   partials/v2/scripts.html on blog pages only.

   Everything here enhances server-rendered HTML that already works: the grid
   is Hugo's paginator (/blog/page/N/), topic chips are links. With JavaScript the list reads /blog/index.json
   (layouts/_default/v2-blog.json.json) and keeps its state in the URL:
   ?format=tutorials&page=2. */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const PER_PAGE = 12;
const FORMATS = ["all", "articles", "tutorials", "news"];
const NOUN = { all: "posts", articles: "articles", tutorials: "tutorials", news: "news posts" };
const LABEL = { all: "", articles: "Articles", tutorials: "Tutorials", news: "News" };
/* Page links open at the filters (Figma §3.2), as partials/v2/blog/results.html draws them. */
const RESULTS_HASH = "#blog-results";
/* Keep in step with v2/blog/card.html. */
const COVER_SIZES = "(min-width: 1296px) 400px, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw";

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ESC[c]);
/* Same as partials/v2/nobr.html: hyphenated words never break at a line end. */
const nobr = (s) => esc(s).replace(/(\S+-\S+)/g, '<span class="nobr">$1</span>');

let indexPromise = null;
function loadIndex(url) {
  if (!indexPromise) {
    indexPromise = fetch(url, { credentials: "same-origin" })
      .then((r) => {
        if (!r.ok) throw new Error(`blog index: HTTP ${r.status}`);
        return r.json();
      })
      .catch((err) => {
        indexPromise = null;
        throw err;
      });
  }
  return indexPromise;
}

/* The same cursor light as site.js, for cards this module draws. */
function bindSpotlight(root) {
  if (!finePointer.matches) return;
  root.querySelectorAll("[data-spotlight]:not([data-spot-bound])").forEach((card) => {
    card.setAttribute("data-spot-bound", "");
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

/* Mirrors partials/v2/blog/page-numbers.html: 0 is a gap. */
function pageNumbers(n, t) {
  if (t <= 7) return Array.from({ length: t }, (_, i) => i + 1);
  let lo = n - 1;
  let hi = n + 1;
  if (n <= 3) { lo = 2; hi = 4; }
  if (n >= t - 2) { lo = t - 3; hi = t - 1; }
  const out = [];
  let prev = 0;
  for (let i = 1; i <= t; i += 1) {
    if (i === 1 || i === t || (i >= lo && i <= hi)) {
      if (i - prev > 1) out.push(0);
      out.push(i);
      prev = i;
    }
  }
  return out;
}

/* ---------------------------------------------------------------------
   Result list: /blog/ and /blog/topics/<slug>/
   ------------------------------------------------------------------ */
function initList(list) {
  const grid = list.querySelector("[data-blog-grid]");
  const pagesNav = list.querySelector("[data-blog-pages]");
  const pagesList = pagesNav && pagesNav.querySelector("ul");
  const status = list.querySelector("[data-blog-status]");
  const empty = list.querySelector("[data-blog-empty]");
  const featured = document.querySelector("[data-blog-featured]");
  const filters = document.querySelector(".blog-filters");
  const formatButtons = Array.from(document.querySelectorAll("[data-blog-format]"));
  const chips = formatButtons.filter((b) => b.classList.contains("blog-chip--format"));

  const base = list.dataset.base || "/blog/";
  const topic = list.dataset.topic || "";
  const topicLabel = list.dataset.topicLabel || "";
  const seriesKeys = (list.dataset.series || "").split(" ").filter(Boolean);
  const pinned = list.dataset.pinned || "";
  const level = Number(list.dataset.level) || 3;

  /* /blog/?topic=ai-gpu (the shareable form in the design notes) opens the
     topic page, which is the same list. */
  const q0 = new URLSearchParams(window.location.search);
  if (!topic && q0.get("topic")) {
    const slug = q0.get("topic");
    const link = document.querySelector(`.blog-chips a[href$="/topics/${CSS.escape(slug)}/"]`);
    if (link) {
      q0.delete("topic");
      const rest = q0.toString();
      window.location.replace(link.getAttribute("href") + (rest ? `?${rest}` : ""));
      return;
    }
  }

  function readURL() {
    const q = new URLSearchParams(window.location.search);
    let format = q.get("format");
    if (!FORMATS.includes(format)) format = "all";
    let page = parseInt(q.get("page"), 10);
    if (!(page > 0)) {
      const m = window.location.pathname.slice(base.length).match(/^page\/(\d+)\/?$/);
      page = m ? Number(m[1]) : 1;
    }
    return { format, page };
  }

  const state = { ...readURL(), shown: 1 };
  let data = null;

  /* urlFor: the address bar; hrefFor: links, which open at the filters. */
  const urlFor = (format, page) => {
    if (format === "all") return page > 1 ? `${base}page/${page}/` : base;
    return `${base}?format=${format}${page > 1 ? `&page=${page}` : ""}`;
  };
  const hrefFor = (format, page) => urlFor(format, page) + RESULTS_HASH;

  /* <title> and the H1's hidden suffix follow the view: "Blog: Tutorials, page 2". */
  const baseTitle = list.dataset.title || "";
  const titleSuffix = document.querySelector("[data-blog-title-suffix]");
  const siteSuffix = (() => {
    const i = document.title.lastIndexOf(" – ");
    return i > 0 ? document.title.slice(i) : "";
  })();
  function syncTitle() {
    const suffix = (LABEL[state.format] ? `: ${LABEL[state.format]}` : "") + (state.page > 1 ? `, page ${state.page}` : "");
    if (titleSuffix) titleSuffix.textContent = suffix;
    if (baseTitle) document.title = `${baseTitle}${suffix}${siteSuffix}`;
  }

  function items() {
    let posts = data.posts;
    if (topic) {
      posts = posts.filter((p) => (p.topics || []).includes(topic));
      if (seriesKeys.length) {
        posts = posts.filter((p) => !seriesKeys.includes(p.series));
        const cards = (data.series || [])
          .filter((s) => seriesKeys.includes(s.key))
          .map((s) => ({ ...s, isSeries: true }));
        posts = cards.concat(posts);
      }
    }
    if (state.format === "all") {
      /* The pinned post is the featured card above the unfiltered feed. */
      if (!topic && pinned) posts = posts.filter((p) => p.url !== pinned);
      return posts;
    }
    return posts.filter((p) => (p.isSeries ? (p.formats || []).includes(state.format) : p.format === state.format));
  }

  function card(p) {
    const c = p.cover || {};
    const media = c.src
      ? `<img class="blog-cover" src="${esc(c.src)}" srcset="${esc(c.srcset)}" sizes="${COVER_SIZES}" width="${esc(c.w)}" height="${esc(c.h)}" alt="" loading="lazy" decoding="async">`
      : '<span class="blog-cover blog-cover--empty" aria-hidden="true"></span>';
    const label = topic ? topicLabel : p.topicLabel;
    return `<article class="card blog-card${p.isSeries ? " blog-card--series" : ""}" data-spotlight>
  <div class="blog-card__media">${media}</div>
  <div class="blog-card__body">
    <p class="blog-card__meta"><span class="blog-card__topic">${esc(label)}</span> <time datetime="${esc(p.date)}">${esc(p.dateLabel)}</time></p>
    <h${level} class="blog-card__title"><a class="card__stretch" href="${esc(p.url)}">${nobr(p.title)}</a></h${level}>
    <p class="blog-card__summary">${nobr(p.description)}</p>
  </div>
</article>`;
  }

  function fade(fn, animate) {
    if (!animate || reduceMotion.matches) {
      fn();
      return;
    }
    grid.classList.add("is-fading");
    window.setTimeout(() => {
      fn();
      requestAnimationFrame(() => grid.classList.remove("is-fading"));
    }, 160);
  }

  function renderPages(total) {
    if (!pagesNav || !pagesList) return;
    pagesNav.hidden = total <= 1;
    pagesList.innerHTML = pageNumbers(state.page, total)
      .map((n) => {
        if (!n) return '<li class="blog-pages__gap" aria-hidden="true">…</li>';
        const visible = n >= state.page && n < state.page + state.shown;
        const current = n === state.page ? ' aria-current="page"' : "";
        const loaded = visible && n !== state.page ? " is-loaded" : "";
        return `<li><a class="blog-page${loaded}" href="${esc(hrefFor(state.format, n))}"${current} aria-label="Page ${n}">${n}</a></li>`;
      })
      .join("");
  }

  /* focus: "first" puts keyboard focus on the first card once the new set is
     in (numbered pages replace the list, the focused link included). */
  function render({ animate = true, append = false, announce = false, focus = "" } = {}) {
    const all = items();
    const total = Math.max(1, Math.ceil(all.length / PER_PAGE));
    if (state.page > total) state.page = total;
    const start = (state.page - 1) * PER_PAGE;
    const end = Math.min(all.length, start + PER_PAGE * state.shown);

    if (append) {
      const from = start + PER_PAGE * (state.shown - 1);
      grid.insertAdjacentHTML("beforeend", all.slice(from, end).map(card).join(""));
      const added = grid.children[from - start];
      bindSpotlight(grid);
      const link = added && added.querySelector(".card__stretch");
      if (link) link.focus({ preventScroll: true });
    } else {
      fade(() => {
        grid.innerHTML = all.slice(start, end).map(card).join("");
        bindSpotlight(grid);
        if (focus === "first") {
          const link = grid.querySelector(".card__stretch");
          if (link) link.focus({ preventScroll: true });
        }
      }, animate);
    }

    if (empty) empty.hidden = all.length > 0;
    renderPages(total);
    syncTitle();
    if (featured) {
      /* The featured card sits above the list: keep the filters where the
         reader is looking when it appears or goes. */
      const hide = !(state.format === "all" && state.page === 1);
      if (featured.hidden !== hide) {
        const anchor = filters || list;
        const before = anchor.getBoundingClientRect().top;
        featured.hidden = hide;
        const shift = anchor.getBoundingClientRect().top - before;
        if (shift && window.scrollY > 0) window.scrollBy({ top: shift, behavior: "instant" });
      }
    }
    chips.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.blogFormat === state.format)));
    if (announce && status) {
      status.textContent = all.length
        ? `Showing ${end - start ? start + 1 : 0}–${end} of ${all.length} ${NOUN[state.format]}`
        : `No ${NOUN[state.format]} here yet`;
    }
  }

  function withData(fn, fallbackHref) {
    if (data) {
      fn();
      return;
    }
    list.classList.add("is-loading");
    loadIndex(list.dataset.index)
      .then((json) => {
        data = json;
        fn();
      })
      .catch((err) => {
        console.warn(err); // eslint-disable-line no-console
        if (fallbackHref) window.location.href = fallbackHref;
      })
      .finally(() => list.classList.remove("is-loading"));
  }

  function scrollToList() {
    const target = filters || list;
    target.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
  }

  /* Format chips (and the "Show all formats" reset): page 1, new URL. The
     reset sits in the empty state, which the new render hides: its focus
     moves to the "All" chip. */
  formatButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const format = btn.dataset.blogFormat;
      if (!FORMATS.includes(format)) return;
      if (format === state.format && state.page === 1 && state.shown === 1) return;
      const fromEmpty = Boolean(empty && empty.contains(btn));
      withData(() => {
        state.format = format;
        state.page = 1;
        state.shown = 1;
        window.history.pushState({ blog: true }, "", urlFor(state.format, state.page));
        render({ announce: true });
        if (fromEmpty) {
          const chip = chips.find((b) => b.dataset.blogFormat === format);
          if (chip) chip.focus();
        }
      });
    });
  });

  /* Numbered pages: static pages for the unfiltered list (plain links);
     a filtered list re-renders in place. */
  if (pagesNav) {
    pagesNav.addEventListener("click", (e) => {
      const a = e.target.closest("a.blog-page");
      if (!a || state.format === "all") return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      e.preventDefault();
      const n = Number(a.textContent);
      withData(() => {
        state.page = n;
        state.shown = 1;
        window.history.pushState({ blog: true }, "", urlFor(state.format, state.page));
        scrollToList();
        render({ announce: true, focus: "first" });
      });
    });
  }

  window.addEventListener("popstate", () => {
    const next = readURL();
    const staticPage = Number(list.dataset.page) || 1;
    if (!data && next.format === "all" && next.page === staticPage) return;
    withData(() => {
      Object.assign(state, next, { shown: 1 });
      render();
    });
  });

  /* A shared filtered URL (or ?page= on top of a static page) renders from
     the index straight away; the plain list needs nothing. render() first:
     it clamps a page past the end, and the address bar takes the result. */
  const q = new URLSearchParams(window.location.search);
  if (state.format !== "all" || q.has("page")) {
    withData(() => {
      render({ animate: false });
      window.history.replaceState({ blog: true }, "", urlFor(state.format, state.page) + window.location.hash);
    });
  } else {
    syncTitle();
  }

  /* Warm the index on the first sign of intent, so the first filter is instant. */
  const warm = () => loadIndex(list.dataset.index).then((json) => { data = data || json; }).catch(() => {});
  [filters, list].forEach((el) => {
    if (!el) return;
    el.addEventListener("pointerenter", warm, { once: true });
    el.addEventListener("focusin", warm, { once: true });
  });
}

/* ---------------------------------------------------------------------
   Phones: "Topic: …" opens the topic list in a modal <dialog>.
   ------------------------------------------------------------------ */
function initTopicDialog() {
  const dialog = document.querySelector("[data-blog-topic-dialog]");
  const opener = document.querySelector("[data-blog-topic-open]");
  if (!dialog || !opener) return;
  if (typeof dialog.showModal !== "function") {
    document.documentElement.classList.remove("blog-dialog"); // the topic chips stay
    return;
  }
  opener.setAttribute("aria-expanded", "false");
  opener.addEventListener("click", () => {
    dialog.showModal();
    opener.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("has-modal");
    const current = dialog.querySelector('[aria-current="page"]') || dialog.querySelector("a");
    if (current) current.focus();
  });
  const shut = () => dialog.open && dialog.close();
  dialog.querySelectorAll("[data-blog-topic-close]").forEach((b) => b.addEventListener("click", shut));
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) shut(); // the backdrop
  });
  dialog.addEventListener("close", () => {
    opener.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("has-modal");
    opener.focus();
  });
}

/* ---------------------------------------------------------------------
   Article: "On this page" marks the section being read; wide tables scroll
   sideways in a focusable box.
   ------------------------------------------------------------------ */
function initToc() {
  const toc = document.querySelector("[data-blog-toc]");
  if (!toc) return;
  const links = Array.from(toc.querySelectorAll('a[href^="#"]'));
  const pairs = links
    .map((a) => ({ a, el: document.getElementById(decodeURIComponent(a.hash.slice(1))) }))
    .filter((p) => p.el);
  if (!pairs.length) return;
  let active = null;
  let raf = 0;
  const update = () => {
    raf = 0;
    const line = 150; // just below the sticky header (html scroll-padding-top: 96px)
    let hit = null;
    for (const p of pairs) {
      if (p.el.getBoundingClientRect().top - line <= 0) hit = p;
      else break;
    }
    if (hit === active) return;
    if (active) active.a.removeAttribute("aria-current");
    if (hit) {
      hit.a.setAttribute("aria-current", "location");
      /* A long contents box scrolls inside itself: keep the marked row in it. */
      const box = [toc, toc.querySelector(".blog-toc__list")].find((el) => el && el.scrollHeight > el.clientHeight + 1);
      if (box) {
        const r = hit.a.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - b.height / 3;
      }
    }
    active = hit;
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();
}

/* Tables sit in a sideways-scrolling box (the render hook draws it; raw HTML
   tables get one here). The box is a focusable region only while its table
   is wider than it, re-checked when the text column changes width or a
   spoiler opens; a wide table gets roomier columns (.is-wide) instead of
   squeezing every cell to its minimum. Code blocks keep Hugo's tabindex only
   while they scroll. */
function initTables() {
  const prose = document.querySelector(".blog-prose");
  if (!prose) return;
  prose.querySelectorAll("table").forEach((table) => {
    if (table.parentElement.classList.contains("blog-table")) return;
    const box = document.createElement("div");
    box.className = "blog-table";
    table.before(box);
    box.append(table);
  });
  const boxes = Array.from(prose.querySelectorAll(".blog-table"));
  const pres = Array.from(document.querySelectorAll(".blog-prose pre, .blog-faq pre"));
  if (!boxes.length && !pres.length) return;
  const scrolls = (el) => el.scrollWidth > el.clientWidth + 1;
  let width = -1;
  const check = (force) => {
    const w = prose.clientWidth;
    if (!force && w === width) return;
    width = w;
    boxes.forEach((box, i) => {
      box.classList.remove("is-wide");
      const wide = scrolls(box);
      box.classList.toggle("is-wide", wide);
      if (wide) {
        box.tabIndex = 0;
        box.setAttribute("role", "region");
        box.setAttribute("aria-label", `Table ${i + 1}, scrolls sideways`);
      } else {
        box.removeAttribute("tabindex");
        box.removeAttribute("role");
        box.removeAttribute("aria-label");
      }
    });
    pres.forEach((pre) => {
      if (scrolls(pre)) pre.tabIndex = 0;
      else pre.removeAttribute("tabindex");
    });
  };
  check(true);
  if ("ResizeObserver" in window) new ResizeObserver(() => check(false)).observe(prose);
  else window.addEventListener("resize", () => check(false), { passive: true });
  prose.addEventListener("toggle", () => check(true), true); // a spoiler opened
}

/* ---------------------------------------------------------------------
   Article quiz (partials/v2/blog/quiz.html)
   ------------------------------------------------------------------ */
const TIERS = [
  { min: 0, title: "Just getting started", praise: "Worth a re-read: you'll get it next time." },
  { min: 2, title: "Solid grasp", praise: "You picked up the essentials." },
  { min: 4, title: "Almost perfect", praise: "Strong: you really know the material." },
  { min: 5, title: "Full score", praise: "Impressive. You could have written this article." },
];

function initQuiz() {
  const wrap = document.querySelector("[data-blog-quiz]");
  if (!wrap) return;
  const questions = Array.from(wrap.querySelectorAll("[data-quiz-question]"));
  if (!questions.length) return;
  const live = wrap.querySelector("[data-quiz-live]");
  const screens = {};
  wrap.querySelectorAll("[data-quiz-screen]").forEach((el) => { screens[el.dataset.quizScreen] = el; });
  let current = 0;
  let score = 0;

  const say = (text) => {
    if (!live) return;
    live.textContent = "";
    window.setTimeout(() => { live.textContent = text; }, 60);
  };
  const show = (name) => Object.keys(screens).forEach((k) => { screens[k].hidden = k !== name; });
  const showQuestion = (i) => {
    questions.forEach((q, n) => { q.hidden = n !== i; });
    current = i;
    const h = questions[i].querySelector(".blog-quiz__q");
    if (h) h.focus();
  };
  const reset = () => {
    score = 0;
    questions.forEach((q) => {
      q.querySelectorAll("[data-quiz-option]").forEach((o) => {
        o.classList.remove("blog-quiz__option--correct", "blog-quiz__option--wrong", "blog-quiz__option--chosen");
        o.removeAttribute("aria-disabled");
        const v = o.querySelector("[data-quiz-verdict]");
        if (v) v.hidden = true;
      });
      q.querySelectorAll("[data-quiz-explanation], [data-quiz-action='next']").forEach((el) => { el.hidden = true; });
    });
  };
  const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");

  wrap.addEventListener("click", (e) => {
    const act = e.target.closest("[data-quiz-action]");
    if (act) {
      const what = act.dataset.quizAction;
      if (what === "start") {
        show("game");
        showQuestion(0);
      } else if (what === "next") {
        if (current + 1 < questions.length) {
          showQuestion(current + 1);
        } else {
          const t = TIERS.reduce((acc, x) => (score >= x.min ? x : acc), TIERS[0]);
          wrap.querySelector("[data-quiz-score]").textContent = String(score);
          const sr = wrap.querySelector("[data-quiz-score-text]");
          if (sr) sr.textContent = `You scored ${score} of ${questions.length}.`;
          wrap.querySelector("[data-quiz-tier]").textContent = t.title;
          wrap.querySelector("[data-quiz-praise]").textContent = t.praise;
          show("result");
          const box = wrap.querySelector("[data-quiz-score-box]");
          if (box) box.focus();
        }
      } else if (what === "retry") {
        reset();
        show("intro");
        const start = wrap.querySelector("[data-quiz-action='start']");
        if (start) start.focus();
      }
      return;
    }

    const opt = e.target.closest("[data-quiz-option]");
    if (!opt || opt.getAttribute("aria-disabled") === "true") return;
    const block = opt.closest("[data-quiz-question]");
    const options = Array.from(block.querySelectorAll("[data-quiz-option]"));
    const right = opt.hasAttribute("data-quiz-correct");
    let correctText = "";
    options.forEach((o) => {
      /* aria-disabled, not disabled: the chosen answer keeps keyboard focus. */
      o.setAttribute("aria-disabled", "true");
      const isRight = o.hasAttribute("data-quiz-correct");
      const v = o.querySelector("[data-quiz-verdict]");
      if (isRight) {
        o.classList.add("blog-quiz__option--correct");
        correctText = text(o.querySelector(".blog-quiz__option-text"));
        if (v) v.hidden = false;
      } else if (o === opt) {
        o.classList.add("blog-quiz__option--wrong");
        if (v) v.hidden = false;
      }
    });
    opt.classList.add("blog-quiz__option--chosen");
    if (right) score += 1;
    const ex = block.querySelector("[data-quiz-explanation]");
    if (ex) ex.hidden = false;
    const next = block.querySelector("[data-quiz-action='next']");
    if (next) next.hidden = false;
    say(`${right ? "Correct." : `Incorrect. The answer is: ${correctText}.`}${ex ? ` ${text(ex)}` : ""}`);
  });

  wrap.hidden = false;
}

function init() {
  /* Each part on its own: one failing leaves the others working. If the
     list or the topic picker fails, the no-JS links come back. */
  const parts = [
    () => document.querySelectorAll("[data-blog-list]").forEach(initList),
    initTopicDialog,
    initToc,
    initTables,
    initQuiz,
  ];
  parts.forEach((part, i) => {
    try {
      part();
    } catch (err) {
      if (i < 2) document.documentElement.classList.remove("blog-js", "blog-dialog");
      console.error(err); // eslint-disable-line no-console
    }
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
