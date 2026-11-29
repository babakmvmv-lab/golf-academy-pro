/* MULTIDAY_V1 + WITHDRAW_V1 — قراردادهای مسابقهٔ چندروزه و انصراف
   اجرا: node source/e2e/multiday_test.mjs
   • میدان/پارِ هر روز برای همهٔ بازیکنان یکسان است (روی خودِ مسابقه ذخیره می‌شود)
   • برنده = کمترین مجموع ضربه در همهٔ روزها؛ خروجی هر روز جدا
   • انصراف: نمایش «انصراف»، حذف از رتبه‌بندی و امتیاز فصل
   • مسابقهٔ چندروزه تا پایان آخرین روز بسته نمی‌شود
   • مسابقهٔ یک‌روزه دقیقاً مثل قبل (بدون کلید روز) */
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const dataSrc = fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8');
const mgmtSrc = fs.readFileSync(path.join(ROOT, 'js/mgmt.js'), 'utf8');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m} — got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);

function makeStore(init){
  const m = Object.assign({}, init);
  return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
}
function stubEl(){
  const el = { style:{}, dataset:{}, innerHTML:'', textContent:'', value:'', classList:{ add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    appendChild(){ return el; }, removeChild(){}, remove(){}, addEventListener(){}, removeEventListener(){}, querySelector(){ return null; },
    querySelectorAll(){ return []; }, closest(){ return null; }, focus(){}, click(){}, setAttribute(){}, getAttribute(){ return null; },
    insertAdjacentHTML(){}, getBoundingClientRect(){ return { top:0,left:0,width:0,height:0 }; }, getContext(){ return null; },
    parentElement:null, previousElementSibling:null, children:[], files:[] };
  return el;
}

const TOUR_MULTI = { name: 'جام دو روزه', lvl: 2, course: 1000, holes: 6, date: '2026-12-05', end: '2026-12-06',
  holeIds: [1,2,3,4,5,6],
  days: [ { d:'2026-12-05', course:1000, holeIds:[1,2,3], label:'روز ۱' },
          { d:'2026-12-06', course:1000, holeIds:[4,5,6], label:'روز ۲' } ] };

function boot(tours, extra){
  const store = makeStore(Object.assign({
    ga_cloud_ts: JSON.stringify({ ga_players: '2026-01-01T00:00:00.000Z' }),
    ga_players: JSON.stringify({}),
    ga_custom_players: JSON.stringify([{ name:'علی', family:'تست', hcp:10, active:true }, { name:'رضا', family:'تست', hcp:12, active:true }]),
    ga_tournaments: JSON.stringify(tours),
    ga_results: JSON.stringify({}), ga_scorecards: JSON.stringify([]), ga_tour_override: JSON.stringify({}),
  }, extra || {}));
  const doc = { createElement: () => stubEl(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener(){}, head: stubEl(), body: stubEl(), documentElement: stubEl(), fonts:{ ready: Promise.resolve() }, createTextNode: () => stubEl() };
  const sb = { localStorage: store, console, Date, Math, JSON, Object, Array, String, Number, Set, Map, isNaN, parseFloat, parseInt,
    document: doc, navigator:{ userAgent:'node' }, location:{ hostname:'localhost', href:'http://localhost/', search:'' },
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval(){}, requestAnimationFrame: cb => setTimeout(cb, 0),
    alert(){}, prompt(){ return null; }, confirm(){ return true; }, matchMedia: () => ({ matches:false, addEventListener(){} }),
    fetch: () => Promise.reject(new Error('no net')), Blob: class {}, URL:{ createObjectURL: () => '', revokeObjectURL(){} },
    Image: class { set src(v){} }, XMLHttpRequest: class {} };
  sb.window = sb; sb.globalThis = sb; sb.self = sb;
  sb.window.APP = { toast(){}, reloadData(){}, go(){}, currentUser(){ return 'admin'; }, state(){ return sb.Data.loadState(); }, users:{ label: () => 'مدیر' } };
  vm.createContext(sb);
  vm.runInContext(dataSrc, sb, { filename:'data.js' });
  vm.runInContext(mgmtSrc, sb, { filename:'mgmt.js' });
  return { sb, D: sb.Data, T: sb.MGMT && sb.MGMT._test, store };
}

const { D, T, store } = boot([TOUR_MULTI]);
const t = D.loadState().tournaments.find(x => x[1] === 'جام دو روزه');

/* ── ۱) مدل روز: میدان/پار برای همه یکسان، روی خود مسابقه ── */
ok(D.isMultiDay(t), 'مسابقهٔ دو روزه چندروزه شناخته می‌شود');
eq(D.tourDaysOf(t).map(d => d.holeIds), [[1,2,3],[4,5,6]], 'میدان‌های هر روز');
eq(D.tourAllHoleIds(t), [1,2,3,4,5,6], 'اجتماع میدان‌ها');
eq(D.tourDaysOf(t).map(d => d.course), [1000,1000], 'زمین هر روز');
ok(D.tourParTotal(t) === D.tourDaysOf(t).reduce((a,_,i) => a + D.dayParTotal(t,i), 0), 'پار کل = مجموع پار روزها');
eq(D.tourHoleLayout(t).map(l => l.day), [0,0,0,1,1,1], 'نقشهٔ میدان→روز');

/* ── ۲) رتبه‌بندی: مجموع همهٔ روزها ── */
const cards = [
  { tour: t[0], pid: 9000, day: 0, strokes: { 1:4, 2:5, 3:4 } },
  { tour: t[0], pid: 9000, day: 1, strokes: { 4:5, 5:4, 6:5 } },
  { tour: t[0], pid: 9001, day: 0, strokes: { 1:3, 2:4, 3:3 } },
  { tour: t[0], pid: 9001, day: 1, strokes: { 4:4, 5:5, 6:4 } },
];
const rk = D.rankTournament(t, cards, { free: [] });
eq(rk.total.map(r => r.pid), [9001, 9000], 'برنده کمترین مجموع ضربهٔ همهٔ روزها');
eq(rk.total.map(r => r.total), [23, 27], 'مجموع کل');
eq(rk.dayTables.length, 2, 'یک جدول برای هر روز');
eq(rk.dayTables[0].rows.map(r => r.pid), [9001, 9000], 'جدول روز ۱ مستقل');
eq(rk.dayTables[1].rows.map(r => r.pid), [9001, 9000], 'جدول روز ۲ مستقل');
ok(rk.dayTables.every(d => d.complete), 'روزهای کامل علامت می‌خورند');

/* ── ۳) پنل: پیش‌نویس روزانه → کارت روزانه → نتیجهٔ مجموع ── */
const draft = { [t[0]]: { __meta: { name: t[1] },
  9000: { days: { 0: { holes: { 1:{s:4}, 2:{s:5}, 3:{s:4} } }, 1: { holes: { 4:{s:5}, 5:{s:4}, 6:{s:5} } } }, finalDays: {} },
  9001: { days: { 0: { holes: { 1:{s:3}, 2:{s:4}, 3:{s:3} } }, 1: { holes: { 4:{s:4}, 5:{s:5}, 6:{s:4} } } }, finalDays: {} } } };
store.setItem('ga_score_draft', JSON.stringify(draft));
T.scFinalize(t, 9000, 0); T.scFinalize(t, 9001, 0);
let cardsNow = JSON.parse(store.getItem('ga_scorecards') || '[]');
ok(cardsNow.length === 2 && cardsNow.every(c => c.day === 0), 'ثبت نهایی روز ۱ فقط کارت روز ۱ می‌سازد');
T.scFinalize(t, 9000, 1); T.scFinalize(t, 9001, 1);
cardsNow = JSON.parse(store.getItem('ga_scorecards') || '[]');
ok(cardsNow.length === 4, 'روز ۲ کارت جدا اضافه می‌کند (۴ کارت)');
eq(cardsNow.filter(c => c.pid === 9000 && c.day === 1)[0].strokes, { 4:5, 5:4, 6:5 }, 'ضربه‌های روز ۲ روی کارت روز ۲');

T.syncResultsFromCards(t);
const res = () => JSON.parse(store.getItem('ga_results') || '{}')[t[0]] || {};
ok(res().top['1'] === 9001, 'قهرمانِ مجموع = بازیکن ۹۰۰۱');
ok(res().top['2'] === 9000, 'نایب‌قهرمان = بازیکن ۹۰۰۰');

/* ── ۴) تا پایان آخرین روز بسته نمی‌شود ── */
store.setItem('ga_score_draft', JSON.stringify({ [t[0]]: { __meta:{ name:t[1] } } }));
ok(T.scAutoFinalize(t) === false, 'مسابقهٔ چندروزه پیش از روز آخر خودکار بسته نمی‌شود');

/* ── ۵) انصراف ── */
T.scWithdraw(t, 9001, true);
ok(D.isWithdrawn(t[0], 9001), 'انصراف ذخیره شد');
ok(res().top['1'] === 9000, 'با انصراف، قهرمان تغییر می‌کند');
const rk2 = D.rankTournament(t, cardsNow, { withdrawn: D.tourWithdrawn(t[0]) });
ok(rk2.withdrawn.length === 1 && rk2.withdrawn[0].pid === 9001, 'انصرافی از جدول رتبه‌بندی جدا می‌شود');
ok(rk2.total.every(r => r.pid !== 9001), 'انصرافی رتبه نمی‌گیرد');
T.scWithdraw(t, 9001, false);
ok(res().top['1'] === 9001, 'بازگشت از انصراف، رتبه‌بندی را برمی‌گرداند');

/* ── ۶) امتیاز فصل: انصرافی/چندروزه ── */
const S = D.loadState();
const A = D.compute(S);
ok(typeof A.WITHDRAWN === 'object', 'compute فهرست انصراف‌ها را می‌دهد');
const cardOf = pid => (A.CARDS[pid] || []).filter(c => c.tour === t[0]);
ok(cardOf(9001).length === 1, 'کارت چندروزه در کارنامه یک ردیف است');
ok(cardOf(9001)[0].total === 23, 'کارنامه مجموع همهٔ روزها را نشان می‌دهد');
ok(cardOf(9001)[0].days && cardOf(9001)[0].days.length === 2, 'تفکیک روزها در کارت هست');

/* ── ۷) یک‌روزه: بدون کلید روز (سازگاری کامل) ── */
const { D: D2, T: T2, store: store2 } = boot([{ name:'تک روزه', lvl:2, course:1000, holes:3, date:'2026-12-01', holeIds:[1,2,3] }]);
const t2 = D2.loadState().tournaments.find(x => x[1] === 'تک روزه');
ok(!D2.isMultiDay(t2), 'یک‌روزه چندروزه نیست');
store2.setItem('ga_score_draft', JSON.stringify({ [t2[0]]: { __meta:{ name:'تک روزه' }, 9000: { holes: { 1:{s:4}, 2:{s:4}, 3:{s:5} }, final:false } } }));
T2.scFinalize(t2, 9000);
const c2 = JSON.parse(store2.getItem('ga_scorecards') || '[]');
ok(c2.length === 1 && c2[0].day === undefined, 'کارت یک‌روزه کلید day ندارد');

console.log(`\n${fail ? '✗ FAIL' : 'PASS'} — ${pass} بررسی موفق${fail ? '، ' + fail + ' ناموفق' : ''}`);
process.exit(fail ? 1 : 0);
