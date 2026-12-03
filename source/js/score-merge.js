/* ═══════════════════════════════════════════════════════════════════════════
   score-merge.js — موتور ادغام دادهٔ امتیاز (CARD_UNION_V1 / DRAFT_UNION_V1)
   ═══════════════════════════════════════════════════════════════════════════
   چرا این فایل؟
   تا پیش از این، «کارت‌های ثبت‌نهایی» (ga_scorecards) کلیدِ LWW بود؛ یعنی هر
   دستگاهی که دیرتر می‌نوشت، کل آرایهٔ کارت‌ها را با نسخهٔ خودش جایگزین می‌کرد و
   کارت‌های تازهٔ دستگاه‌های دیگر (یا کارت‌های یک روزِ دیگر) بی‌صدا از ابر می‌رفتند.
   پیش‌نویس (ga_score_draft) هم فقط سمت سرور ادغام می‌شد و کلاینت موقع «pull»
   نسخهٔ خودش را نگه می‌داشت/جایگزین می‌کرد.

   این ماژول یک ادغامِ **قطعی، جابه‌جایی‌پذیر و بی‌تکرار (idempotent)** می‌دهد:
     • کارت‌ها با کلید (مسابقه، بازیکن، روز) یکی می‌شوند؛ هرگز کارتِ یک دستگاه
       دیگری را دور نمی‌ریزد.
     • اگر همان کارت روی دو دستگاه با مقدار متفاوت باشد، «ضربهٔ تازه‌تر» برنده
       است: اول با مهر زمانی `t`، و اگر مهر نبود با قاعدهٔ قطعی (تعداد میدان‌های
       بیشتر → مجموع بزرگ‌تر → رشتهٔ JSON بزرگ‌تر). نتیجه: همهٔ دستگاه‌ها به یک
       مقدار یکسان می‌رسند (بدون پینگ‌پنگ ارسال).
     • پیش‌نویس روز‌به‌روز و حفره‌به‌حفره ادغام می‌شود؛ روزی که در نسخهٔ تازه
       نیست، پاک نمی‌شود.
     • سیاههٔ حذف (ga_results_del) همیشه مقدم است: چیزی که کاربر پاک کرده
       با ادغام زنده نمی‌شود.

   همین منطق عیناً در supabase/functions/ga-sync/index.ts هم هست؛ اگر یکی را
   عوض کردی، آن یکی را هم عوض کن. تست: source/e2e/score_merge_test.js
   ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function clone(v) { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; } }
  function stampOf(c) {
    var t = Date.parse((c && (c.t || c.ts || c.updatedAt || c.at)) || '');
    return Number.isFinite(t) ? t : 0;
  }
  function holesCount(c) { return c && isObj(c.strokes) ? Object.keys(c.strokes).length : 0; }
  function sumOf(c) {
    if (!c || !isObj(c.strokes)) return 0;
    return Object.keys(c.strokes).reduce(function (a, h) { return a + (+c.strokes[h] || 0); }, 0);
  }
  function jsonOf(c) { try { return JSON.stringify(c && c.strokes || {}); } catch (e) { return ''; } }

  /* مرتب‌سازی قطعی کلیدها. بدون این، دو دستگاه همان داده را با ترتیب کلیدِ
     متفاوت ذخیره می‌کنند و هر pull یک «تغییر» الکی می‌بیند (ارسال بی‌پایان). */
  function sortObj(v) {
    if (Array.isArray(v)) return v.map(sortObj);
    if (!isObj(v)) return v;
    var o = {};
    Object.keys(v).sort(function (a, b) {
      var na = +a, nb = +b;
      if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
      return String(a).localeCompare(String(b));
    }).forEach(function (k) { o[k] = sortObj(v[k]); });
    return o;
  }
  function pidOrder(a, b) {
    var na = +a, nb = +b;
    if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
    return String(a).localeCompare(String(b));
  }
  function cardOrder(a, b) {
    var ta = +a.tour, tb = +b.tour;
    if (ta !== tb) return ta - tb;
    var da = (a.day == null ? 0 : +a.day), db = (b.day == null ? 0 : +b.day);
    if (da !== db) return da - db;
    return pidOrder(a.pid, b.pid);
  }

  /* کدام نسخهٔ همان کارت «برنده» است؟  قطعی است: دو دستگاه همیشه یک جواب می‌دهند. */
  function betterCard(a, b) {
    var ta = stampOf(a), tb = stampOf(b);
    if (ta !== tb) return ta > tb ? a : b;
    var ha = holesCount(a), hb = holesCount(b);
    if (ha !== hb) return ha > hb ? a : b;
    var sa = sumOf(a), sb = sumOf(b);
    if (sa !== sb) return sa > sb ? a : b;
    return jsonOf(a) >= jsonOf(b) ? a : b;
  }

  function cardKey(c) {
    if (!c || c.tour == null || c.pid == null) return null;
    var day = (c.day == null || !Number.isFinite(+c.day)) ? 0 : +c.day;
    return String(c.tour) + '|' + String(c.pid) + '|' + day;
  }

  /* ادغام دو آرایهٔ کارت. tombKeys: { "<tour>": 1 } از ga_results_del
     nowIso: اگر داده شود، کارتِ تغییرکرده با این مهر زمانی مهر می‌خورد (ساعت سرور).
     نتیجه همیشه با ترتیب قطعی (مسابقه، روز، بازیکن) و حفره‌های مرتب برمی‌گردد
     تا مقایسهٔ دو دستگاه هرگز «تفاوتِ الکی» نسازد. */
  function mergeCards(cur, inc, tombKeys, nowIso) {
    var map = {}, keys = [], tomb = tombKeys || {};
    function better(a, b) { return betterCard(a, b); }
    function put(c) {
      var k = cardKey(c);
      if (!k || tomb[String(c.tour)]) return;
      if (map[k] === undefined) { map[k] = clone(c); keys.push(k); return; }
      var base = map[k], win = better(base, c), lose = (win === base) ? c : base;
      /* اجتماع حفره‌ها: حفره‌ای که فقط در نسخهٔ بازنده هست (روی دستگاه دیگر وارد
         شده و روی این دستگاه هنوز نه) دور ریخته نمی‌شود — مگر نسخهٔ برنده برای
         همان حفره مقدار داشته باشد. */
      var strokes = {};
      if (isObj(lose.strokes)) Object.keys(lose.strokes).forEach(function (h) { strokes[h] = +lose.strokes[h]; });
      if (isObj(win.strokes)) Object.keys(win.strokes).forEach(function (h) {
        var v = +win.strokes[h];
        if (Number.isFinite(v) && v > 0) strokes[h] = v;
      });
      var merged = Object.assign({}, lose, win, { strokes: sortObj(strokes) });
      var same = false;
      try { same = JSON.stringify(sortObj(merged)) === JSON.stringify(sortObj(base)); } catch (e) {}
      if (same) { map[k] = base; return; }
      merged.t = nowIso || win.t || base.t || undefined;
      if (!merged.t) delete merged.t;
      map[k] = merged;
    }
    (Array.isArray(cur) ? cur : []).forEach(function (c) { if (isObj(c)) put(c); });
    (Array.isArray(inc) ? inc : []).forEach(function (c) { if (isObj(c)) put(c); });
    return keys.map(function (k) { return map[k]; })
      .sort(cardOrder)
      .map(function (c) { return sortObj(c); });
  }

  /* ادغام دو رکورد پیش‌نویس یک مسابقه: بازیکن → روز → حفره.
     هیچ روز/حفره‌ای پاک نمی‌شود و نتیجه با ترتیب قطعی برمی‌گردد. */
  function mergeRec2(a, b, prefer) {
    var first = prefer === 'cur' ? a : b;   /* نسخه‌ای که در تضاد برنده است */
    var second = prefer === 'cur' ? b : a;
    var out = Object.assign({}, a, b);
    if (isObj(a.days) || isObj(b.days)) {
      out.days = {};
      var dayKeys = {};
      Object.keys(isObj(a.days) ? a.days : {}).forEach(function (d) { dayKeys[d] = 1; });
      Object.keys(isObj(b.days) ? b.days : {}).forEach(function (d) { dayKeys[d] = 1; });
      Object.keys(dayKeys).forEach(function (d) {
        var ad = isObj(a.days) && isObj(a.days[d]) ? a.days[d] : {};
        var bd = isObj(b.days) && isObj(b.days[d]) ? b.days[d] : {};
        var ah = isObj(ad.holes) ? ad.holes : {}, bh = isObj(bd.holes) ? bd.holes : {};
        /* تضاد «همان حفره»: سمتی که کاربر همین حالا در آن نوشته برنده است. */
        var holes = (prefer === 'cur') ? Object.assign({}, bh, ah) : Object.assign({}, ah, bh);
        out.days[d] = sortObj(Object.assign({}, ad, bd, { holes: holes }));
        if (prefer === 'cur') out.days[d] = sortObj(Object.assign({}, bd, ad, { holes: holes }));
      });
    }
    var ah0 = isObj(a.holes) ? a.holes : {}, bh0 = isObj(b.holes) ? b.holes : {};
    out.holes = sortObj((prefer === 'cur') ? Object.assign({}, bh0, ah0) : Object.assign({}, ah0, bh0));
    out.finalDays = sortObj(Object.assign({}, isObj(a.finalDays) ? a.finalDays : {}, isObj(b.finalDays) ? b.finalDays : {}));
    return out;
  }
  function mergeDraftRecord(cur, inc, prefer) {
    var a = isObj(cur) ? cur : {}, b = isObj(inc) ? inc : {};
    var out = {};
    var ids = {};
    Object.keys(a).forEach(function (k) { ids[k] = 1; });
    Object.keys(b).forEach(function (k) { ids[k] = 1; });
    Object.keys(ids).sort(pidOrder).forEach(function (pid) {
      if (pid === '__meta') { out.__meta = sortObj(Object.assign({}, a.__meta || {}, b.__meta || {})); return; }
      if (!isObj(a[pid]) && !isObj(b[pid])) { out[pid] = isObj(b[pid]) ? b[pid] : a[pid]; return; }
      out[pid] = sortObj(mergeRec2(isObj(a[pid]) ? a[pid] : {}, isObj(b[pid]) ? b[pid] : {}, prefer));
    });
    return out;
  }
  function mergeDraft(cur, inc, tombKeys, prefer) {
    var a = isObj(cur) ? cur : {}, b = isObj(inc) ? inc : {}, tomb = tombKeys || {};
    var out = {}, tids = {};
    Object.keys(a).forEach(function (t) { tids[t] = 1; });
    Object.keys(b).forEach(function (t) { tids[t] = 1; });
    Object.keys(tids).sort(pidOrder).forEach(function (tid) {
      if (tomb[String(tid)] || (!isObj(a[tid]) && !isObj(b[tid]))) return;
      out[tid] = mergeDraftRecord(a[tid], b[tid], prefer);
    });
    return out;
  }

  /* آیا کارت «تازه» است؟ (برای نمایش نشان «در انتظار ارسال» در ویزارد) */
  function cardIsFresh(card, refIso) {
    var t = stampOf(card);
    var r = Date.parse(refIso || '');
    return !!t && (!Number.isFinite(r) || t >= r);
  }

  var API = { mergeCards: mergeCards, mergeDraft: mergeDraft, mergeDraftRecord: mergeDraftRecord, sortObj: sortObj,
              cardKey: cardKey, cardTs: stampOf, betterCard: betterCard, cardIsFresh: cardIsFresh };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.GA_SCORE = API;
})(typeof window !== 'undefined' ? window : globalThis);
