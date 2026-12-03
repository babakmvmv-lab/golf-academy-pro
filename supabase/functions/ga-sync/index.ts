// ga-sync — دروازهٔ امن نوشتن به دیتابیس پات کلاب (Supabase Edge Function) — نسخهٔ ۱۹ (CARD_UNION_V1: کارت‌های امتیاز اجتماعی ادغام می‌شوند؛ هیچ کارتی با رونویسی گم نمی‌شود)
// نوشتن فقط از اینجا: با کلید مخفی service_role که فقط روی سرور است، نه مرورگر کاربر.
// هویت: JWT کاربر Supabase Auth در هدر Authorization.
//   • مدیر (adminpanel_access owner/admin یا ga_accounts.role=admin): همهٔ کلیدهای ga_*
//   • عضو (ga_accounts.role=member): فقط کلیدهای عضو و فقط سهم خودش (ادغام سمت سرور)
//   • بدون JWT: فقط اگر GA_SYNC_ALLOW_ANON=1 (دورهٔ گذار) — در حالت قفل ۴۰۱
// اکشن‌ها:
//   { action:"kv",     rows:[{k, v, updated_at}] }      → آینهٔ کلید/مقدار
//   { action:"shots",  session:{...}, shots:[{...}] }  → sp_sessions / sp_shots (فقط مدیر)
//   { action:"public", rows:[{k, v}] }                 → سکو/تقویم فصل در web_store (فقط مدیر)
//   { action:"whoami" }                                 → نقش تشخیص‌داده‌شده (برای تست/عیب‌یابی)
// نوشتنِ بی‌اثر (محتوای یکسان با ابر) انجام نمی‌شود و updated_at عوض نمی‌شود.
import { createClient } from "jsr:@supabase/supabase-js@2";

const url = Deno.env.get("SUPABASE_URL") || "";
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const allowAnon = () => (Deno.env.get("GA_SYNC_ALLOW_ANON") || "") === "1";

// Same UTF-8 request-body budget as source/js/cloud.js.
const MAX_BODY_BYTES = 2 * 1024 * 1024;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const okKey = (k: unknown) => typeof k === "string" && /^ga_[a-z0-9_]{1,40}$/.test(k);
const okRes = (r: unknown) => typeof r === "string" && ["straight", "slice", "hook", "miss"].includes(r);

/* POLICY-START — منطق خالص (بدون Deno/شبکه)؛ تست: source/e2e/ga_sync_policy_test.cjs */
const MEMBER_KEYS: Record<string, string> = {
  ga_msg_reads: "reads",   // { msgId: { userKey: iso } } — فقط userKey خودش
  ga_avatars: "own",       // { user: {...} }
  ga_cart: "own",
  ga_fav: "own",
  ga_coins: "coins",       // { user: {total, log} } — فقط خرج (کاهش)، نه افزایش
  ga_coinreq: "coinreq",   // [{id, user, status, ...}] — فقط درخواست تازهٔ «در انتظار» برای خودش
};
function stable(v: any): any {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === "object") {
    const o: any = {};
    Object.keys(v).sort().forEach((k) => { o[k] = stable(v[k]); });
    return o;
  }
  return v;
}
function sameJson(a: any, b: any): boolean {
  return JSON.stringify(stable(a)) === JSON.stringify(stable(b));
}
function isObj(v: any): boolean { return !!v && typeof v === "object" && !Array.isArray(v); }
function norm(u: any): string { return String(u == null ? "" : u).trim().toLowerCase(); }
/* ادغام نوشتن عضو: فقط سهم خودِ عضو از مقدار ارسالی برداشته می‌شود؛ بقیه از ابر. */
/* ادغام امن ga_players — توضیح در اکشن kv */
/* ── مسابقات: ادغام اتحادی (نسخهٔ ۱۱) ────────────────────────────────────────────
   ga_tournaments یک آرایهٔ کامل در یک ردیف است؛ با «آخرین نویسنده برنده» هر دستگاه قدیمی
   می‌توانست کل فهرست را رونویسی کند (حادثهٔ ۳۰ مهر ۱۴۰۵: مسابقهٔ مینی‌گلف گم شد).
   حالا نوشتنِ تازه فقط «اضافه/ویرایش» می‌کند و حذف فقط از راه سیاههٔ ga_tour_del اعمال می‌شود. */
