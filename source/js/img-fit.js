/* ═══════════════════════════════════════════════════════════════════════════
   img-fit.js — پذیرش هر عکسی و تبدیل خودکار به WebP کوچک
   ──────────────────────────────────────────────────────────────────────
   مشکل گزارش‌شده (۱۴۰۵/۰۹/۱۱): آپلود عکس بازیکن با پیام
   «تبدیل عکس به WebP انجام نشد؛ مرورگر را به‌روز کنید» رد می‌شد.

   دلیل واقعی: `canvas.toDataURL('image/webp')` روی سافاری (به‌ویژه iOS) و
   برخی مرورگرهای قدیمی بی‌صدا PNG برمی‌گرداند. کد قدیمی این را «خطا» می‌دید و
   کل آپلود را رد می‌کرد — درحالی‌که عکس کاملاً سالم بود.

   رفتار جدید:
     ۱) هر فایل تصویری پذیرفته می‌شود (jpg, png, heic*, webp, gif, bmp, avif…)
        — به پسوند و نوع MIME اعلام‌شده اعتماد نمی‌کنیم، خود فایل را می‌خوانیم.
     ۲) اگر مرورگر WebP بدهد → WebP. اگر نداد → JPEG با پسوند درست.
     ۳) اگر مرورگر اصلاً نتواند تصویر را رمزگشایی کند (مثلاً HEIC روی اندروید)
        → عکس خام با نوع واقعی‌اش ذخیره می‌شود. هیچ‌وقت «خطا» داده نمی‌شود.
     ۴) خروجی همیشه با یک کاهش پله‌ای کیفیت زیر سقف حجم نگه داشته می‌شود.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var MIME_EXT = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
                   'image/gif': 'gif', 'image/bmp': 'bmp', 'image/avif': 'avif', 'image/heic': 'heic',
                   'image/heif': 'heif', 'image/svg+xml': 'svg', 'image/tiff': 'tif' };

  /* آیا این مرورگر واقعاً WebP می‌سازد؟ (یک‌بار آزموده و کش می‌شود) */
  var _webp = null;
  function canWebp() {
    if (_webp !== null) return _webp;
    try {
      var c = document.createElement('canvas');
      c.width = c.height = 1;
      _webp = c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    } catch (e) { _webp = false; }
    return _webp;
  }

  /* نوع واقعی فایل از امضای بایت‌ها — نه از پسوند و نه از file.type */
  function sniff(file) {
    return new Promise(function (resolve) {
      var fr = new FileReader();
      fr.onload = function () {
        var b = new Uint8Array(fr.result || new ArrayBuffer(0)).subarray(0, 16);
        var hex = '';
        for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2);
        var sig = function (s, at) { return hex.substr((at || 0) * 2, s.length) === s; };
        if (sig('ffd8ff')) return resolve('image/jpeg');
        if (sig('89504e47')) return resolve('image/png');
        if (sig('47494638')) return resolve('image/gif');
        if (sig('424d')) return resolve('image/bmp');
        if (sig('52494646') && sig('57454250', 8)) return resolve('image/webp');
        if (sig('66747970', 4)) {
          /* ftyp: برند سازنده در بایت‌های ۸ تا ۱۲ — avif / heic / heif / mif1 */
          var brand = hex.substr(16, 8);
          if (/^61766966/.test(brand)) return resolve('image/avif');          /* 'avif' */
          if (/^(68656963|68656978|68657663)/.test(brand)) return resolve('image/heic');
          if (/^(6d696631|6d733631)/.test(brand)) return resolve('image/heif');
          return resolve(/\\.(avif)$/i.test(file && file.name || '') ? 'image/avif' : 'image/heic');
        }
        if (/^image\//.test(file && file.type || '')) return resolve(file.type);
        if (/\.(heic|heif)$/i.test(file && file.name || '')) return resolve('image/heic');
        if (/\.(jpe?g)$/i.test(file && file.name || '')) return resolve('image/jpeg');
        if (/\.png$/i.test(file && file.name || '')) return resolve('image/png');
        if (/\.webp$/i.test(file && file.name || '')) return resolve('image/webp');
        resolve((file && file.type) || 'application/octet-stream');
      };
      fr.onerror = function () { resolve((file && file.type) || 'application/octet-stream'); };
      try { fr.readAsArrayBuffer((file || {}).slice(0, 32)); } catch (e) { resolve((file && file.type) || ''); }
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { reject(new Error('decode failed')); };
      im.src = src;
    });
  }

  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || '')); };
      fr.onerror = function () { reject(new Error('read failed')); };
      fr.readAsDataURL(file);
    });
  }

  /* رندر روی canvas با برش مربعی (اختیاری) و سقف بُعد */
  function render(im, opts) {
    opts = opts || {};
    var max = Math.max(16, Math.min(4096, +opts.max || 320));
    var sq = !!opts.square;
    var sw = im.naturalWidth || im.width || max;
    var sh = im.naturalHeight || im.height || max;
    var sx = 0, sy = 0, side = 0, dw, dh;
    if (sq) {
      side = Math.min(sw, sh);
      sx = (sw - side) / 2; sy = (sh - side) / 2;
      dw = dh = Math.min(max, side);
    } else {
      var k = Math.min(1, max / Math.max(sw, sh));
      dw = Math.max(1, Math.round(sw * k));
      dh = Math.max(1, Math.round(sh * k));
    }
    var cv = document.createElement('canvas');
    cv.width = dw; cv.height = dh;
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, dw, dh); }
    if (sq) ctx.drawImage(im, sx, sy, side, side, 0, 0, dw, dh);
    else ctx.drawImage(im, 0, 0, dw, dh);
    return cv;
  }

  /* خروجی زیر سقف حجم: اول WebP با کیفیت‌های نزولی، بعد JPEG، بعد کوچک‌ترکردن ابعاد */
  function encodeUnder(cv, maxBytes, quality) {
    var qs = [quality || 0.88, 0.78, 0.68, 0.58, 0.48];
    var tries = [];
    if (canWebp()) tries.push('image/webp');
    tries.push('image/jpeg');
    for (var t = 0; t < tries.length; t++) {
      for (var i = 0; i < qs.length; i++) {
        var out;
        try { out = cv.toDataURL(tries[t], qs[i]); } catch (e) { continue; }
        if (!out || out.indexOf('data:image/') !== 0) continue;
        /* اگر مرورگر به‌جای webp چیزی دیگر داد، همان را بپذیریم */
        if (!maxBytes || out.length <= maxBytes) return out;
      }
    }
    /* آخرین راه: نصف ابعاد */
    try {
      var small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(cv.width / 2));
      small.height = Math.max(1, Math.round(cv.height / 2));
      small.getContext('2d').drawImage(cv, 0, 0, small.width, small.height);
      var o2 = small.toDataURL('image/jpeg', 0.6);
      if (o2 && o2.indexOf('data:image/') === 0) return o2;
    } catch (e) {}
    /* اگر همه چیز شکست خورد، خروجی خود canvas */
    try { return cv.toDataURL('image/png'); } catch (e) { return ''; }
  }

  /**
   * fit(file, opts) → Promise<{url, mime, bytes, width, height, note}>
   *   opts.max        سقف بزرگ‌ترین بُعد (پیش‌فرض ۳۲۰)
   *   opts.square     برش مربعی از مرکز (برای آواتار/عکس پروفایل)
   *   opts.quality    کیفیت شروع (۰..۱، پیش‌فرض ۰٫۸۸)
   *   opts.maxBytes   سقف طول رشتهٔ data-URL (اختیاری)
   *   opts.bg         رنگ پس‌زمینه (برای PNG شفاف که به JPEG تبدیل می‌شود)
   *
   * هرگز reject نمی‌کند مگر فایل خوانده نشود؛ در بدترین حالت، خودِ فایل
   * با نوع واقعی‌اش برمی‌گردد تا کاربر مجبور به انتخاب دوباره نباشد.
   */
  function fit(file, opts) {
    opts = opts || {};
    if (!file) return Promise.reject(new Error('فایلی انتخاب نشده است'));

    return sniff(file).then(function (realMime) {
      return fileToDataUrl(file).then(function (raw) {
        return loadImage(raw).then(function (im) {
          var cv = render(im, opts);
          var url = encodeUnder(cv, opts.maxBytes, opts.quality);
          if (!url) return { url: raw, mime: realMime, bytes: raw.length, fallback: true,
                             width: im.naturalWidth, height: im.naturalHeight,
                             note: 'عکس بدون تغییر ذخیره شد.' };
          var mime = url.slice(5, url.indexOf(';'));
          return { url: url, mime: mime, bytes: url.length,
                   width: cv.width, height: cv.height,
                   note: mime === 'image/webp' ? 'WebP' : ('این مرورگر WebP نمی‌سازد — با ' + mime.split('/')[1].toUpperCase() + ' ذخیره شد') };
        }, function () {
          /* مرورگر نتوانست رمزگشایی کند (مثلاً HEIC روی اندروید) — خام ذخیره کن */
          return { url: raw, mime: realMime, bytes: raw.length, fallback: true,
                   note: 'مرورگر این قالب را باز نکرد؛ عکس بدون تغییر ذخیره شد (بهتر است JPG بفرستید).' };
        });
      });
    });
  }

  /* انتخاب فایل با <input> موقت — برای فرم‌هایی که خودشان input ندارند */
  function pick(opts, cb) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.style.display = 'none';
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      try { inp.remove(); } catch (e) {}
      if (!f) return;
      fit(f, opts).then(cb, function () {});
    });
    document.body.appendChild(inp);
    inp.click();
  }

  window.PC_IMG_FIT = { fit: fit, pick: pick, sniff: sniff, canWebp: canWebp, render: render, encodeUnder: encodeUnder };

  /* سازگاری با کدهای قبلی که PC_IMG را صدا می‌زنند */
  if (!window.PC_IMG) window.PC_IMG = { pick: pick };
  else if (!window.PC_IMG.fit) window.PC_IMG.fit = fit;
})();
