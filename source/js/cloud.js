/* ═══════════════════════════════════════════════════════════════════
   پات کلاب • Putt Club Golf Academy — لایهٔ همگام‌سازی ابری (localStorage ↔ Supabase)
   ─────────────────────────────────────────────────────────────────────
   فاز ۱: آینهٔ کلید/مقدار روی جدول ga_store با پروتکل LWW
   (Last-Write-Wins). هر کلید ga_* که در localStorage نوشته یا حذف شود،
   در «صف کثیف» ثبت و به‌صورت debounced به دیتابیس ارسال می‌شود؛
   در شروع جلسه، دادهٔ جدیدترِ سمت سرور کشیده می‌شود.
   بدون هیچ وابستگی خارجی؛ در نبودِ کانفیگ، خاموش و بی‌ضرر است.

   پیکربندی:
   • مقادیر پیش‌فرض (DEF) داخل باندل build امبد می‌شوند.
   • بدون redeploy قابل بازنویسی است: کلید ga_cloud_cfg در localStorage
     یا پنل کوچک «☁️» گوشهٔ صفحه.
   • دیباگ/اتوماسیون: window.GA_CLOUD.status() | pull() | push() | test()
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── کانفیگ پیش‌فرض (embed شده) ────────────────────────────────────
     توجه: این کلید، کلید عمومی (anon/publishable) است و برای مصرف
     سمت کلاینت طراحی شده؛ هرگز کلید service_role را اینجا نگذارید. */
  var DEF = {
    url: 'https://iultwqtzvrysugfxwshw.supabase.co',
    key: 'sb_publishable_058vN6QjD4sUC9Mam5izUg__vjKt9d0',
    on: true
  };

  var CFG_KEY = 'ga_cloud_cfg';      // بازنویسی کاربر: {url, key, on}
  var DIRTY_KEY = 'ga_cloud_dirty';  // صف کثیف: { "<key>": isoStampِ تغییر محلی }
  var TS_KEY = 'ga_cloud_ts';        // آخرین updated_atِ همگام‌شده به‌ازای هر کلید
  var PFX = 'ga_';                   // پیشوند کلیدهای کاندید همگام‌سازی

  /* کلیدهایی که هرگز sync نمی‌شوند (جلسه/سید/دستگاه‌محور/درون‌سازمانی) */
  var SKIP = {
    'ga_clock_offset': 1,
    'ga_session': 1,
    'ga_seed_v2': 1,
    'ga_cloud_cfg': 1,
    'ga_backup_slots': 1,      // نسخه‌های محلیِ «پشتیبان آکادمی»: فقط روی همین دستگاه، ابری نیست
    'ga_cloud_dirty': 1,
    'ga_cloud_ts': 1,
    'ga_edit_at': 1,
    'ga_cloud_parked': 1,      // تغییرات ارسال‌نشدنیِ کاربر قبلی روی این دستگاه (فقط محلی، برای بازیابی دستی)
    'ga_cloud_unseen': 1,      // کلیدهایی که روی دستگاه هستند ولی با حساب فعلی از سرور دیده نمی‌شوند (فقط محلی)
    '__ga_t': 1,
    /* امنیت: یوزر/رمز هرگز روی ابر نرود — فقط محلی نگه داشته می‌شود */
    'ga_users': 1,
    'ga_player_users': 1,
    /* پیش‌پرکردن فرم ورود همین دستگاه — نباید روی ابر برود (نام آخرین یوزر را برای همه فاش می‌کرد) */
    'ga_last_user': 1,
    'ga_user_label': 1,
    /* دروازهٔ زمان (ga_epoch) و کشِ محلیِ آن: فقط خواندنی، هرگز از دستگاه به ابر نمی‌رود */
    'ga_epoch': 1,
    '__ga_epoch': 1
  };

  /* ── هویت و مجوز نوشتن (حساب‌های ابری 2026-10-07) ──
     همهٔ درخواست‌ها با JWT کاربرِ واردشده فرستاده می‌شوند (GA_AUTH در js/auth.js).
     عضو فقط کلیدهای سهم خودش را می‌فرستد؛ سرور (ga-sync) همین را دوباره اعمال می‌کند. */
  var MEMBER_KEYS = { ga_msg_reads: 1, ga_avatars: 1, ga_cart: 1, ga_fav: 1, ga_coins: 1, ga_coinreq: 1 };
  function auth() { try { return (typeof window !== 'undefined' && window.GA_AUTH) || null; } catch (e) { return null; } }
  function role() {
    var A = auth();
    if (!A) return 'admin';                // تست‌های node/هدلس بدون ماژول هویت: رفتار قبلی
    var p = A.profile();
    if (!p || p.active === false) return 'guest';
    return p.role === 'admin' ? 'admin' : 'member';
  }
  function canWrite(k) {
    var r = role();
    return r === 'admin' || (r === 'member' && !!MEMBER_KEYS[k]);
  }
  function bearer(sync) {
    var A = auth(), key = cfg().key;
    if (!A) return Promise.resolve(key);
    if (sync) return Promise.resolve(A.token() || key);
    return A.fresh().then(function (t) { return t || key; }, function () { return key; });
  }

  var inBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  var mem = {}; // ذخیرهٔ جایگزین برای تست هدلس (node)

  function ls() {
    try { if (inBrowser && window.localStorage) return window.localStorage; } catch (e) {}
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      setItem: function (k, v) { mem[k] = String(v); },
      removeItem: function (k) { delete mem[k]; },
      key: function (i) { return Object.keys(mem)[i]; },
      get length() { return Object.keys(mem).length; }
    };
  }

  function jread(k, dflt) {
    try { var s = ls().getItem(k); return s ? JSON.parse(s) : (dflt || {}); } catch (e) { return dflt || {}; }
  }
  function jwrite(k, o) { try { ls().setItem(k, JSON.stringify(o)); } catch (e) {} }

  function cfg() {
    try {
      var o = JSON.parse(ls().getItem(CFG_KEY) || 'null');
      if (o && typeof o === 'object') return { url: o.url || DEF.url, key: o.key || DEF.key, on: o.on !== false };
    } catch (e) {}
    return { url: DEF.url, key: DEF.key, on: DEF.on !== false };
  }
  function hasCred() {
    var c = cfg();
    return !!(c.on && /^https:\/\/.+/.test(c.url) && c.key && c.key.length > 20);
  }

  var state = { phase: 'off', msg: '', last: null, err: null, errors: [], pulled: 0, pushed: 0, read: null };
  var pushFlight = null, pullFlight = null;
  var MAX_EDGE_BYTES = 2 * 1024 * 1024; // همسان با سقف UTF-8 تابع ga-sync؛ نیازمند انتشار نسخهٔ جدید تابع
  var KEEPALIVE_BYTES = 48 * 1024; // مرورگر برای کل درخواست‌های keepalive سقف حدود 64KB دارد
  var REQUEST_TIMEOUT = 25000;

  function pendingKeys() {
    return Object.keys(jread(DIRTY_KEY, {})).filter(function (k) {
      return k.indexOf(PFX) === 0 && k !== PFX && !SKIP[k] && canWrite(k);
    });
  }
  function byteLength(text) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length;
    return encodeURIComponent(text).replace(/%[A-F\d]{2}/gi, 'x').length;
  }
  function queueInfo() {
    var L = ls();
    return pendingKeys().map(function (k) { return { key: k, bytes: byteLength(L.getItem(k) || 'null') }; });
  }
  function errorText(e) {
    var detail = String(e && e.message || 'خطای نامشخص');
    var key = cfg().key;
    if (key) detail = detail.split(key).join('[کلید]');
    if (e && e.code === 'TIMEOUT') return 'مهلت پاسخ سرور تمام شد؛ داده در صف محفوظ است.';
    if (e && e.network) return 'ارتباط با سرویس ارسال قطع شد؛ داده در صف محفوظ است. ' + detail;
    if (e && e.status === 413) {
      if (e.localLimit) return 'حجم درخواست از سقف ' + Math.floor(e.maxBytes / 1024) + ' KB پنل بیشتر است؛ داده در صف محفوظ است. ' + detail;
      if (e.maxBytes) return 'سرور درخواست را با سقف ' + Math.floor(e.maxBytes / 1024) + ' KB رد کرد (HTTP 413)؛ داده در صف محفوظ است. ' + detail;
      return 'سرور ga-sync درخواست را به‌دلیل محدودیت حجم رد کرد (HTTP 413)؛ سقف تابع روی Supabase باید به‌روز شود. داده در صف محفوظ است.';
    }
    return (e && e.status ? 'HTTP ' + e.status + ' — ' : '') + detail;
  }
  var applying = false; // هنگام اعمالِ pull، نگهبانِ setItem غیرفعال است (جلوگیری از پینگ‌پنگ)

  function setPhase(p, m) {
    state.phase = p;
    if (m !== undefined) state.msg = m;
    state.last = new Date().toISOString();
    if (inBrowser) render();
  }

  /* پاسخ HTTP ناموفق یا بدون تأیید صریح هرگز به‌معنی ذخیره‌شدن نیست. */
  /* ── ساعت سرور: هر پاسخ Supabase سرآیند Date دارد. اختلاف ساعت دستگاه با سرور نگه داشته می‌شود تا
     (۱) زمانِ رکوردها (اشتراک و …) با ساعت سرور ثبت شود، (۲) نسخه‌های «آینده» که دستگاهی با تاریخ
     اشتباه ساخته در ادغام برنده نشوند، (۳) به کاربر هشدارِ تنظیم ساعت داده شود. ── */
  var CLOCK_KEY = 'ga_clock_offset', SKEW_WARN = 5 * 60000;
  var clockOffset = (function () { try { var o = Number(localStorage.getItem(CLOCK_KEY)); return Number.isFinite(o) ? o : 0; } catch (e) { return 0; } })();
  var clockKnown = false;
  function noteServerDate(h) {
    var t = Date.parse(h || '');
    if (!Number.isFinite(t)) return;
    var o = t + 500 - Date.now();            // سرآیند Date دقت ثانیه دارد
    if (clockKnown && Math.abs(o - clockOffset) < 3000) return;
    clockOffset = Math.abs(o) < 3000 ? 0 : o; clockKnown = true;
    try { localStorage.setItem(CLOCK_KEY, String(Math.round(clockOffset))); } catch (e) {}
    clockBanner();
  }
  function serverNow() { return Date.now() + clockOffset; }
  function futureLimit() { return serverNow() + SKEW_WARN; }
  function clockBanner() {
    if (typeof document === 'undefined' || !document.body) return;
    var el = document.getElementById('ga-clock-warn');
    if (Math.abs(clockOffset) < SKEW_WARN) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'ga-clock-warn'; el.setAttribute('role', 'alert');
      el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99998;padding:8px 14px;background:#7a1f1f;color:#fff;font:inherit;font-size:13px;text-align:center;box-shadow:0 2px 12px rgba(0,0,0,.35)';
      document.body.appendChild(el);
    }
    var mins = Math.round(Math.abs(clockOffset) / 60000), txt = mins >= 90 ? (Math.round(mins / 60) + ' ساعت') : (mins + ' دقیقه');
    el.textContent = '⚠️ ساعت/تاریخ این دستگاه ' + txt + (clockOffset < 0 ? ' جلوتر' : ' عقب‌تر') +
      ' از زمان واقعی است. لطفاً ساعت و تاریخ دستگاه را روی «تنظیم خودکار» بگذارید — پنل زمان سرور را به کار می‌برد، اما سایر برنامه‌ها ممکن است اشتباه کنند.';
  }
  window.GA_CLOCK = {
    now: serverNow,
    iso: function () { return new Date(serverNow()).toISOString(); },
    date: function () { return new Date(serverNow()); },
    offset: function () { return clockOffset; },
    known: function () { return clockKnown; },
    note: noteServerDate,
  };

  function requestJSON(url, init) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeout = null, timedOut = false;
    if (controller) {
      init.signal = controller.signal;
      timeout = setTimeout(function () { timedOut = true; controller.abort(); }, REQUEST_TIMEOUT);
    }
    var run = Promise.resolve().then(function () { return fetch(url, init); }).then(function (r) {
      try { noteServerDate(r.headers && r.headers.get('date')); } catch (_) {}
      return r.text().then(function (text) {
        var json = null;
        try { json = text ? JSON.parse(text) : null; } catch (_) {}
        if (!r.ok) {
          var e = new Error((json && (json.err || json.message || json.error || json.hint)) || ('HTTP ' + r.status));
          e.status = r.status;
          e.code = json && json.code;
          if (json && typeof json.maxBytes === 'number') e.maxBytes = json.maxBytes;
          throw e;
        }
        if (json === null && text) throw new Error('پاسخ سرور JSON معتبر نیست؛ ارسال تأیید نشد.');
        return json;
      });
    });
    return run.then(function (data) {
      clearTimeout(timeout);
      return data;
    }, function (e) {
      clearTimeout(timeout);
      if (timedOut) { e = new Error('Request timeout'); e.code = 'TIMEOUT'; }
      if (!e.status && (e.name === 'TypeError' || e.name === 'AbortError' || timedOut)) e.network = true;
      throw e;
    });
  }

  function rest(path, init) {
    var c = cfg();
    init = init || {};
    return bearer(false).then(function (tok) {
      var h = { apikey: c.key, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' };
      Object.keys(init.headers || {}).forEach(function (k) { h[k] = init.headers[k]; });
      return requestJSON(c.url.replace(/\/+$/, '') + '/rest/v1/' + path, {
        method: init.method || 'GET', headers: h, body: init.body || null, mode: 'cors'
      });
    });
  }

  /* ── encode/decode: مقادیر localStorage رشته‌اند؛ ستون value از نوع jsonb ── */
  function encode(v) {
    try {
      var value = JSON.parse(v);
      // JSON null در PostgREST به SQL NULL تبدیل می‌شود؛ ستون v تهی‌پذیر نیست.
      return value === null ? { __raw: String(v) } : value;
    } catch (e) { return { __raw: v }; }
  }
  function decode(v) {
    if (v && typeof v === 'object' && typeof v.__raw === 'string' && Object.keys(v).length === 1) return v.__raw;
    return JSON.stringify(v);
  }

  function localStamp() { return new Date().toISOString(); }
  /* نسخهٔ ابری با «برابری زمانِ سرور» سنجیده می‌شود، نه «بزرگ‌تر بودن»: ساعت دستگاه‌ها مهم نیست و
     ردیفی که با ساعت اشتباهِ یک دستگاه (مثلاً یک روز جلو) ثبت شده، تغییرات بعدی را پنهان نمی‌کند. */
  function sameStamp(a, b) {
    if (!a || !b) return false;
    var x = Date.parse(a), y = Date.parse(b);
    return Number.isFinite(x) && Number.isFinite(y) ? x === y : String(a) === String(b);
  }
  /* کلیدی که روی این دستگاه در صف است ولی کاربرِ واردشدهٔ فعلی اجازهٔ ارسالش را ندارد (مثلاً مدیر روی
     همین مرورگر چیزی ذخیره نکرده بود و بعد عضو وارد شد) نباید جلوی دیدن نسخهٔ ابری را برای همیشه بگیرد.
     مقدار محلی پاک نمی‌شود؛ در ga_cloud_parked کنار گذاشته می‌شود و نسخهٔ ابری نمایش داده می‌شود. */
  var PARK_KEY = 'ga_cloud_parked';
  /* کلیدهایی که روی همین دستگاه مقدار دارند ولی در فهرستِ کامل سرور برنگشتند — چون حذف شده‌اند
     یا چون با این حساب/نقش اجازهٔ دیدنشان نیست (RLS). فقط ثبت می‌شود؛ هیچ‌چیز حذف نمی‌شود. */
  var UNSEEN_KEY = 'ga_cloud_unseen';
  function park(k, raw, stamp) {
    try {
      var p = jread(PARK_KEY, {});
      p[k] = { raw: raw, stamp: stamp, at: localStamp(), user: (auth() && auth().user()) || null };
      var keys = Object.keys(p).sort(function (a, b) { return String(p[b].at).localeCompare(String(p[a].at)); });
      keys.slice(30).forEach(function (x) { delete p[x]; });
      jwrite(PARK_KEY, p);
    } catch (e) {}
  }

  function syncableKeys() {
    var out = [], L = ls();
    for (var i = 0; i < L.length; i++) {
      var k = L.key(i);
      if (k && k.indexOf(PFX) === 0 && k !== PFX && !SKIP[k]) out.push(k);
    }
    return out;
  }

  /* ── علامت‌گذاری تغییرات (نگهبان setItem/removeItem + جاروب دوره‌ای) ── */
  /* محافظ «پیش‌فرضِ قبل از دریافت»: کلیدی که روی این دستگاه نبود و پیش از اولین دریافتِ
     مجاز (با ورود) ساخته شد — مثل تیم‌های پیش‌فرض «نبرد میدان‌ها» — تغییر کاربر نیست؛
     صف نمی‌شود تا مقدار واقعی ابر را بازنویسی نکند. اگر ابر آن کلید را نداشت، بعد از دریافت صف می‌شود. */
  var authPulled = false, seeded = {};
  var draftPulledAt = null;   /* آخرین وقتی که پیش‌نویس از ابر ادغام شد */
  var lastCardsCount = 0;
  var tourHealed = false;   /* TOUR_AUTOHEAL_V1 — یک‌بار در هر نشست */

  /* ── مسابقات (ga_tournaments) ──────────────────────────────────────────────
     این کلید یک «آرایهٔ کامل» در یک ردیف است؛ هر دستگاه کل آرایه را می‌فرستد. بدون ادغام،
     نسخهٔ قدیمیِ یک تب/مرورگر کل فهرست را رونویسی می‌کند و مسابقهٔ تازهٔ دستگاه دیگر گم می‌شود
     (حادثهٔ ۳۰ مهر ۱۴۰۵: مسابقهٔ مینی‌گلف پس از یک شب نبود). اینجا:
       ۱) هر مسابقه یک کلید هویتی پایدار دارد (uid یا هش قطعیِ نام+تاریخ+سطح+زمین+حفره)
       ۲) pull به‌جای «جایگزینی»، اجتماع محلی و ابری را می‌سازد (بدون تکرار)
       ۳) حذف‌ها در ga_tour_del ثبت می‌شوند تا با ادغام دوباره «زنده» نشوند
  */
  var TOUR_KEY = 'ga_tournaments', TOUR_DEL = 'ga_tour_del';
  var TOUR_DEL_DAYS = 180;
  var RES_DEL = 'ga_results_del';
  var metaFlight = null, lastMeta = {};   /* دیدبانی سبک: «کدام کلید کِی عوض شد» */

  /* ── دروازهٔ زمان (epoch) ────────────────────────────────────────────────────
     مدیرِ سرور یک برچسب زمانی می‌گذارد (کلید ga_epoch در ga_store). هر دستگاهی که پس از آن
     برچسب هنوز نتوانسته کلیدی را با سرور هم‌تراز کند، «کهنه» است: دادهٔ محلی‌اش (کشِ دیروز،
     نسخهٔ بذر، صفِ ارسال‌نشده) حق ندارد با دادهٔ سرور ادغام شود یا آن را بازنویسی کند؛
     فقط نسخهٔ سرور می‌نشیند. تغییرِ تازه‌ای که کاربر بعد از برچسب بزند «تازه» است و مثل قبل
     ادغام/ارسال می‌شود. نتیجه: دادهٔ امروز دست‌نخورده می‌ماند و از این به بعد هم چیزی کهنه
     نمی‌تواند چیزی تازه را پاک کند. */
  var epochMs = (function () {
    var t = Date.parse((function () { try { return JSON.parse(ls().getItem('__ga_epoch') || 'null'); } catch (e) { return null; } }()) || '');
    return Number.isFinite(t) ? t : 0;
  })();
  function setEpoch(v) {
    var at = Date.parse((v && (v.at || v.updated_at)) || '');
    if (!Number.isFinite(at) || at <= 0) return;
    /* فقط جلو می‌رود؛ برچسب قدیمی‌تر هرگز این دروازه را عقب نمی‌کشد */
    if (at <= epochMs) return;
    epochMs = at;
    try { ls().setItem('__ga_epoch', JSON.stringify({ at: new Date(at).toISOString() })); } catch (e) {}
  }
  /* کِی این دستگاه با سرور هم‌تراز شد؟ tsStamp = آخرین نسخهٔ سروری که دیدیم */
  function syncedSinceEpoch(tsStamp) {
    if (!epochMs) return true;                    /* برچسبی نیست ⇒ رفتار قبلی */
    var t = Date.parse(tsStamp || '');
    return Number.isFinite(t) && t >= epochMs;
  }
  function editedSinceEpoch(dirtyStamp) {
    var t = Date.parse(dirtyStamp || '');
    return Number.isFinite(t) && t >= epochMs;
  }
  /* کلید «کهنه» است اگر: برچسب زمان داریم، این دستگاه پس از برچسب با سرور هم‌تراز نشده
     و کاربر هم پس از برچسب تغییری روی آن نزده باشد. */
  function isStaleKey(k, dirtyStamp, tsStamp) {
    if (!epochMs) return false;
    if (editedSinceEpoch(dirtyStamp)) return false;
    return !syncedSinceEpoch(tsStamp);
  }
  function normText(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function djb2(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  /* ═══ TOUR_KEY_TRAP_V1 — رفع تکرار مسابقات (باگ ۱۲ آذر: ۱۲ مسابقه ← ۲۲ رکورد) ═══
     پیش از این: ensureTourUids هش را داخل uid می‌نوشت (uid = 'L'+hash) و اینجا
     'U' جلویش می‌گذاشت ⇒ کلید 'UL…' ؛ ولی همان مسابقه در رکوردی که هنوز uid نگرفته
     کلیدش 'L'+hash بود. دو کلید برای یک مسابقه ⇒ ادغام هر دو را نگه می‌داشت و
     آرایه هر بار بزرگ‌تر می‌شد. چون شناسهٔ مسابقه = ۱۰۰۰ + جایگاه آرایه، شناسه‌ها هم
     جابه‌جا می‌شدند و نتایج/پیش‌نویس یتیم می‌ماندند (علت «روز دوم وارد نمی‌شود»).

     اصلاح: پیشوندِ نوع جدا می‌شود؛ uidِ خودتولید هش‌محور (L…) هم به همان هشِ
     نام+تاریخ نگاشت می‌شود. نتیجه: هر مسابقه همیشه **یک** کلید دارد. */
  function uidIsHash(t) {
    /* uidهایی که ensureTourUids ساخته: 'L' + djb2(نام|تاریخ) */
    var u = String(t.uid || '');
    if (!u || u.charAt(0) !== 'L' || u.length > 12) return false;
    var name, date;
    if (Array.isArray(t.t)) { name = t.t[1]; date = t.t[5]; }
    else { name = t.name; date = t.date; }
    var n = normText(name);
    if (!n) return false;
    return u.slice(1) === djb2(n + '|' + String(date || ''));
  }
  function tourKeyOf(t) {
    if (!t || typeof t !== 'object') return '';
    var name, date, lvl, course, holes;
    if (Array.isArray(t.t)) { name = t.t[1]; date = t.t[5]; lvl = t.t[2]; course = t.t[3]; holes = t.t[4]; }
    else { name = t.name; date = t.date; lvl = t.lvl; course = t.course; holes = t.holes; }
    var n = normText(name);
    if (!n) return '';
    /* هویت = نام + تاریخ؛ ویرایش زمین/سطح/تعداد حفره نباید مسابقه را «دیگری» کند. */
    var hashKey = 'L' + djb2(n + '|' + String(date || ''));
    /* TOUR_KEY_STABLE_V1 — مسابقه‌ای که tid دارد، هویتش tid است.
       اگر مدیر uid را پاک کند یا مسابقه را از نو بسازد، نباید کلید عوض شود
       (وگرنه ادغام یک نسخهٔ دوم می‌سازد و تاریخ تکرار می‌شود). */
    if (typeof t.tid === 'number' && t.tid >= 1000) return 'T' + String(t.tid);
    /* uidِ خودساخته (معادلِ همین هش) نباید کلید جدا بسازد */
    if (!t.uid || uidIsHash(t)) return hashKey;
    return 'U' + String(t.uid);
  }
  function parseTourList(x) {
    if (Array.isArray(x)) return x;
    try { var o = JSON.parse(x == null ? '[]' : x); return Array.isArray(o) ? o : []; } catch (e) { return []; }
  }
  function pruneTourDel(list) {
    var cut = Date.now() - TOUR_DEL_DAYS * 86400000, out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (d) {
      if (!d || !d.k || seen[d.k]) return;
      var at = Date.parse(d.at || '');
      if (!Number.isFinite(at) || at < cut) return;
      seen[d.k] = 1; out.push({ k: String(d.k), at: new Date(at).toISOString() });
    });
    return out.slice(-600);
  }
  function readDelList(key) {
    try { return pruneTourDel(JSON.parse(ls().getItem(key || TOUR_DEL) || '[]')); } catch (e) { return []; }
  }
  function readTourDel() { return readDelList(TOUR_DEL); }
  function unionTourDel(a, b) {
    var out = pruneTourDel(a).slice();
    pruneTourDel(b).forEach(function (d) { if (!out.some(function (x) { return x.k === d.k; })) out.push(d); });
    return pruneTourDel(out);
  }
  /* ═══ TOUR_DEDUP_MERGE_V1 — خوددرمانیِ فهرست مسابقات (باگ ۱۲ آذر) ═══════════
     ریشهٔ باگ: uidِ خودساخته ('L'+hash) کلید 'UL…' می‌ساخت در حالی که همان مسابقه
     بدون uid کلید 'L…' داشت ⇒ ادغام هر دو را نگه می‌داشت و آرایه هر بار بزرگ‌تر
     می‌شد. چون شناسهٔ مسابقه = ۱۰۰۰ + جایگاه آرایه، نتایج/پیش‌نویس یتیم می‌ماندند.

     این تابع ادغام، علاوه بر اجتماع، رکوردهای تکراری را هم در هم می‌آمیزد و به هر
     مسابقه یک tid پایدار می‌دهد. پس حتی اگر یک دستگاهِ قدیمی نسخهٔ تکراری را
     دوباره بفرستد، در همان pull بعدی دوباره تمیز می‌شود. */
  function tourIdentity(t) {
    var name, date;
    if (Array.isArray(t.t)) { name = t.t[1]; date = t.t[5]; }
    else { name = t.name; date = t.date; }
    var n = normText(name);
    if (!n) return '';
    /* هویت = نام + تاریخ + سطح (سطح را نگه می‌داریم تا «پات کلاب ۱» با تاریخ یکسان باشه) */
    return n + '|' + String(date || '');
  }
  function tourRichness(t) {
    var days = Array.isArray(t.days) ? t.days.length : 0;
    var holes = Array.isArray(t.holeIds) ? t.holeIds.length : 0;
    return days * 1000 + holes * 10 + Object.keys(t).length / 100;
  }
  function dedupeTours(list) {
    var groups = [], index = {};
    (Array.isArray(list) ? list : []).forEach(function (t) {
      if (!t || typeof t !== 'object') return;
      var id = tourIdentity(t);
      if (!id) { groups.push({ id: null, items: [t] }); return; }
      if (index[id] === undefined) { index[id] = groups.length; groups.push({ id: id, items: [] }); }
      groups[index[id]].items.push(t);
    });
    var out = [];
    groups.forEach(function (g) {
      var items = g.items.slice().sort(function (a, b) { return tourRichness(b) - tourRichness(a); });
      var base = JSON.parse(JSON.stringify(items[0] || {}));
      /* فیلدهای غایب را از نسخه‌های دیگر پر کن (days / holeIds / uid / …) */
      items.slice(1).forEach(function (t) {
        Object.keys(t).forEach(function (k) {
          var v = base[k];
          var empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
          if (empty) base[k] = JSON.parse(JSON.stringify(t[k]));
        });
      });
      out.push(base);
    });
    /* ═══ TOUR_TID_STABLE_V2 — tid هرگز جابه‌جا نمی‌شود ═══════════════════════
       پیش از این: tid = 1000 + جایگاه آرایه. پس حذف یک مسابقه همهٔ شناسه‌های
       بعدش را یک واحد پایین می‌آورد و نتایج/کارت‌ها/پیش‌نویس به مسابقهٔ اشتباه
       می‌چسبیدند (همان چیزی که در ۱۲ آذر «انتخابی» را یتیم کرد).
       حالا: اول شناسه‌های موجود رزرو می‌شوند، بعد شناسه‌های تازه از بزرگ‌ترین
       شناسهٔ دیده‌شده به بعد می‌نشینند. هیچ مسابقه‌ای شناسهٔ دیگری را نمی‌گیرد. */
    var used = {}, maxTid = 999;
    out.forEach(function (t) {
      if (typeof t.tid === 'number' && t.tid >= 1000) { used[t.tid] = 1; if (t.tid > maxTid) maxTid = t.tid; }
    });
    var nextTid = maxTid + 1;
    out.forEach(function (t) {
      if (typeof t.tid === 'number' && t.tid >= 1000) return;
      while (used[nextTid]) nextTid++;
      t.tid = nextTid; used[nextTid] = 1; nextTid++;
    });
    return out;
  }
  function mergeTourList(localRaw, remoteRaw, del) {
    var L = parseTourList(localRaw), R = parseTourList(remoteRaw), dead = {}, out = [], pos = {};
    (del || []).forEach(function (d) { if (d && d.k) dead[d.k] = 1; });
    R.forEach(function (t) { var k = tourKeyOf(t); if (!k || dead[k] || pos[k] !== undefined) return; pos[k] = out.length; out.push(t); });
    L.forEach(function (t) {
      var k = tourKeyOf(t); if (!k || dead[k]) return;
      if (pos[k] !== undefined) out[pos[k]] = t;      /* ویرایشِ همین دستگاه برنده است */
      else { pos[k] = out.length; out.push(t); }       /* مسابقه‌ای که فقط این دستگاه دارد */
    });
    /* TOUR_DEDUP_MERGE_V1 — ادغام تکراری‌ها + مهر tid پایدار */
    return JSON.stringify(dedupeTours(out));
  }
  /* آخرین مقدار شناخته‌شدهٔ سرور برای هر کلید (از pull یا تأیید ارسال). اگر کدی همان داده را
     فقط با ترتیب دیگری از کلیدها دوباره ذخیره کند (مثل ga_sp_sessions هنگام ورود مدیر)، تغییر
     واقعی نیست و صف نمی‌شود. مقایسهٔ کامل فقط وقتی طول رشته برابر است انجام می‌شود (ارزان). */
  var synced = {};
  function noteSynced(k, raw) {
    if (typeof raw === 'string') synced[k] = { raw: raw, len: raw.length, canon: null };
    else delete synced[k];
  }
  function sameAsSynced(k) {
    var s = synced[k]; if (!s) return false;
    var raw = ls().getItem(k);
    if (raw === null || raw.length !== s.len) return false;
    if (raw === s.raw) return true;
    try {
      if (s.canon === null) s.canon = JSON.stringify(stableValue(JSON.parse(s.raw)));
      return JSON.stringify(stableValue(JSON.parse(raw))) === s.canon;
    } catch (e) { return false; }
  }
  function markDirty(k, before) {
    if (applying || !k || k.indexOf(PFX) !== 0 || SKIP[k] || !hasCred()) return;
    if (sameAsSynced(k)) return;
    /* پیش‌فرضِ دستگاه (بذر) و هر ویرایشِ روی همان پیش‌فرض، تا قبل از اولین دریافتِ مجاز از سرور
       «تغییرِ کاربر» حساب نمی‌شود؛ وگرنه یک نسخهٔ ناقص (مثلاً ga_players فقط با تاریخ تولد)
       دادهٔ واقعیِ سرور را رونویسی می‌کند — همان چیزی که ۱۷ مهر ۱۴۰۵ عکس و مشخصات اعضا را پاک کرد. */
    /* مسابقات از این محافظ مستثناست: اگر کلید روی این دستگاه نبود (مرورگر تازه/پس از خروج)
       و کاربر همان‌جا مسابقه ثبت کرد، نباید بی‌صدا دور ریخته شود. ادغام اتحادی سمت سرور
       (ga-sync v11) تضمین می‌کند نسخهٔ ناقص، دادهٔ ابر را بازنویسی نکند. */
    /* ═══ DRAFT_NEVER_DROP_V1 — پیش‌نویس ضربه هرگز بی‌صدا دور ریخته نمی‌شود ═══════
       باگ ۳ آذر: پیش از این، تا وقتی «اولین دریافت مجاز» (authPulled) نیامده بود،
       هر تغییری روی کلیدی که این دستگاه نداشت دور ریخته می‌شد. مدیر روی گوشی
       ویزارد را باز می‌کرد، ضربه‌ها را وارد می‌کرد — و چون پیش‌نویس در همان
       دستگاه تازه بود، هیچ‌کدام به ابر نمی‌رفت. بعد دستگاه دیگری که پیش‌نویس
       نداشت، ابر را خالی می‌دید و همان خالی را ثبت می‌کرد.
       حالا پیش‌نویس (و کارت/نتیجه) همیشه در صف می‌نشیند؛ ادغام روزبه‌روزِ
       سرور (DRAFT_DAY_MERGE_V1) تضمین می‌کند نسخهٔ ناقص، دادهٔ ابر را پاک نکند. */
    var NEVER_DROP = { ga_score_draft: 1, ga_scorecards: 1, 'ga_results': 1 };
    if (!authPulled && (before === null || seeded[k]) && k !== TOUR_KEY && k !== TOUR_DEL && k !== RES_DEL && !NEVER_DROP[k]) { seeded[k] = 1; return; }
    if (!canWrite(k)) { noticeBlocked(k); return; }
    var d = jread(DIRTY_KEY, {}), stamp = localStamp();
    // حتی دو ویرایش در یک میلی‌ثانیه باید نسخهٔ جدا داشته باشند.
    var previous = Date.parse(d[k]);
    if (Number.isFinite(previous) && Date.parse(stamp) <= previous) stamp = new Date(previous + 1).toISOString();
    d[k] = stamp;
    jwrite(DIRTY_KEY, d);
    if (!pushFlight) setPhase('pending', pendingKeys().length + ' بخش در صف ارسال');
    else render();
    schedule(3000);
  }

  function installGuard() {
    if (!inBrowser) return;
    try {
      var proto = Object.getPrototypeOf(window.localStorage) || Storage.prototype;
      var origSet = proto.setItem, origDel = proto.removeItem;
      Object.defineProperty(proto, 'setItem', {
        configurable: true, writable: true,
        value: function (k, v) {
          var before = this.getItem(k);
          origSet.call(this, k, v);
          try { if (this === window.localStorage && before !== String(v)) markDirty(String(k), before); } catch (e) {}
        }
      });
      Object.defineProperty(proto, 'removeItem', {
        configurable: true, writable: true,
        value: function (k) {
          var before = this.getItem(k);
          origDel.call(this, k);
          try { if (this === window.localStorage && before !== null) markDirty(String(k)); } catch (e) {}
        }
      });
    } catch (e) { /* اگر قابل بازنویسی نبود، جاروب دوره‌ای جبران می‌کند */ }
  }

  /* ── شفافیت ──────────────────────────────────────────────────────────────────
     اگر نقش کاربر اجازهٔ ذخیرهٔ یک بخش مشترک (مسابقه/نتیجه/بازیکن) را نداشته باشد،
     تغییر فقط روی همان دستگاه می‌ماند. قبلاً این اتفاق کاملاً بی‌صدا بود؛ حالا یک بار
     در دقیقه به کاربر گفته می‌شود. همچنین اگر تغییری بیش از ۱۰ دقیقه در صف بماند،
     نواری نشان داده می‌شود تا کاربر بداند پنل دیگر آن را نمی‌بیند. */
  var KEY_LABEL = {
    ga_tournaments: 'مسابقات', ga_results: 'نتایج', ga_scorecards: 'کارت‌های امتیاز',
    ga_score_draft: 'پیش‌نویس امتیازها', ga_players: 'بازیکنان', ga_custom_players: 'بازیکنان جدید',
    ga_programs: 'دوره‌ها', ga_events: 'رویدادها', ga_courses: 'زمین‌ها', ga_tour_rules: 'قوانین امتیازدهی'
  };
  function labelOf(k) { return KEY_LABEL[k] || k; }
  var blockedNotice = {};
  function noticeBlocked(k) {
    var now = Date.now();
    if (blockedNotice[k] && now - blockedNotice[k] < 60000) return;
    blockedNotice[k] = now;
    setPhase('error', '«' + labelOf(k) + '» برای نقش شما در سرور ذخیره نمی‌شود.');
    toast('«' + labelOf(k) + '» فقط روی همین دستگاه ذخیره شد — برای ثبت در سرور با نقش مدیر اصلی وارد شوید.', 'err');
  }
  function stuckBanner() {
    try {
      if (typeof document === 'undefined' || !document.body) return;
      var d = jread(DIRTY_KEY, {}), keys = Object.keys(d);
      var el = document.getElementById('ga-queue-warn');
      if (!keys.length) { if (el) el.remove(); return; }
      var oldest = keys.reduce(function (m, k) { var t = Date.parse(d[k]); return Number.isFinite(t) && t < m ? t : m; }, Date.now());
      if (Date.now() - oldest < 10 * 60000) { if (el) el.remove(); return; }
      if (el) return;
      el = document.createElement('div'); el.id = 'ga-queue-warn'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99997;max-width:min(92vw,460px);padding:9px 14px;border-radius:12px;background:#5a3b0b;color:#fff3d6;border:1px solid #c9a24a;font:inherit;font-size:13px;line-height:1.6;box-shadow:0 6px 24px rgba(0,0,0,.35)';
      el.textContent = '⚠️ ' + keys.length + ' تغییر هنوز به سرور نرسیده (' + keys.map(labelOf).join('، ') + '). تا وقتی صف خالی نشود، پنل‌های دیگر این تغییرها را نمی‌بینند.';
      document.body.appendChild(el);
    } catch (e) {}
  }

  var sweepCache = {};
  function sweep() {
    try { stuckBanner(); } catch (e) {}
    if (!hasCred() || applying) return;
    var L = ls();
    var keys = syncableKeys();
    Object.keys(sweepCache).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    keys.forEach(function (k) {
      var v = L.getItem(k);
      if (sweepCache[k] !== v) markDirty(k, sweepCache[k] === undefined ? null : sweepCache[k]);
      sweepCache[k] = v;
    });
  }
  function primeSweep() {
    var L = ls();
    sweepCache = {};
    syncableKeys().forEach(function (k) { sweepCache[k] = L.getItem(k); });
  }

  /* سنگ‌قبر حذف تمرین: مرجِ union ابر آیتم پاک‌شده را برنمی‌گرداند */
  function spShotKey(x) {
    return [x && x.sid, x && x.t, x && x.pid, x && x.club, x && x.res].join('|');
  }
  function readSpTomb(L) {
    L = L || ls();
    try {
      var t = JSON.parse((L.getItem && L.getItem('ga_sp_tomb')) || '{"ses":{},"shot":{}}');
      if (!t || typeof t !== 'object') t = {};
      if (!t.ses || typeof t.ses !== 'object') t.ses = {};
      if (!t.shot || typeof t.shot !== 'object') t.shot = {};
      return t;
    } catch (e) { return { ses: {}, shot: {} }; }
  }
  function writeSpTomb(t, L) {
    L = L || ls();
    try { L.setItem('ga_sp_tomb', JSON.stringify({ ses: t.ses || {}, shot: t.shot || {} })); } catch (e) {}
  }
  function mixTombMaps(a, b) {
    var o = {};
    a = a || {}; b = b || {};
    Object.keys(a).forEach(function (k) { o[k] = a[k]; });
    Object.keys(b).forEach(function (k) {
      if (o[k] == null || b[k] > o[k]) o[k] = b[k];
    });
    return o;
  }
  function mixTombObj(a, b) {
    a = a && typeof a === 'object' ? a : {};
    b = b && typeof b === 'object' ? b : {};
    return { ses: mixTombMaps(a.ses, b.ses), shot: mixTombMaps(a.shot, b.shot) };
  }
  function isTombedShot(x, t) {
    if (!x) return true;
    t = t || readSpTomb();
    if (t.ses[String(x.sid)]) return true;
    if (t.shot[spShotKey(x)]) return true;
    return false;
  }
  function applyTombSessions(obj, t) {
    obj = obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {};
    t = t || readSpTomb();
    Object.keys(t.ses || {}).forEach(function (id) { delete obj[id]; });
    return obj;
  }
  function applyTombShots(arr, t) {
    t = t || readSpTomb();
    return (Array.isArray(arr) ? arr : []).filter(function (x) { return !isTombedShot(x, t); });
  }
  function stripSpStorage(L) {
    L = L || ls();
    var t = readSpTomb(L);
    try {
      var ses = JSON.parse(L.getItem('ga_sp_sessions') || '{}') || {};
      L.setItem('ga_sp_sessions', JSON.stringify(applyTombSessions(ses, t)));
    } catch (e) {}
    try {
      var arr = JSON.parse(L.getItem('ga_sp_shots') || '[]') || [];
      L.setItem('ga_sp_shots', JSON.stringify(applyTombShots(arr, t)));
    } catch (e) {}
  }
  function tombShots(arr) {
    var t = readSpTomb();
    var now = Date.now();
    (arr || []).forEach(function (x) { if (x) t.shot[spShotKey(x)] = now; });
    writeSpTomb(t);
  }
  function tombSession(sid, shots) {
    var t = readSpTomb();
    var now = Date.now();
    t.ses[String(sid)] = now;
    (shots || []).forEach(function (x) { if (x) t.shot[spShotKey(x)] = now; });
    writeSpTomb(t);
  }

  /* کلیدهای ساختاری (جلسات/ضربه‌های تمرین): مرج union + سنگ‌قبر حذف */
  function mergeSpKey(k, localRaw, remoteRaw, tomb) {
    tomb = tomb || readSpTomb();
    try {
      if (k === 'ga_sp_tomb') {
        var rt = remoteRaw ? JSON.parse(typeof remoteRaw === 'string' ? remoteRaw : JSON.stringify(remoteRaw)) : {};
        var lt = localRaw ? JSON.parse(typeof localRaw === 'string' ? localRaw : JSON.stringify(localRaw)) : {};
        return JSON.stringify(mixTombObj(rt, lt));
      }
      if (!localRaw) {
        if (k === 'ga_sp_sessions') return JSON.stringify(applyTombSessions(JSON.parse(remoteRaw || '{}'), tomb));
        if (k === 'ga_sp_shots') return JSON.stringify(applyTombShots(JSON.parse(remoteRaw || '[]'), tomb));
        return remoteRaw;
      }
      if (k === 'ga_sp_sessions') {
        var a = JSON.parse(remoteRaw) || {}, b = JSON.parse(localRaw) || {};
        Object.keys(b).forEach(function (id) { a[id] = b[id]; });
        return JSON.stringify(applyTombSessions(a, tomb));
      }
      var arr = JSON.parse(remoteRaw) || [], loc = JSON.parse(localRaw) || [];
      var seen = {}, keyFn = spShotKey;
      arr.forEach(function (x) { seen[keyFn(x)] = 1; });
      (Array.isArray(loc) ? loc : []).forEach(function (x) { if (x && !seen[keyFn(x)]) arr.push(x); });
      arr.sort(function (x, y) { return (x.t || 0) - (y.t || 0); });
      return JSON.stringify(applyTombShots(arr, tomb));
    } catch (e) { return remoteRaw; }
  }
  /* ── نوار «آفلاین»: وقتی سرور در دسترس نیست، کاربر بداند دادهٔ روی صفحه ممکن است قدیمی باشد ── */
  var lastPullOk = 0, lastPullTry = 0;
  function offlineBanner(on) {
    if (typeof document === 'undefined' || !document.body) return;
    var el = document.getElementById('ga-offline-warn');
    if (!on) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'ga-offline-warn'; el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99997;max-width:min(92vw,420px);padding:9px 14px;border-radius:12px;background:#5a3b0b;color:#fff3d6;border:1px solid #c9a24a;font:inherit;font-size:13px;line-height:1.6;box-shadow:0 6px 24px rgba(0,0,0,.35)';
    el.textContent = '📡 اتصال به سرور برقرار نیست — اطلاعات این صفحه ممکن است قدیمی باشد. تغییرات شما محفوظ است و پس از وصل شدن ارسال می‌شود.';
    document.body.appendChild(el);
  }
  /* پاک کردن نسخهٔ محلیِ داده‌های سرور (هنگام خروج/نمایش فرم ورود): مرورگر بعدی/کاربر بعدی از صفر از سرور می‌خواند.
     تغییرات ارسال‌نشده (صف) و تنظیمات خودِ دستگاه دست نمی‌خورند. */
  function wipeLocal() {
    var L = ls(), d = jread(DIRTY_KEY, {}), ts = jread(TS_KEY, {}), n = 0;
    applying = true;
    try {
      Object.keys(ts).forEach(function (k) {
        if (d[k] || SKIP[k] || k.indexOf(PFX) !== 0) return;
        try { if (L.getItem(k) !== null) { L.removeItem(k); n++; } } catch (e) {}
        delete ts[k];
      });
      jwrite(TS_KEY, ts);
    } finally { applying = false; }
    return n;
  }

  /* ── pull: اعمال دادهٔ جدیدترِ سرور روی این دستگاه ──────────────── */
  var pullFlightAuth = false;
  /* pull({keys:[…]}) = دریافت جزئی: فقط همان کلیدها (برای دیدبانی ۵ ثانیه‌ای). */
  function pull(opts) {
    var only = opts && Array.isArray(opts.keys) && opts.keys.length
      ? opts.keys.filter(function (k) { return k.indexOf(PFX) === 0 && !SKIP[k]; }) : null;
    if (only && !only.length) return Promise.resolve(false);
    if (pullFlight) {
      /* دریافتِ در جریان قبل از ورود (فقط داده‌های عمومی) بود و حالا وارد شده‌ایم ⇒ بعد از آن یک دریافت کامل */
      var A9 = auth(), nowAuth = !A9 || !!(A9.profile() && A9.token());
      if (nowAuth && !pullFlightAuth) return pullFlight.then(function () { return pull(); });
      return pullFlight;
    }
    if (pushFlight) return pushFlight.then(function () { return pull(); });
    if (!hasCred()) { setPhase('off', 'کانفیگ ابری کامل نیست — از پنل ☁️ تنظیم کنید'); return Promise.resolve(false); }
    setPhase('pulling');
    lastPullTry = Date.now();
    var A0 = auth(), authorized = !A0 || !!(A0.profile() && A0.token());
    pullFlightAuth = authorized;
    pullFlight = rest('ga_store?select=k,v,updated_at&order=updated_at.desc&limit=500' +
      (only ? '&k=in.(' + only.map(encodeURIComponent).join(',') + ')' : ''))
      .then(function (rows) {
        if (!Array.isArray(rows)) throw new Error('پاسخ دریافت داده معتبر نیست.');
        if (!only) lastMeta = {};   /* دریافت کامل = تصویر کامل سرور */
        (rows || []).forEach(function (r) { if (r && r.k === 'ga_epoch') setEpoch(r.v); });
        (rows || []).forEach(function (r) { if (r && r.k && !SKIP[r.k]) lastMeta[r.k] = r.updated_at; });
        applying = true; // نگهبانِ محلی حین اعمال خاموش است
        try {
          var d = jread(DIRTY_KEY, {}), ts = jread(TS_KEY, {}), L = ls(), applied = 0, resultsApplied = false;
          (rows || []).forEach(function (r) {
            if (!r || !r.k || SKIP[r.k]) return;
            var remoteNewer = !ts[r.k] || !sameStamp(r.updated_at, ts[r.k]);
            var localDirty = d[r.k];
            /* کهنه = هرگز پس از برچسب با سرور هم‌تراز نشده و کاربر هم تغییری نزده.
               صفِ کهنه در «پارک» (فقط محلی، برای بازیابی دستی) کنار گذاشته می‌شود و
               نسخهٔ سرور — که دادهٔ امروز است — می‌نشیند. */
            var stale = isStaleKey(r.k, localDirty, ts[r.k]);
            if (stale && localDirty) {
              park(r.k, L.getItem(r.k), localDirty);
              try { delete d[r.k]; } catch (e) {}
              localDirty = undefined;
            }
            /* ═══ CARD_UNION_V1 — استثنای مهم ═══════════════════════════════════
               قاعدهٔ عمومی «صف داری؟ پس نخوان» برای کارت/پیش‌نویس درست نیست: این دو
               کلید اکنون «اجتماعی» هستند و ادغام، تغییرِ محلی را قربانی نمی‌کند.
               اگر اینجا برمی‌گشتیم، هر بار که یک ضربه در صف ارسال بود، کارت‌های
               دستگاه/روز دیگر هرگز روی این دستگاه نمی‌نشستند — همان باگی که کاربر
               دید («در گزارش هست، در اسکورکارت نیست»). */
            var unionKey = (r.k === 'ga_scorecards' || r.k === 'ga_score_draft');
            if (localDirty && !unionKey) return; // خواندن، تأیید ارسال نیست؛ تغییرِ تأییدنشدهٔ گوشی را جایگزین نکن
            if (localDirty && unionKey) localDirty = undefined; /* برای ادغام پایین آزاد بگذار */
            /* ═══ UNION_PUSH_GAP_V1 — ادغام‌شده هم باید فرستاده شود ══════════════════════
               باگ «روز ۲ در ابر نیست»: برای کارت/پیش‌نویس، ادغامِ محلی+ابری در پایین
               نوشته می‌شد و بعد همان نسخهٔ ادغام‌شده به‌عنوان «هم‌تراز با سرور» ثبت
               می‌شد. نتیجه: بخشی که فقط روی همین دستگاه بود (مثلاً اعداد روز ۲) از
               صف ارسال بیرون می‌افتاد و هرگز به ابر نمی‌رفت؛ فقط روز ۱ می‌ماند.
               حالا خودِ ادغام تشخیص می‌دهد که نسخهٔ محلی چیزی دارد که ابر ندارد و
               همان‌جا صفِ ارسال می‌سازد (unionScoreCards/unionScoreDraft → markDirty). */
            if (r.v && typeof r.v === 'object' && r.v.__del) delete synced[r.k];
            else if (!unionKey) noteSynced(r.k, decode(r.v));
            /* برای کارت/پیش‌نویس، noteSynced بعد از ادغام (با نسخهٔ محلیِ ادغام‌شده)
               انجام می‌شود تا مقایسهٔ «همان چیزی که فرستادیم» درست بماند. */
            // ردیفِ نشان‌دارِ حذف (tombstone): کلید محلی هم پاک می‌شود
            if (r.v && typeof r.v === 'object' && r.v.__del) {
              if (remoteNewer) {
                try {
                  var hadValue = L.getItem(r.k) !== null;
                  L.removeItem(r.k);
                  ts[r.k] = r.updated_at;
                  if (hadValue) {
                    applied++;
                    if (r.k === 'ga_results') resultsApplied = true;
                  }
                  if (localDirty) delete d[r.k];
                } catch (e) {}
              }
              return;
            }
            if (!stale && (COURSE_MERGE[r.k] || SUB_MERGE[r.k]) && !authorized) {
              /* داده‌های چندرکوردی را هنگام pull هم merge کن تا رکوردهای محلیِ غایب
                 از ابر حذف نشوند. اشتراک‌ها بر اساس id ادغام می‌شوند، نه کلید آرایه. */
              var localRaw = L.getItem(r.k), remoteVal = decode(r.v);
              var mergedVal = COURSE_MERGE[r.k]
                ? mergeCourseValue(r.k, localRaw, remoteVal, false)
                : mergeSubscriptionRows(localRaw, remoteVal);
              var uploadMerged = !sameJsonValue(mergedVal, remoteVal);
              try {
                if (!sameJsonValue(mergedVal, localRaw)) {
                  L.setItem(r.k, mergedVal);
                  applied++;
                }
                ts[r.k] = r.updated_at;
                if (uploadMerged) d[r.k] = localStamp();
                else delete d[r.k];
              } catch (e) {}
              return;
            }
            /* ── CARD_UNION_V1 — کارت‌های امتیاز: اجتماع با ابر (نه جایگزینی) ──
               اگر کارتی فقط روی این دستگاه باشد (ورودی تازهٔ همین‌جا) → می‌ماند و
               برای ارسال صف می‌شود؛ اگر کارتی فقط در ابر باشد (ورودی دستگاه/روز
               دیگر) → همین‌جا نشسته و نمایش داده می‌شود. هیچ‌کدام دور ریخته نمی‌شوند. */
            if (r.k === 'ga_scorecards' && !stale) {
              try {
                /* نسخهٔ خام ابری، پیش از ادغام — برای این‌که «هم‌تراز با سرور» فقط
                   همان چیزی ثبت شود که واقعاً روی سرور است، نه نسخهٔ ادغام‌شده. */
                var remoteCardsRaw = null;
                try { remoteCardsRaw = JSON.stringify(typeof r.v === 'string' ? JSON.parse(r.v) : (r.v || [])); } catch (e) {}
                var upCards = unionScoreCards(r.v, { nowIso: localStamp() });
                if (upCards) {
                  var curCardsRaw = L.getItem('ga_scorecards');
                  if (upCards.raw !== curCardsRaw) {
                    L.setItem('ga_scorecards', upCards.raw);
                    applied++;
                  }
                  ts[r.k] = r.updated_at;
                  /* اگر محلی و ابری یکی نیستند (در هر جهت) نسخهٔ کامل باید به ابر برود؛
                     این مسیر، اعدادِ واردشده پیش از ورودِ مدیر را هم خودکار می‌فرستد. */
                  var sameLR = false;
                  try { sameLR = JSON.stringify(scoreMerge().sortObj(upCards.local)) === JSON.stringify(scoreMerge().sortObj(upCards.remote)); } catch (e) {}
                  if (authorized && !sameLR && canWrite(r.k) && !d[r.k]) {
                    d[r.k] = localStamp();
                  }
                  /* ═══ UNION_PUSH_GAP_V1 ═══ هم‌ترازی = نسخهٔ سرور، نه نسخهٔ ادغام‌شده.
                     با ثبت نسخهٔ ادغام‌شده اینجا، تفاوتِ محلی (مثلاً روز ۲) «ارسال‌شده»
                     شمرده می‌شد و از صف بیرون می‌افتاد. */
                  noteSynced(r.k, remoteCardsRaw !== null ? remoteCardsRaw : upCards.raw);
                  if (upCards.merged.length) lastCardsCount = upCards.merged.length;
                  return;
                }
              } catch (e) {}
            }
            /* ── DRAFT_UNION_V1 — پیش‌نویس: ادغام روزبه‌روز با ابر ── */
            if (r.k === 'ga_score_draft' && !stale) {
              try {
                /* مهم: نسخهٔ خام ابری را *قبل* از ادغام بردار؛ بعد از نوشتن محلی دیگر
                   نمی‌شود فهمید ابر چه داشت. */
                var remoteDraftRaw = null;
                try { remoteDraftRaw = JSON.stringify(typeof r.v === 'string' ? JSON.parse(r.v) : r.v); } catch (e) {}
                var upDraft = unionScoreDraft(r.v, { markDirty: false, prefer: localDirty ? 'local' : 'remote' });
                if (upDraft) {
                  var curDraftRaw = L.getItem('ga_score_draft');
                  if (upDraft.raw !== curDraftRaw) {
                    L.setItem('ga_score_draft', upDraft.raw);
                    applied++;
                  }
                  ts[r.k] = r.updated_at;
                  var sameDR = false;
                  try {
                    var SL = scoreMerge();
                    var lv0 = JSON.parse(L.getItem('ga_score_draft') || '{}');
                    var rv0 = JSON.parse(remoteDraftRaw || '{}');
                    sameDR = JSON.stringify(SL.sortObj(lv0)) === JSON.stringify(SL.sortObj(rv0));
                  } catch (e) {}
                  if (authorized && !sameDR && canWrite(r.k) && !d[r.k]) d[r.k] = localStamp();
                  /* UNION_PUSH_GAP_V1 — همان قاعدهٔ کارت‌ها: هم‌ترازی با نسخهٔ ابری */
                  noteSynced(r.k, remoteDraftRaw !== null ? remoteDraftRaw : upDraft.raw);
                  draftPulledAt = new Date().toISOString();
                  return;
                }
              } catch (e) {}
            }
            /* ── مسابقات: ادغام اتحادی، نه رونویسی (مگر نسخهٔ محلی «کهنه» باشد) ── */
            if (r.k === TOUR_KEY && !stale) {
              try {
                var remoteTours = decode(r.v);
                var mergedTours = mergeTourList(L.getItem(TOUR_KEY), remoteTours, readTourDel());
                if (!sameJsonValue(mergedTours, remoteTours)) {
                  L.setItem(TOUR_KEY, mergedTours);
                  if (authorized) d[TOUR_KEY] = localStamp();   /* اجتماعِ محلی دوباره به ابر می‌رود */
                  applied++;
                } else if (!sameJsonValue(mergedTours, L.getItem(TOUR_KEY))) {
                  L.setItem(TOUR_KEY, mergedTours);
                  applied++;
                }
                noteSynced(TOUR_KEY, mergedTours);
                ts[TOUR_KEY] = r.updated_at;
              } catch (e) {}
              return;
            }
            /* ── سیاههٔ حذفِ نتایج: همان رفتار اجتماع ── */
            if (r.k === RES_DEL && !stale) {
              try {
                var mergedRdel = unionTourDel(readDelList(RES_DEL), parseTourList(decode(r.v)));
                var rdelTxt = JSON.stringify(mergedRdel);
                if (!sameJsonValue(rdelTxt, decode(r.v))) { L.setItem(RES_DEL, rdelTxt); if (authorized) d[RES_DEL] = localStamp(); }
                ts[RES_DEL] = r.updated_at;
              } catch (e) {}
              return;
            }
            /* ── سیاههٔ حذفِ مسابقات: فقط اجتماع (حذفِ یک دستگاه در دستگاه دیگر زنده نشود) ── */
            if (r.k === TOUR_DEL && !stale) {
              try {
                var mergedDel = unionTourDel(readTourDel(), parseTourList(decode(r.v)));
                var delTxt = JSON.stringify(mergedDel);
                if (!sameJsonValue(delTxt, decode(r.v))) { L.setItem(TOUR_DEL, delTxt); if (authorized) d[TOUR_DEL] = localStamp(); }
                ts[TOUR_DEL] = r.updated_at;
              } catch (e) {}
              return;
            }
            /* سرور مرجع است: وقتی وارد شده‌ایم و این کلید تغییر ارسال‌نشده ندارد، نسخهٔ این مرورگر
               دقیقاً همان نسخهٔ سرور می‌شود — بدون توجه به مهر زمان، ساعت دستگاه یا سابقهٔ همین مرورگر.
               (زمین‌ها و اشتراک‌ها هم دیگر با نسخهٔ محلی ادغام نمی‌شوند؛ ادغام فقط هنگام ارسالِ تغییر است.) */
            var curRaw = L.getItem(r.k);
            if (authorized && !remoteNewer && curRaw !== null && !sameJsonValue(decode(r.v), curRaw)) remoteNewer = true;
            if (!remoteNewer && localDirty === undefined && curRaw !== null) { ts[r.k] = r.updated_at; return; }
            if (remoteNewer) {
              var newVal = decode(r.v);
              if (r.k === 'ga_sp_sessions' || r.k === 'ga_sp_shots' || r.k === 'ga_sp_tomb') newVal = mergeSpKey(r.k, curRaw, newVal);
              try {
                var same = curRaw !== null && sameJsonValue(newVal, curRaw);
                if (!same) L.setItem(r.k, newVal);
                /* مهر زمان فقط وقتی بنویسد که واقعاً نوشته شده؛ اگر حافظهٔ مرورگر پر بود،
                   دفعهٔ بعد دوباره تلاش می‌شود و رکورد برای همیشه گم نمی‌شود. */
                ts[r.k] = r.updated_at;
                if (!same) applied++;
                if (r.k === 'ga_results') resultsApplied = true;
                if (localDirty) delete d[r.k];
              } catch (e) {}
            }
          });
          /* اگر این دستگاه زمین/نقشه دارد ولی کلید هنوز در ابر ساخته نشده، آن را هم صف کن. */
          var remoteKeys = {};
          (rows || []).forEach(function (r) { if (r && r.k) remoteKeys[r.k] = 1; });
          /* کلیدی که قبلاً از سرور آمده بود و حالا در فهرست کامل نیست.
             ⛔ حذف خودکار ممنوع — حادثهٔ ۱۴۰۵/۰۹/۱۱ (ناپدیدشدن عکس و مشخصات ۸ بازیکن):
             با قفلِ supabase/ga_store_lockdown.sql ردیف‌هایی مثل ga_players، ga_avatars و
             ga_subscriptions برای نقش anon حتی در فهرست هم نمی‌آیند (count = 0) و برای نقش
             authenticated فقط با ga_is_member() برمی‌گردند. این بلوک قبلاً «نبودن در فهرست» را
             با «حذف‌شده» یکی می‌گرفت و نسخهٔ سالم را از همان مرورگر پاک می‌کرد.
             رفتار جدید: مقدار محلی دست‌نخورده می‌ماند و کلید فقط در ga_cloud_unseen ثبت می‌شود
             تا پنل بتواند بگوید «این بخش روی دستگاه هست ولی با این حساب دیده نمی‌شود». */
          if (!only && authorized && rows.length < 500) {
            var unseen = jread(UNSEEN_KEY, {});
            Object.keys(ts).forEach(function (k) {
              if (remoteKeys[k] || SKIP[k] || k.indexOf(PFX) !== 0) return;
              unseen[k] = { at: localStamp(), hasLocal: L.getItem(k) !== null, dirty: !!d[k] };
            });
            Object.keys(unseen).forEach(function (k) { if (remoteKeys[k]) delete unseen[k]; });
            jwrite(UNSEEN_KEY, unseen);
          }
          if (!only) Object.keys(COURSE_MERGE).concat(Object.keys(SUB_MERGE)).forEach(function (k) {
            if (!remoteKeys[k] && L.getItem(k) !== null && !d[k]) d[k] = localStamp();
          });
          if (authorized && !only) {
            /* پیش‌فرض‌های قبل از دریافت: اگر ابر مقدار داشت، همان بالا اعمال شد؛ اگر نداشت، حالا صف شود */
            Object.keys(seeded).forEach(function (k) {
              if (!remoteKeys[k] && L.getItem(k) !== null && canWrite(k) && !d[k]) d[k] = localStamp();
            });
            seeded = {};
            authPulled = true;
          }
          /* ═══ TOUR_AUTOHEAL_V1 — تمیزکاری خودکار ابر (۱۲ آذر) ═════════════════
             ادغام محلی ابر را تمیز می‌کند، ولی چون pull فقط می‌خواند، نسخهٔ آلوده
             روی سرور می‌ماند و هر دستگاه تازه دوباره ۲۲ رکورد می‌گیرد.
             اینجا اگر مدیر لاگین است و ابر هنوز رکورد تکراری دارد، نسخهٔ تمیزشده
             یک‌بار به صف ارسال می‌رود. فقط یک‌بار در هر نشست و فقط اگر واقعاً
             تفاوتی باشد (مقایسهٔ طول آرایه) — پس حلقهٔ بی‌پایان نمی‌سازد. */
          if (authorized && !only && role() === 'admin' && !tourHealed) {
            try {
              /* نسخهٔ خام ابر را از همان ردیف pull بردار */
              var remoteRaw = null;
              (rows || []).forEach(function (x) { if (x && x.k === TOUR_KEY) remoteRaw = x.v; });
              var arrRemote = parseTourList(decode(remoteRaw));
              /* ابر «آلوده» است اگر رکوردهایش از مسابقات یکتایش بیشتر باشند.
                 (ادغام سمت سرور از نسخهٔ کلاینت قدیمی هنوز تکراری می‌سازد، پس
                 فقط اتکا به سرور کافی نیست — همین‌جا تشخیص می‌دهیم.) */
              var remoteDirty = arrRemote.length > dedupeTours(arrRemote).length;
              if (remoteDirty) {
                var cleanLocal = dedupeTours(parseTourList(L.getItem(TOUR_KEY)));
                if (cleanLocal.length) {
                  /* نسخهٔ تمیزشده را محلی بگذار و صف ارسال کن */
                  applying = true;
                  try { L.setItem(TOUR_KEY, JSON.stringify(cleanLocal)); } finally { applying = false; }
                  delete d[TOUR_KEY];
                  /* TOUR_AUTOHEAL_V1b — تلهٔ بی‌اثری: pull همین نسخهٔ تمیزشده را
                     noteSynced می‌کند، پس markDirty آن را «همان دادهٔ ابر» می‌بیند
                     (sameAsSynced=true) و رد می‌کند ⇒ ابر هرگز تمیز نمی‌شد.
                     اینجا صف به‌صراحت نوشته می‌شود؛ تصدیق سرور بعداً آن را پاک می‌کند. */
                  synced[TOUR_KEY] = null;
                  delete synced[TOUR_KEY];
                  var stampHeal = localStamp();
                  d[TOUR_KEY] = stampHeal;
                  tourHealed = true;
                  try { window.dispatchEvent(new CustomEvent('ga-tour-heal', { detail: { before: arrRemote.length, after: cleanLocal.length } })); } catch (e) {}
                }
              }
            } catch (e) {}
          }
          stripSpStorage(L);
          jwrite(DIRTY_KEY, d);
          jwrite(TS_KEY, ts);
          state.pulled += applied;
          primeSweep();
          state.read = { ok: true, at: localStamp(), message: 'خواندن از دیتابیس برقرار است.' };
          lastPullOk = Date.now(); offlineBanner(false);
          var pending = pendingKeys().length;
          setPhase(pending ? (state.errors.length ? 'error' : 'pending') : 'idle', pending
            ? ('دریافت انجام شد؛ ' + pending + ' بخش هنوز در صف ارسال است.')
            : (applied ? (applied + ' کلید از ابر اعمال شد') : 'داده محلی تازه است'));
          if (applied){
            toast(applied + ' کلید از ابر به‌روز شد', 'ok');
            /* رویداد برای صفحه‌ها: دیتا عوض شد — نمودارها/آرشیو خودشان را تازه کنند */
            try { window.dispatchEvent(new CustomEvent('ga-cloud-applied', { detail: { count: applied, resultsChanged: resultsApplied } })); } catch (e) {}
          }
        } finally { applying = false; }
        return true;
      })
      .catch(function (e) {
        state.err = errorText(e);
        state.read = { ok: false, at: localStamp(), message: state.err };
        if (!(e && (e.status === 401 || e.status === 403))) offlineBanner(true);
        setPhase('error', 'خطا در دریافت: ' + state.err);
        return false;
      }).then(function (ok) { pullFlight = null; render(); return ok; });
    return pullFlight;
  }

  /* هر درخواست فقط یک کلید؛ تأیید و حذف صف هم به‌ازای همان نسخهٔ کلید است.
     خطای یک کلید مانع ثبت کلیدهای سالم نیست. مسیر REST نوشتن fallback نیست:
     خطای اصلی ga-sync نباید با خطای مجوز جدول پوشانده یا موفق تلقی شود. */
  var SP_MERGE = { ga_sp_sessions: 1, ga_sp_shots: 1, ga_sp_tomb: 1 };
  /* هر دو کلید چندزمینی‌اند؛ LWW کلِ ga_courses یا ga_course_geo ممکن است
     زمینی را که فقط روی دستگاه دیگر است از ابر حذف کند. */
  var COURSE_MERGE = { ga_courses: 1, ga_course_geo: 1 };
  /* سوابق اشتراک یک آرایهٔ مشترک‌اند؛ merge-by-id از حذف اشتراک‌های دستگاه دیگر جلوگیری می‌کند. */
  var SUB_MERGE = { ga_subscriptions: 1 };
  /* CARD_UNION_V1 — این دو کلید پیش از ارسال باید با ابر ادغام شوند (نه رونویسی) */
  var SCORE_MERGE = { ga_scorecards: 1, ga_score_draft: 1 };
  /* ═══ CARD_UNION_V1 — کارت‌های ثبت‌نهایی «اجتماع» می‌شوند، نه «جایگزینی» ═══════
     باگ ۱۲ آذر: ga_scorecards یک ردیف تک‌کلیدی بود با قرارداد «آخرین نویسنده
     برنده است». مدیر روز ۲ را روی گوشی ثبت می‌کرد؛ همان دستگاه نسخهٔ خودش را
     (که کارت‌های روز ۱ را نداشت) می‌فرستاد و ۲۰ کارت روز ۱ از ابر پاک می‌شد —
     یا برعکس، کارت تازهٔ گوشی هرگز نمی‌نشست. حالا هر دو سمت (مرورگر و تابع
     ga-sync) با همان موتور score-merge.js اجتماع می‌گیرند؛ هیچ کارتِ یک دستگاه
     دیگر دور ریخته نمی‌شود و نتیجه روی همهٔ دستگاه‌ها یکی است. */
  function scoreMerge() {
    try { if (typeof window !== 'undefined' && window.GA_SCORE) return window.GA_SCORE; } catch (e) {}
    try { if (typeof globalThis !== 'undefined' && globalThis.GA_SCORE) return globalThis.GA_SCORE; } catch (e) {}
    return null;
  }
  function resultsTombMap() {
    var out = {};
    readDelList(RES_DEL).forEach(function (d) { if (d && d.k != null) out[String(d.k)] = 1; });
    return out;
  }
  /* کارت‌ها = اجتماع(محلی، ابری) با احترام به سیاههٔ حذف؛ اگر چیزی اضافه شد
     برای همان دستگاه/روز «تازه» مهر می‌خورد تا به ابر هم برود. */
  function unionScoreCards(remoteVal, opts) {
    var S = scoreMerge();
    var rawLocal = ls().getItem('ga_scorecards');
    if (!S) return null;
    var local = [], remote = [];
    try { local = JSON.parse(rawLocal || '[]'); } catch (e) { local = []; }
    try { remote = typeof remoteVal === 'string' ? JSON.parse(remoteVal) : (remoteVal || []); } catch (e) { remote = []; }
    if (!Array.isArray(local)) local = [];
    if (!Array.isArray(remote)) remote = [];
    var merged = S.mergeCards(local, remote, resultsTombMap(), opts && opts.nowIso);
    /* مقایسهٔ معنایی، نه متنی: ترتیب کلیدها/تاریخِ متفاوتِ JSON نباید «تفاوت» شمرده شود،
       وگرنه هر pull یک صف ارسال الکی می‌سازد. */
    var same = false;
    try { same = JSON.stringify(S.sortObj(local)) === JSON.stringify(S.sortObj(merged)); } catch (e) {}
    return { merged: merged, raw: JSON.stringify(merged), local: local, remote: remote, same: same };
  }
  /* پیش‌نویس = اجتماع روزبه‌روز (DRAFT_UNION_V1). کلاینت قبلاً پیش‌نویس را
     دست‌نخورده نگه می‌داشت یا جایگزین می‌کرد؛ حالا ادغام می‌شود تا روز ۱ و ۲
     که روی دو دستگاه وارد شده‌اند هر دو بمانند. */
  function unionScoreDraft(remoteVal, opts) {
    var prefer = (opts && opts.prefer) || 'remote';
    var S = scoreMerge();
    var rawLocal = ls().getItem('ga_score_draft');
    if (!S) return null;
    var local = {}, remote = {};
    try { local = JSON.parse(rawLocal || '{}') || {}; } catch (e) { local = {}; }
    try { remote = typeof remoteVal === 'string' ? JSON.parse(remoteVal) : (remoteVal || {}); } catch (e) { remote = {}; }
    if (!local || typeof local !== 'object' || Array.isArray(local)) local = {};
    if (!remote || typeof remote !== 'object' || Array.isArray(remote)) remote = {};
    /* رکورد پیش‌نویسِ مسابقه‌ای که در این دستگاه هست ولی در ابر نیست باید بماند؛
       با ادغام دوطرفه این تضمین می‌شود. */
    /* prefer='local' ⇒ ویرایشِ همین دستگاه برنده است (هنگام ارسال/صفِ ارسال‌نشده)
       prefer='remote' ⇒ نسخهٔ ابر برنده است (هنگام کشیدنِ عادی) */
    var merged = S.mergeDraft(local, remote, resultsTombMap(), prefer === 'local' ? 'cur' : 'inc');
    var raw = JSON.stringify(merged);
    var dirty = raw !== rawLocal;
    if (dirty && opts && opts.markDirty && canWrite('ga_score_draft')) {
      var d = jread(DIRTY_KEY, {}), stamp = localStamp();
      var prev = Date.parse(d['ga_score_draft']);
      if (Number.isFinite(prev) && Date.parse(stamp) <= prev) stamp = new Date(prev + 1).toISOString();
      d['ga_score_draft'] = stamp;
      jwrite(DIRTY_KEY, d);
    }
    return { merged: merged, raw: raw, dirty: dirty };
  }
  function subscriptionRows(raw){
    try {
      var value = typeof raw === 'string' ? JSON.parse(raw || '[]') : raw;
      return Array.isArray(value) ? value.filter(function (s) { return s && typeof s === 'object' && !Array.isArray(s); }) : [];
    } catch(e) { return []; }
  }
  function subscriptionVersion(s){
    var latest = 0, lim = futureLimit();
    ['updated_at','updatedAt','deleted_at','created_at'].forEach(function (key) {
      var t = Date.parse(s && s[key] || '');
      if (Number.isFinite(t) && t > latest && t <= lim) latest = t;
    });
    (Array.isArray(s && s.events) ? s.events : []).forEach(function (event) {
      var t = Date.parse(event && event.at || '');
      if (Number.isFinite(t) && t > latest && t <= lim) latest = t;
    });
    return latest;   // زمان‌های «آینده» (ساعت اشتباه دستگاه) نادیده گرفته می‌شوند تا نسخهٔ درست را نپوشانند
  }
  function subscriptionDenied(s){
    return !!(s && (s.deleted_at || s.status === 'deleted' || s.status === 'canceled' || s.status === 'past_due'));
  }
  function subscriptionKey(s){
    if (s && s.id != null && String(s.id).trim()) return 'id:' + String(s.id);
    try { return 'raw:' + JSON.stringify(stableValue(s)); } catch(e) { return 'raw:' + String(s); }
  }
  function mergeSubscriptionRows(localRaw, remoteRaw){
    var merged = Object.create(null);
    function take(s, localWinsTie){
      var key = subscriptionKey(s), old = merged[key];
      if (!old) { merged[key] = s; return; }
      var a = subscriptionVersion(s), b = subscriptionVersion(old);
      if (a > b || (a === b && subscriptionDenied(s) && !subscriptionDenied(old)) || (a === b && localWinsTie)) merged[key] = s;
    }
    subscriptionRows(remoteRaw).forEach(function (s) { take(s, false); });
    subscriptionRows(localRaw).forEach(function (s) { take(s, true); });
    return JSON.stringify(Object.keys(merged).map(function (key) { return merged[key]; }).sort(function (a, b) {
      var byCreated = String(a.created_at || '').localeCompare(String(b.created_at || ''));
      return byCreated || String(a.id || '').localeCompare(String(b.id || ''));
    }));
  }
  function courseRows(raw){
    try {
      var value = typeof raw === 'string' ? JSON.parse(raw || '[]') : raw;
      return Array.isArray(value) ? value : [];
    } catch(e){ return []; }
  }
  function courseVersion(c){
    var updated = Date.parse(c && c.updatedAt || '') || 0;
    var deleted = Date.parse(c && c.deletedAt || '') || 0;
    var lim = futureLimit();
    if (updated > lim) updated = 0;
    if (deleted > lim) deleted = 0;
    return Math.max(updated, deleted);
  }
  function normalizeCourseRows(raw){
    var rows = courseRows(raw), used = {}, next = 1000 + rows.length, out = [];
    rows.forEach(function (item, index) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return;
      var c = Object.assign({}, item), id = Number(c.courseId);
      if (!Number.isSafeInteger(id) || id < 1000 || used[id]) {
        var legacy = 1000 + index;
        if (!used[legacy]) id = legacy;
        else { while (used[next]) next++; id = next++; }
      }
      c.courseId = id;
      used[id] = true;
      if (!c.updatedAt) c.updatedAt = c.deletedAt || '1970-01-01T00:00:00.000Z';
      out.push(c);
    });
    return out;
  }
  function mergeCourseRows(localRaw, remoteRaw){
    var merged = {};
    normalizeCourseRows(remoteRaw).forEach(function (c) { merged[c.courseId] = c; });
    normalizeCourseRows(localRaw).forEach(function (c) {
      var old = merged[c.courseId];
      /* equal timestamp: local version wins; a later restore wins over an older archive. */
      if (!old || courseVersion(c) >= courseVersion(old)) merged[c.courseId] = c;
    });
    return JSON.stringify(Object.keys(merged).map(function (id) { return merged[id]; })
      .sort(function (a, b) { return a.courseId - b.courseId; }));
  }
  function courseGeoMap(raw){
    try {
      var value = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw;
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch(e){ return {}; }
  }
  function courseGeoVersion(rec){
    return Date.parse(rec && (rec.updatedAt || rec.updated_at || rec.modifiedAt || rec.modified_at) || '') || 0;
  }
  function mergeCourseGeoMaps(localRaw, remoteRaw, preferLocal){
    var local = courseGeoMap(localRaw), remote = courseGeoMap(remoteRaw), merged = {};
    Object.keys(remote).forEach(function (id) { merged[id] = remote[id]; });
    Object.keys(local).forEach(function (id) {
      var hasRemote = Object.prototype.hasOwnProperty.call(remote, id);
      if (!hasRemote || preferLocal || courseGeoVersion(local[id]) > courseGeoVersion(remote[id])) merged[id] = local[id];
    });
    return JSON.stringify(merged);
  }
  function stableValue(value){
    if (Array.isArray(value)) return value.map(stableValue);
    if (value && typeof value === 'object'){
      var out = {};
      Object.keys(value).sort().forEach(function (key) { out[key] = stableValue(value[key]); });
      return out;
    }
    return value;
  }
  function sameJsonValue(a, b){
    function parse(raw){
      if (typeof raw !== 'string') return raw;
      try { return JSON.parse(raw); } catch(e) { return raw; }
    }
    try { return JSON.stringify(stableValue(parse(a))) === JSON.stringify(stableValue(parse(b))); }
    catch(e) { return a === b; }
  }
  function mergeCourseValue(key, localRaw, remoteRaw, preferLocal){
    if (key === 'ga_courses') return mergeCourseRows(localRaw, remoteRaw);
    if (key === 'ga_course_geo') return mergeCourseGeoMaps(localRaw, remoteRaw, preferLocal);
    return localRaw;
  }
  function push(reason, options) {
    if (pushFlight) return pushFlight;
    if (pullFlight) return pullFlight.then(function () { return push(reason, options); });
    if (!hasCred()) return Promise.resolve(false);
    options = options || {};
    var keepalive = !!options.keepalive, keys = pendingKeys(), L = ls();
    if (keepalive) {
      // ادغام تمرین‌ها نیازمند GET است؛ هنگام خروج، بدون ادغام آن‌ها را بازنویسی نکن.
      keys = keys.filter(function (k) {
        return !SP_MERGE[k] && !COURSE_MERGE[k] && !SUB_MERGE[k] && SCORE_MERGE[k] !== 1 && byteLength(L.getItem(k) || 'null') < KEEPALIVE_BYTES - 1024;
      }).slice(0, 1);
    }
    if (!keys.length) {
      if (reason === 'manual' && !pendingKeys().length) setPhase('idle', 'چیزی در صف ارسال نیست.');
      return Promise.resolve(false);
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setPhase('error', 'اینترنت قطع است؛ ' + pendingKeys().length + ' بخش در صف محفوظ است.');
      return Promise.resolve(false);
    }
    clearTimeout(timer);
    /* ترتیب ارسال: ابتدا سیاهه‌های حذف (ga_sp_tomb، ga_tour_del) و بعد خودِ کلید داده، تا ادغام سمت سرور
       برای حذف‌شدگان تومب‌استون را ببیند و آن‌ها را زنده نکند. */
    var rank = function (k) { return k === 'ga_sp_tomb' ? 0 : k === TOUR_DEL ? 1 : k === RES_DEL ? 2 : 3; };
    keys.sort(function (a, b) { return rank(a) - rank(b); });
    var sent = 0, errors = state.errors.filter(function (e) { return keys.indexOf(e.key) < 0 && pendingKeys().indexOf(e.key) >= 0; }), stopped = false, remoteFlight = null;
    state.err = null;
    state.errors = errors.slice();
    setPhase('pushing', keys.length + ' بخش در صف؛ در حال ارسال…');

    function remoteMerge() {
      if (!remoteFlight) {
        var wanted = keys.filter(function (k) { return SP_MERGE[k] || COURSE_MERGE[k] || SUB_MERGE[k] || SCORE_MERGE[k]; });
        if (wanted.some(function (k) { return SP_MERGE[k]; }) && wanted.indexOf('ga_sp_tomb') < 0) wanted.unshift('ga_sp_tomb');
        remoteFlight = rest('ga_store?select=k,v&k=in.(' + wanted.join(',') + ')').then(function (rows) {
          if (!Array.isArray(rows)) throw new Error('پاسخ ادغام داده‌های ساختاری معتبر نیست؛ ارسال متوقف شد.');
          var out = {};
          rows.forEach(function (row) { if (row && (SP_MERGE[row.k] || COURSE_MERGE[row.k] || SUB_MERGE[row.k] || SCORE_MERGE[row.k])) out[row.k] = row.v; });
          return out;
        });
      }
      return remoteFlight;
    }

    function sendKey(k) {
      if (stopped) return Promise.resolve();
      var stamp, raw, row, bytes = 0;
      /* تغییری که پیش از ارسال به همان مقدار شناخته‌شدهٔ سرور برگشت (مثلاً تمرین‌های legacy که هنگام ورود
         موقتاً اضافه و بلافاصله دوباره جدا می‌شوند) چیزی برای ارسال ندارد؛ بدون درخواست از صف خارج می‌شود. */
      /* صفِ کهنه (پیش از برچسب زمان) هرگز ارسال نمی‌شود: همان نسخه‌ای است که دادهٔ
         قدیمی را برمی‌گرداند. در «پارک» نگه داشته می‌شود تا دستی قابل بازیابی باشد. */
      if (isStaleKey(k, jread(DIRTY_KEY, {})[k], jread(TS_KEY, {})[k])) {
        var dq0 = jread(DIRTY_KEY, {});
        park(k, L.getItem(k), dq0[k]);
        delete dq0[k]; jwrite(DIRTY_KEY, dq0); sweepCache[k] = L.getItem(k);
        return Promise.resolve();
      }
      if (sameAsSynced(k)) {
        var dq = jread(DIRTY_KEY, {});
        if (dq[k]) { delete dq[k]; jwrite(DIRTY_KEY, dq); sweepCache[k] = L.getItem(k); }
        return Promise.resolve();
      }
      return ((SP_MERGE[k] || COURSE_MERGE[k] || SUB_MERGE[k] || SCORE_MERGE[k]) ? remoteMerge() : Promise.resolve(null)).then(function (remote) {
        var dirty = jread(DIRTY_KEY, {});
        if (!dirty[k]) return;
        stamp = dirty[k];
        if (!Number.isFinite(Date.parse(stamp))) {
          stamp = localStamp(); dirty[k] = stamp; jwrite(DIRTY_KEY, dirty);
        }
        raw = L.getItem(k);
        row = { k: k, v: raw === null ? { __del: 1 } : encode(raw), updated_at: stamp };
        if (remote && raw !== null) {
          if (SP_MERGE[k]) {
            var tomb = mixTombObj(remote.ga_sp_tomb, readSpTomb());
            if (k === 'ga_sp_tomb') row.v = tomb;
            else row.v = encode(mergeSpKey(k, raw, decode(remote[k] || (k === 'ga_sp_shots' ? [] : {})), tomb));
          } else if (COURSE_MERGE[k]) {
            var remoteValue = remote[k] === undefined ? (k === 'ga_courses' ? '[]' : '{}') : decode(remote[k]);
            row.v = encode(mergeCourseValue(k, raw, remoteValue, true));
          } else if (SUB_MERGE[k]) {
            var remoteSubs = remote[k] === undefined ? '[]' : decode(remote[k]);
            row.v = encode(mergeSubscriptionRows(raw, remoteSubs));
          } else if (SCORE_MERGE[k]) {
            /* CARD_UNION_V1 / DRAFT_UNION_V1 — پیش از ارسال، نسخهٔ ابر را هم ببین و
               اجتماع بگیر؛ چون هر دستگاه کل آرایه/کل رکورد را می‌فرستد، بدون این
               ادغام، کارت‌های تازهٔ دستگاه دیگر (یا روز دیگر) از ابر پاک می‌شد. */
            var SM = scoreMerge();
            if (SM) {
              /* remote[k] همان مقدار jsonb سرور است (آرایه/آبجکت)، نه رشته */
              var rv = remote[k];
              if (typeof rv === 'string') { try { rv = JSON.parse(rv); } catch (e) { rv = undefined; } }
              var lv = null;
              try { lv = JSON.parse(raw); } catch (e) { lv = null; }
              if (k === 'ga_scorecards') {
                var lc = Array.isArray(lv) ? lv : [];
                var rc = Array.isArray(rv) ? rv : [];
                row.v = encode(JSON.stringify(SM.mergeCards(lc, rc, resultsTombMap(), null)));
              } else {
                var ld = (lv && typeof lv === 'object' && !Array.isArray(lv)) ? lv : {};
                var rd = (rv && typeof rv === 'object' && !Array.isArray(rv)) ? rv : {};
                row.v = encode(JSON.stringify(SM.mergeDraft(ld, rd, resultsTombMap())));
              }
            }
          }
        }
        var payload = JSON.stringify({ action: 'kv', rows: [row] });
        bytes = byteLength(payload);
        if (bytes > (keepalive ? KEEPALIVE_BYTES : MAX_EDGE_BYTES)) {
          var tooBig = new Error(k + ' (' + Math.ceil(bytes / 1024) + ' KB)');
          tooBig.status = 413;
          tooBig.localLimit = true;
          tooBig.maxBytes = keepalive ? KEEPALIVE_BYTES : MAX_EDGE_BYTES;
          throw tooBig;
        }
        return edgeSync([row], { keepalive: keepalive }).then(function (ack) {
          var d2 = jread(DIRTY_KEY, {}), ts = jread(TS_KEY, {});
          if (ack && ack.values && Object.prototype.hasOwnProperty.call(ack.values, k) && d2[k] === stamp && L.getItem(k) === raw) {
            /* سهم عضو در سرور با بقیهٔ داده ادغام شد؛ نسخهٔ ادغام‌شده جایگزین نسخهٔ محلی می‌شود */
            applying = true;
            try { L.setItem(k, JSON.stringify(ack.values[k])); raw = L.getItem(k); } finally { applying = false; }
          }
          /* نسخهٔ سرور (زمان سرور) — نه ساعت این دستگاه */
          var srv = ack && ack.stamps && Object.prototype.hasOwnProperty.call(ack.stamps, k) ? ack.stamps[k] : undefined;
          if (srv === null) delete ts[k];
          else ts[k] = srv || stamp;
          jwrite(TS_KEY, ts);
          // ویرایشِ حین درخواست هرگز با پاسخ نسخهٔ قدیمی از صف حذف نمی‌شود.
          if (d2[k] === stamp && L.getItem(k) === raw) {
            if ((SP_MERGE[k] || COURSE_MERGE[k] || SUB_MERGE[k] || SCORE_MERGE[k]) && raw !== null) {
              applying = true;
              try { L.setItem(k, decode(row.v)); } finally { applying = false; }
            }
            delete d2[k];
            jwrite(DIRTY_KEY, d2);
            sweepCache[k] = L.getItem(k);
            noteSynced(k, (ack && ack.values && Object.prototype.hasOwnProperty.call(ack.values, k)) ? JSON.stringify(ack.values[k]) : (row.v && row.v.__del ? null : decode(row.v)));
          }
          sent++;
          state.pushed++;
          setPhase('pushing', sent + ' بخش تأیید شد؛ ' + pendingKeys().length + ' بخش در صف');
        });
      }).catch(function (e) {
        var detail = { key: k, status: e.status || 0, code: e.code || '', bytes: bytes, message: errorText(e) };
        if (e.status === 403 && (e.code === 'FORBIDDEN_KEY' || e.code === 'FORBIDDEN_CHANGE')) {
          /* این تغییر هرگز مجاز نمی‌شود (نقش عضو)؛ در صف نماند تا ارسال‌های بعدی گیر نکنند */
          var dd = jread(DIRTY_KEY, {}); delete dd[k]; jwrite(DIRTY_KEY, dd);
        }
        if (e.status === 401) detail.message = 'برای ذخیره در سرور باید دوباره وارد شوید؛ تغییرات در صف محفوظ است.';
        errors.push(detail);
        state.errors = errors.slice();
        state.err = detail.message;
        // در قطع شبکه/محدودیت سراسری، درخواست‌های تکراری روی LTE نفرست.
        if (e.network || e.status === 401 || e.status === 403 || e.status === 429 || e.status === 503 || e.status === 504) stopped = true;
        render();
      });
    }

    var work = Promise.resolve();
    keys.forEach(function (k) { work = work.then(function () { return sendKey(k); }); });
    pushFlight = work.then(function () {
      var n = pendingKeys().length;
      state.errors = errors;
      if (errors.length) {
        setPhase('error', (sent ? sent + ' بخش ارسال شد؛ ' : '') + n + ' بخش در صف محفوظ است. ' + errors[0].key + ': ' + errors[0].message);
      } else {
        state.err = null;
        setPhase(n ? 'pending' : 'idle', n
          ? (sent + ' بخش تأیید شد؛ ' + n + ' تغییر تازه در صف است.')
          : (sent + ' بخش ارسال و ذخیره‌شدن آن تأیید شد.'));
      }
      return !errors.length;
    }).catch(function (e) {
      state.err = errorText(e);
      setPhase('error', state.err + ' صف ارسال حذف نشده است.');
      return false;
    }).then(function (ok) {
      pushFlight = null;
      render();
      if (pendingKeys().length) {
        failStreak = ok ? 0 : failStreak + 1;
        schedule(ok ? 1200 : Math.min(120000, 5000 * Math.pow(2, Math.min(failStreak, 5))));
      } else failStreak = 0;
      return ok;
    });
    render();
    return pushFlight;
  }

  /* یک چرخهٔ ارسال در هر تب؛ تلاش مجدد با backoff و حفظ صف در خطا. */
  var timer = null, failStreak = 0;
  function schedule(ms) {
    if (!hasCred()) return;
    clearTimeout(timer);
    timer = setTimeout(function () { timer = null; push('auto'); }, typeof ms === 'number' ? ms : 3000);
  }

  /* ── تست اتصال (پنل + عیب‌یابی) ─────────────────────────────────── */
  function test() {
    if (!cfg().key) return Promise.resolve({ ok: false, why: 'کلید تنظیم نشده' });
    return rest('ga_store?select=k&limit=1').then(function (rows) {
      if (!Array.isArray(rows)) throw new Error('پاسخ خواندن از دیتابیس معتبر نیست.');
      var why = 'خواندن از دیتابیس برقرار است؛ این تست تأیید ارسال تغییرات نیست.';
      state.read = { ok: true, at: localStamp(), message: why };
      render();
      return { ok: true, why: why, pending: pendingKeys().length };
    }).catch(function (e) {
      var why = errorText(e);
      if (e.status === 401) why = 'کلید نامعتبر است (401) — کلید عمومی اتصال را بررسی کنید.';
      else if (e.code === 'PGRST205') why = 'جدول ga_store پیدا نشد؛ تنظیم پروژه باید بررسی شود.';
      state.read = { ok: false, at: localStamp(), message: why };
      render();
      return { ok: false, why: why, pending: pendingKeys().length };
    });
  }

  /* ── UI: چیپ گوشه + پنل کانفیگ ─────────────────────────────────── */
  var chip, panel, tip, tipTimer;
  function toast(msg, kind) {
    if (!inBrowser || !document.body) return;
    if (!tip) {
      tip = document.createElement('div');
      tip.setAttribute('dir', 'rtl');
      tip.style.cssText = 'position:fixed;bottom:64px;left:14px;z-index:99998;padding:8px 12px;border-radius:10px;font:12px/1.6 Tahoma,sans-serif;color:#fff;background:#123;box-shadow:0 6px 24px rgba(0,0,0,.4);max-width:70vw;pointer-events:none;display:none';
      document.body.appendChild(tip);
    }
    tip.textContent = '☁️ ' + msg;
    tip.style.background = kind === 'err' ? '#7c1f1f' : '#134e2c';
    tip.style.display = 'block';
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { tip.style.display = 'none'; }, 3800);
  }
  function phaseColor() {
    switch (state.phase) {
      case 'idle': return pendingKeys().length ? '#d4a737' : '#2ecc71';
      case 'pending': return '#d4a737';
      case 'pulling': case 'pushing': return '#3da9fc';
      case 'error': return '#e74c3c';
      default: return '#7f8c8d';
    }
  }
  function render() {
    var n = pendingKeys().length;
    if (chip) {
      chip.textContent = '☁️ ' + (n ? n + ' در صف' : (state.phase === 'idle' ? 'همگام' : state.phase === 'error' ? 'خطا' : 'ابر'));
      chip.style.background = phaseColor();
      chip.title = (state.msg || state.phase) + (state.last ? ' | ' + state.last : '');
      chip.setAttribute('aria-label', 'همگام‌سازی ابری؛ ' + (state.msg || state.phase));
    }
    if (!panel || !inBrowser) return;
    var status = document.getElementById('gc-status'), read = document.getElementById('gc-read-status');
    var details = document.getElementById('gc-errors'), summary = document.getElementById('gc-queue');
    if (status) { status.textContent = state.msg || state.phase; status.style.color = phaseColor(); }
    if (read) {
      read.textContent = state.read ? ((state.read.ok ? '✓ ' : '⛔ ') + state.read.message) : 'تست اتصال فقط خواندن از دیتابیس را بررسی می‌کند.';
      read.style.color = state.read && !state.read.ok ? '#ffafa5' : '#afc4ba';
    }
    if (details) {
      details.textContent = state.errors.map(function (e) { return e.key + ': ' + e.message; }).join('\n');
      details.style.display = state.errors.length ? '' : 'none';
    }
    if (summary && panel.style.display !== 'none') {
      var info = queueInfo(), bytes = info.reduce(function (sum, item) { return sum + item.bytes; }, 0);
      summary.textContent = n ? n + ' بخش در انتظار ارسال · حدود ' + Math.ceil(bytes / 1024) + ' KB' : 'صف ارسال خالی است.';
    }
    ['gc-push', 'gc-pull', 'gc-save', 'gc-reset'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.disabled = !!(pushFlight || pullFlight);
    });
  }
  function escAttr(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function authed() { try { return !!ls().getItem('ga_session'); } catch (e) { return false; } }
  var uiBuilt = false;
  function ui() {
    if (!inBrowser || !document.body) return;
    if (!uiBuilt) { if (authed()) { uiBuilt = true; uiBuild(); } }
    if (chip) {
      var show = authed();
      chip.style.display = show ? '' : 'none';
      if (!show && panel) panel.style.display = 'none';
    }
    setTimeout(ui, 3000); // ورود/خروج که از مسیر معمول app.js انجام می‌شود را دنبال می‌کند
  }
  function uiBuild() {
    chip = document.createElement('button');
    chip.id = 'ga-cloud-chip';
    chip.type = 'button';
    chip.setAttribute('dir', 'rtl');
    chip.setAttribute('aria-expanded', 'false');
    chip.setAttribute('aria-controls', 'ga-cloud-panel');
    chip.style.cssText = 'position:fixed;bottom:12px;left:14px;z-index:99997;padding:6px 10px;border:0;border-radius:99px;font-family:inherit;font-size:12px;line-height:1.6;color:#fff;background:#7f8c8d;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)';
    chip.onclick = togglePanel;
    document.body.appendChild(chip);

    panel = document.createElement('div');
    panel.id = 'ga-cloud-panel';
    panel.setAttribute('dir', 'rtl');
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'همگام‌سازی ابری');
    panel.style.cssText = 'position:fixed;bottom:54px;left:14px;z-index:99999;width:360px;max-width:calc(100vw - 28px);max-height:calc(100vh - 110px);max-height:calc(100dvh - 110px);box-sizing:border-box;overflow:auto;overscroll-behavior:contain;padding:16px;border:1px solid #b5994a55;border-radius:16px;background:#0d1b2a;color:#e6edf3;font-family:inherit;font-size:12px;line-height:1.9;box-shadow:0 10px 40px rgba(0,0,0,.55);display:none';
    var c = cfg();
    var field = 'width:100%;box-sizing:border-box;font-size:16px;direction:ltr;text-align:left';
    var button = 'flex:1;min-height:42px;border:1px solid #b5994a55;border-radius:10px;padding:7px;cursor:pointer';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;font-weight:bold;margin-bottom:8px"><span>☁️ همگام‌سازی ابری</span><button id="gc-close" aria-label="بستن همگام‌سازی" style="background:none;border:0;color:inherit;min-width:36px;min-height:36px">✕</button></div>' +
      '<div id="gc-queue" style="color:#dfc374;margin-bottom:8px"></div>' +
      '<div id="gc-status" role="status" aria-live="polite" style="overflow-wrap:anywhere;min-height:24px"></div>' +
      '<div id="gc-errors" style="display:none;white-space:pre-wrap;overflow-wrap:anywhere;background:#762c2c33;border-radius:8px;padding:8px;margin-top:8px;color:#ffbcb4"></div>' +
      '<div id="gc-read-status" style="margin-top:10px;font-size:11px"></div>' +
      '<div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap">' +
      '<button id="gc-test" style="' + button + '">تست اتصال</button>' +
      '<button id="gc-pull" style="' + button + '">دریافت ⇩</button>' +
      '<button id="gc-push" style="' + button + 'background:#1f6f43;color:#fff">ارسال مجدد ⇧</button></div>' +
      '<p style="font-size:11px;color:#afc4ba;margin:10px 0">تا تأیید ذخیره‌شدن، تغییرات در همین مرورگر محفوظ می‌مانند. هنگام خطا، داده‌های مرورگر را پاک نکنید.</p>' +
      '<details style="border-top:1px solid #ffffff22;padding-top:8px"><summary style="cursor:pointer">تنظیمات اتصال</summary>' +
      '<label for="gc-url">Supabase URL</label><input id="gc-url" dir="ltr" style="' + field + '" value="' + escAttr(c.url) + '">' +
      '<label for="gc-key">کلید عمومی anon/publishable</label><input id="gc-key" dir="ltr" type="password" autocomplete="off" style="' + field + '" value="' + escAttr(c.key) + '">' +
      '<label style="display:flex;gap:6px;align-items:center;margin:8px 0"><input id="gc-on" type="checkbox"' + (c.on ? ' checked' : '') + '> همگام‌سازی فعال باشد</label>' +
      '<div style="display:flex;gap:6px;margin-top:8px"><button id="gc-save" style="' + button + '">ذخیره و اعمال</button><button id="gc-reset" style="' + button + '">حذف کانفیگ</button></div></details>';
    document.body.appendChild(panel);
    var $ = function (id) { return document.getElementById(id); };
    $('gc-close').onclick = togglePanel;
    $('gc-test').onclick = function () {
      $('gc-test').disabled = true;
      $('gc-read-status').textContent = 'در حال بررسی خواندن از دیتابیس…';
      test().then(function () { $('gc-test').disabled = false; });
    };
    $('gc-pull').onclick = function () { pull(); };
    $('gc-push').onclick = function () { push('manual'); };
    $('gc-save').onclick = function () {
      jwrite(CFG_KEY, { url: $('gc-url').value.trim().replace(/\/+$/, ''), key: $('gc-key').value.trim(), on: $('gc-on').checked });
      $('gc-status').textContent = 'ذخیره شد — راه‌اندازی مجدد…';
      setTimeout(function () { location.reload(); }, 500);
    };
    $('gc-reset').onclick = function () {
      if (typeof window.confirm === 'function' && !window.confirm('فقط تنظیمات اتصال به پیش‌فرض برگردد؟ داده‌ها و صف ارسال پاک نمی‌شوند.')) return;
      ls().removeItem(CFG_KEY);
      setTimeout(function () { location.reload(); }, 300);
    };
    render();
  }
  function togglePanel() {
    if (!panel) return;
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    chip.setAttribute('aria-expanded', panel.style.display !== 'none' ? 'true' : 'false');
    render();
  }

  /* ── راه‌اندازی ──────────────────────────────────────────────────── */
  function init() {
    installGuard();
    if (!inBrowser) return;
    ui();
    if (!hasCred()) { setPhase('off', 'خاموش — کلید/URL تنظیم نشده (پنل ☁️)'); return; }
    primeSweep();
    var A = auth();
    (A ? A.ready() : Promise.resolve()).then(function () { return pull(); }).then(function () {
      if (pendingKeys().length) schedule(800);
    });
    if (A && window.addEventListener) {
      window.addEventListener('ga-auth-changed', function () { if (pendingKeys().length) schedule(500); render(); });
    }
    setInterval(sweep, 20000);
    /* تازه‌سازی خودکار از سرور: هر ۶۰ ثانیه وقتی صفحه دیده می‌شود، و با برگشتن به برگه (حداکثر هر ۱۵ ثانیه) */
    function freshen(minGap) {
      if (document.visibilityState === 'hidden' || pullFlight || pushFlight) return;
      if (Date.now() - lastPullTry < minGap) return;
      var A1 = auth(); if (A1 && !(A1.profile() && A1.token())) return;
      pull();
    }
    setInterval(function () { freshen(55000); }, 60000);
    /* ── دیدبانی «درجا» ──────────────────────────────────────────────────────────
       هر ۵ ثانیه فقط فهرست (کلید، زمانِ سرور) خوانده می‌شود — چند کیلوبایت — و اگر کلیدی عوض شده
       باشد فقط همان کلیدها دوباره خوانده می‌شوند (نه چند مگابایت). نتیجه: تغییر مدیر در
       adminpanel تقریباً بلافاصله در panel دیده می‌شود، و برعکس؛ با کمترین مصرف داده. */
    var META_GAP = 5000;
    function watchRemote() {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (metaFlight || pullFlight || pushFlight || !hasCred()) return;
      var A2 = auth(); if (A2 && !(A2.profile() && A2.token())) return;
      metaFlight = rest('ga_store?select=k,updated_at&limit=500').then(function (rows) {
        if (!Array.isArray(rows)) return false;
        var seen = {}, changed = [];
        rows.forEach(function (r) {
          if (!r || !r.k || SKIP[r.k]) return;
          seen[r.k] = r.updated_at;
          if (lastMeta[r.k] !== r.updated_at) changed.push(r.k);
        });
        var missing = Object.keys(lastMeta).filter(function (k) { return !seen[k]; });
        lastMeta = seen;
        if (!changed.length && !missing.length) return false;
        return (missing.length || changed.length > 12) ? pull() : pull({ keys: changed });
      }).catch(function () {}).then(function (r) { metaFlight = null; return r; });
    }
    setInterval(watchRemote, META_GAP);
    if (window.addEventListener) {
      window.addEventListener('focus', watchRemote);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') setTimeout(watchRemote, 300); });
    }
    if (window.addEventListener) {
      window.addEventListener('focus', function () { freshen(15000); });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') freshen(15000); });
      window.addEventListener('online', function () { freshen(0); });
    }
    if (window.addEventListener) {
      window.addEventListener('online', function () { failStreak = 0; schedule(100); });
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') flushOnce();
        else if (pendingKeys().length) schedule(100);
      });
      window.addEventListener('pageshow', function () { if (pendingKeys().length) schedule(100); });
      window.addEventListener('pagehide', flushOnce);
      window.addEventListener('beforeunload', flushOnce);
    }
  }

  /* خروج موبایل: فقط یک درخواست کوچک و قابل تأیید. بستهٔ بزرگ keepalive
     در مرورگر رد می‌شود؛ صف باقی می‌ماند تا برگشتن صفحه و ارسال عادی. */
  function flushOnce() {
    if (!hasCred() || pushFlight || pullFlight) return;
    push('flush', { keepalive: true });
  }

  if (inBrowser) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  /* نوشتن فقط از ga-sync؛ HTTP 2xx + ok:true + تعداد دقیق ردیف‌ها لازم است. */
  function edgeRequest(payload, options) {
    var c = cfg(), keep = !!(options && options.keepalive);
    return bearer(keep).then(function (tok) {
      return requestJSON(c.url.replace(/\/+$/, '') + '/functions/v1/ga-sync', {
        method: 'POST',
        headers: { apikey: c.key, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), mode: 'cors', keepalive: keep
      });
    }).then(function (r) {
      if (!r || r.ok !== true) throw new Error('ga-sync: ' + (r && (r.err || r.message) || 'تأیید ذخیره دریافت نشد'));
      return r;
    });
  }
  function edgeSync(rows, options) {
    return edgeRequest({ action: 'kv', rows: rows }, options).then(function (r) {
      if (typeof r.put !== 'number' || typeof r.del !== 'number' || r.put + r.del !== rows.length) {
        var error = new Error('تعداد رکوردهای تأییدشده با درخواست یکسان نیست؛ صف حفظ شد.');
        error.code = 'BAD_ACK';
        throw error;
      }
      return r;
    });
  }

  /* dual-write: جلسهٔ بسته‌شده + ضربه‌هایش → جدول‌های واقعی sp_sessions/sp_shots (فاز ۱) */
  window.GA_SYNC = {
    shots: function (sn, arr) {
      try {
        if (!hasCred() || !sn || !sn.id) return;
        return edgeRequest({ action: 'shots', session: sn, shots: arr || [] }).then(function () { return true; }, function () { return false; });
      } catch (e) {}
    },
    /* انتشار دادهٔ عمومی فصل (سکو/تقویم) در سایت — فقط دو کلید مجاز در ga-sync */
    public: function (rows) {
      if (!hasCred()) return Promise.reject(new Error('اتصال ابر آکادمی تنظیم نشده است.'));
      return edgeRequest({ action: 'public', rows: rows });
    }
  };

  /* API عمومی برای دیباگ و تست‌های e2e */
  window.GA_CLOUD = {
    status: function () {
      var out = JSON.parse(JSON.stringify(state));
      out.pending = pendingKeys().length;
      out.cards = lastCardsCount;
      out.draftPulledAt = draftPulledAt;
      /* SCORE_SYNC_UI_V1 — وضعیتِ خوانا برای کاربر: آیا اعداد همین حالا در ابر هستند؟ */
      try {
        var d = jread(DIRTY_KEY, {});
        out.scorePending = !!(d.ga_scorecards || d.ga_score_draft);
        out.cardsPending = !!d.ga_scorecards;
        out.draftPending = !!d.ga_score_draft;
      } catch (e) {}
      return out;
    },
    nowIso: function () { return new Date(serverNow()).toISOString(); },
    /* نوشتنِ مشتق (مثل بذر گرفتن از کارت‌های ثبت‌نهایی) نباید «تغییر کاربر» حساب شود
       و نباید پیام «اجازهٔ ذخیره ندارید» بدهد: داده از قبل در ابر است. */
    silentWrite: function (fn) { applying = true; try { return fn(); } finally { applying = false; } },
    mergeCardsLocal: function () {
      var S = scoreMerge(); if (!S) return null;
      var raw = ls().getItem('ga_scorecards'); var local = [];
      try { local = JSON.parse(raw || '[]'); } catch (e) {}
      return S.mergeCards(local, [], resultsTombMap());
    },
    /* TOUR_DEDUP_MERGE_V1 — قلاب تست/تعمیر: ادغام و پاک‌سازی فهرست مسابقات */
    dedupeTours: dedupeTours,
    mergeTourList: mergeTourList,
    tourKeyOf: tourKeyOf,
    pull: pull,
    push: push,
    wipeLocal: wipeLocal,
    lastPullOk: function () { return lastPullOk; },
    /* true وقتی دادهٔ سرور حداقل یک بار با دسترسیِ معتبر خوانده شده (یا ابر خاموش است) */
    ready: function () { return authPulled || !hasCred(); },
    test: test,
    tombShots: tombShots,
    tombSession: tombSession,
    stripSp: stripSpStorage,
    syncable: syncableKeys,
    canWrite: canWrite,
    role: role,           // «پشتیبان آکادمی» همین فهرست را می‌گیرد تا از list اصلی جا نماند
    dirty: pendingKeys,
    queueInfo: queueInfo,
    cfg: cfg,
    setCfg: function (url, key, on) { jwrite(CFG_KEY, { url: url, key: key, on: on !== false }); },
    clearCfg: function () { ls().removeItem(CFG_KEY); }
  };
})();
