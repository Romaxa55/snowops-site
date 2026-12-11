/* Страница «скачать на Android»: QR и кнопка ведут в Google Play, ниже —
 * ссылка на ПОСЛЕДНИЙ APK для телефонов без Google Play (#3493).
 *
 * ЗАЧЕМ ОТДЕЛЬНАЯ СТРАНИЦА. Адрес snowops.pages.dev/android уже разослан
 * и напечатан QR-кодами, переделать их нельзя. Раньше он вёл на APK, теперь
 * на магазин. Адрес магазина постоянный (имя пакета не меняется), поэтому QR
 * ведёт прямо в Google Play. Имя файла APK содержит версию
 * (SnowOps-v0.1.0-alpha.8-android-arm64.apk), постоянной ссылки на него нет:
 * её страница находит сама при каждом заходе.
 *
 * ЯЗЫК берётся из адреса (?lang=en) или из настроек браузера.
 */
(function () {
  'use strict';

  var REPO = 'Romaxa55/snowops-site';
  var PLAY = 'https://play.google.com/store/apps/details?id=com.snowops.game';

  var TEXT = {
    ru: {
      title: 'SnowOps для Android',
      version: 'Версия',
      size: 'Размер',
      button: 'Открыть в Google Play',
      apk: 'APK без Google Play',
      scan: 'Наведите камеру телефона',
      steps: [
        'Наведите камеру телефона на код или нажмите кнопку.',
        'В Google Play нажмите «Установить» — обновления будут приходить сами.',
        'Нужен Android 10 и новее с 64-битным процессором. Телефон без Google Play — возьмите APK ниже (Android 8.0 и новее).'
      ],
      note: 'Ранняя версия: может падать и тормозить — за этим и нужны тестеры.'
    },
    en: {
      title: 'SnowOps for Android',
      version: 'Version',
      size: 'Size',
      button: 'Open in Google Play',
      apk: 'APK without Google Play',
      scan: 'Point your phone camera here',
      steps: [
        'Point your phone camera at the code or tap the button.',
        'In Google Play, tap Install — updates will arrive on their own.',
        'Needs Android 10 or newer on a 64-bit processor. No Google Play on the phone? Take the APK below (Android 8.0 or newer).'
      ],
      note: 'Early build: it can crash and stutter — that is what testers are for.'
    }
  };

  function pickLang() {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'ru') return q;
    var nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return nav === 'ru' ? 'ru' : 'en';
  }

  var lang = pickLang();
  var t = TEXT[lang];
  document.documentElement.lang = lang;

  function byId(id) { return document.getElementById(id); }

  /* QR рисуется в <canvas> на месте: адрес никуда не уходит, и картинка
   * не зависит от чужого сервиса, который может закрыться. */
  function drawQR(text) {
    var canvas = byId('qr');
    if (!canvas || typeof qrcode !== 'function') return;
    var qr = qrcode(0, 'M');           // 0 — версия подбирается сама
    qr.addData(text);
    qr.make();
    var n = qr.getModuleCount();
    var quiet = 4;
    var px = Math.max(4, Math.floor(canvas.width / (n + quiet * 2)));
    var side = (n + quiet * 2) * px;
    canvas.width = canvas.height = side;
    var g = canvas.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, side, side);
    g.fillStyle = '#0b1420';
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (qr.isDark(y, x)) {
          g.fillRect((x + quiet) * px, (y + quiet) * px, px, px);
        }
      }
    }
  }

  function apply(strings) {
    document.querySelectorAll('[data-t]').forEach(function (el) {
      var key = el.getAttribute('data-t');
      if (strings[key]) el.textContent = strings[key];
    });
    var list = byId('steps');
    if (list) {
      // Без innerHTML: узлы удаляются, а не переписываются строкой.
      while (list.firstChild) list.removeChild(list.firstChild);
      strings.steps.forEach(function (s) {
        var li = document.createElement('li');
        li.textContent = s;
        list.appendChild(li);
      });
    }
  }

  /* Нашёлся APK последней сборки — ссылка прямо на файл, с версией и размером.
     Не нашёлся — остаётся ссылка на страницу релизов из разметки. */
  function show(asset, tag) {
    byId('apk').href = asset.browser_download_url;
    byId('version').textContent = t.version + ': ' + tag;
    byId('size').textContent = t.size + ': ' +
        Math.round(asset.size / 1048576) + ' MB';
  }

  apply(t);
  drawQR(PLAY);
  byId('get').href = PLAY;
  byId('get').textContent = t.button;
  byId('apk').textContent = t.apk;

  fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=10', {
    headers: { Accept: 'application/vnd.github+json' }
  }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (releases) {
    /* Свежий — по дате публикации: GitHub отдаёт релизы по коммиту тега, а теги
       сайта стоят на старом коммите, и alpha.9 шёл раньше alpha.10. */
    releases = (releases || []).filter(function (r) { return r.published_at; })
      .sort(function (a, b) { return Date.parse(b.published_at) - Date.parse(a.published_at); });
    for (var i = 0; i < releases.length; i++) {
      var rel = releases[i];
      if (rel.draft) continue;
      for (var j = 0; j < (rel.assets || []).length; j++) {
        var a = rel.assets[j];
        if (/android.*\.apk$/i.test(a.name)) {
          show(a, rel.tag_name);
          return;
        }
      }
    }
  }).catch(function () { /* остаётся ссылка на страницу релизов */ });
})();
