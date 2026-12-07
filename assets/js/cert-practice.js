// Пробные вопросы. Весь пул открытый, поэтому он лежит прямо в странице —
// прятать нечего. Экзаменационный банк здесь не участвует.
//
// Экраны по макету (Figma «Certification · practice», 447:11344): старт
// (свёрстан в шаблоне, #practice-start), вопрос → разбор ответа (выбор, затем
// «Проверить»), итог. Вопрос и итог рисуются здесь, в #practice.
(function () {
  var pool = window.__CCF_POOL__ || [];
  var root = document.getElementById('practice');
  var start = document.getElementById('practice-start');
  var go = document.getElementById('practice-go');
  if (!root || !start || !go) return;
  // Page language picks the strings: /certification/practice/ is English, /ru/certification/practice/ Russian.
  var RU = document.documentElement.lang === 'ru';
  function L(ru, en) { return RU ? ru : en; }
  var cfg = root.dataset;   // pageUrl, backLabel, materialsUrl, materialsLabel

  // Веса тем: форма повторяет структуру экзамена, чтобы тренировка учила не только
  // материалу, но и тому, из чего экзамен состоит.
  var QUOTA = { D1: 5, D2: 4, D3: 3, D4: 2, D5: 2, D6: 2, D7: 2 };

  function shuffle(a) {                    // Фишер — Йейтс на crypto-случайности
    var out = a.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var r = new Uint32Array(1); crypto.getRandomValues(r);
      var j = r[0] % (i + 1); var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function buildForm() {
    var byDomain = {};
    pool.forEach(function (q) { (byDomain[q.domain] = byDomain[q.domain] || []).push(q); });
    var form = [];
    Object.keys(QUOTA).forEach(function (d) {
      form = form.concat(shuffle(byDomain[d] || []).slice(0, QUOTA[d]));
    });
    return shuffle(form).map(function (q) {
      // Варианты перемешиваются для каждого запуска: в исходном банке правильный
      // ответ часто стоит под одной и той же буквой, и это подсказка.
      return { q: q, opts: shuffle(q.options) };
    });
  }

  var form = [], idx = 0, right = 0, perDomain = {};

  // Те же иконки, что в v2/icon.html (Lucide), 20 px.
  function icon(paths, cls) {
    return '<svg class="icon ' + cls + '" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + paths + '</svg>';
  }
  var I_BACK = icon('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', 'icon--arrow-left');
  var I_CHECK = icon('<path d="M20 6 9 17l-5-5"/>', 'cert-opt__check');
  var I_X = icon('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 'cert-opt__x');
  var LETTERS = 'ABCDEFGH';

  function esc(s) {
    return String(s).replace(/[<>&"]/g, function (c) {
      return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c];
    });
  }
  // В тексте вопросов команды помечены `обратными кавычками`: показываем их кодом.
  function fmt(s) { return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>'); }

  function backLink() {
    return '<a class="cert-back" href="' + esc(cfg.pageUrl || '') + '" data-practice-back>' + I_BACK +
      '<span>' + esc(cfg.backLabel || '') + '</span></a>';
  }

  function show(run) {
    start.hidden = run;
    root.hidden = !run;
  }

  function begin() {
    form = buildForm(); idx = 0; right = 0; perDomain = {};
    show(true);
    render();
  }

  function toTop() {
    var top = root.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight / 3) root.scrollIntoView({ block: 'start' });
  }

  function render() {
    if (idx >= form.length) return renderResult();
    var item = form[idx], q = item.q;
    root.innerHTML =
      '<section class="cert-band cert-band--subtle cert-quiz"><div class="container cert-quiz__inner">' + backLink() +
      '<form class="card cert-q" novalidate>' +
        '<fieldset class="cert-q__set">' +
          '<legend class="cert-q__legend">' +
            '<span class="cert-kicker">' + L('Вопрос ', 'Question ') + (idx + 1) + L(' из ', ' of ') + form.length + '</span>' +
            '<span class="cert-q__stem">' + fmt(q.stem) + '</span>' +
          '</legend>' +
          '<p class="cert-q__hint">' + L('Выберите один ответ.', 'Select one answer.') + '</p>' +
          '<div class="cert-q__opts">' + item.opts.map(function (o, i) {
            return '<label class="cert-opt">' +
              '<input class="cert-opt__input" type="radio" name="opt" value="' + i + '">' +
              '<span class="cert-opt__mark" aria-hidden="true"><span class="cert-opt__letter">' + LETTERS.charAt(i) + '</span>' + I_CHECK + I_X + '</span>' +
              '<span class="cert-opt__text">' + fmt(o.text) + '</span></label>';
          }).join('') + '</div>' +
        '</fieldset>' +
        '<div class="cert-q__why" aria-live="polite"></div>' +
        '<div class="cert-q__actions"><button class="btn btn--primary" type="submit" disabled>' +
          L('Проверить', 'Check answer') + '</button></div>' +
      '</form></div></section>';

    var f = root.querySelector('form'), btn = f.querySelector('button[type="submit"]');
    var checked = false;
    f.addEventListener('change', function () { if (!checked) btn.disabled = !f.querySelector('input:checked'); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (checked) { idx++; render(); return; }
      var pick = f.querySelector('input:checked');
      if (!pick) return;
      checked = true;
      answer(item, item.opts[+pick.value], f, btn);
    });
    wireBack();
    toTop();
    var first = f.querySelector('.cert-opt__input'); if (first) first.focus({ preventScroll: true });
  }

  function answer(item, chosen, f, btn) {
    var q = item.q, ok = chosen.key === q.answer;
    if (ok) right++;
    var d = perDomain[q.domain] = perDomain[q.domain] || { ok: 0, all: 0 };
    d.all++; if (ok) d.ok++;

    // Ответ принят: переключатели выключены, правильный вариант отмечен,
    // неверный выбор — тоже.
    f.classList.add('is-checked');
    f.querySelectorAll('.cert-opt').forEach(function (lab, i) {
      var o = item.opts[i], inp = lab.querySelector('input');
      inp.disabled = true;
      if (o.key === q.answer) lab.classList.add('is-correct');
      else if (o === chosen) lab.classList.add('is-wrong');
    });
    var why = f.querySelector('.cert-q__why');
    why.classList.add(ok ? 'is-ok' : 'is-no');
    why.innerHTML = '<p class="cert-q__status">' + (ok ? L('Верно', 'Correct') : L('Неверно', 'Incorrect')) + '</p>' +
      (q.rationale ? '<p class="cert-q__rationale">' + fmt(q.rationale) + '</p>' : '');
    btn.textContent = idx + 1 < form.length ? L('Следующий вопрос', 'Next question') : L('Посмотреть итог', 'View result');
    btn.focus();
  }

  function renderResult() {
    // Ни процентов, ни сравнения с порогом: этот набор ничего не предсказывает.
    var names = {};
    pool.forEach(function (q) { names[q.domain] = names[q.domain] || q.domain_name; });
    var rows = Object.keys(QUOTA).filter(function (d) { return perDomain[d]; }).map(function (d) {
      var v = perDomain[d];
      return '<div class="cert-score"><dt>' + esc(names[d] || d) + '</dt><dd>' + v.ok + L(' из ', ' of ') + v.all + '</dd></div>';
    }).join('');
    root.innerHTML =
      '<section class="cert-intro-band"><div class="container"><div class="cert-intro">' +
        '<div class="cert-intro__top">' + backLink() + '</div>' +
        '<h1 class="cert-intro__title" tabindex="-1">' + L('Набор пройден', 'Practice complete') + '</h1>' +
        '<p class="cert-intro__lead">' +
          L('Вы ответили правильно на ' + right + ' из ' + form.length + ' вопросов.',
            'You answered ' + right + ' out of ' + form.length + ' questions correctly.') + '</p>' +
      '</div></div></section>' +
      '<section class="cert-band cert-band--subtle"><div class="container">' +
        '<div class="card cert-panel">' +
          '<h2 class="cert-panel__title">' + L('Продолжайте тренироваться', 'Keep practising') + '</h2>' +
          '<p class="cert-panel__text">' + L('Перечитайте материалы и пройдите набор ещё раз.',
            'Review the study materials, then try another practice set.') + '</p>' +
          '<dl class="cert-scores">' + rows + '</dl>' +
          '<div class="cert-panel__actions">' +
            '<button class="btn btn--primary" type="button" data-practice-again>' + L('Пройти ещё раз', 'Try again') + '</button>' +
            '<a class="btn btn--secondary" href="' + esc(cfg.materialsUrl || '') + '">' + esc(cfg.materialsLabel || '') + '</a>' +
          '</div>' +
        '</div>' +
      '</div></section>';
    root.querySelector('[data-practice-again]').addEventListener('click', begin);
    wireBack();
    toTop();
    root.querySelector('h1').focus({ preventScroll: true });
  }

  // «Пробные вопросы» над вопросом и над итогом — назад к стартовому экрану.
  function wireBack() {
    var a = root.querySelector('[data-practice-back]');
    if (!a) return;
    a.addEventListener('click', function (e) {
      e.preventDefault();
      show(false);
      root.innerHTML = '';
      window.scrollTo(0, 0);
      go.focus({ preventScroll: true });
    });
  }

  go.hidden = false;
  go.addEventListener('click', begin);
})();
