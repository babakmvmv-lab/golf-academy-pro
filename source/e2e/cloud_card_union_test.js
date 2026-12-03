/* تست رفتار cloud.js با localStorage ساختگی + سرور ساختگی:
   آیا کارت/پیش‌نویسِ دستگاه دیگر پس از pull می‌ماند، و آیا نسخهٔ ناقص، ابر را پاک می‌کند؟ */
const fs = require('fs');
const path = require('path');

/* ── localStorage ساختگی (کلاسِ واقعی تا نگهبانِ setItem مثل مرورگر کار کند) ── */
const bag = {};
class FakeStore {
  get length() { return Object.keys(bag).length; }
  key(i) { return Object.keys(bag)[i]; }
  getItem(k) { return Object.prototype.hasOwnProperty.call(bag, k) ? bag[k] : null; }
  setItem(k, v) { bag[k] = String(v); }
  removeItem(k) { delete bag[k]; }
}
const store = new FakeStore();
global.window = globalThis;
global.document = {
  readyState: 'complete', visibilityState: 'visible',
  addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
};
if (!global.window.addEventListener) global.window.addEventListener = function () {};
if (!global.window.removeEventListener) global.window.removeEventListener = function () {};
if (!global.window.dispatchEvent) global.window.dispatchEvent = function () { return true; };
global.CustomEvent = global.CustomEvent || class { constructor(n, o) { this.type = n; this.detail = o && o.detail; } };
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });

/* ── سرور ساختگی: ga_store در حافظه ───────────────────────────────────── */
let SERVER = { ga_scorecards: JSON.stringify([]), ga_score_draft: JSON.stringify({}) };
let calls = [];
function dec(v) {
  if (v && typeof v === 'object' && typeof v.__raw === 'string' && Object.keys(v).length === 1) return v.__raw;
  if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return v; } }
  return v;
}
const enc = v => JSON.stringify(v);
global.fetch = async (url, init) => {
  calls.push(url);
  if (url.includes('/functions/v1/ga-sync')) {
    const body = JSON.parse(init.body);
    const rows = body.rows || [];
    const out = {};
    rows.forEach(r => {
      const incoming = r.v && r.v.__del ? null : dec(r.v);
      /* سرورِ ساختگی همان قرارداد CARD_UNION_V1 را دارد (تا کلاینت تنها سنجیده نشود) */
      let val = incoming;
      if (incoming !== null && (r.k === 'ga_scorecards' || r.k === 'ga_score_draft')) {
        const cur = SERVER[r.k] ? JSON.parse(SERVER[r.k]) : (r.k === 'ga_scorecards' ? [] : {});
        const S = globalThis.GA_SCORE;
        val = r.k === 'ga_scorecards'
          ? S.mergeCards(cur, incoming, {}, '2026-12-03T09:30:00Z')
          : S.mergeDraft(cur, incoming, {});
      }
      if (val !== null) SERVER[r.k] = JSON.stringify(val);
      out[r.k] = val;
    });
    return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, put: rows.length, del: 0, values: out, stamps: Object.fromEntries(rows.map(r => [r.k, new Date().toISOString()])) }) };
  }
  const rows = Object.keys(SERVER).map(k => ({ k, v: JSON.parse(SERVER[k]), updated_at: '2026-12-03T09:00:00Z' }));
  return { ok: true, status: 200, text: async () => JSON.stringify(rows) };
};

/* ── بارگذاری موتور و cloud.js ─────────────────────────────────────────── */
require('../js/score-merge.js');
const src = fs.readFileSync('/home/user/work/ga/source/js/cloud.js', 'utf8');
eval(src);

let pass = 0, fail = 0;
const t = (n, c, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : '  ← ' + JSON.stringify(extra))); };

