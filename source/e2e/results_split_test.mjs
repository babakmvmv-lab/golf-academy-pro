/* RESULTS_SPLIT_V2 — تضمین جدایی «مسابقات باز» از «نتایج ثبت‌شده»
   قاعده: هر مسابقه دقیقاً در یکی از دو کادر دیده می‌شود.
   • «ثبت نهایی» (endedAt) ← فقط پایین
   • بقیه (باز / در جریان)  ← فقط بالا
   اگر روزی کسی دوباره فیلتر را برداشت، این تست قرمز می‌شود. */
import fs from 'fs'; import { JSDOM } from 'jsdom';
const src = fs.readFileSync(new URL('../GolfAcademy_PRO.html', import.meta.url), 'utf8');
/* شن��سه‌ها: مسابقات سفارشی از ۱۰۰۰ شروع می‌شوند (۱ تا ۱۲ مسابقهٔ پیش‌فرض‌اند)،
   پس ۱۰۰۰..۱۰۰۲ سه مسابقهٔ آزمایشی ما هستند. */
const tours = [
  { p1:5,p2:3,p3:2, end:'', lvl:3, date:'2026-09-08', name:'باز بدون نتیجه', rule:'normal', time:'', entry:1, holes:3, course:1000, schedule:[] },
  { p1:5,p2:3,p3:2, end:'', lvl:2, date:'2026-09-09', name:'در جریان', rule:'normal', time:'', entry:1, holes:3, course:1000, schedule:[] },
  { p1:5,p2:3,p3:2, end:'', lvl:2, date:'2026-09-10', name:'ثبت نهایی شده', rule:'normal', time:'', entry:1, holes:3, course:1000, schedule:[] },
];
const results = {
  '1001': { participants:[2], top:{1:2}, ts:'2026-09-09' },                                 // در جریان: نتیجه دارد، بسته نیست
  '1002': { participants:[2], top:{1:2}, endedAt:'2026-09-10T10:00:00.000Z', ts:'2026-09-10' }, // بسته
};
const dom = new JSDOM(src, { runScripts:'dangerously', url:'https://x.test/',
  beforeParse(w){
    const store = {
      ga_cloud_ts: JSON.stringify({ ga_players:'2026-01-01T00:00:00Z' }), ga_players:'{}', ga_custom_players:'[]',
      ga_tournaments: JSON.stringify(tours), ga_results: JSON.stringify(results),
      ga_scorecards: JSON.stringify([{tour:1001,pid:2,strokes:{1:3,2:4,3:4}}]),
      ga_tour_hidden: JSON.stringify([1,2,3,4,5,6,7,8,9,10,11,12]),  /* پیش‌فرض‌ها پنهان، مثل محیط واقعی */
      ga_tour_del:'[]', ga_score_draft:'{}', ga_courses:'[]',
    };
    Object.defineProperty(w,'localStorage',{value:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},configurable:true});
    w.HTMLCanvasElement.prototype.getContext = () => null;
    w.fetch = () => new Promise(()=>{}); w.matchMedia = () => ({matches:false,addEventListener(){},removeEventListener(){}}); w.requestAnimationFrame = () => 0;
  }});
const w = dom.window, doc = w.document;
w.APP.state = () => { const S = w.Data.loadState(); return { S, A: w.Data.compute(S) }; };
const host = doc.createElement('div'); doc.body.appendChild(host);
w.MGMT._test.mgmtResults(host);
const top    = [...host.querySelectorAll('#mr-tours [data-tour]')].map(c => +c.getAttribute('data-tour'));
const bottom = [...host.querySelectorAll('#mr-list [data-mrrep]')].map(b => +b.getAttribute('data-mrrep'));
const ids = tours.map((_, i) => 1000 + i);
let fail = 0;
const has = (arr, id) => arr.includes(id);
if (!has(top,1000)) { console.log('  ✗ مسابقهٔ باز بدون نتیجه در کادر بالا نیست'); fail++; }
if (!has(top,1001)) { console.log('  ✗ مسابقهٔ «در جریان» در کادر بالا نیست'); fail++; }
if (has(bottom,1001)){ console.log('  ✗ مسابقهٔ «در جریان» به‌اشتباه در «ثبت‌شده» هم آمده'); fail++; }
if (has(top,1002))  { console.log('  ✗ مسابقهٔ ثبت‌نهایی‌شده هنوز در کادر بالاست'); fail++; }
if (!has(bottom,1002)){ console.log('  ✗ مسابقهٔ ثبت‌نهایی‌شده در «ثبت‌شده» نیست'); fail++; }
const overlap = top.filter(id => bottom.includes(id));
if (overlap.length){ console.log('  ✗ همپوشانی بین دو کادر: ' + overlap.join(',')); fail++; }
console.log(`\n${fail ? '✗ FAIL' : 'PASS'} — بازها فقط بالا، ثبت‌نهایی‌ها فقط پایین (${top.length} بالا / ${bottom.length} پایین)`);
process.exit(fail);