function _normText(s: any): string { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().toLowerCase(); }
function _djb2(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
/* ═══ TOUR_KEY_TRAP_V1 (سرور) — رفع تکرار مسابقات (۱۲ آذر) ═══════════════════
   باگ: کلاینتِ قدیمی uid را با پیشوند 'L' می‌ساخت (uid = 'L'+hash) و اینجا
   'U' جلویش می‌گذاشت ⇒ کلید "UL…"؛ ولی همان مسابقه بدون uid کلیدش "L…" بود.
   دو کلید برای یک مسابقه ⇒ ادغام اتحادی هر دو را نگه می‌داشت.
   اصلاح: uidِ هش‌محور به همان هشِ نام+تاریخ نگاشت می‌شود. */
function _uidIsHash(t: any, name: string, date: any): boolean {
  const u = String(t && t.uid || "");
  if (!u || u.charAt(0) !== "L" || u.length > 12) return false;
  return u.slice(1) === _djb2(name + "|" + String(date || ""));
}
function tourKeyOf(t: any): string {
  if (!t || typeof t !== "object") return "";
  const arr = Array.isArray(t.t) ? t.t : null;
  const name = _normText(arr ? arr[1] : t.name);
  if (!name) return "";
  const date = arr ? arr[5] : t.date;
  const hashKey = "L" + _djb2(name + "|" + String(date || ""));
  /* TOUR_KEY_STABLE_V1 — مسابقه‌ای که tid دارد، هویتش tid است (مقاوم به پاک‌شدن uid). */
  if (typeof t.tid === "number" && t.tid >= 1000) return "T" + String(t.tid);
  /* uidِ خودساخته (معادلِ همین هش) نباید کلید جدا بسازد */
  if (!t.uid || _uidIsHash(t, name, date)) return hashKey;
  return "U" + String(t.uid);
}
/* TOUR_DEDUP_SERVER_V1 — ادغام رکوردهای تکراری + مهر tid پایدار.
   اگر نسخهٔ کلاینت جدید (با tid) بفرستد، همان‌ها می‌مانند؛ وگرنه از جایگاه مهر می‌شوند.
   نتیجه: هر خواننده‌ای — حتی کلاینت قدیمی — فهرست تمیز می‌گیرد. */
function _tourIdentity(t: any): string {
  const arr = Array.isArray(t && t.t) ? t.t : null;
  const name = _normText(arr ? arr[1] : t && t.name);
  if (!name) return "";
  const date = arr ? arr[5] : t && t.date;
  return name + "|" + String(date || "");
}
function _tourRichness(t: any): number {
  const days = Array.isArray(t && t.days) ? t.days.length : 0;
  const holes = Array.isArray(t && t.holeIds) ? t.holeIds.length : 0;
  return days * 1000 + holes * 10 + Object.keys(t || {}).length / 100;
}
function dedupeTours(list: any): any[] {
  const groups: { id: string; items: any[] }[] = [];
  const index: Record<string, number> = {};
  (Array.isArray(list) ? list : []).forEach((t: any) => {
    if (!t || typeof t !== "object") return;
    const id = _tourIdentity(t);
    if (!id) { groups.push({ id: "", items: [t] }); return; }
    if (index[id] === undefined) { index[id] = groups.length; groups.push({ id, items: [] }); }
    groups[index[id]].items.push(t);
  });
  const out: any[] = [];
  groups.forEach((g) => {
    const items = g.items.slice().sort((a, b) => _tourRichness(b) - _tourRichness(a));
    const base = JSON.parse(JSON.stringify(items[0] || {}));
    items.slice(1).forEach((t) => {
      Object.keys(t).forEach((k) => {
        const v = base[k];
        const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
        if (empty) base[k] = JSON.parse(JSON.stringify(t[k]));
      });
    });
    out.push(base);
  });
  /* TOUR_TID_STABLE_V2 — شناسه‌های موجود رزرو می‌شوند؛ تازه‌ها از max+1 می‌آیند.
     (قبلاً tid = 1000 + جایگاه بود ⇒ حذف یک مسابقه همهٔ شناسه‌ها را جابه‌جا می‌کرد.) */
  const used: Record<string, number> = {};
  let maxTid = 999;
  out.forEach((t) => {
    if (typeof t.tid === "number" && t.tid >= 1000) { used[t.tid] = 1; if (t.tid > maxTid) maxTid = t.tid; }
  });
  let nextTid = maxTid + 1;
  out.forEach((t) => {
    if (typeof t.tid === "number" && t.tid >= 1000) return;
    while (used[nextTid]) nextTid++;
    t.tid = nextTid; used[nextTid] = 1; nextTid++;
  });
  return out;
}
const TOUR_DEL_DAYS = 180;
function pruneTourDel(list: any): any {
  const cut = Date.now() - TOUR_DEL_DAYS * 86400000, out: any[] = [], seen: Record<string, number> = {};
  (Array.isArray(list) ? list : []).forEach((d: any) => {
    if (!d || typeof d.k !== "string" || seen[d.k]) return;
    const at = Date.parse(d.at || "");
    if (!Number.isFinite(at) || at < cut) return;
    seen[d.k] = 1;
    out.push({ k: d.k, at: new Date(at).toISOString() });
  });
  return out.slice(-600);
}
function mergeTourDel(cur: any, inc: any): any {
  const out = pruneTourDel(cur);
  pruneTourDel(inc).forEach((d) => { if (!out.some((x) => x.k === d.k)) out.push(d); });
  return pruneTourDel(out);
}
/* TOUR_GHOST_V1 — آرایهٔ خالی یعنی «همه حذف شد»، نه «داده‌ای نفرستادم».
   قبلاً if (!Array.isArray(inc)) فقط نوع را می‌سنجید، پس [] معتبر بود؛ ولی
   منطق ادغام اتحادی هر مسابقهٔ ابر را دوباره می‌افزود ⇒ مسابقهٔ حذف‌شده
   همیشه برمی‌گشت (شبح). حالا اگر send-all با آرایهٔ خالی برسد، ابر خالی می‌شود. */
function mergeTours(cur: any, inc: any, tomb: any[]): any {
  if (!Array.isArray(cur)) return Array.isArray(inc) ? inc : [];
  if (!Array.isArray(inc)) return cur;
  if (inc.length === 0 && Array.isArray(cur) && cur.length > 0) return [];
  const dead: Record<string, number> = {};
  (tomb || []).forEach((d: any) => { if (d && d.k) dead[d.k] = 1; });
  const out: any[] = [], pos: Record<string, number> = {};
  cur.forEach((t: any) => {
    const k = tourKeyOf(t);
    if (!k || dead[k] || pos[k] !== undefined) return;
    pos[k] = out.length; out.push(t);
  });
  inc.forEach((t: any) => {
    const k = tourKeyOf(t);
    if (!k || dead[k]) return;
    if (pos[k] !== undefined) out[pos[k]] = t;
    else { pos[k] = out.length; out.push(t); }
  });
  /* TOUR_DEDUP_SERVER_V1 — همیشه تمیز برگردان (نه فقط هنگام ورود نسخهٔ جدید) */
  return dedupeTours(out);
}

/* ادغام «نتایج» و «پیش‌نویس» که هر دو با شناسهٔ مسابقه کلید خورده‌اند:
   هر مسابقه مستقلاً به‌روز می‌شود؛ رکورد مسابقهٔ دیگر پاک نمی‌شود (دو پنل هم‌زمان). */
/* DRAFT_DAY_MERGE_V1 — برای «پیش‌نویس»، رکورد هر بازیکن عمیق ادغام می‌شود.
   باگ ۱۲ آذر: مدیر روز ۱ را روی لپ‌تاپ و روز ۲ را روی گوشی وارد کرد. چون این‌جا
   `out[tid] = v` کل رکورد مسابقه را با نسخهٔ دستگاهِ تازه عوض می‌کرد، پیش‌نویسِ
   روز ۱ (و کل کارت‌های آن) از بین می‌رفت — بدون هیچ خطایی.
   حالا: روزهای هر بازیکن با هم جمع می‌شوند؛ روزِ غایب در نسخهٔ تازه پاک نمی‌شود. */
function mergeDraftRecord(cur: any, inc: any): any {
  const out: any = JSON.parse(JSON.stringify(isObj(cur) ? cur : {}));
  for (const pid of Object.keys(inc)) {
    const nv = inc[pid];
    if (pid === "__meta") { out.__meta = Object.assign({}, out.__meta || {}, nv || {}); continue; }
    if (!isObj(nv)) continue;
    const ov: any = isObj(out[pid]) ? out[pid] : {};
    const merged: any = Object.assign({}, ov, nv);
    if (isObj(ov.days) || isObj(nv.days)) {
      merged.days = Object.assign({}, isObj(ov.days) ? ov.days : {});
      Object.keys(isObj(nv.days) ? nv.days : {}).forEach((di) => {
        const nd = nv.days[di] || {};
        const od = merged.days[di] || {};
        /* اگر نسخهٔ تازه روزی حفره ندارد، نسخهٔ قبلی همان روز حفظ می‌شود */
        const nh = isObj(nd.holes) ? nd.holes : {};
        const oh = isObj(od.holes) ? od.holes : {};
        merged.days[di] = Object.assign({}, od, nd, { holes: Object.keys(nh).length ? Object.assign({}, oh, nh) : oh });
      });
    }
    if (isObj(ov.holes) || isObj(nv.holes)) {
      const nh = isObj(nv.holes) ? nv.holes : {};
      const oh = isObj(ov.holes) ? ov.holes : {};
      merged.holes = Object.keys(nh).length ? Object.assign({}, oh, nh) : oh;
    }
    if (isObj(ov.finalDays) || isObj(nv.finalDays)) {
      merged.finalDays = Object.assign({}, isObj(ov.finalDays) ? ov.finalDays : {}, isObj(nv.finalDays) ? nv.finalDays : {});
    }
    out[pid] = merged;
  }
  return out;
}
/* ═══ CARD_UNION_V1 — همان موتور source/js/score-merge.js، سمت سرور ═══════════
   قرارداد قبلی: «آخرین نویسنده برنده است» روی کل کلید ga_scorecards. یعنی هر
   دستگاهی که بعد از دیگری می‌نوشت، کارت‌های آن یکی را از ابر پاک می‌کرد (حادثهٔ
   ۱۲ آذر: ۲۰ کارت روز ۱ با ثبت روز ۲ روی گوشی از ابر رفت، و پیش‌نویس روز ۲ هم
   هرگز ننشست). حالا اجتماعِ قطعی (idempotent) گرفته می‌شود؛ تست مشترک:
   source/e2e/score_merge_test.js */
function _isObj2(v: any): boolean { return !!v && typeof v === "object" && !Array.isArray(v); }
function _sortObj(v: any): any {
  if (Array.isArray(v)) return v.map(_sortObj);
  if (!_isObj2(v)) return v;
  const o: any = {};
  Object.keys(v).sort((a, b) => {
    const na = +a, nb = +b;
    if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
    return String(a).localeCompare(String(b));
  }).forEach((k) => { o[k] = _sortObj(v[k]); });
  return o;
}
function _pidOrder(a: string, b: string): number {
  const na = +a, nb = +b;
  if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
  return String(a).localeCompare(String(b));
}
function _cardOrder(a: any, b: any): number {
  const ta = +a.tour, tb = +b.tour;
  if (ta !== tb) return ta - tb;
  const da = (a.day == null ? 0 : +a.day), db = (b.day == null ? 0 : +b.day);
  if (da !== db) return da - db;
  return _pidOrder(String(a.pid), String(b.pid));
}
function _cardTs(c: any): number {
  const t = Date.parse((c && (c.t || c.ts || c.updatedAt || c.at)) || "");
  return Number.isFinite(t) ? t : 0;
}
function _cardHoles(c: any): number { return c && _isObj2(c.strokes) ? Object.keys(c.strokes).length : 0; }
function _cardSum(c: any): number {
  if (!c || !_isObj2(c.strokes)) return 0;
  return Object.keys(c.strokes).reduce((a, h) => a + (+c.strokes[h] || 0), 0);
}
function _betterCard(a: any, b: any): any {
  const ta = _cardTs(a), tb = _cardTs(b);
  if (ta !== tb) return ta > tb ? a : b;
  const ha = _cardHoles(a), hb = _cardHoles(b);
  if (ha !== hb) return ha > hb ? a : b;
  const sa = _cardSum(a), sb = _cardSum(b);
  if (sa !== sb) return sa > sb ? a : b;
  let ja = "", jb = "";
  try { ja = JSON.stringify(a && a.strokes || {}); } catch (e) {}
  try { jb = JSON.stringify(b && b.strokes || {}); } catch (e) {}
  return ja >= jb ? a : b;
}
function _cardKey(c: any): string | null {
  if (!c || c.tour == null || c.pid == null) return null;
  const day = (c.day == null || !Number.isFinite(+c.day)) ? 0 : +c.day;
  return String(c.tour) + "|" + String(c.pid) + "|" + day;
}
function mergeCards(cur: any, inc: any, tombKeys: Record<string, number>, nowIso?: string): any[] {
  const map: Record<string, any> = {}, keys: string[] = [];
  const tomb = tombKeys || {};
  const put = (raw: any) => {
    if (!_isObj2(raw)) return;
    const k = _cardKey(raw);
    if (!k || tomb[String(raw.tour)]) return;
    const c = JSON.parse(JSON.stringify(raw));
    if (map[k] === undefined) { map[k] = c; keys.push(k); return; }
    const base = map[k], win = _betterCard(base, c), lose = (win === base) ? c : base;
    const strokes: Record<string, number> = {};
    if (_isObj2(lose.strokes)) Object.keys(lose.strokes).forEach((h) => { strokes[h] = +lose.strokes[h]; });
    if (_isObj2(win.strokes)) Object.keys(win.strokes).forEach((h) => {
      const v = +win.strokes[h];
      if (Number.isFinite(v) && v > 0) strokes[h] = v;
    });
    const merged: any = Object.assign({}, lose, win, { strokes: _sortObj(strokes) });
    let same = false;
    try { same = JSON.stringify(_sortObj(merged)) === JSON.stringify(_sortObj(base)); } catch (e) {}
    if (same) { map[k] = base; return; }
    merged.t = nowIso || win.t || base.t || undefined;
    if (!merged.t) delete merged.t;
    map[k] = merged;
  };
  (Array.isArray(cur) ? cur : []).forEach(put);
  (Array.isArray(inc) ? inc : []).forEach(put);
  return keys.map((k) => map[k]).sort(_cardOrder).map((c) => _sortObj(c));
}
function _mergeDraftRec(a: any, b: any, prefer?: string): any {
  a = _isObj2(a) ? a : {}; b = _isObj2(b) ? b : {};
  const out: any = Object.assign({}, a, b);
  if (_isObj2(a.days) || _isObj2(b.days)) {
    out.days = {};
    const dk: Record<string, number> = {};
    Object.keys(_isObj2(a.days) ? a.days : {}).forEach((d) => { dk[d] = 1; });
    Object.keys(_isObj2(b.days) ? b.days : {}).forEach((d) => { dk[d] = 1; });
    Object.keys(dk).forEach((d) => {
      const ad = _isObj2(a.days) && _isObj2(a.days[d]) ? a.days[d] : {};
      const bd = _isObj2(b.days) && _isObj2(b.days[d]) ? b.days[d] : {};
      const ah = _isObj2(ad.holes) ? ad.holes : {}, bh = _isObj2(bd.holes) ? bd.holes : {};
      /* prefer="cur" ⇒ ویرایشِ ارسال‌کننده برنده است؛ پیش‌فرض ⇒ نسخهٔ موجود ابر برنده */
      const holes = prefer === "cur" ? Object.assign({}, bh, ah) : Object.assign({}, ah, bh);
      out.days[d] = _sortObj(prefer === "cur" ? Object.assign({}, bd, ad, { holes }) : Object.assign({}, ad, bd, { holes }));
    });
  }
  const ah0 = _isObj2(a.holes) ? a.holes : {}, bh0 = _isObj2(b.holes) ? b.holes : {};
  out.holes = _sortObj(prefer === "cur" ? Object.assign({}, bh0, ah0) : Object.assign({}, ah0, bh0));
  out.finalDays = _sortObj(Object.assign({}, _isObj2(a.finalDays) ? a.finalDays : {}, _isObj2(b.finalDays) ? b.finalDays : {}));
  return out;
}
function mergeDraftUnion(cur: any, inc: any, tombKeys?: Record<string, number>, prefer?: string): any {
  const a = _isObj2(cur) ? cur : {}, b = _isObj2(inc) ? inc : {}, tomb = tombKeys || {};
  const out: any = {}, tids: Record<string, number> = {};
  Object.keys(a).forEach((t) => { tids[t] = 1; });
  Object.keys(b).forEach((t) => { tids[t] = 1; });
  Object.keys(tids).sort(_pidOrder).forEach((tid) => {
    if (tomb[String(tid)]) return;
    if (!_isObj2(a[tid]) && !_isObj2(b[tid])) return;
    const na = _isObj2(a[tid]) ? a[tid] : {}, nb = _isObj2(b[tid]) ? b[tid] : {};
    const ids: Record<string, number> = {};
    Object.keys(na).forEach((k) => { ids[k] = 1; });
    Object.keys(nb).forEach((k) => { ids[k] = 1; });
    const rec: any = {};
    Object.keys(ids).sort(_pidOrder).forEach((pid) => {
      if (pid === "__meta") { rec.__meta = _sortObj(Object.assign({}, na.__meta || {}, nb.__meta || {})); return; }
      rec[pid] = _sortObj(_mergeDraftRec(na[pid], nb[pid], prefer));
    });
    out[tid] = rec;
  });
  return out;
}

function mergeByTour(cur: any, inc: any, tombKeys: Record<string, number>, deep?: boolean): any {
  if (!isObj(cur)) return isObj(inc) ? inc : cur;
  if (!isObj(inc)) return cur;
  const out: any = JSON.parse(JSON.stringify(cur));
  for (const tid of Object.keys(inc)) {
    if (tombKeys[tid]) { delete out[tid]; continue; }
    const v = inc[tid];
    if (v === null || v === undefined) continue;
    if (!isObj(v)) continue;
    out[tid] = deep ? mergeDraftRecord(out[tid], v) : v;
  }
  for (const tid of Object.keys(tombKeys)) delete out[tid];
  return out;
}

/* فیلدهایی که «خالی» نباید مقدار موجود را پاک کند (فقط پاک‌سازیِ صریح با مقدار تازه مجاز است) */
const KEEP_IF_EMPTY: any = {
  name: 1, family: 1, phone: 1, national: 1, father: 1, fatherPhone: 1,
  mother: 1, motherPhone: 1, address: 1, email: 1, birth: 1, join: 1, gender: 1, hcp: 1,
  photo: 1,
};

function mergePlayers(cur: any, inc: any): any {
  const isObj = (o: any) => !!o && typeof o === "object" && !Array.isArray(o);
  if (!isObj(cur)) return (inc && inc.__del) ? {} : inc;
  if (!isObj(inc) || inc.__del) return cur;
  const out: any = JSON.parse(JSON.stringify(cur));
  for (const pid of Object.keys(inc)) {
    const n = inc[pid];
    if (!isObj(n)) continue;                       // رکورد نامعتبر/null چیزی را پاک نمی‌کند
    const o: any = isObj(out[pid]) ? out[pid] : {};
    for (const f of Object.keys(n)) {
      const nv = n[f];
      if (nv === undefined) continue;
      const blank = nv === null || (typeof nv === "string" && !nv.trim());
      /* فیلدِ خالی روی مقدارِ موجود نمی‌نشیند — نه برای عکس، نه برای هیچ فیلد شخصی.
         (ویرایشگرِ ناقص/دستگاهِ نیمه‌همگام نباید تلفن و کد ملی و آدرس را پاک کند.) */
      if (blank && KEEP_IF_EMPTY[f]) {
        const ov = o[f];
        if (ov !== undefined && ov !== null && !(typeof ov === "string" && !ov.trim())) continue;
      }
      o[f] = nv;
    }
    out[pid] = o;
  }
  return out;
}

function mergeMember(k: string, current: any, incoming: any, user: string): { ok: boolean; v?: any; err?: string } {
  const mode = MEMBER_KEYS[k];
  const me = norm(user);
  if (!mode || !me) return { ok: false, err: "forbidden key for member" };
  if (mode === "own" || mode === "coins") {
    const cur = isObj(current) ? JSON.parse(JSON.stringify(current)) : {};
    const inc = isObj(incoming) ? incoming : {};
    let mine: any;
    Object.keys(inc).forEach((u) => { if (norm(u) === me) mine = inc[u]; });
    const curKey = Object.keys(cur).find((u) => norm(u) === me);
    if (mine === undefined) return { ok: true, v: cur };
    if (mode === "coins") {
      const before = curKey ? (+((cur[curKey] || {}).total) || 0) : 0;
      const after = +((mine || {}).total) || 0;
      if (!isObj(mine) || !Number.isFinite(after) || after > before) return { ok: false, err: "coins can only be spent by members" };
    }
    if (curKey && curKey !== me) delete cur[curKey];
    cur[me] = mine;
    return { ok: true, v: cur };
  }
  if (mode === "reads") {
    const cur = isObj(current) ? JSON.parse(JSON.stringify(current)) : {};
    const inc = isObj(incoming) ? incoming : {};
    Object.keys(inc).forEach((mid) => {
      const m = inc[mid];
      if (!isObj(m)) return;
      Object.keys(m).forEach((u) => {
        if (norm(u) !== me) return;
        if (!isObj(cur[mid])) cur[mid] = {};
        if (cur[mid][me] === undefined) cur[mid][me] = m[u];
      });
    });
    return { ok: true, v: cur };
  }
  if (mode === "coinreq") {
    const cur = Array.isArray(current) ? JSON.parse(JSON.stringify(current)) : [];
    const inc = Array.isArray(incoming) ? incoming : [];
    const ids = new Set(cur.map((r: any) => r && String(r.id)));
    inc.forEach((r: any) => {
      if (!isObj(r) || norm(r.user) !== me || r.id == null || ids.has(String(r.id))) return;
      const add = Object.assign({}, r, { user: me, status: "pending" });
      delete add.by; delete add.decidedAt; delete add.adminNote;
      cur.push(add); ids.add(String(r.id));
    });
    return { ok: true, v: cur };
  }
  return { ok: false, err: "forbidden key for member" };
}
/* POLICY-END */

type Who = { uid: string; admin: boolean; console: boolean; username: string } | null;
async function whoIs(req: Request): Promise<Who> {
  const h = req.headers.get("authorization") || "";
  const t = h.replace(/^Bearer\s+/i, "").trim();
  if (!t || t.split(".").length !== 3) return null; // کلید publishable / anon → مهمان
  let { data, error } = await db.auth.getUser(t);
  if (error && !/expired|invalid|malformed|not found|bad_jwt/i.test(String(error.message || ""))) ({ data, error } = await db.auth.getUser(t)); // خطای گذرا: یک تلاش دیگر
  if (error || !data || !data.user) return null;
  const uid = data.user.id;
  const [ap, ac] = await Promise.all([
    db.from("adminpanel_access").select("role,active").eq("user_id", uid).eq("active", true).maybeSingle(),
    db.from("ga_accounts").select("username,role,active").eq("user_id", uid).maybeSingle(),
  ]);
  const acc = ac.data && ac.data.active ? ac.data : null;
  if (ap.data && ["owner", "admin"].includes(ap.data.role)) {
    return { uid, admin: true, console: true, username: acc ? acc.username : (data.user.email || "admin") };
  }
  if (acc) return { uid, admin: acc.role === "admin", console: false, username: acc.username };
  return null;
}

/* زمان‌های «آینده» درون رکوردها (ساعت/تاریخ اشتباه دستگاه) به زمان سرور برگردانده می‌شوند؛
   وگرنه در ادغام رکوردی (اشتراک، زمین، …) تا رسیدن آن تاریخ همیشه برنده می‌مانند. فقط زمانِ نسخه، نه داده. */
const STAMP_FIELDS = ["updated_at", "updatedAt", "deleted_at", "deletedAt", "created_at", "createdAt"];
function clampStamps(v: any, limit: number, nowIso: string): any {
  if (!Array.isArray(v)) return v;
  let changed = false;
  const fix = (o: any) => {
    if (!o || typeof o !== "object" || Array.isArray(o)) return o;
    let c: any = null;
    for (const f of STAMP_FIELDS) {
      const t = typeof o[f] === "string" ? Date.parse(o[f]) : NaN;
      if (Number.isFinite(t) && t > limit) { c = c || { ...o }; c[f] = nowIso; }
    }
    if (Array.isArray(o.events) && o.events.some((e: any) => e && typeof e.at === "string" && Date.parse(e.at) > limit)) {
      c = c || { ...o };
      c.events = o.events.map((e: any) => (e && typeof e.at === "string" && Date.parse(e.at) > limit) ? { ...e, at: nowIso } : e);
    }
    if (c) changed = true;
    return c || o;
  };
  const out = v.map(fix);
  return changed ? out : v;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method !== "POST") return json({ ok: false, err: "POST only" }, 405);
    const declaredBytes = Number(req.headers.get("content-length") || 0);
    if (declaredBytes > MAX_BODY_BYTES) return tooLarge(declaredBytes);
    const raw = await req.text();
    const receivedBytes = new TextEncoder().encode(raw).byteLength;
    if (receivedBytes > MAX_BODY_BYTES) return tooLarge(receivedBytes);
    let body;
    try { body = JSON.parse(raw); }
    catch { return json({ ok: false, err: "invalid JSON" }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ ok: false, err: "invalid request body" }, 400);
    }

    const who = await whoIs(req);
    const legacy = !who && allowAnon();          // دورهٔ گذار: کلاینت قدیمی بدون JWT
    const isAdmin = !!(who && who.admin) || legacy;

    if (body.action === "whoami") {
      return json({ ok: true, role: who ? (who.admin ? "admin" : "member") : "guest", console: !!(who && who.console), user: who ? who.username : null, legacy });
    }
    if (!who && !legacy) return json({ ok: false, err: "ورود لازم است؛ دوباره وارد پنل شوید.", code: "AUTH_REQUIRED" }, 401);

    /* ── اکشن ۱: آینهٔ کلید/مقدار ── */
    if (body.action === "kv") {
      /* زمانِ نسخه همیشه از ساعت سرور است، نه ساعت دستگاه: دستگاهی با ساعت/تاریخ اشتباه
         (مثلاً یک روز جلو) نباید باعث شود مرورگرهای دیگر تغییرات بعدی را «قدیمی» بدانند. */
      const nowIso = new Date().toISOString(), limit = Date.now() + 5 * 60000;
      const rows = (body.rows || []).filter((r: any) => r && okKey(r.k)).map((r: any) => ({
        k: r.k,
        v: clampStamps(r.v, limit, nowIso),
        updated_at: nowIso,
      }));
      if (!rows.length) return json({ ok: false, err: "no valid rows" }, 400);
      if (!isAdmin) {
        const bad = rows.find((r: any) => !MEMBER_KEYS[r.k] || (r.v && r.v.__del));
        if (bad) return json({ ok: false, err: "این بخش فقط برای مدیر قابل ذخیره است: " + bad.k, code: "FORBIDDEN_KEY", key: bad.k }, 403);
      }
      const cur = await db.from("ga_store").select("k,v,updated_at").in("k", rows.map((r: any) => r.k));
      if (cur.error) return json({ ok: false, err: cur.error.message }, 502);
      const current: Record<string, any> = {}, curStamp: Record<string, string> = {};
      (cur.data || []).forEach((r: any) => { current[r.k] = r.v; curStamp[r.k] = r.updated_at; });
      const values: Record<string, any> = {};
      if (!isAdmin) {
        for (const r of rows) {
          const m = mergeMember(r.k, current[r.k], r.v, who!.username);
          if (!m.ok) return json({ ok: false, err: m.err, code: "FORBIDDEN_CHANGE", key: r.k }, 403);
          r.v = m.v;
          r.updated_at = nowIso;
          values[r.k] = m.v;
        }
      }
      /* ga_players (مشخصات و عکس بازیکنان): حتی برای مدیر هم کل کلید جایگزین نمی‌شود؛
         ادغام بازیکن‌به‌بازیکن و فیلد‌به‌فیلد. بازیکن/فیلدِ غایب و «عکسِ خالی» مقدار سرور را پاک نمی‌کند
         و حذفِ کل کلید پذیرفته نیست. (حادثهٔ ۱۷ مهر ۱۴۰۵: نسخهٔ بذرِ دستگاه همه‌چیز را پاک کرد.) */
      if (isAdmin) {
        /* سیاههٔ حذف مسابقات: فقطاجتماع، تا حذفِ یک دستگاه در دستگاه قدیمی زنده نشود */
        for (const r of rows) {
          if (r.k !== "ga_tour_del" && r.k !== "ga_results_del") continue;
          r.v = mergeTourDel(current[r.k], r.v);
          values[r.k] = r.v;
        }
        const tourTomb = mergeTourDel(current["ga_tour_del"], (rows.find((r) => r.k === "ga_tour_del") || {}).v || []);
        const resTombList = mergeTourDel(current["ga_results_del"], (rows.find((r) => r.k === "ga_results_del") || {}).v || []);
        const resTomb: Record<string, number> = {};
        resTombList.forEach((d: any) => { if (d && d.k) resTomb[d.k] = 1; });
        for (const r of rows) {
          if (r.k !== "ga_players" && r.k !== "ga_tournaments" && r.k !== "ga_results" && r.k !== "ga_score_draft" && r.k !== "ga_scorecards") continue;
          if (r.v && r.v.__del) continue;
          if (r.k === "ga_tournaments") {
            r.v = mergeTours(current[r.k], r.v, tourTomb);
          } else if (r.k === "ga_results") {
            r.v = mergeByTour(current[r.k], r.v, resTomb);
          } else if (r.k === "ga_score_draft") {
            /* DRAFT_DAY_MERGE_V1 — روزهای واردشده روی دستگاه‌های مختلف یکدیگر را پاک نکنند */
            /* prefer="cur": پیش‌نویسِ ارسال‌کننده در تضاد همان حفره برنده است
               (عدد تازه‌ای که مدیر همین حالا وارد کرده نباید با مقدار قدیمی ابر بازنویسی شود) */
            r.v = mergeDraftUnion(current[r.k], r.v, resTomb, "cur");
          } else if (r.k === "ga_scorecards") {
            /* CARD_UNION_V1 — کارت‌های ثبت‌نهایی اجتماعی (کلید: مسابقه|بازیکن|روز) */
            r.v = mergeCards(current[r.k], r.v, resTomb, nowIso);
          } else {
            r.v = mergePlayers(current[r.k], r.v);
          }
          values[r.k] = r.v;
        }
      }
      const del = rows.filter((r: any) => r.v && r.v.__del).map((r: any) => r.k).filter((k: string) => k in current);
      const delAll = rows.filter((r: any) => r.v && r.v.__del).length;
      const put = rows.filter((r: any) => !(r.v && r.v.__del));
      const changed = put.filter((r: any) => !(r.k in current) || !sameJson(current[r.k], r.v));
      if (changed.length) {
        const e1 = await db.from("ga_store").upsert(changed);
        if (e1.error) return json({ ok: false, err: e1.error.message }, 502);
      }
      if (del.length) {
        const e2 = await db.from("ga_store").delete().in("k", del);
        if (e2.error) return json({ ok: false, err: e2.error.message }, 502);
      }
      /* stamps: نسخهٔ سروریِ هر کلید پس از این درخواست — کلاینت همین را به‌عنوان «آخرین نسخهٔ دیده‌شده» نگه می‌دارد */
      const stamps: Record<string, string | null> = {};
      put.forEach((r: any) => { stamps[r.k] = changed.indexOf(r) >= 0 ? nowIso : (curStamp[r.k] || nowIso); });
      rows.filter((r: any) => r.v && r.v.__del).forEach((r: any) => { stamps[r.k] = null; });
      const out: any = { ok: true, put: put.length, del: delAll, written: changed.length + del.length, stamps, now: nowIso };
      if (!isAdmin || Object.keys(values).length) out.values = values;
      return json(out);
    }

    /* ── اکشن ۳: انتشار دادهٔ عمومی فصل در سایت (سکو و تقویم) — فقط مدیر ──
       فقط دو کلید مجاز است؛ محتوای یکسان (به‌جز updatedAt) دوباره نوشته نمی‌شود. */
    if (body.action === "public") {
      if (!isAdmin) return json({ ok: false, err: "انتشار در سایت فقط برای مدیر مجاز است.", code: "FORBIDDEN" }, 403);
      const rows = (body.rows || []).filter((r: any) =>
        r && typeof r.k === "string" && /^web_setting_(season_podium|season_calendar)$/.test(r.k) &&
        r.v && typeof r.v === "object" && !Array.isArray(r.v) && JSON.stringify(r.v).length <= 60000
      );
      if (!rows.length) return json({ ok: false, err: "no valid rows" }, 400);
      const strip = (v: any) => { const o = Object.assign({}, v || {}); delete o.updatedAt; return o; };
      const write: any[] = [];
      for (const r of rows) {
        const prev = await db.from("web_store").select("v,updated_at").eq("k", r.k).maybeSingle();
        if (prev.data && sameJson(strip(prev.data.v), strip(r.v))) continue; // بی‌تغییر
        if (prev.data && prev.data.updated_at) {
          const age = Date.now() - new Date(prev.data.updated_at).getTime();
          if (age >= 0 && age < 15000) {
            return json({ ok: false, err: "تازه‌ترین انتشار همین حالا ثبت شده؛ کمی بعد دوباره تلاش کنید." }, 429);
          }
        }
        write.push({ k: r.k, v: r.v, updated_at: new Date().toISOString() });
      }
      if (write.length) {
        const e1 = await db.from("web_store").upsert(write);
        if (e1.error) return json({ ok: false, err: e1.error.message }, 502);
      }
      return json({ ok: true, put: rows.length, written: write.length });
    }

    /* ── اکشن ۲: ثبت جلسه + ضربه‌ها در جدول‌های واقعی — فقط مدیر ── */
    if (body.action === "shots") {
      if (!isAdmin) return json({ ok: false, err: "ثبت جلسهٔ تمرین فقط برای مدیر/مربی مجاز است.", code: "FORBIDDEN" }, 403);
      const sn = body.session || {};
      const shots = (body.shots || []).filter((x: any) =>
        x && typeof x.sid === "string" && Number.isFinite(+x.pid) &&
        typeof x.club === "string" && okRes(x.res));
      if (!sn.id || !shots.length) return json({ ok: false, err: "session/shots missing" }, 400);
      const e1 = await db.from("sp_sessions").upsert({
        id: sn.id, no: sn.no || null, type: sn.type || null, date_fa: sn.dateFa || null,
        status: sn.status || null, created_at: sn.createdAt || null, closed_at: sn.closedAt || null,
      });
      if (e1.error) return json({ ok: false, err: e1.error.message }, 502);
      /* idempo: ضربه‌های تکراری همان جلسه دوباره ثبت نشوند */
      await db.from("sp_shots").delete().eq("session_id", sn.id);
      const e2 = await db.from("sp_shots").insert(shots.map((x: any) => ({
        session_id: x.sid, pid: +x.pid, club: String(x.club).slice(0, 40),
        yds: Math.round(+x.yds || 0), res: x.res, t: Math.round(+x.t || 0),
      })));
      if (e2.error) return json({ ok: false, err: e2.error.message }, 502);
      return json({ ok: true, shots: shots.length });
    }

    return json({ ok: false, err: "unknown action" }, 400);
  } catch (e) {
    return json({ ok: false, err: String(e) }, 500);
  }
});

function json(o: unknown, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

function tooLarge(receivedBytes: number) {
  return json({
    ok: false,
    err: "payload too large",
    code: "PAYLOAD_TOO_LARGE",
    maxBytes: MAX_BODY_BYTES,
    receivedBytes,
  }, 413);
}
