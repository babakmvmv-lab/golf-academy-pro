/* تست موتور ادغام: کارت‌ها و پیش‌نویس هرگز گم نمی‌شوند + نتیجهٔ ادغام مستقل از ترتیب */
const S = require('../js/score-merge.js');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  ← ' + JSON.stringify(extra) : '')); }
}

/* ── ۱) کارت‌های دو دستگاه با هم جمع می‌شوند ───────────────────────────── */
const devA = [
  { tour: 1011, pid: 5, day: 0, strokes: { 1: 4, 2: 5 } },
  { tour: 1011, pid: 6, day: 0, strokes: { 1: 6 } },
  { tour: 1000, pid: 3, strokes: { 1: 4, 2: 4, 3: 3 } },
];
const devB = [
  { tour: 1011, pid: 5, day: 1, strokes: { 1: 5, 2: 4 } },   /* روز ۲ همان بازیکن */
  { tour: 1011, pid: 7, day: 0, strokes: { 1: 4 } },         /* بازیکن دیگر، روز ۱ */
  { tour: 1000, pid: 3, strokes: { 1: 4, 2: 4, 3: 3 } },     /* همان کارت، بدون تغییر */
];
const m = S.mergeCards(devA, devB, {});
ok('۳ کارت دستگاه A + ۳ کارت دستگاه B = ۵ کارت یکتا', m.length === 5, m.length);
ok('کارت روز ۲ بازیکن ۵ حفظ شد', m.some(c => c.pid === 5 && c.day === 1));

/* ── ۲) جابه‌جایی‌پذیری (idempotent / commutative) ─────────────────────── */
const ab = JSON.stringify(S.mergeCards(devA, devB, {}));
const ba = JSON.stringify(S.mergeCards(devB, devA, {}));
ok('ادغام A+B و B+A یکسان است', ab === ba);
const twice = JSON.stringify(S.mergeCards(S.mergeCards(devA, devB, {}), devB, {}));
ok('ادغام دوباره تغییری نمی‌دهد (بدون پینگ‌پنگ)', twice === ab);

/* ── ۳) تضاد: نسخهٔ تازه‌تر برنده است ─────────────────────────────────── */
const oldA = [{ tour: 9, pid: 2, day: 0, strokes: { 1: 4, 2: 5, 3: 6 }, t: '2026-12-03T08:00:00Z' }];
const newB = [{ tour: 9, pid: 2, day: 0, strokes: { 1: 4, 2: 7, 3: 6 }, t: '2026-12-03T08:05:00Z' }];
const w1 = S.mergeCards(oldA, newB, {});
ok('مقدار تازه‌تر (۸:۰۵) برنده است', w1[0].strokes[2] === 7, w1[0].strokes);
const w2 = S.mergeCards(newB, oldA, {});
ok('‐ همان نتیجه با ترتیب برعکس', w2[0].strokes[2] === 7, w2[0].strokes);

/* ── ۴) اجتماع حفره‌ها: حفرهٔ واردشده روی دستگاه دیگر گم نمی‌شود ──────── */
const p1 = [{ tour: 9, pid: 3, day: 0, strokes: { 1: 4, 2: 5, 3: 6 }, t: '2026-12-03T08:10:00Z' }];
const p2 = [{ tour: 9, pid: 3, day: 0, strokes: { 1: 4 }, t: '2026-12-03T08:11:00Z' }];
const w3 = S.mergeCards(p1, p2, {});
ok('حفره‌های ۲ و ۳ که فقط در نسخهٔ قدیمی بودند حفظ شدند',
   Object.keys(w3[0].strokes).length === 3 && w3[0].strokes[2] === 5 && w3[0].strokes[3] === 6, w3[0].strokes);

/* ── ۵) سیاههٔ حذف ────────────────────────────────────────────────────── */
const t1 = S.mergeCards([{ tour: 77, pid: 1, day: 0, strokes: { 1: 4 } }], [], { 77: 1 });
ok('مسابقهٔ حذف‌شده دوباره زنده نمی‌شود', t1.length === 0);

/* ── ۶) پیش‌نویس: روزها پاک نمی‌شوند ──────────────────────────────────── */
const drA = { 1011: { 5: { days: { 0: { holes: { 1: { s: 4 }, 2: { s: 5 } } } }, finalDays: { 0: true } }, __meta: { name: 'X' } } };
const drB = { 1011: { 5: { days: { 1: { holes: { 1: { s: 6 } } } } }, __meta: { startedAt: 'T' } } };
const d1 = S.mergeDraft(drA, drB, {});
ok('پیش‌نویس روز ۱ و ۲ هر دو باقی ماندند',
   Object.keys(d1['1011'][5].days[0].holes).length === 2 && Object.keys(d1['1011'][5].days[1].holes).length === 1, d1['1011'][5]);
ok('__meta هر دو دستگاه ادغام شد', d1['1011'].__meta.name === 'X' && d1['1011'].__meta.startedAt === 'T');
ok('finalDays روز ۱ حفظ شد', d1['1011'][5].finalDays[0] === true);

/* ── ۷) پیش‌نویس هم جابه‌جایی‌پذیر است ─────────────────────────────────── */
const d2 = JSON.stringify(S.mergeDraft(drB, drA, {}));
const d3 = JSON.stringify(S.mergeDraft(drA, drB, {}));
ok('ادغام پیش‌نویس A+B = B+A', d2 === d3, [d2.slice(0, 120), d3.slice(0, 120)]);

/* ── ۸) کارت‌های بدشکل نادیده گرفته می‌شوند (نه اینکه کل داده را خراب کنند) ── */
const bad = S.mergeCards([{ tour: 1, pid: 1, strokes: { 1: 4 } }], [null, {}, { tour: 'x' }], {});
ok('ورودی بدشکل، کارت‌های سالم را خراب نمی‌کند', bad.length === 1);

/* ── ۹) کلید پایدار کارت ──────────────────────────────────────────────── */
ok('کلید کارت = مسابقه|بازیکن|روز', S.cardKey({ tour: 1011, pid: 5, day: 1 }) === '1011|5|1');
ok('روزِ نبوده = ۰', S.cardKey({ tour: 1011, pid: 5 }) === '1011|5|0');

console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
