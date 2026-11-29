/* DAY_KIND_V1 — «تعداد روز مسابقه» = تعداد روزهایی که نوعشان «مسابقه» است
   سناریوی کاربر: بازهٔ ۶ روزه‌ست، ولی فقط ۴ روزش مسابقه است:
     روز ۱ ورود · روز ۲ تمرین · روز ۳..۶ مسابقه
   انتظار: مسابقه «۴ روزه» باشد، نه «۶ روزه».

   اجرا: node source/e2e/daykind_test.mjs */
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const dataSrc = fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m} — got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);

function boot(){
  const m = { ga_cloud_ts:'{"ga_players":"2026-01-01T00:00:00Z"}', ga_players:'{}', ga_custom_players:'[]',
    ga_tournaments:'[]', ga_results:'{}', ga_scorecards:'[]', ga_tour_hidden:'[]', ga_tour_del:'[]' };
  const store = { getItem: k => (k in m ? m[k] : null), setItem: (k,v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
  const sb = { localStorage: store, console, Date, Math, JSON, Object, Array, String, Number, Set, Map, isNaN, parseFloat, parseInt,
    window:{}, document:{ addEventListener(){} }, location:{ hostname:'localhost', href:'http://localhost/' }, setTimeout, clearTimeout };
  sb.window = sb; sb.globalThis = sb; sb.self = sb;
  vm.createContext(sb); vm.runInContext(dataSrc, sb, { filename:'data.js' });
  return sb.Data;
}
const D = boot();

/* ── ۱) tourDaysOf همهٔ روزها را می‌دهد (ایندکس کارت‌ها به آن وابسته است) ── */
const T6 = {
  name:'جام ۶ روزه', lvl:2, course:1000, holes:9, date:'2026-12-01', end:'2026-12-06',
  _arr: [1000, 'جام ۶ روزه', 2, 1000, 9, '2026-12-01'],
  days: [
    { d:'2026-12-01', course:1000, holeIds:[1,2,3], label:'روز ۱', kind:'entry' },
    { d:'2026-12-02', course:1000, holeIds:[1,2,3], label:'روز ۲', kind:'practice' },
    { d:'2026-12-03', course:1000, holeIds:[1,2,3], label:'روز ۳', kind:'play' },
    { d:'2026-12-04', course:1000, holeIds:[1,2,3], label:'روز ۴', kind:'play' },
    { d:'2026-12-05', course:1000, holeIds:[1,2,3], label:'روز ۵', kind:'play' },
    { d:'2026-12-06', course:1000, holeIds:[1,2,3], label:'روز ۶', kind:'play' },
  ],
};
// آرایه‌ای مثل رکورد واقعی مسابقه
const t6 = T6._arr.slice(); t6.days = T6.days; t6.end = T6.end;

eq(D.tourAllDays(t6).length, 6, 'tourAllDays همهٔ ۶ روز بازه را می‌دهد (برای نمایش برنامه)');
eq(D.tourDaysOf(t6).length, 4, 'tourDaysOf فقط ۴ روز مسابقه را می‌دهد (منبع موتور)');
eq(D.tourPlayCount(t6), 4, 'تعداد روز مسابقه = ۴ (نه ۶)');
eq(D.isMultiDay(t6), true, 'مسابقه چندروزه است');
/* DAY_NO_V2: برچسب = شمارهٔ روزِ مسابقه، نه شمارهٔ روز در بازه */
eq(D.tourDaysOf(t6).map(d => d.label), ['روز ۱ مسابقه','روز ۲ مسابقه','روز ۳ مسابقه','روز ۴ مسابقه'],
   'برچسب روزهای مسابقه از ۱ شروع می‌شود (نه ۳)');
eq(D.tourDaysOf(t6).map(d => d.playNo), [1,2,3,4], 'playNo پیوسته ۱..۴');
eq(D.tourAllDays(t6).map(d => d.kind), ['entry','practice','play','play','play','play'], 'نوع همهٔ روزهای بازه');
eq(D.tourAllDays(t6).filter(d => d.kind === 'entry').map(d => d.d), ['2026-12-01'], 'روز ورود در تاریخ درست');

/* ── ۲) میدان‌ها و پار فقط از روزهای مسابقه ── */
eq(D.tourAllHoleIds(t6), [1,2,3], 'میدان‌های کل = میدان‌های روزهای مسابقه');
const parTotal = D.tourParTotal(t6);
const expectPar = D.tourPlayDays(t6).reduce((a, _d, i) => a + D.dayParTotal(t6, i), 0);
eq(parTotal, expectPar, 'مجموع پار = مجموع پارِ ۴ روز مسابقه');

/* ── ۳) رتبه‌بندی: فقط ۴ جدول روز، نه ۶ ── */
const cards = [
  { tour:1000, pid:2, day:0, strokes:{1:4,2:4,3:4} },   // روز مسابقهٔ اول
  { tour:1000, pid:2, day:1, strokes:{1:5,2:5,3:5} },   // روز مسابقهٔ دوم
  { tour:1000, pid:2, day:2, strokes:{1:3,2:3,3:3} },   // سوم
  { tour:1000, pid:2, day:3, strokes:{1:4,2:4,3:4} },   // چهارم
  { tour:1000, pid:7, day:0, strokes:{1:5,2:5,3:5} },
  { tour:1000, pid:7, day:1, strokes:{1:4,2:4,3:4} },
];
const rk = D.rankTournament(t6, cards, {});
eq(rk.dayTables.length, 4, 'جدول روزها = ۴ (روزهای مسابقه)');
eq(rk.dayTables.map(d => d.label), ['روز ۱ مسابقه','روز ۲ مسابقه','روز ۳ مسابقه','روز ۴ مسابقه'], 'برچسب جدول‌ها = شمارهٔ روز مسابقه');
const p2 = rk.total.find(r => r.pid === 2);
console.log('    ↳ p2.total =', p2 && p2.total, '(انتظار 48 = 12+15+9+12)');
ok(p2 && p2.total === 48, `مجموع ضربه فقط از ۴ روز مسابقه (${p2 && p2.total})`);
eq(p2.daysPlayed, 4, 'روزهای بازی‌شده = ۴');
console.log('    ↳ رتبه‌بندی:', rk.total.map(r => `pid${r.pid}=${r.total}`).join(' , '));
ok(rk.total[0].pid === 7 && rk.total[0].total === 27, 'برنده = کمترین مجموع (pid7 با ۲۷ = ۱۵+۱۲)');

/* ── ۴) سازگاری: مسابقهٔ قدیمی بدون kind → همه play ── */
const old = T6._arr.slice();
old.days = T6.days.map(d => ({ d:d.d, course:d.course, holeIds:d.holeIds, label:d.label }));
eq(D.tourPlayCount(old), 6, 'دادهٔ قدیمی بدون kind: همهٔ ۶ روز مسابقه حساب می‌شوند (بدون رگرسیون)');

/* ── ۵) تک‌روزه: هیچ رفتاری عوض نشده ── */
const single = [1000,'جام یک‌روزه',2,1000,3,'2026-12-01'];
eq(D.tourPlayCount(single), 0, 'تک‌روزهٔ بدون days: صفر روز play (مسیر قدیمی)');
eq(D.isMultiDay(single), false, 'تک‌روزه: isMultiDay=false');

/* ── ۶) برچسب‌ها به نوع نگاشت می‌شوند ── */
eq(D.dayKindOf('ورود'), 'entry', 'برچسب «ورود» → entry');
eq(D.dayKindOf('تمرین'), 'practice', 'برچسب «تمرین» → practice');
eq(D.dayKindOf('مسابقه'), 'play', 'برچسب «مسابقه» → play');
eq(D.dayKindOf(''), 'play', 'برچسب خالی → play (پیش‌فرض)');

/* ── ۷) مسابقه‌ای که هیچ روز play ندارد → همهٔ روزها play (محافظ) ── */
const noPlay = T6._arr.slice();
noPlay.days = T6.days.map(d => ({ ...d, kind:'entry' }));
eq(D.tourPlayCount(noPlay), 6, 'اگر هیچ روز play نباشد، همه play حساب می‌شوند (محافظ دادهٔ ناقص)');

console.log(`\n${fail ? '✗ FAIL' : 'PASS'} — ${pass} بررسی موفق${fail ? '، ' + fail + ' ناموفق' : ''}`);
process.exit(fail ? 1 : 0);
