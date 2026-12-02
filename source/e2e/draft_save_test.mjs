/* DRAFT_LIVE_V1 — تضمین «عدد وارد می‌کنم، ثبت می‌شود»
   باگ اصلی: draftRoot هر بار از localStorage تازه می‌خواند و شیء دوریخی برمی‌گرداند؛
   draftFor روی همان می‌نوشت ولی saveDayView ریشهٔ قدیمی را ذخیره می‌کرد ⇒ میدان‌ها پاک می‌شدند.
   اجرا: node source/e2e/draft_save_test.mjs */
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const mgmtSrc = fs.readFileSync(path.join(ROOT, 'js/mgmt.js'), 'utf8');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };

/* نسخهٔ منطق ذخیرهٔ پیش‌نویس را جدا می‌سنجیم (بدون DOM) */
function makeStore(){
  const m = {};
  return { getItem: k => (k in m ? m[k] : null), setItem: (k,v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, _raw: m };
}
function makeDraftApi(store, tid){
  /* همان کدِ اصلاح‌شده */
  let draftAll = null, draftRaw = null;
  const scDraftTour = id => { try { return JSON.parse(store.getItem('ga_score_draft') || '{}')[id] || {}; } catch(e){ return {}; } };
  function draftAllLoad(){
    const raw = store.getItem('ga_score_draft') || '{}';
    if (!draftAll || raw !== draftRaw){
      try { draftAll = JSON.parse(raw) || {}; } catch(e){ draftAll = {}; }
      draftRaw = raw;
    }
    return draftAll;
  }
  function draftAllSave(){
    const raw = JSON.stringify(draftAll || {});
    store.setItem('ga_score_draft', raw);
    draftRaw = raw;
  }
  function draftRoot(pid){
    const all = draftAllLoad();
    if (!all[tid]) all[tid] = {};
    if (!all[tid][pid]) all[tid][pid] = { holes: {}, final: false };
    return all[tid][pid];
  }
  function savePid(pid, obj){
    const d = draftAllLoad();
    if (!d[tid]) d[tid] = {};
    d[tid][pid] = Object.assign(obj || {}, { by:'tester', ts:'2026-01-01' });
    draftAllSave();
  }
  return { draftRoot, savePid, scDraftTour, draftAllLoad };
}

/* ── ۱) سه میدان پشت‌سرهم روی یک بازیکن: هر سه باید بمانند ── */
{
  const store = makeStore(), A = makeDraftApi(store, 1000);
  [4,5,3].forEach((s, i) => {
    const dr = A.draftRoot(1);
    dr.holes[i+1] = { s, pen:0, note:'' };
    A.savePid(1, dr);
  });
  const saved = A.scDraftTour(1000)[1];
  ok(!!saved, 'پیش‌نویس بازیکن ذخیره شد');
  ok(Object.keys(saved && saved.holes || {}).length === 3, `هر ۳ میدان ماند (${Object.keys(saved && saved.holes||{}).length})`);
  const tot = Object.keys(saved.holes).reduce((a,h)=>a+ +saved.holes[h].s, 0);
  ok(tot === 12, `مجموع ضربات = ۱۲ (${tot})`);
}

/* ── ۲) دو بازیکن جدا: دادهٔ همدیگر را پاک نکنند ── */
{
  const store = makeStore(), A = makeDraftApi(store, 1000);
  const a = A.draftRoot(1); a.holes[1] = { s:4, pen:0 }; A.savePid(1, a);
  const b = A.draftRoot(2); b.holes[1] = { s:6, pen:0 }; A.savePid(2, b);
  const t = A.scDraftTour(1000);
  ok(t[1] && t[1].holes[1].s === 4, 'بازیکن ۱ دست‌نخورده ماند');
  ok(t[2] && t[2].holes[1].s === 6, 'بازیکن ۲ ثبت شد');
}

/* ── ۳) ویرایش میدان قبلی ── */
{
  const store = makeStore(), A = makeDraftApi(store, 1000);
  const a = A.draftRoot(1); a.holes[1] = { s:4, pen:0 }; A.savePid(1, a);
  const b = A.draftRoot(1); b.holes[1] = { s:6, pen:0 }; A.savePid(1, b);
  ok(A.scDraftTour(1000)[1].holes[1].s === 6, 'ویرایش مقدار قبلی کار می‌کند');
}

/* ── ۴) نوشتن بیرونی (همگام‌سازی ابری) باید دیده شود ── */
{
  const store = makeStore(), A = makeDraftApi(store, 1000);
  const a = A.draftRoot(1); a.holes[1] = { s:4 }; A.savePid(1, a);
  store.setItem('ga_score_draft', JSON.stringify({ 1000: { 1: { holes: { 1:{s:9} } } } }));   // از ابر
  ok(A.draftRoot(1).holes[1].s === 9, 'تغییر بیرونی (ابر) خوانده می‌شود');
}

/* ── ۵) کد منبع واقعی: draftRoot دیگر scDraftTour صدا نمی‌زند ── */
ok(!/function draftRoot\(pid\)\{\s*const all = scDraftTour/.test(mgmtSrc), 'draftRoot از نسخهٔ زنده استفاده می‌کند');
ok(/draftAllLoad/.test(mgmtSrc) && /draftAllSave/.test(mgmtSrc), 'توابع نسخهٔ زنده در کد هست');

console.log(`\n${fail ? '✗ FAIL' : 'PASS'} — ${pass} بررسی موفق${fail ? '، ' + fail + ' ناموفق' : ''}`);
process.exit(fail ? 1 : 0);
