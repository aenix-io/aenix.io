// Проверка сертификата. Никаких обращений наружу, кроме списка отозванных.
(function () {
  var KEYS = window.__CERT_KEYS__ || [];
  var REVOKED_URL = '/certification/revoked.json';
  var out = document.getElementById('verify');
  if (!out) return;
  // Page language picks the strings: /certification/verify/ is English, /ru/certification/verify/ Russian.
  var RU = document.documentElement.lang === 'ru';
  function L(ru, en) { return RU ? ru : en; }

  function b64uToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function say(cls, title, rows, note) {
    out.innerHTML = '<div class="q"><h2 style="margin-top:0">' + title + '</h2>' +
      (rows ? '<table class="cert__facts">' + rows + '</table>' : '') +
      (note ? '<p class="q__why">' + note + '</p>' : '') + '</div>';
    out.className = cls;
  }
  function esc(s) {
    return String(s).replace(/[<>&"]/g, function (c) {
      return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c];
    });
  }

  // Ed25519 в браузере появился поздно: Safari 17, Firefox 130, Chrome 137.
  // Если его нет, мы честно говорим «проверить не удалось» и отличаем это от
  // «подпись неверна» — иначе старый браузер объявлял бы честный сертификат поддельным.
  function ed25519Supported() {
    return !!(crypto && crypto.subtle && crypto.subtle.importKey);
  }
  async function verifySig(pubRaw, msgBytes, sigBytes) {
    var k = await crypto.subtle.importKey('raw', pubRaw, { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, k, sigBytes, msgBytes);
  }

  function rowsPreview(c) {
    return '<tr><td>' + L('Имя в сертификате', 'Name on certificate') + '</td><td>' + esc(c.name) + '</td></tr>' +
           '<tr><td>' + L('Номер', 'Number') + '</td><td>' + esc(c.serial) + '</td></tr>';
  }

  // Рисуем именной сертификат на canvas и отдаём PNG. Всё локально: под CSP
  // (script-src 'self', img-src 'self' data:) внешних ресурсов и шрифтов нет.
  function certCanvas(c) {
    var W = 1600, H = 1131, S = 2;
    var cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
    var x = cv.getContext('2d'); x.scale(S, S);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#2f6fed'; x.lineWidth = 6; x.strokeRect(46, 46, W - 92, H - 92);
    x.strokeStyle = '#c9d6f0'; x.lineWidth = 2; x.strokeRect(64, 64, W - 128, H - 128);
    function t(str, y, font, color, align) {
      x.font = font; x.fillStyle = color; x.textAlign = align || 'center';
      x.fillText(str, align === 'left' ? 150 : (align === 'right' ? W - 150 : W / 2), y);
    }
    t('Ænix', 150, '700 44px Georgia, "Times New Roman", serif', '#0f172a');
    t('Certification for Cozystack', 190, '400 20px Arial, sans-serif', '#64748b');
    t('CERTIFICATE OF ACHIEVEMENT', 330, '700 46px Georgia, serif', '#0f172a');
    t('This certifies that', 405, '400 22px Arial, sans-serif', '#64748b');
    t(c.name, 480, '700 60px Georgia, serif', '#2f6fed');
    t('has successfully completed', 552, '400 22px Arial, sans-serif', '#64748b');
    t(c.exam + ' — ' + c.level, 608, '600 28px Arial, sans-serif', '#0f172a');
    t('Platform version ' + c.platform, 648, '400 20px Arial, sans-serif', '#64748b');
    // факты
    x.strokeStyle = '#e2e8f0'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(150, 760); x.lineTo(W - 150, 760); x.stroke();
    t('Certificate No.', 815, '400 18px Arial', '#94a3b8', 'left');
    t(c.serial, 845, '600 24px Arial', '#0f172a', 'left');
    t('Issued', 815, '400 18px Arial', '#94a3b8', 'center');
    t(c.issued + (c.beta ? '  (beta)' : ''), 845, '600 24px Arial', '#0f172a', 'center');
    t('Valid until', 815, '400 18px Arial', '#94a3b8', 'right');
    t(c.expires, 845, '600 24px Arial', '#0f172a', 'right');
    t('Issued by ' + c.issuer, 960, '400 22px Arial', '#334155');
    t('Verify at aenix.io/certification/verify  ·  ' + c.serial, 1010, '400 17px Arial', '#94a3b8');
    return cv;
  }
  function downloadCert(c) {
    var cv = certCanvas(c);
    var name = 'Aenix-' + c.serial + '.png';
    cv.toBlob(function (b) {
      if (!b) { var u0 = cv.toDataURL('image/png'); var a0 = document.createElement('a'); a0.href = u0; a0.download = name; a0.click(); return; }
      var u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 1500);
    }, 'image/png');
  }
  var EXAM = 'https://exam.cert.workshop.aenix.io';
  var LINKEDIN_ORG_ID = '99012557';           // linkedin.com/company/aenix-io
  var BTN = 'padding:11px 18px;font-weight:600;border-radius:9px;cursor:pointer;font-size:15px;text-decoration:none;display:inline-block;line-height:1.3;';
  var BTN_MAIN = BTN + 'color:#fff;background:#0971EB;border:1px solid #0971EB;';
  var BTN_ALT = BTN + 'color:var(--ink);background:var(--card);border:1px solid var(--line);';

  function saveBlob(blob, name) {
    var u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 1500);
  }

  // Минимальный PDF без библиотек: одна страница A4 альбомная, на всю страницу —
  // JPEG того же canvas (DCTDecode кладёт JPEG в PDF как есть, перекодировать не надо).
  function pdfFromJpeg(jpeg, imgW, imgH) {
    var enc = new TextEncoder(), parts = [], offsets = [], size = 0;
    function put(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; }
    function obj(n, body) { offsets[n] = size; put(n + ' 0 obj\n'); body(); put('\nendobj\n'); }
    var PW = 842, PH = 595;                    // A4 landscape, points
    var content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, function () { put('<< /Type /Catalog /Pages 2 0 R >>'); });
    obj(2, function () { put('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'); });
    obj(3, function () { put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] ' +
      '/Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>'); });
    obj(4, function () { put('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'); });
    obj(5, function () {
      put('<< /Type /XObject /Subtype /Image /Width ' + imgW + ' /Height ' + imgH +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
      put(jpeg); put('\nendstream');
    });
    var xref = size, x = 'xref\n0 6\n0000000000 65535 f \n';
    for (var i = 1; i <= 5; i++) x += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    put(x + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function downloadPdf(c) {
    var cv = certCanvas(c);
    var bin = atob(cv.toDataURL('image/jpeg', 0.92).split(',')[1]);
    var jpeg = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) jpeg[i] = bin.charCodeAt(i);
    saveBlob(pdfFromJpeg(jpeg, cv.width, cv.height), 'Aenix-' + c.serial + '.pdf');
  }

  function linkedInAddUrl(c, shortUrl) {
    var p = {
      startTask: 'CERTIFICATION_NAME',
      name: 'Ænix Certification for Cozystack (Fundamentals)',
      organizationId: LINKEDIN_ORG_ID,
      issueYear: c.issued.slice(0, 4), issueMonth: String(+c.issued.slice(5, 7)),
      expirationYear: c.expires.slice(0, 4), expirationMonth: String(+c.expires.slice(5, 7)),
      certUrl: shortUrl, certId: c.serial
    };
    return 'https://www.linkedin.com/profile/add?' + Object.keys(p).map(function (k) {
      return k + '=' + encodeURIComponent(p[k]);
    }).join('&');
  }

  // Действия под действительным сертификатом: LinkedIn, PDF, PNG, Open Badges и короткая
  // ссылка для резюме. Страница при этом никуда не обращается: всё строится из данных ссылки.
  function addActions(c) {
    var shortUrl = EXAM + '/c/' + c.serial;
    var q = out.querySelector('.q') || out;
    var box = document.createElement('div');
    box.className = 'cert-actions';
    box.innerHTML =
      '<p class="cert-actions__label">' + L('Короткая ссылка для резюме', 'Short link for your CV') + '</p>' +
      '<div class="cert-actions__link"><input type="text" readonly value="' + esc(shortUrl) + '" aria-label="' +
        esc(L('Короткая ссылка', 'Short link')) + '"><button type="button" data-act="copy" style="' + BTN_ALT + '">' +
        L('Скопировать', 'Copy') + '</button></div>' +
      '<div class="cert-actions__row">' +
        '<a style="' + BTN_MAIN + '" target="_blank" rel="noopener noreferrer" href="' + esc(linkedInAddUrl(c, shortUrl)) + '">' +
          L('Добавить в профиль LinkedIn', 'Add to LinkedIn profile') + '</a>' +
        '<a style="' + BTN_ALT + '" target="_blank" rel="noopener noreferrer" href="' +
          esc('https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(shortUrl)) + '">' +
          L('Поделиться в LinkedIn', 'Share on LinkedIn') + '</a>' +
      '</div>' +
      '<div class="cert-actions__row">' +
        '<button type="button" data-act="pdf" style="' + BTN_ALT + '">' + L('Скачать PDF', 'Download PDF') + '</button>' +
        '<button type="button" data-act="png" style="' + BTN_ALT + '">' + L('Скачать PNG', 'Download PNG') + '</button>' +
        '<a style="' + BTN_ALT + '" href="' + esc(shortUrl + '/badge.png') + '" download>' +
          L('Open Badge 2.0 (PNG)', 'Open Badge 2.0 (PNG)') + '</a>' +
        '<a style="' + BTN_ALT + '" href="' + esc(shortUrl + '/ob3.jwt') + '" download>' +
          L('Open Badge 3.0 (JWT)', 'Open Badge 3.0 (JWT)') + '</a>' +
      '</div>' +
      '<p class="cert-actions__hint">' + L(
        'Open Badge — тот же сертификат в открытом формате 1EdTech: файл можно загрузить в Badgr, Canvas Credentials и другие хранилища значков.',
        'Open Badge is the same certificate in the open 1EdTech format: upload the file to Badgr, Canvas Credentials or another badge backpack.') + '</p>';
    q.appendChild(box);
    box.querySelector('[data-act="pdf"]').addEventListener('click', function () { downloadPdf(c); });
    box.querySelector('[data-act="png"]').addEventListener('click', function () { downloadCert(c); });
    var copy = box.querySelector('[data-act="copy"]'), field = box.querySelector('input');
    field.addEventListener('focus', function () { field.select(); });
    copy.addEventListener('click', function () {
      function done() { copy.textContent = L('Скопировано', 'Copied'); setTimeout(function () { copy.textContent = L('Скопировать', 'Copy'); }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shortUrl).then(done, function () { field.select(); });
      else { field.select(); try { document.execCommand('copy'); done(); } catch (e) {} }
    });
  }

  // Поиск в реестре по полному имени или номеру. Реестр отвечает только на точное имя
  // (регистр, пробелы и диакритика не важны) или номер: общего списка держателей нет.
  function setupSearch() {
    var inp = document.getElementById('serial-in'), btn = document.getElementById('serial-go'), serr = document.getElementById('serial-err');
    var list = document.getElementById('serial-results');
    if (!btn || !inp) return;
    function localUrl(u) { return RU ? u.replace('/certification/verify/', '/ru/certification/verify/') : u; }
    function openCert(u) {
      var t = new URL(u, location.href);
      if (t.pathname === location.pathname) { location.hash = t.hash; location.reload(); } else location.href = t.href;
    }
    var STATUS = { valid: L('действителен', 'valid'), expired: L('срок истёк', 'expired'), revoked: L('отозван', 'revoked') };
    async function go() {
      serr.textContent = ''; if (list) list.innerHTML = '';
      var s = (inp.value || '').trim();
      if (!s) { serr.textContent = L('Введите полное имя или номер сертификата.', 'Enter the full name or the certificate number.'); return; }
      btn.disabled = true;
      try {
        var r = await fetch(EXAM + '/registry?q=' + encodeURIComponent(s));
        var d = await r.json().catch(function () { return {}; });
        btn.disabled = false;
        if (r.status === 429) { serr.textContent = L('Слишком много запросов. Попробуйте через минуту.', 'Too many requests. Please try again in a minute.'); return; }
        if (r.status === 400) { serr.textContent = L('Введите имя полностью, как в сертификате, или номер вида CCF-2026-XXXXX.', 'Enter the full name as it appears on the certificate, or a number like CCF-2026-XXXXX.'); return; }
        var res = (d && d.results) || [];
        if (!r.ok || !res.length) { serr.textContent = L('Сертификат не найден. Проверьте написание имени или номер.', 'No certificate found. Check the spelling of the name or the number.'); return; }
        if (res.length === 1 && res[0].url) { openCert(localUrl(res[0].url)); return; }
        list.innerHTML = '<ul>' + res.map(function (x) {
          return '<li>' + (x.url ? '<a href="' + esc(localUrl(x.url)) + '">' + esc(x.serial) + '</a>' : esc(x.serial)) +
            ' · ' + esc(x.name) + ' · ' + L('выдан ', 'issued ') + esc(x.issued) + ' · ' + esc(STATUS[x.status] || x.status) + '</li>';
        }).join('') + '</ul>';
        Array.prototype.forEach.call(list.querySelectorAll('a'), function (a) {
          a.addEventListener('click', function (e) { e.preventDefault(); openCert(a.href); });
        });
      } catch (e) { serr.textContent = L('Реестр сейчас недоступен. Попробуйте позже.', 'The registry is unavailable right now. Please try again later.'); btn.disabled = false; }
    }
    btn.addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  async function run() {
    var frag = location.hash.slice(1);            // берём как есть, без раскодирования
    if (!frag) {
      return say('', L('Ссылка неполная', 'Incomplete link'),
        '', L('Откройте ссылку целиком — ту, что выдана вместе с сертификатом. ' +
        'В ней после знака # идут данные и подпись, без них проверять нечего.',
        'Open the full link issued with the certificate. ' +
        'The data and the signature follow the # sign; without them there is nothing to check.'));
    }
    // Токен есть — это проверка конкретного сертификата, а не посадочная.
    // Прячем общий подзаголовок и блок «поиск по номеру», чтобы не мозолили глаза.
    var _lead = document.querySelector('.lead'); if (_lead) _lead.style.display = 'none';
    var dot = frag.lastIndexOf('.');
    if (dot < 1 || !/^[A-Za-z0-9_.\-]+$/.test(frag)) {
      return say('', L('Ссылка испорчена', 'Broken link'), '', L('Похоже, при копировании часть ссылки потерялась.', 'It looks like part of the link was lost when it was copied.'));
    }
    var payloadB64 = frag.slice(0, dot), sigB64 = frag.slice(dot + 1);
    var msg = new TextEncoder().encode(payloadB64);   // подписаны байты строки как она пришла
    var sig; try { sig = b64uToBytes(sigB64); } catch (e) { sig = null; }
    if (!sig || sig.length !== 64) {
      return say('', L('Подпись не читается', 'Unreadable signature'), '', L('Ссылка повреждена или это не наш сертификат.', 'The link is damaged or this is not one of our certificates.'));
    }

    var data; try { data = JSON.parse(new TextDecoder().decode(b64uToBytes(payloadB64))); }
    catch (e) { return say('', L('Данные не читаются', 'Unreadable data'), '', L('Ссылка повреждена.', 'The link is damaged.')); }
    if (!Array.isArray(data) || data.length < 10) {
      return say('', L('Неизвестный формат', 'Unknown format'), '', L('Эта ссылка выдана не нашей системой.', 'This link was not issued by our system.'));
    }
    var c = { ver: data[0], kid: data[1], issuer: data[2], exam: data[3], level: data[4],
              platform: data[5], serial: data[6], name: data[7], issued: data[8],
              expires: data[9], beta: !!data[10] };

    var key = KEYS.filter(function (k) { return k.kid === c.kid; })[0];
    if (!key) return say('', L('Ключ неизвестен', 'Unknown key'), '', L('Сертификат подписан ключом, которого нет в нашем реестре.', 'The certificate is signed with a key that is not in our registry.'));
    // Срок ключа сверяем с датой ВЫДАЧИ, а не с сегодняшним днём: иначе в день
    // истечения ключа разом стали бы недействительны все выданные им сертификаты.
    if (c.issued < key.not_before || c.issued > key.not_after) {
      return say('', L('Сертификат не подтверждён', 'Certificate not confirmed'), '', L('Дата выдачи не попадает в срок действия ключа.', 'The issue date falls outside the validity period of the key.'));
    }

    var ok = false;
    try { ok = await verifySig(b64uToBytes(key.pub), msg, sig); }
    catch (e) {
      return say('', L('Проверить не удалось', 'Could not verify'), rowsPreview(c),
        L('Ваш браузер не умеет проверять подпись такого типа. Это не значит, что сертификат ' +
        'плохой — откройте ссылку в свежем Chrome, Safari или Firefox.',
        'Your browser cannot verify this type of signature. That does not mean the certificate ' +
        'is bad: open the link in a recent Chrome, Safari or Firefox.'));
    }
    if (!ok) return say('', L('Подпись неверна', 'Invalid signature'), '', L('Данные не соответствуют подписи. Сертификат недействителен.', 'The data does not match the signature. The certificate is not valid.'));

    var rows =
      '<tr><td>' + L('Имя', 'Name') + '</td><td><strong>' + esc(c.name) + '</strong></td></tr>' +
      '<tr><td>' + L('Экзамен', 'Exam') + '</td><td>' + esc(c.exam) + ' — ' + esc(c.level) + '</td></tr>' +
      '<tr><td>' + L('Версия платформы', 'Platform version') + '</td><td>' + esc(c.platform) + '</td></tr>' +
      '<tr><td>' + L('Номер', 'Number') + '</td><td>' + esc(c.serial) + '</td></tr>' +
      '<tr><td>' + L('Выдан', 'Issued') + '</td><td>' + esc(c.issued) + (c.beta ? L(' (бета-волна)', ' (beta wave)') : '') + '</td></tr>' +
      '<tr><td>' + L('Действует до', 'Valid until') + '</td><td>' + esc(c.expires) + '</td></tr>' +
      '<tr><td>' + L('Кто выдал', 'Issued by') + '</td><td>' + esc(c.issuer) + '</td></tr>' +
      '<tr><td>' + L('Проверено ключом', 'Verified with key') + '</td><td>' + esc(key.kid) + ' · ' + esc(key.fp) + '</td></tr>';

    var today = new Date().toISOString().slice(0, 10);
    if (c.expires < today) {
      return say('', L('Срок действия истёк', 'Expired'), rows,
        L('Подпись верна, но сертификат просрочен. Он продлевается сдачей следующей ступени.',
          'The signature is valid, but the certificate has expired. It is renewed by passing the next level.'));
    }

    // Список отозванных. Недоступен или устарел — говорим об этом прямо,
    // а не выдаём зелёную галочку по умолчанию.
    var rev = null, revAge = null;
    try {
      var r = await fetch(REVOKED_URL, { cache: 'no-cache' });
      if (r.ok) {
        var j = await r.json();
        if (Array.isArray(j.revoked) && j.generated_at) {
          rev = j.revoked;
          revAge = (Date.now() - Date.parse(j.generated_at)) / 86400000;
        }
      }
    } catch (e) { /* оставляем rev = null */ }

    if (rev && rev.indexOf(c.serial) !== -1) {
      return say('', L('Сертификат отозван', 'Certificate revoked'), rows, L('Этот номер внесён в список отозванных.', 'This number is on the revocation list.'));
    }
    if (rev === null || revAge > 60) {
      say('', L('Подпись верна, список отзывов недоступен', 'Signature valid, revocation list unavailable'), rows,
        L('Сама подпись в порядке. Но проверить, не отозван ли сертификат, сейчас не получилось — ' +
        'список не загрузился или давно не обновлялся.',
        'The signature itself is fine. But we could not check right now whether the certificate has been revoked: ' +
        'the list did not load or has not been updated for a long time.'));
      addActions(c); return;
    }
    say('', L('Сертификат действителен', 'Certificate valid'), rows, L('Подпись верна, в списке отозванных не значится.', 'The signature is valid and the certificate is not on the revocation list.'));
    addActions(c);
  }
  run();
  setupSearch();
})();
