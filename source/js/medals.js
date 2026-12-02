/* ═══════════════════════════════════════════════════════════════════════════
   medals.js — جام و مدال سه‌بعدی پات‌کلاب (MEDALS_V1)
   ──────────────────────────────────────────────────────────────────────
   یک منبع واحد برای ایموجی‌های جایزه در همهٔ خروجی‌ها:

     PC_MEDALS.html(rank, cls)   →  تگ <span class="pc-medal gold"> برای HTML
     PC_MEDALS.trophyHtml(rank)  →  تگ <span class="pc-trophy gold">
     PC_MEDALS.paint(c, rank, x, y, size)   →  رسم روی canvas (استوری/پوستر)
     PC_MEDALS.preload()         →  Promise؛ منتظر آماده‌شدن هر شش تصویر
     PC_MEDALS.sprite(rank)      →  خودِ آبجکت Image (برای drawImage دستی)

   نکتهٔ مهم: تصاویر با پس‌زمینهٔ شفاف‌اند، پس روی استوری تیره بدون کادر
   می‌نشینند. اگر تصویری هنوز لود نشده باشد، paint() بی‌صدا به ایموجی
   برمی‌گردد تا خروجی هرگز خالی نماند.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var RANK_KEY = { 1: 'gold', 2: 'silver', 3: 'bronze' };
  var EM = { 1: '🥇', 2: '🥈', 3: '🥉' };

  /* مسیرها با assets/ نوشته می‌شوند تا build_standalone آن‌ها را به data-URI تبدیل کند.
     روی نسخهٔ غیر standalone (پوشهٔ source) همان فایل واقعی از assets/ سرو می‌شود. */
  var SRC = {
    gold:   'assets/medal_gold.webp',
    silver: 'assets/medal_silver.webp',
    bronze: 'assets/medal_bronze.webp'
  };
  var TROPHY_SRC = {
    gold:   'assets/trophy_gold.webp',
    silver: 'assets/trophy_silver.webp',
    bronze: 'assets/trophy_bronze.webp'
  };
  /* STARS_V1 — ستارهٔ رقابت فصل؛ همان زبان طراحی مدال (قاب برجسته، برگ زیتون،
     گلف‌باز، پلاک PUTTCLUB) با فلز طلا/نقره/برنز. */
  var STAR_SRC = {
    gold:   'assets/star_gold.webp',
    silver: 'assets/star_silver.webp',
    bronze: 'assets/star_bronze.webp'
  };

  function rankKey(rank) {
    var n = +rank;
    if (n === 2) return 'silver';
    if (n === 3) return 'bronze';
    return 'gold';
  }

  /* ── یک نگاشتِ تنبل از Image ──────────────────────────────────────── */
  var cache = {};
  function img(src) {
    if (cache[src]) return cache[src];
    var im = new Image();
    im.decoding = 'async';
    im.src = src;
    cache[src] = im;
    return im;
  }

  function ready(im) {
    return !!(im && im.complete && im.naturalWidth > 0);
  }

  /* پیش‌بارگذاری خودکار در اولین فرصت — تا اولین استوری/سکوی رندرشده
     هرگز ایموجی جای مدال نگذارد. */
  function autoPreload() {
    try { preload(); } catch (e) {}
  }
  if (document.readyState === 'complete') autoPreload();
  else window.addEventListener('load', autoPreload, { once: true });

  function preload() {
    var list = [];
    Object.keys(SRC).forEach(function (k) { list.push(img(SRC[k])); });
    Object.keys(TROPHY_SRC).forEach(function (k) { list.push(img(TROPHY_SRC[k])); });
    Object.keys(STAR_SRC).forEach(function (k) { list.push(img(STAR_SRC[k])); });
    return Promise.all(list.map(function (im) {
      if (ready(im)) return Promise.resolve(im);
      return new Promise(function (res) {
        im.addEventListener('load', function () { res(im); }, { once: true });
        im.addEventListener('error', function () { res(null); }, { once: true });
        setTimeout(function () { res(ready(im) ? im : null); }, 2500);
      });
    }));
  }

  /* ── HTML ─────────────────────────────────────────────────────────── */
  function html(rank, cls) {
    var k = rankKey(rank);
    return '<span class="pc-medal ' + k + (cls ? ' ' + cls : '') + '" role="img" aria-label="' +
           (k === 'gold' ? 'طلا' : k === 'silver' ? 'نقره' : 'برنز') + '"></span>';
  }
  function trophyHtml(rank, cls, size) {
    var k = rankKey(rank);
    var st = size ? ' style="width:' + size + 'px;height:' + Math.round(size * 1.24) + 'px"' : '';
    return '<span class="pc-trophy ' + k + (cls ? ' ' + cls : '') + '" role="img" aria-label="جام ' +
           (k === 'gold' ? 'طلا' : k === 'silver' ? 'نقره' : 'برنز') + '"' + st + '></span>';
  }

  function starHtml(rank, cls, size) {
    var k = rankKey(rank);
    var st = size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '';
    return '<span class="pc-star ' + k + (cls ? ' ' + cls : '') + '" role="img" aria-label="ستارهٔ ' +
           (k === 'gold' ? 'طلا' : k === 'silver' ? 'نقره' : 'برنز') + '"' + st + '></span>';
  }

  /* ── canvas ───────────────────────────────────────────────────────── */
  /**
   * paint(ctx, rank, cx, cy, size, opts)
   *   cx,cy  = مرکز مدال
   *   size   = قطر مدال
   *   opts.shadow  = هالهٔ طلایی/نقره‌ای/برنزی (پیش‌فرض true)
   *   opts.emoji   = اگر تصویر آماده نبود، ایموجی رسم شود (پیش‌فرض true)
   */
  function paint(ctx, rank, cx, cy, size, opts) {
    opts = opts || {};
    var k = rankKey(rank);
    var im = img(SRC[k]);
    var half = size / 2;
    if (ready(im)) {
      ctx.save();
      if (opts.shadow !== false) {
        try {
          ctx.shadowColor = k === 'gold' ? 'rgba(212,175,55,.75)'
                          : k === 'silver' ? 'rgba(184,194,204,.65)'
                          : 'rgba(198,123,58,.7)';
          ctx.shadowBlur = Math.max(6, size * 0.34);
        } catch (e) {}
      }
      try { ctx.drawImage(im, cx - half, cy - half, size, size); }
      catch (e) {}
      ctx.restore();
      return true;
    }
    if (opts.emoji !== false) {
      try {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 ' + Math.round(size * 0.92) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.fillText(EM[+rank] || EM[1], cx, cy);
        ctx.restore();
      } catch (e) {}
    }
    return false;
  }

  /**
   * paintTrophy(ctx, rank, cx, cy, height, opts)
   *   cy = مرکز عمودی؛ تصویر با نسبت خودش مقیاس می‌شود و وسط‌چین می‌نشیند.
   */
  function paintTrophy(ctx, rank, cx, cy, height, opts) {
    opts = opts || {};
    var k = rankKey(rank);
    var im = img(TROPHY_SRC[k]);
    if (ready(im)) {
      var ratio = (im.naturalWidth || 1) / (im.naturalHeight || 1);
      var w = height * ratio, h = height;
      ctx.save();
      if (opts.shadow !== false) {
        try { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = Math.max(6, height * 0.12); ctx.shadowOffsetY = height * 0.02; }
        catch (e) {}
      }
      try { ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); } catch (e) {}
      ctx.restore();
      return true;
    }
    if (opts.emoji !== false) {
      try {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 ' + Math.round(height * 0.8) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.fillText('🏆', cx, cy);
        ctx.restore();
      } catch (e) {}
    }
    return false;
  }

  /* ── آماده‌سازی CSS برای محیطی که style.css ندارد (مثلاً canvas-only) ── */
  function ensureStyle() {
    if (document.getElementById('pc-medals-css')) return;
    var st = document.createElement('style');
    st.id = 'pc-medals-css';
    st.textContent =
      '.pc-medal{display:inline-block;width:1.42em;height:1.42em;vertical-align:-.38em;' +
      'background-size:contain;background-repeat:no-repeat;background-position:center;' +
      'filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}' +
      '.pc-medal.gold{background-image:url(' + SRC.gold + ')}' +
      '.pc-medal.silver{background-image:url(' + SRC.silver + ')}' +
      '.pc-medal.bronze{background-image:url(' + SRC.bronze + ')}' +
      '.pc-medal.lg{width:26px;height:26px;vertical-align:middle}' +
      '.pc-medal.xl{width:40px;height:40px;vertical-align:middle}' +
      '.pc-medal.sm{width:16px;height:16px;vertical-align:-3px}' +
      '.pc-medal.disc{-webkit-mask-image:url("data:image/svg+xml;charset=utf8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Ccircle cx=\'12\' cy=\'14.6\' r=\'7.3\' fill=\'%23fff\'/%3E%3C/svg%3E");' +
      'mask-image:url("data:image/svg+xml;charset=utf8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Ccircle cx=\'12\' cy=\'14.6\' r=\'7.3\' fill=\'%23fff\'/%3E%3C/svg%3E");' +
      '-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;' +
      '-webkit-mask-position:center;mask-position:center}' +
      '.pc-trophy{display:inline-block;width:22px;height:28px;background-size:contain;' +
      'background-repeat:no-repeat;background-position:center bottom;' +
      'filter:drop-shadow(0 6px 16px rgba(0,0,0,.5))}' +
      '.pc-trophy.gold{background-image:url(' + TROPHY_SRC.gold + ')}' +
      '.pc-trophy.silver{background-image:url(' + TROPHY_SRC.silver + ')}' +
      '.pc-trophy.bronze{background-image:url(' + TROPHY_SRC.bronze + ')}' +
      '.pc-star{display:inline-block;width:1.42em;height:1.42em;vertical-align:-.38em;' +
      'background-size:contain;background-repeat:no-repeat;background-position:center;' +
      'filter:drop-shadow(0 2px 5px rgba(0,0,0,.5))}' +
      '.pc-star.gold{background-image:url(' + STAR_SRC.gold + ')}' +
      '.pc-star.silver{background-image:url(' + STAR_SRC.silver + ')}' +
      '.pc-star.bronze{background-image:url(' + STAR_SRC.bronze + ')}';
    (document.head || document.documentElement).appendChild(st);
  }

  /**
   * paintStar(ctx, rank, cx, cy, size, opts)
   *   star for the season race — `size` is the full width of the star.
   */
  function paintStar(ctx, rank, cx, cy, size, opts) {
    opts = opts || {};
    var k = rankKey(rank);
    var im = img(STAR_SRC[k]);
    if (ready(im)) {
      ctx.save();
      if (opts.shadow !== false) {
        try { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = Math.max(4, size * 0.14); ctx.shadowOffsetY = size * 0.03; }
        catch (e) {}
      }
      try { ctx.drawImage(im, cx - size / 2, cy - size / 2, size, size); } catch (e) {}
      ctx.restore();
      return true;
    }
    if (opts.emoji !== false) {
      try {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 ' + Math.round(size * 0.8) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.fillText('★', cx, cy);
        ctx.restore();
      } catch (e) {}
    }
    return false;
  }

  window.PC_MEDALS = Object.freeze({
    html: html,
    trophyHtml: trophyHtml,
    paint: paint,
    paintTrophy: paintTrophy,
    starHtml: starHtml,
    paintStar: paintStar,
    preload: preload,
    sprite: function (rank) { return img(SRC[rankKey(rank)]); },
    trophySprite: function (rank) { return img(TROPHY_SRC[rankKey(rank)]); },
    ensureStyle: ensureStyle,
    key: rankKey,
    SRC: SRC,
    TROPHY_SRC: TROPHY_SRC,
    STAR_SRC: STAR_SRC,
    starSprite: function (rank) { return img(STAR_SRC[rankKey(rank)]); }
  });

  if (typeof document !== 'undefined') {
    /* هر صفحه‌ای که medals.js را دارد باید استایل را هم داشته باشد؛
       سایت عمومی style.css پنل را بار نمی‌کند (باگ: مدال‌ها بی‌تصویر می‌شدند). */
    try { ensureStyle(); } catch (e) {}
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preload, { once: true });
    else preload();
  }
})();