(async () => {
  /* دستگاه A: ۲۰ کارت روز ۱ روی ابر */
  const day1 = [];
  for (let i = 0; i < 20; i++) day1.push({ tour: 1011, pid: i + 2, day: 0, strokes: { 1: 4, 2: 5, 3: 6 } });
  SERVER.ga_scorecards = JSON.stringify(day1);
  SERVER.ga_score_draft = JSON.stringify({ 1011: { __meta: { name: 'X' } } });

  /* این دستگاه (B): تنظیمات ابر (URL/کلید) لازم است تا pull اجرا شود */
  localStorage.setItem('ga_cloud_cfg', JSON.stringify({ url: 'https://mock.supabase.co', key: 'sb_publishable_mock_0123456789abcdef', on: true }));
  await GA_CLOUD.pull();
  let local = JSON.parse(localStorage.getItem('ga_scorecards') || '[]');
  t('دستگاه تازه همهٔ ۲۰ کارت ابر را می‌گیرد', local.length === 20, local.length);

  /* دستگاه B یک کارت روز ۲ برای بازیکن ۵ ثبت می‌کند (فقط همین یک کارت محلی) */
  localStorage.setItem('ga_scorecards', JSON.stringify([
    { tour: 1011, pid: 5, day: 1, strokes: { 1: 6, 2: 4, 3: 5 }, t: '2026-12-03T09:10:00Z' }
  ]));
  localStorage.setItem('ga_cloud_dirty', JSON.stringify({ ga_scorecards: '2026-12-03T09:10:00Z' }));
  await GA_CLOUD.push('test');

  let server = JSON.parse(SERVER.ga_scorecards);
  t('ابر پس از ارسال: ۲۰ کارت روز ۱ + ۱ کارت روز ۲', server.length === 21, server.length);
  t('کارت روز ۱ بازیکن ۵ از ابر پاک نشد', server.some(c => c.pid === 5 && c.day === 0));
  t('کارت روز ۲ بازیکن ۵ در ابر هست', server.some(c => c.pid === 5 && c.day === 1));

  /* دستگاه C: پیش‌نویس روز ۱ دارد، دستگاه D پیش‌نویس روز ۲ — هر دو push می‌کنند */
  localStorage.setItem('ga_score_draft', JSON.stringify({ 1011: { 5: { days: { 0: { holes: { 1: { s: 4 } } } } } } }));
  localStorage.setItem('ga_cloud_dirty', JSON.stringify({ ga_score_draft: '2026-12-03T09:20:00Z' }));
  await GA_CLOUD.push('test');
  localStorage.setItem('ga_score_draft', JSON.stringify({ 1011: { 5: { days: { 1: { holes: { 1: { s: 6 } } } } }, __meta: { name: 'X' } } }));
  localStorage.setItem('ga_cloud_dirty', JSON.stringify({ ga_score_draft: '2026-12-03T09:21:00Z' }));
  await GA_CLOUD.push('test');
  const srvDraft = JSON.parse(SERVER.ga_score_draft);
  t('پیش‌نویس ابر: روز ۱ و روز ۲ هر دو دارند',
    !!(srvDraft['1011']['5'].days['0'] && srvDraft['1011']['5'].days['1']), srvDraft['1011']['5']);

  /* pull نهایی: دستگاه سوم باید هر دو روز + ۲۱ کارت را ببیند */
  localStorage.removeItem('ga_scorecards'); localStorage.removeItem('ga_score_draft');
  localStorage.removeItem('ga_cloud_dirty');
  await GA_CLOUD.pull();
  const cards = JSON.parse(localStorage.getItem('ga_scorecards') || '[]');
  const draft = JSON.parse(localStorage.getItem('ga_score_draft') || '{}');
  t('دستگاه سوم ۲۱ کارت می‌بیند', cards.length === 21, cards.length);
  t('دستگاه سوم هر دو روز پیش‌نویس را می‌بیند',
    !!(draft['1011']['5'].days['0'] && draft['1011']['5'].days['1']), Object.keys(draft['1011'] || {}));

  /* تکرار pull نباید چیزی را صف کند (بدون پینگ‌پنگ) */
  const before = Object.keys(JSON.parse(localStorage.getItem('ga_cloud_dirty') || '{}')).length;
  await GA_CLOUD.pull();
  const after = Object.keys(JSON.parse(localStorage.getItem('ga_cloud_dirty') || '{}')).length;
  t('pull تکراری، صف ارسالِ الکی نمی‌سازد', after === before, { before, after });

  console.log(`  (بلوک ۱) ${pass} PASS / ${fail} FAIL`);
})();

/* ═══ UNION_PUSH_GAP_V1 — پیش‌نویسِ فقط-محلی (مثلاً «روز ۲») پس از pull باید
   در صف بماند و به ابر برسد. باگ واقعی: نسخهٔ ادغام‌شده به‌عنوان «هم‌تراز»
   ثبت می‌شد و روز ۲ هرگز ارسال نمی‌شد. ═══════════════════════════════════ */
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await sleep(1500);   /* صبر تا بلوک ۱ (pull/push با fetch ساختگی) تمام شود */
  localStorage.removeItem('ga_cloud_dirty');
  SERVER.ga_score_draft = JSON.stringify({ 1011: { __meta: { name: 'X' },
    7: { holes: {}, final: false, days: { 0: { holes: { 1: { s: 5 }, 2: { s: 5 } } } } } } });
  localStorage.setItem('ga_score_draft', JSON.stringify({ 1011: { __meta: { name: 'X' },
    7: { holes: {}, final: false, days: { 1: { holes: { 1: { s: 4 }, 2: { s: 4 } } } } } } }));
  await GA_CLOUD.pull();
  const after = JSON.parse(localStorage.getItem('ga_score_draft') || '{}');
  t('UNION_PUSH_GAP: روز ۲ محلی پس از pull می‌ماند',
    !!((after['1011']['7'].days || {})['1']), Object.keys(after['1011']['7'].days || {}));
  t('UNION_PUSH_GAP: روز ۲ برای ارسال صف می‌شود',
    (GA_CLOUD.dirty() || []).includes('ga_score_draft'), GA_CLOUD.dirty());
  await GA_CLOUD.push('test');
  const srv = JSON.parse(SERVER.ga_score_draft || '{}');
  t('UNION_PUSH_GAP: روز ۲ در ابر نشست',
    !!((srv['1011']['7'].days || {})['1']), Object.keys(srv['1011']['7'].days || {}));
  console.log(`\n${pass} PASS / ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
