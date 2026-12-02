/* CAL_TIME_V1 — ساعت شروع/پایان رویداد تقویم و نمایش آن در تقویم فصل + استوری
   پوشش: فرم ← اعتبارسنجی ← ذخیره ← ویرایش ← فهرست ← دادهٔ تقویم ← متن روی بوم استوری */
import fs from 'fs';
import { JSDOM } from 'jsdom';

const HTML = new URL('../GolfAcademy_PRO.html', import.meta.url);
const html = fs.readFileSync(HTML, 'utf8');
let pass = 0, fail = 0;
const ok = (n, c, extra='') => { if (c){ pass++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n}${extra?' — '+extra:''}`); } };

const drawn = [];
function fakeCtx(){
  const noop = () => {};
  return new Proxy({}, { get(t, k){
    if (k === 'fillText') return s => { drawn.push(String(s)); };
    if (k === 'measureText') return s => ({ width: String(s).length * 9 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: noop });
    if (k === 'canvas') return { width: 1080, height: 1920 };
    return noop;
  }, set(){ return true; } });
}

function boot(seedExtra = {}){
  const store = Object.assign({
    ga_cloud_ts: '{"ga_players":"2026-01-01T00:00:00Z"}',
    ga_players: '{}', ga_custom_players: '[]', ga_tournaments: '[]', ga_results: '{}',
    /* مثل دادهٔ واقعی: ۱۲ مسابقهٔ پایه پنهان‌اند تا رویدادهای تست در دو جایگاه استوری بنشینند */
    ga_scorecards: '[]', ga_tour_hidden: JSON.stringify([1,2,3,4,5,6,7,8,9,10,11,12]), ga_tour_del: '[]', ga_score_draft: '{}',
    ga_courses: '[]', ga_events: '[]'
  }, seedExtra);
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/', beforeParse(w){
    Object.defineProperty(w, 'localStorage', { configurable: true, value: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; } } });
    w.HTMLCanvasElement.prototype.getContext = function(){ return fakeCtx(); };
    w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
    w.HTMLCanvasElement.prototype.toBlob = cb => setTimeout(() => cb(new w.Blob([''], { type: 'image/png' })), 0);
    w.URL.createObjectURL = () => 'blob:stub'; w.URL.revokeObjectURL = () => {};
    w.fetch = () => new Promise(() => {});
    w.matchMedia = () => ({ matches: false, addEventListener(){}, removeEventListener(){} });
    w.requestAnimationFrame = () => 0;
    const RealImage = w.Image;
    w.Image = function(){ const im = new RealImage();
      Object.defineProperty(im, 'src', { configurable: true,
        set(){ setTimeout(() => { try { im.onerror && im.onerror(); } catch(e){} }, 0); }, get(){ return ''; } });
      return im; };
  }});
  const w = dom.window;
  const toasts = [];
  w.APP.toast = m => toasts.push(m);
  w.APP.state = () => { const S = w.Data.loadState(); return { S, A: w.Data.compute(S) }; };
  w.APP.reloadData();
  return { w, doc: w.document, toasts, store };
}

/* ═══ ۱. فرم: وجود فیلدهای ساعت ═══ */
console.log('\n۱) فرم رویداد');
{
  const { w, doc } = boot();
  const body = doc.createElement('div'); body.id = 'mgmt-body'; doc.body.appendChild(body);
  w.MGMT._test.mgmtCalendar(body);
  ok('فیلد ساعت شروع هست', !!doc.querySelector('#me-time-from'));
  ok('فیلد ساعت پایان هست', !!doc.querySelector('#me-time-to'));
  ok('نوع فیلدها time است', doc.querySelector('#me-time-from').type === 'time' && doc.querySelector('#me-time-to').type === 'time');
  ok('پیش‌فرض ۰۸:۰۰', doc.querySelector('#me-time-from').value === '08:00', doc.querySelector('#me-time-from').value);
  ok('پیش‌فرض ۱۲:۰۰', doc.querySelector('#me-time-to').value === '12:00', doc.querySelector('#me-time-to').value);
}

/* ═══ ۲. اعتبارسنجی: پایان قبل از شروع ═══ */
console.log('\n۲) اعتبارسنجی');
{
  const { w, doc, toasts, store } = boot();
  const body = doc.createElement('div'); doc.body.appendChild(body);
  w.MGMT._test.mgmtCalendar(body);
  doc.querySelector('#me-name').value = 'تست رد';
  doc.querySelector('#me-time-from').value = '14:00';
  doc.querySelector('#me-time-to').value = '09:00';
  doc.querySelector('#me-add').click();
  ok('پایان < شروع رد می‌شود', toasts.some(t => /بعد از ساعت شروع/.test(t)), toasts.join(' | '));
  ok('رویدادِ نامعتبر ذخیره نشد', JSON.parse(store.ga_events || '[]').length === 0);

  // اعتبارسنجی عددی: ۹:۰۰ < ۱۰:۰۰ نباید رد شود (تلهٔ مقایسهٔ رشته‌ای)
  const { w: w2, doc: d2, toasts: t2, store: s2 } = boot();
  const b2 = d2.createElement('div'); d2.body.appendChild(b2);
  w2.MGMT._test.mgmtCalendar(b2);
  d2.querySelector('#me-name').value = 'تست عددی';
  d2.querySelector('#me-time-from').value = '09:00';
  d2.querySelector('#me-time-to').value = '10:00';
  d2.querySelector('#me-add').click();
  ok('۰۹:۰۰ تا ۱۰:۰۰ پذیرفته می‌شود (مقایسهٔ عددی)', JSON.parse(s2.ga_events || '[]').length === 1, t2.join(' | '));
}

/* ═══ ۳. ذخیره ═══ */
console.log('\n۳) ذخیره');
{
  const { w, doc, store } = boot();
  const body = doc.createElement('div'); doc.body.appendChild(body);
  w.MGMT._test.mgmtCalendar(body);
  doc.querySelector('#me-name').value = 'مسابقهٔ قهرمانی استان';
  doc.querySelector('#me-time-from').value = '09:30';
  doc.querySelector('#me-time-to').value = '14:00';
  doc.querySelector('#me-add').click();
  const ev = JSON.parse(store.ga_events || '[]')[0] || {};
  ok('timeFrom ذخیره شد', ev.timeFrom === '09:30', ev.timeFrom);
  ok('timeTo ذخیره شد', ev.timeTo === '14:00', ev.timeTo);
  ok('فرم بعد از ذخیره ریست شد', doc.querySelector('#me-time-from').value === '08:00' && doc.querySelector('#me-time-to').value === '12:00');
  const lst = (doc.querySelector('#me-list') || { textContent: '' }).textContent.replace(/\s+/g, ' ');
  ok('فهرست رویدادها ساعت را نشان می‌دهد', /09:30/.test(lst) && /14:00/.test(lst), lst.slice(0, 100));
}

/* ═══ ۴. ویرایش: پیش‌پر شدن ساعت ═══ */
console.log('\n۴) ویرایش');
{
  const ev = { name: 'کلاس مربیگری', type: 'کلاس', col: 'blue', pts: 3,
    start: '2027-02-10', end: '2027-02-10', schedule: [], timeFrom: '17:00', timeTo: '19:30' };
  const { w, doc } = boot({ ga_events: JSON.stringify([ev]) });
  const body = doc.createElement('div'); doc.body.appendChild(body);
  w.MGMT._test.mgmtCalendar(body);
  const edit = doc.querySelector('[data-edme]');
  ok('دکمهٔ ویرایش هست', !!edit);
  if (edit){ edit.click();
    ok('ساعت شروع پیش‌پر شد', doc.querySelector('#me-time-from').value === '17:00', doc.querySelector('#me-time-from').value);
    ok('ساعت پایان پیش‌پر شد', doc.querySelector('#me-time-to').value === '19:30', doc.querySelector('#me-time-to').value);
  }
}

/* ═══ ۵. دادهٔ تقویم فصل ═══ */
console.log('\n۵) تقویم فصل');
{
  const ev = { name: 'مسابقهٔ قهرمانی استان', type: 'مسابقه', col: 'green', pts: 5,
    start: '2027-01-20', end: '2027-01-20', schedule: [], timeFrom: '09:30', timeTo: '14:00' };
  const tour = { name: 'جام مدیری', lvl: 2, course: 1000, holes: 3, date: '2027-01-25', end: '2027-01-25',
    holeIds: [1,2,3], time: '16:45', rule: 'normal', p1: 15, p2: 10, p3: 7, entry: 3 };
  const { w } = boot({ ga_events: JSON.stringify([ev]), ga_tournaments: JSON.stringify([tour]) });
  const evs = w.APP._test.seasonCalendarEvents();
  const custom = evs.find(e => /قهرمانی استان/.test(e.name));
  const match = evs.find(e => /جام مدیری/.test(e.name));
  ok('رویداد سفارشی: «09:30 تا 14:00»', custom && custom.timeText === '09:30 تا 14:00', custom && custom.timeText);
  ok('همان مقدار در timeFrom/timeTo', custom && custom.timeFrom === '09:30' && custom.timeTo === '14:00');
  ok('مسابقه: ساعت شروع منتقل شد', match && match.timeText === '16:45', match && match.timeText);
}

/* ═══ ۶. استوری: متن روی بوم ═══ */
console.log('\n۶) استوری تقویم فصل');
{
  const ev1 = { name: 'مسابقهٔ قهرمانی استان', type: 'مسابقه', col: 'green', pts: 5,
    start: '2027-01-20', end: '2027-01-20', schedule: [], timeFrom: '09:30', timeTo: '14:00' };
  const ev2 = { name: 'کلاس مربیگری', type: 'کلاس', col: 'blue', pts: 3,
    start: '2027-02-10', end: '2027-02-10', schedule: [], timeFrom: '17:00', timeTo: '19:30' };
  const { w, doc } = boot({ ga_events: JSON.stringify([ev1, ev2]) });
  w.APP._test.pageCal();
  const btn = doc.querySelector('#st-cal');
  ok('دکمهٔ استوری رندر شد', !!btn);
  if (btn){
    drawn.length = 0;
    btn.click();
    await new Promise(r => setTimeout(r, 3000));
    /* CAL_TIME_V2 — ارقام فارسی و قالب «۱۲ آذر  🕒 ساعت ۰۹:۰۰ تا ۱۰:۰۰» */
    const line1 = drawn.find(t => /🕒/.test(t)) || '';
    ok('ساعت شروع روی بوم (ارقام فارسی)', /۰۹:۳۰/.test(line1), 'خط: ' + line1);
    ok('ساعت پایان روی بوم (ارقام فارسی)', /۱۴:۰۰/.test(line1));
    ok('قالب: «ساعت ۰۹:۳۰ تا ۱۴:۰۰»', /ساعت\s+۰۹:۳۰\s+تا\s+۱۴:۰۰/.test(line1), 'خط: ' + line1);
    ok('نوعِ رویداد از خط حذف شده', !/مسابقه\s*•/.test(line1), 'خط: ' + line1);
    ok('تاریخ در خط مانده', /[۰-۹]+\s+(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)/.test(line1), 'خط: ' + line1);
    ok('رویداد دوم: ۱۷:۰۰ روی بوم', drawn.some(t => /۱۷:۰۰/.test(t)));
    ok('رویداد دوم: ۱۹:۳۰ روی بوم', drawn.some(t => /۱۹:۳۰/.test(t)));
    ok('آیکن 🕒 استفاده شده', drawn.some(t => t.includes('🕒')));
  }
}

/* ═══ ۷. بدون ساعت: چیزی اضافه نشود ═══ */
console.log('\n۷) رویداد بدون ساعت');
{
  const ev = { name: 'اردو', type: 'اردو', col: 'blue', pts: 2, start: '2027-01-20', end: '2027-01-20', schedule: [] };
  const { w } = boot({ ga_events: JSON.stringify([ev]) });
  const e = w.APP._test.seasonCalendarEvents().find(x => /اردو/.test(x.name));
  ok('timeText خالی است', e && e.timeText === '', JSON.stringify(e && e.timeText));
  ok('timeFrom/timeTo خالی‌اند', e && !e.timeFrom && !e.timeTo);
}

console.log(`\n${fail === 0 ? '✅ همهٔ تست‌ها پاس شد' : '❌ خطا'} — ${pass} پاس، ${fail} خطا`);
process.exit(fail ? 1 : 0);
