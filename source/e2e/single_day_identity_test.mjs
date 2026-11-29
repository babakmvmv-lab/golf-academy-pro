/* تضمین سازگاری: در نبودِ مسابقهٔ چندروزه، خروجی compute() مو‌به‌مو مثل نسخهٔ قبل است
   مقایسهٔ HEAD (نسخهٔ منتشرشده) با نسخهٔ جاری، با همان داده. */
import fs from 'fs'; import vm from 'vm'; import { execSync } from 'child_process';

const oldSrc = execSync('git show HEAD:source/js/data.js', { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
const newSrc = fs.readFileSync(new URL('../js/data.js', import.meta.url), 'utf8');

function makeStore(init){ const m = Object.assign({}, init);
  return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; }
function boot(src){
  const store = makeStore({
    ga_cloud_ts: JSON.stringify({ ga_players: '2026-01-01T00:00:00.000Z' }),
    ga_players: JSON.stringify({}),
    ga_custom_players: JSON.stringify([{ name:'علی', family:'تست', hcp:10, active:true }, { name:'رضا', family:'تست', hcp:12, active:true }]),
    ga_tournaments: JSON.stringify([{ name:'جام تست یک', lvl:2, course:1000, holes:4, date:'2026-05-01', holeIds:[1,2,3,4], p1:20, p2:15, p3:10, entry:5 }]),
    ga_results: JSON.stringify({ 1000: { participants:[9000,9001], top:{ 1:9001, 2:9000 }, ts:'2026-05-02' } }),
    ga_scorecards: JSON.stringify([{ tour:1000, pid:9000, strokes:{ 1:4,2:5,3:4,4:3 } }, { tour:1000, pid:9001, strokes:{ 1:3,2:4,3:4,4:3 } }]),
    ga_tour_override: JSON.stringify({}),
  });
  const sb = { localStorage: store, console, Date, Math, JSON, Object, Array, String, Number, Set, Map, isNaN, parseFloat, parseInt,
    window:{}, document:{ addEventListener(){} }, location:{ hostname:'localhost', href:'http://localhost/' }, setTimeout, clearTimeout };
  sb.window = sb; sb.globalThis = sb; sb.self = sb;
  vm.createContext(sb); vm.runInContext(src, sb, { filename:'data.js' });
  return sb;
}
const a = boot(oldSrc), b = boot(newSrc);
const A = a.Data.compute(a.Data.loadState());
const B = b.Data.compute(b.Data.loadState());
/* کلید افزودنیِ انصراف در هر دو نسخه هست؛ برای مقایسهٔ «بقیهٔ خروجی»، از هر دو حذف می‌شود */
delete A.WITHDRAWN; delete B.WITHDRAWN;
const sa = JSON.stringify(A), sb2 = JSON.stringify(B);
let fail = 0;
if (sa !== sb2){
  fail = 1;
  const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
  const diff = [...keys].filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k]));
  console.log('  ✗ کلیدهای متفاوت: ' + diff.join(', ') + '  |  کلیدها A=' + Object.keys(A).length + ' B=' + Object.keys(B).length);
  if (diff.length === 1){
    const k = diff[0];
    const x = JSON.stringify(A[k]), y = JSON.stringify(B[k]);
    let i = 0; while (i < x.length && x[i] === y[i]) i++;
    console.log('  ↳ ' + k + ' diverges at ' + i + ':');
    console.log('     HEAD : …' + x.slice(Math.max(0,i-70), i+90));
    console.log('     NOW  : …' + y.slice(Math.max(0,i-70), i+90));
  }
}
console.log(`\n${fail ? '✗ FAIL' : 'PASS'} — خروجی تک‌روزه ${fail ? 'تغییر کرده' : 'بایت‌به‌بایت برابر HEAD است'}`);
process.exit(fail);
