/* ═══════════════ پات کلاب • Putt Club Golf Academy — Data engine (seeded, live) ═══════════════ */
(function(){
  /* ── PRNG seeded (همان seed نسخه اکسل) ── */
  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function makeRNG(seed){
    const rnd = mulberry32(seed);
    const randInt = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
    function gauss(){
      let u = 0, v = 0;
      while (u === 0) u = rnd();
      while (v === 0) v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function pickN(arr, n){
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--){
        const j = Math.floor(rnd() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a.slice(0, n);
    }
    return { rnd, randInt, gauss, pickN };
  }

  /* ── تبدیل تاریخ شمسی (jalaali-js — الگوریتم استاندارد) ── */
  function div(a,b){return ~~(a/b)}
  function jalCal(jy){
    const breaks = [-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
    const bl = breaks.length;
    const gy = jy + 621;
    let leapJ = -14, jp = breaks[0], jm, jump = 0, leap, leapG, march, n, i;
    for (i = 1; i < bl; i += 1){
      jm = breaks[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(jump % 33, 4);
      jp = jm;
    }
    n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div((n % 33) + 3, 4);
    if (jump % 33 === 4 && jump % 4 === 0) leapJ += 1;
    leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = ((((n + 1) % 33) - 1) % 4) === -1;
    if (leap) leap = ((n + 1) % 33) === 4;
    return { leap, gy, march };
  }
  function g2d(gy, gm, gd){
    let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * ((gm + 9) % 12) + 2, 5) + gd - 34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }
  function d2g(jdn){
    let j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div((j % 1461), 4) * 5 + 308;
    const gd = div(i % 153, 5) + 1;
    const gm = div(i, 153) % 12 + 1;
    const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return [gy, gm, gd];
  }
  function d2j(jdn){
    const gy = d2g(jdn)[0];
    let jy = gy - 621;
    const r = jalCal(jy);
    const jdn1f = g2d(gy, 3, r.march);
    let k = jdn - jdn1f;
    let jm, jd;
    if (k >= 0){
      if (k <= 185){ jm = div(k, 31) + 1; jd = k % 31 + 1; }
      else { k -= 186; jm = 7 + div(k, 30); jd = k % 30 + 1; }
    } else {
      jy -= 1; k += 179;
      if (r.leap) k += 1;
      jm = 7 + div(k, 30); jd = k % 30 + 1;
    }
    return [jy, jm, jd];
  }
  function toJalaali(gy, gm, gd){
    return d2j(g2d(gy, gm, gd));
  }
  function j2d(jy, jm, jd){
    const r = jalCal(jy);
    return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }
  function jalaaliToDateObject(jy, jm, jd){
    const jdn = j2d(jy, jm, jd);
    const [gy, gm, gd] = d2g(jdn);
    return { gy, gm, gd };
  }
  /* شمسی → ISO میلادی (برای ذخیره در موتور) */
  function shamsiToISO(jy, jm, jd){
    const d = jalaaliToDateObject(jy, jm, jd);
    return d.gy + '-' + String(d.gm).padStart(2,'0') + '-' + String(d.gd).padStart(2,'0');
  }
  /* ISO میلادی → رشته شمسی (۱۴۰۵/۰۶/۱۰) */
  function isoToShamsi(iso){
    /* پذیرش Date یا رشتهٔ ISO — قبلاً Date می‌گرفت (مثل D.TODAY) و ورودی نامعتبر،
       خروجی خراب «-100722/07/NaN» می‌داد */
    const d = iso instanceof Date ? iso : dateFrom(iso);
    const tp = tehranParts(d);
    const [jy, jm, jd] = toJalaali(tp.y, tp.m, tp.d);
    return jy + '/' + String(jm).padStart(2,'0') + '/' + String(jd).padStart(2,'0');
  }
  /* پارس رشته شمسی '1405/06/10' یا '۱۴۰۵/۶/۱۰' → [jy,jm,jd] یا null */
  function parseShamsi(s){
    if (!s) return null;
    const faMap = {'۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9'};
    let t = String(s).replace(/[۰-۹]/g, ch => faMap[ch]).replace(/[\-\.\s]/g, '/');
    const m = t.match(/^(\d{3,4})\/(\d{1,2})\/(\d{1,2})$/);
    if (!m) return null;
    const jy = +m[1], jm = +m[2], jd = +m[3];
    if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
    return [jy, jm, jd];
  }
  const TZ = 'Asia/Tehran';
  /* ساعت کاری از Date هدرِ خودِ سایت (نه ساعت ویندوز/گوشی، نه سایت تقویم بیرونی) */
  let _clockOffsetMs = 0;
  function nowMs(){ return Date.now() + _clockOffsetMs; }
  function now(){ return new Date(nowMs()); }
  function syncClock(){
    if (typeof location === 'undefined' || location.protocol === 'file:') return Promise.resolve(false);
    const t0 = Date.now();
    const urls = [];
    try {
      const icon = document.querySelector('link[rel="icon"]');
      if (icon && icon.href) urls.push(icon.href);
    } catch (e) {}
    try { urls.push(location.origin + '/'); } catch (e) {}
    const tryOne = (u) => fetch(u + (u.indexOf('?') >= 0 ? '&' : '?') + '_clk=' + t0, {
      method: 'GET', cache: 'no-store', credentials: 'omit'
    }).then(r => {
      const hdr = r.headers.get('Date');
      const server = hdr ? Date.parse(hdr) : NaN;
      if (isNaN(server)) return false;
      _clockOffsetMs = server - ((t0 + Date.now()) / 2);
      return true;
    });
    const work = urls.reduce((p, u) => p.then(ok => ok ? true : tryOne(u).catch(() => false)), Promise.resolve(false));
    return Promise.race([work, new Promise(res => setTimeout(() => res(false), 2500))]);
  }
  const clockReady = syncClock();
  if (typeof setInterval === 'function') setInterval(() => { syncClock(); }, 600000);
  function tehranParts(input){
    const d = input instanceof Date ? input : new Date(input == null ? nowMs() : input);
    const src = isNaN(+d) ? now() : d;
    const map = {};
    try {
      new Intl.DateTimeFormat('en-GB', {
        timeZone: TZ, year:'numeric', month:'2-digit', day:'2-digit',
        hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
      }).formatToParts(src).forEach(p => { map[p.type] = p.value; });
    } catch (e) {
      map.year = src.getFullYear();
      map.month = String(src.getMonth()+1).padStart(2,'0');
      map.day = String(src.getDate()).padStart(2,'0');
      map.hour = String(src.getHours()).padStart(2,'0');
      map.minute = String(src.getMinutes()).padStart(2,'0');
      map.second = String(src.getSeconds()).padStart(2,'0');
    }
    let h = parseInt(map.hour, 10); if (h === 24) h = 0;
    return { y:+map.year, m:+map.month, d:+map.day, h:h, min:+map.minute, s:+(map.second||0) };
  }
  function tehranISODate(input){
    const t = tehranParts(input);
    return t.y + '-' + String(t.m).padStart(2,'0') + '-' + String(t.d).padStart(2,'0');
  }
  function tehranWeekday(input){
    const d = input instanceof Date ? input : new Date();
    try {
      const wd = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday:'short' }).format(d);
      return { Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6 }[wd] ?? d.getDay();
    } catch (e) { return d.getDay(); }
  }
  const dateFrom = s => new Date(s + 'T00:00:00Z');
  function todayStart(){ return dateFrom(tehranISODate(now())); }
  function todayISO(){ return tehranISODate(now()); } /* امروز کاری سایت — نه ساعت دستگاه، نه تاریخ فریز فصل */
  const TODAY = todayStart(); /* امروز به تقویم تهران — نه UTC */
  const SEASON_START = dateFrom('2026-03-21');  /* ⚑ سال فصل از همین پوشیده می‌شود — برای رول اور به ۱۴۰۶ فقط این را عوض کنید */

  const FA_DIG = {0:'۰',1:'۱',2:'۲',3:'۳',4:'۴',5:'۵',6:'۶',7:'۷',8:'۸',9:'۹'};
  const fa = v => String(v).replace(/[0-9]/g, d => FA_DIG[d]);
  const faNum = (v, d=0) => fa(Number(v).toLocaleString('en-US', {maximumFractionDigits:d, minimumFractionDigits:d}));

  const WEEKDAYS = ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
  const MONTHS_FA = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  function jalaliInfo(d){
    const src = (d == null) ? now() : d;
    const tp = tehranParts(src);
    const [yy, mm, dd] = toJalaali(tp.y, tp.m, tp.d);
    const wd = tehranWeekday(src);
    return { yy, mm, dd, wd: WEEKDAYS[wd], monthFa: MONTHS_FA[mm-1], season:
      mm <= 3 ? 'بهار' : mm <= 6 ? 'تابستان' : mm <= 9 ? 'پاییز' : 'زمستان' };
  }
  const weekOf = d => Math.floor((d - SEASON_START) / 86400000 / 7) + 1;
  const dayFmt = d => tehranISODate(d);

  /* ── داده پایه (فصل ۱۴۰۵ — واقعی) ── */
  const PLAYERS = [
    [1,'بابک','مرد',2,'2025-08-01',1],
    [2,'مهشید','زن',6,'2025-09-01',1],
    [3,'آنا','زن',8,'2025-09-15',1],
    [4,'روزا','زن',10,'2025-10-01',1],
    [5,'ثنا','زن',14,'2026-01-05',1],
    [6,'ستایش','زن',11,'2026-01-05',1],
    [7,'روشا','زن',9,'2026-01-05',1],
    [8,'مهرسا','زن',18,'2026-02-01',1],
  ];
  const PLAYER_NAME = {}; PLAYERS.forEach(p => PLAYER_NAME[p[0]] = p[1]);
  const ACTIVE = PLAYERS.filter(p => p[5]);

  /* زمین مسجدسلیمان: ۱۸ حفره — مجموع پار ۷۲ */
  const COURSES = [
    [1,'زمین مسجدسلیمان','مسجدسلیمان',18],
  ];
  const COURSE_PARS = {
    1:[4,4,3,5,4,4,3,4,5,4,4,3,4,5,4,4,3,5],
  };
  /* Index سختی هر میدان: ۱ سخت‌ترین، ۱۸ آسان‌ترین */
  const COURSE_INDEX = {
    1:[10,12,8,10,16,17,13,10,2,5,2,17,16,16,15,13,15,16],
  };
  const COURSE_NAME = {}; COURSES.forEach(c => COURSE_NAME[c[0]] = c[1]);
  /* ── سطح ۴ = مینی گلف ──
     مینی گلف زمین ندارد؛ شناسهٔ زمین ۰ با همین نام ثبت می‌شود تا همهٔ نماها
     (تقویم، نتایج، کارت امتیاز، نبرد میدان‌ها) بدون «—» و بدون خطا کار کنند. */
  const MINI_LVL = 4, MINI_COURSE_ID = 0;
  COURSE_NAME[MINI_COURSE_ID] = 'مینی گلف';
  const isMiniLvl = lvl => +lvl === MINI_LVL;
  const lvlName = lvl => isMiniLvl(lvl) ? 'مینی گلف' : ('سطح ' + fa(+lvl || 0));
  const isMiniTour = t => isMiniLvl(Array.isArray(t) ? t[2] : (t && t.lvl));
  /* رجیستری پار (شامل زمین‌های سفارشی طراح + ویرایش زمین پایه) */
  const PAR_MAP = {};
  Object.keys(COURSE_PARS).forEach(k => PAR_MAP[k] = COURSE_PARS[k].slice());
  const INDEX_MAP = {};
  Object.keys(COURSE_INDEX).forEach(k => INDEX_MAP[k] = COURSE_INDEX[k].slice());
  const parsOf = id => PAR_MAP[id] || COURSE_PARS[id] || [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4];
  function defaultIndex(n){ return Array.from({length: n || 18}, (_, i) => i + 1); }
  function indexOf(id){
    const n = (parsOf(id) || []).length || 18;
    const ix = INDEX_MAP[id] || COURSE_INDEX[id];
    if (ix && ix.length){
      const out = ix.map(v => Math.max(1, Math.min(n, +v || 1)));
      while (out.length < n) out.push(out.length + 1);
      return out.slice(0, n);
    }
    return defaultIndex(n);
  }
  /* Distance دستی هر میدان؛ دادهٔ legacy همان Distance خانم‌هاست و هیچ محاسبه‌ای از آن ساخته نمی‌شود. */
  function distancesOf(id, gender){
    const cid = Number(id);
    if (!Number.isSafeInteger(cid)) return [];
    const sex = String(gender || 'F').toUpperCase() === 'M' ? 'M' : 'F';
    function read(record){
      if (!record || typeof record !== 'object') return null;
      if (sex === 'M') return Array.isArray(record.distancesM) ? record.distancesM.slice() : null;
      const values = Array.isArray(record.distancesF) ? record.distancesF : record.distances;
      return Array.isArray(values) ? values.slice() : null;
    }
    const ov = loadCourseOverride()[cid];
    const overrideDistances = read(ov);
    if (overrideDistances !== null) return overrideDistances;
    const course = courseById(cid);
    const courseDistances = read(course);
    return courseDistances === null ? [] : courseDistances;
  }
  /* مقیاس استاندارد سایت: سبز تیره → سبز روشن → زرد → نارنجی → قرمز روشن → قرمز تیره */
  const SCALE = ['#146C43', '#3DDC97', '#F4C430', '#E67E22', '#E85D4C', '#8B1A1A'];
  function scaleStep(i){ return SCALE[Math.max(0, Math.min(5, i | 0))]; }
  function scaleIndex(idx, n){
    n = Math.max(2, +n || 18);
    const i = Math.max(1, Math.min(n, +idx || n));
    const t = (i - 1) / (n - 1);
    return scaleStep(Math.min(5, Math.floor((1 - t) * 6)));
  }
  function scaleVsPar(d){
    if (d == null || !isFinite(d)) return '#8A93A6';
    if (d < 0) return SCALE[0];
    if (d === 0) return SCALE[1];
    if (d === 1) return SCALE[2];
    if (d === 2) return SCALE[3];
    if (d === 3) return SCALE[4];
    return SCALE[5];
  }
  function loadCourseOverride(){
    try { const o = JSON.parse(localStorage.getItem('ga_course_override') || '{}'); return o && typeof o === 'object' ? o : {}; } catch(e){ return {}; }
  }
  function loadTourOverride(){
    try { const o = JSON.parse(localStorage.getItem('ga_tour_override') || '{}'); return o && typeof o === 'object' ? o : {}; } catch(e){ return {}; }
  }

  /* ── رجیستری زمین‌ها: شناسهٔ پایدار + بایگانی نرم ─────────────────────
     قبلاً شناسهٔ زمین سفارشی از جایگاه آرایه (1000+i) ساخته می‌شد و حذف با
     splice شناسهٔ همهٔ زمین‌های بعدی را جابه‌جا می‌کرد. از این نسخه، courseId
     یک‌بار از شناسهٔ قدیمی همان رکورد مهاجرت می‌شود و هیچ‌وقت با حذف عوض نمی‌شود.
     deletedAt زمین را از فهرست فعال کنار می‌گذارد، اما رکورد/پار/نقشه را برای
     مسابقه‌ها و کارت‌های تاریخی نگه می‌دارد و امکان بازیابی می‌دهد. */
  const COURSE_STORE_KEY = 'ga_courses';
  const COURSE_ID_START = 1000;
  function courseIdOf(course, index){
    const id = Number(course && course.courseId);
    return Number.isSafeInteger(id) && id >= COURSE_ID_START
      ? id : COURSE_ID_START + Math.max(0, Number(index) || 0);
  }
  function isArchivedCourse(course){ return !!(course && course.deletedAt); }
  function rawCourseRecords(){
    try {
      const rows = JSON.parse(localStorage.getItem(COURSE_STORE_KEY) || '[]');
      return Array.isArray(rows) ? rows : [];
    } catch(e){ return []; }
  }
  function persistCourseRecords(rows){
    if (!Array.isArray(rows)) throw new TypeError('فهرست زمین‌ها معتبر نیست');
    const raw = JSON.stringify(rows);
    localStorage.setItem(COURSE_STORE_KEY, raw);
    if (localStorage.getItem(COURSE_STORE_KEY) !== raw) throw new Error('ذخیرهٔ زمین‌ها تأیید نشد');
    return true;
  }
  function normalizeCourseRecords(rows){
    let changed = false;
    const used = new Set();
    let next = COURSE_ID_START + rows.length;
    rows.forEach((course, index) => {
      if (!course || typeof course !== 'object' || Array.isArray(course)) return;
      let id = Number(course.courseId);
      if (!Number.isSafeInteger(id) || id < COURSE_ID_START || used.has(id)){
        const legacyId = COURSE_ID_START + index;
        if (!used.has(legacyId)) id = legacyId;
        else {
          while (used.has(next)) next++;
          id = next++;
        }
        course.courseId = id;
        changed = true;
      }
      used.add(id);
      if (!course.updatedAt){
        course.updatedAt = course.deletedAt || '1970-01-01T00:00:00.000Z';
        changed = true;
      }
    });
    /* مهاجرت ذخیره‌سازی شکست بخورد هم شناسه‌ها در همین نشست deterministic می‌مانند؛
       اما هر عملیات نوشتن بعدی خطا را به رابط نشان می‌دهد، نه موفقیت کاذب. */
    if (changed){
      try { persistCourseRecords(rows); }
      catch(e){ try { console.warn('course registry migration was not persisted:', e); } catch(_){} }
    }
    return rows;
  }
  function loadCourseRecords(){ return normalizeCourseRecords(rawCourseRecords()); }
  function courseRecords(options){
    const includeArchived = !options || options.includeArchived !== false;
    const rows = loadCourseRecords().filter(c => c && typeof c === 'object' && !Array.isArray(c));
    return includeArchived ? rows : rows.filter(c => !isArchivedCourse(c));
  }
  function courseById(courseId){
    const id = Number(courseId);
    if (!Number.isSafeInteger(id)) return null;
    return loadCourseRecords().find((course, index) => course && typeof course === 'object' && !Array.isArray(course) && courseIdOf(course, index) === id) || null;
  }
  function nextCourseId(rows){
    let max = COURSE_ID_START - 1;
    rows.forEach((course, index) => {
      if (course && typeof course === 'object' && !Array.isArray(course)) max = Math.max(max, courseIdOf(course, index));
    });
    return max + 1;
  }
  function createCourse(record){
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new TypeError('مشخصات زمین معتبر نیست');
    const rows = loadCourseRecords();
    const stamp = new Date().toISOString();
    const course = Object.assign({}, record, { courseId: nextCourseId(rows), createdAt: stamp, updatedAt: stamp });
    delete course.deletedAt;
    rows.push(course);
    persistCourseRecords(rows);
    return course;
  }
  function updateCourse(courseId, patch){
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new TypeError('ویرایش زمین معتبر نیست');
    const rows = loadCourseRecords();
    const course = rows.find((item, index) => item && typeof item === 'object' && courseIdOf(item, index) === Number(courseId));
    if (!course) throw new Error('زمین پیدا نشد؛ فهرست را تازه کنید');
    if (isArchivedCourse(course)) throw new Error('زمین بایگانی شده است؛ ابتدا آن را بازیابی کنید');
    const safePatch = Object.assign({}, patch);
    delete safePatch.courseId;
    delete safePatch.deletedAt;
    Object.assign(course, safePatch, { updatedAt: new Date().toISOString() });
    persistCourseRecords(rows);
    return course;
  }
  function archiveCourse(courseId){
    const rows = loadCourseRecords();
    const course = rows.find((item, index) => item && typeof item === 'object' && courseIdOf(item, index) === Number(courseId));
    if (!course) throw new Error('زمین پیدا نشد؛ فهرست را تازه کنید');
    if (!isArchivedCourse(course)){
      course.deletedAt = new Date().toISOString();
      course.updatedAt = course.deletedAt;
      persistCourseRecords(rows);
    }
    return course;
  }
  function restoreCourse(courseId){
    const rows = loadCourseRecords();
    const course = rows.find((item, index) => item && typeof item === 'object' && courseIdOf(item, index) === Number(courseId));
    if (!course) throw new Error('زمین بایگانی‌شده پیدا نشد؛ فهرست را تازه کنید');
    if (isArchivedCourse(course)){
      delete course.deletedAt;
      course.updatedAt = new Date().toISOString();
      persistCourseRecords(rows);
    }
    return course;
  }

  function applyCourseOverrides(){
    Object.keys(COURSE_PARS).forEach(k => { PAR_MAP[k] = COURSE_PARS[k].slice(); });
    Object.keys(COURSE_INDEX).forEach(k => { INDEX_MAP[k] = COURSE_INDEX[k].slice(); });
    COURSES.forEach(c => { COURSE_NAME[c[0]] = c[1]; });
    const ov = loadCourseOverride();
    Object.keys(ov).forEach(id => {
      const o = ov[id]; if (!o) return;
      if (Array.isArray(o.pars) && o.pars.length) PAR_MAP[+id] = o.pars.map(x => Math.max(3, Math.min(6, +x || 4)));
      if (Array.isArray(o.index) && o.index.length) INDEX_MAP[+id] = o.index.map(x => +x || 1);
      if (o.name) COURSE_NAME[+id] = o.name;
    });
    return ov;
  }
  function holeName(n){ return 'میدان ' + fa(n); }
  function tourHoleIds(t){
    if (!t) return [];
    const id = +t[0];
    let ids = null;
    if (id >= 1000){
      try {
        const ex = tourByTid(id);
        if (ex && Array.isArray(ex.holeIds) && ex.holeIds.length) ids = ex.holeIds;
      } catch(e){}
    } else {
      try {
        const ov = loadTourOverride()[id];
        if (ov && Array.isArray(ov.holeIds) && ov.holeIds.length) ids = ov.holeIds;
      } catch(e){}
    }
    if (ids && ids.length) return ids.map(Number).filter(n => n >= 1);
    const n = +t[4] || 18;
    /* مینی گلف: تعداد حفره خودِ مسابقه تعیین‌کننده است، نه طول زمین */
    if (isMiniTour(t)) return Array.from({ length: Math.max(1, n) }, (_, i) => i + 1);
    const courseN = (parsOf(t[3]) || []).length || n;
    const take = Math.max(1, Math.min(n, courseN));
    return Array.from({ length: take }, (_, i) => i + 1);
  }
  function tourPars(t){
    const pars = parsOf(t[3]) || [];
    return tourHoleIds(t).map(h => +pars[h - 1] || 4);
  }

  /* ═════════════════════════════════════════════════════════════════════════
     مسابقهٔ چندروزه (MULTIDAY_V1)
     ─────────────────────────────────────────────────────────────────────────
     خواسته: یک مسابقه می‌تواند چند روز طول بکشد؛ برای هر روز میدان‌های همان روز
     مشخص است و «پارِ هر میدان برای همهٔ بازیکنان یکسان» است. خروجی هر روز جدا و
     مجموعِ کل هم محاسبه می‌شود؛ برنده = کمترین مجموع ضربه در همهٔ روزها.

     ساختار (فقط یک فیلد اختیاری روی مسابقه):
       t.days = [ { d:'2026-12-05', course:1, holeIds:[1,2,3], label:'روز اول' }, … ]
     مسابقه‌ای که days ندارد ⇒ «یک‌روزه» و رفتارش مو‌به‌مو همان قبل است.
     ═════════════════════════════════════════════════════════════════════════ */
  /* روزها فقط وقتی معنا دارند که «بیش از یک روز» تعریف شده باشد؛ یک روز = رفتار قدیمی.
     (روز تک‌نفره هم پذیرفته می‌شود ولی مسابقه را چندروزه نمی‌کند.) */
  /* DAY_KIND_V1 — نوعِ هر روز مسابقه
     • play      → روز مسابقه (امتیاز دارد، اسکور می‌گیرد)   [پیش‌فرض]
     • entry / practice / cup / meeting / free → روز غیرمسابقه
     نگاشت برچسب‌های فارسی برنامه به نوع: */
  const DAY_KINDS = ['play', 'entry', 'practice', 'cup', 'meeting', 'free'];
  const DAY_KIND_FA = { play:'مسابقه', entry:'ورود', practice:'تمرین', cup:'اهدای جام', meeting:'جلسه', free:'آزاد' };
  const DAY_LABEL_KIND = { 'ورود':'entry', 'مسابقه':'play', 'تمرین':'practice', 'اهدای جام':'cup', 'جلسه':'meeting', 'آزاد':'free', 'کلاس':'practice', 'تور':'play', 'مراسم':'cup' };
  function dayKindOf(label){
    const k = DAY_LABEL_KIND[String(label || '').trim()];
    return DAY_KINDS.indexOf(k) >= 0 ? k : 'play';
  }
  function dayKindFa(k){ return DAY_KIND_FA[k] || DAY_KIND_FA.play; }

  /* روزهای «مسابقه» (play) — همان روزهایی که اسکور و رتبه‌بندی دارند.
     اگر مسابقه هیچ روز play نداشته باشد (چندروزهٔ قدیمی/داده‌ناقص) همهٔ روزها play حساب می‌شوند. */
  /* همهٔ روزهای تعریف‌شده (مسابقه و غیرمسابقه) — برای نمایش برنامه/تقویم */
  function tourAllDays(t){
    const list = (t && Array.isArray(t.days)) ? t.days.filter(d => d && Array.isArray(d.holeIds) && d.holeIds.length) : [];
    const mapped = list.map((d, i) => ({
      d: String(d.d || (t[5] || '')).slice(0, 10),
      course: d.course != null ? +d.course : +t[3],
      holeIds: d.holeIds.map(Number).filter(n => n >= 1),
      label: d.label || ('روز ' + fa(i + 1)),
      kind: d.kind || dayKindOf(d.label),
      idx: i,
    }));
    /* DAY_NO_V2 — برچسبِ روزِ مسابقه بر اساس «شمارهٔ روزهای مسابقه» است، نه شمارهٔ روز در بازه.
       مثال: بازهٔ ۶ روزه با روز۱=ورود و روز۲=تمرین ⇒ روز سومِ تقویم می‌شود «روز ۱ مسابقه».
       این کار در زمان خواندن انجام می‌شود، پس مسابقات قدیمی هم خودبه‌خود درست نمایش داده می‌شوند. */
    const anyPlay = mapped.some(x => x.kind === 'play');
    let pk = 0;
    mapped.forEach(x => {
      const isPlay = anyPlay ? x.kind === 'play' : true;   /* بی هیچ روز play: همه مسابقه حساب می‌شوند */
      if (isPlay){ pk++; x.playNo = pk; x.label = 'روز ' + fa(pk) + ' مسابقه'; }
    });
    return mapped;
  }
  /* روزهایی که واقعاً «بازی» می‌شوند — تنها منبع موتور رتبه‌بندی و پار.
     DAY_KIND_V1: روزهای «ورود/تمرین/…» از days حذف می‌شوند تا میدان و امتیاز نگیرند.
     محافظ: اگر هیچ روزِ play نماند (دادهٔ ناقص/قدیمی)، همهٔ روزهای دارای میدان play حساب می‌شوند. */
  function tourDaysOf(t){
    const all = tourAllDays(t);
    const play = all.filter(d => d.kind === 'play');
    return play.length ? play : all;
  }
  function tourPlayDays(t){ return tourDaysOf(t); }
  function tourPlayCount(t){ return tourDaysOf(t).length; }
  function dayIdxOf(t, dayIdx){ return tourDaysOf(t)[dayIdx] || null; }
  /* چندروزه؟ بر اساس تعداد «روزهای مسابقه» است، نه کل بازه.
     مسابقه‌ای که ۶ روز طول می‌کشد ولی فقط ۴ روز آن مسابقه است، «۴ روزه» است. */
  function isMultiDay(t){ return tourPlayDays(t).length > 1; }
  /* میدان‌های کل مسابقه (همهٔ روزها با هم، بدون تکرار) */
  function tourAllHoleIds(t){
    const all = tourDaysOf(t);
    if (all.length <= 1) return tourHoleIds(t);
    const days = tourPlayDays(t);   /* فقط روزهای مسابقه */
    const seen = new Set(), out = [];
    days.forEach(d => d.holeIds.forEach(h => { if (!seen.has(h)){ seen.add(h); out.push(h); } }));
    return out;
  }
  /* پارِ هر (روز، میدان) — از زمینِ همان روز. برای همهٔ بازیکنان یکسان است. */
  function dayPars(t, dayIdx){
    const day = tourPlayDays(t)[dayIdx];
    if (!day) return [];
    const pars = parsOf(day.course) || [];
    return day.holeIds.map(h => +pars[h - 1] || 4);
  }
  /* جمع پارِ یک روز و جمع پارِ کل مسابقه (کل = مجموع روزها) */
  function dayParTotal(t, dayIdx){
    const pars = parsOf((tourPlayDays(t)[dayIdx] || {}).course) || [];
    return (tourDaysOf(t)[dayIdx] ? tourDaysOf(t)[dayIdx].holeIds : []).reduce((a, h) => a + (+pars[h - 1] || 4), 0);
  }
  function tourParTotal(t){
    const days = tourDaysOf(t);
    if (!isMultiDay(t)){
      const pars = parsOf(t[3]) || [];
      return tourHoleIds(t).reduce((a, h) => a + (+pars[h - 1] || 4), 0);
    }
    return days.reduce((a, _d, i) => a + dayParTotal(t, i), 0);
  }
  /* هندسهٔ میدان‌ها برای اسکورکارت: [{h, day, par, course}] — روزِ هر میدان */
  function tourHoleLayout(t){
    const days = tourDaysOf(t);
    if (!isMultiDay(t)){
      const pars = parsOf(t[3]) || [];
      return tourHoleIds(t).map(h => ({ h, day: -1, par: +pars[h - 1] || 4, course: +t[3] }));
    }
    const out = [];
    days.forEach((d, i) => {
      const pars = parsOf(d.course) || [];
      d.holeIds.forEach(h => out.push({ h, day: i, par: +pars[h - 1] || 4, course: d.course }));
    });
    return out;
  }
  /* ── انصراف (WITHDRAW_V1) ─────────────────────────────────────────────────
     انصراف در «نتایج» مسابقه ذخیره می‌شود: results[tid].withdrawn = { "<pid>": {at, note} }
     آزادها (free:) نیز با همان کلید رشته‌ای پذیرفته می‌شوند. کارت‌های ثبت‌شدهٔ قبل از
     انصراف حذف نمی‌شوند (تاریخچه) ولی در رتبه‌بندی/امتیاز فصل حساب نمی‌شوند. */
  function tourWithdrawn(tid){
    try {
      const r = loadResults()[tid];
      const w = r && r.withdrawn;
      return (w && typeof w === 'object' && !Array.isArray(w)) ? w : {};
    } catch(e){ return {}; }
  }
  function isWithdrawn(tid, pid){
    const w = tourWithdrawn(tid);
    return !!(w[String(pid)] || w[pid]);
  }
  function withdrawInfo(tid, pid){ const w = tourWithdrawn(tid); return w[String(pid)] || w[pid] || null; }
  function setWithdrawn(tid, pid, info){
    const all = loadResults();
    if (!all[tid]) all[tid] = { participants: [], top: {} };
    const w = Object.assign({}, (all[tid].withdrawn && typeof all[tid].withdrawn === 'object') ? all[tid].withdrawn : {});
    if (info) w[String(pid)] = info; else delete w[String(pid)];
    all[tid].withdrawn = w;
    saveResults(all);
  }

  /* ── رتبه‌بندی یک مسابقه (تک‌روزه یا چندروزه) ──────────────────────────────
     ورودی: مسابقه + کارت‌ها (آرایهٔ {tour,pid,strokes,day}) + لیست آزادها.
     خروجی: {days:[{idx,label,date,par,rows:[]}], total:[rows], withdrawn:[...]}
     • معیار برنده: کمترین مجموع ضربه (خواستهٔ کاربر)
     • مساوی: ۱) کمتر بودن «در برابر پار» ۲) روزهای بازی‌شدهٔ بیشتر ۳) نتیجهٔ روز آخر
     • انصرافی‌ها در جدول جدا می‌آیند و رتبه نمی‌گیرند. */
  function rankTournament(t, cards, opts){
    opts = opts || {};
    const days = tourDaysOf(t);
    const multi = days.length > 0;
    const nameOf = opts.nameOf || (pid => {
      const s = String(pid);
      if (s.startsWith('free:')) return s.slice(5);
      return '';
    });
    const wd = opts.withdrawn || {};
    const freeList = (opts.free || []).slice();
    const list = Array.isArray(cards) ? cards.filter(c => c && +c.tour === +t[0]) : [];

    /* گروه‌بندی کارت‌ها: (pid, day). هر کارت = یک روز. */
    const byPid = new Map();
    const put = (pid, day, strokes, parOfHole) => {
      const key = String(pid);
      if (!byPid.has(key)) byPid.set(key, { pid, days: new Map() });
      const slot = byPid.get(key);
      const cur = slot.days.get(day) || { strokes: {} };
      Object.assign(cur.strokes, strokes || {});
      slot.days.set(day, cur);
    };
    list.forEach(c => {
      /* کارت‌های قدیمیِ بدون day در مسابقهٔ چندروزه «روز اول» حساب می‌شوند (سازگاری با دادهٔ قبل) */
      const raw = (c.day == null || !Number.isFinite(+c.day)) ? 0 : +c.day;
      const day = multi ? Math.max(0, Math.min(days.length - 1, raw)) : 0;
      put(c.pid, day, c.strokes || {});
    });

    const holePar = {};   /* h → par  (برای همه یکسان) */
    const holeDay = {};   /* h → day */
    if (multi){
      days.forEach((d, i) => {
        const pars = parsOf(d.course) || [];
        d.holeIds.forEach(h => {
          /* اگر همان میدان در چند روز تکرار شود، پارِ روز اول مرجع است */
          if (holePar[h] === undefined) holePar[h] = +pars[h - 1] || 4;
          if (holeDay[h] === undefined) holeDay[h] = i;
        });
      });
    } else {
      const pars = parsOf(t[3]) || [];
      tourHoleIds(t).forEach(h => { holePar[h] = +pars[h - 1] || 4; holeDay[h] = 0; });
    }
    const dayHoles = days.length ? days.map(d => d.holeIds) : [tourHoleIds(t)];

    /* BUGFIX_MULTIDAY_STROKES: قبلاً کلید strokes با «شمارهٔ میدان» بود، پس اگر همان میدان
       (مثلاً میدان‌های ۱ تا ۳) در چند روز بازی می‌شد، ضربه‌های روزهای بعد نادیده گرفته می‌شدند.
       حالا کلید ترکیبیِ «روز:میدان» است تا هر روز جدا جمع شود. */
    const rowsOf = (pid, slot, dayFilter) => {
      const strokes = {};
      let played = 0, total = 0, par = 0;
      const src = slot ? slot.days : new Map();
      src.forEach((v, day) => {
        if (dayFilter != null && day !== dayFilter) return;
        Object.keys(v.strokes || {}).forEach(h => {
          const hv = +v.strokes[h];
          if (!Number.isFinite(hv) || hv <= 0) return;
          const ph = holePar[h];
          if (ph === undefined) return;             /* میدانِ این مسابقه نیست */
          const key = multi ? (day + ':' + h) : String(h);
          if (strokes[key] !== undefined) return;   /* تکرار همان روز/میدان */
          strokes[key] = hv; played++; total += hv; par += ph;
        });
      });
      /* holesByH: نگاشت «شمارهٔ میدان → ضربه» برای نمایش (جدول میدان‌به‌میدان).
         در چندروزه اگر میدانی تکرار شده باشد، ضربهٔ همان روز آخر می‌ماند — نمایش فقط. */
      const holesByH = {};
      Object.keys(strokes).forEach(k => { const h = multi ? k.split(':')[1] : k; holesByH[h] = strokes[k]; });
      return { strokes, holesByH, played, total, par, diff: total - par };
    };

    /* BUGFIX_MULTIDAY_BIRDIES: پیش از این پنل عضو «پرنده‌ها» را برای مسابقهٔ چندروزه صفر
       نشان می‌داد. حالا از همان کارت‌ها و پارِ همان روز شمرده می‌شود. */
    const birdiesOf = (pid) => {
      const slot = byPid.get(String(pid)); if (!slot) return 0;
      let n = 0;
      slot.days.forEach((v, day) => {
        const d = multi ? days[day] : null;
        const pars = d ? (parsOf(d.course) || []) : (parsOf(t[3]) || []);
        Object.keys(v.strokes || {}).forEach(h => {
          const hv = +v.strokes[h];
          if (!Number.isFinite(hv) || hv <= 0) return;
          if (holePar[h] === undefined) return;
          const p = pars[+h - 1];
          if (p && hv === +p - 1) n++;
        });
      });
      return n;
    };
    const mkRow = (pid, name) => {
      const slot = byPid.get(String(pid)) || null;
      const all = rowsOf(pid, slot, null);
      const perDay = dayHoles.map((_hs, i) => rowsOf(pid, slot, i));
      const daysPlayed = perDay.filter(d => d.played > 0).length;
      const lastDayIdx = (() => { for (let i = perDay.length - 1; i >= 0; i--) if (perDay[i].played) return i; return -1; })();
      return {
        pid, name, free: String(pid).startsWith('free:'),
        total: all.total, par: all.par, diff: all.diff, nH: all.played,
        daysPlayed, perDay, lastDay: lastDayIdx >= 0 ? perDay[lastDayIdx] : null,
        strokes: all.strokes, bird: birdiesOf(pid),
      };
    };

    const cmp = (a, b) => {
      if (a.nH === 0 && b.nH > 0) return 1;
      if (b.nH === 0 && a.nH > 0) return -1;
      if (a.total !== b.total) return a.total - b.total;              /* ۱) کمترین مجموع ضربه */
      if (a.diff !== b.diff) return a.diff - b.diff;                  /* ۲) در برابر پار */
      if (b.daysPlayed !== a.daysPlayed) return b.daysPlayed - a.daysPlayed; /* ۳) کامل‌تر */
      const la = a.lastDay ? a.lastDay.total : Infinity, lb = b.lastDay ? b.lastDay.total : Infinity;
      if (la !== lb) return la - lb;                                   /* ۴) روز آخر */
      return 0;
    };
    const assignRanks = arr => {
      arr.forEach((r, i) => {
        if (i > 0 && cmp(arr[i - 1], r) === 0) r.rank = arr[i - 1].rank;
        else r.rank = i + 1;
      });
      /* ═══ RANK_NO_DATA_V1 — رتبه برای کسی که هیچ میدانی بازی نکرده معنا ندارد ═══
         باگ ۱۲ آذر: در مسابقهٔ ۲۰ نفره که هنوز هیچ کارتی ثبت نشده بود، همه nH=0
         و total=0 داشتند؛ cmp همه را «مساوی» می‌دید ⇒ همه rank=1 ⇒ همه 🥇 و
         همه امتیاز نفر اول (۳۰). حالا هر کس nH=0 باشد rank=null می‌گیرد
         (بی‌مدال، بی‌امتیاز) و در جدول با «—» نشان داده می‌شود. */
      arr.forEach(r => { if (!r.nH) r.rank = null; });
      return arr;
    };

    /* بازیکنان: هر کسی که کارت دارد + آزادهای ثبت‌شده + انصرافی‌ها */
    const pids = [];
    const seen = new Set();
    const addPid = pid => { const k = String(pid); if (seen.has(k)) return; seen.add(k); pids.push(pid); };
    byPid.forEach(v => addPid(v.pid));
    freeList.forEach(n => addPid('free:' + n));
    Object.keys(wd || {}).forEach(k => {
      if (k.startsWith('free:')) addPid(k);
      else if (Number.isFinite(+k)) addPid(+k);
    });

    const totalRows = [];
    const withdrawnRows = [];
    pids.forEach(pid => {
      const name = nameOf(pid) || String(pid);
      const row = mkRow(pid, name);
      const w = wd[String(pid)];
      if (w){ row.withdrawn = true; row.withdrawAt = w.at || ''; row.withdrawNote = w.note || ''; withdrawnRows.push(row); }
      else totalRows.push(row);
    });
    totalRows.sort(cmp);
    assignRanks(totalRows);

    /* جدول هر روز: فقط کسانی که آن روز کارت دارند (انصرافی‌ها علامت می‌خورند) */
    const dayTables = dayHoles.map((hs, i) => {
      const rows = [];
      pids.forEach(pid => {
        const row = mkRow(pid, nameOf(pid) || String(pid));
        const d = row.perDay[i];
        if (!d || !d.played) return;
        const w = wd[String(pid)];
        rows.push({ pid, name: row.name, free: row.free, total: d.total, par: d.par, diff: d.diff, nH: d.played,
                    strokes: d.strokes, holesByH: d.holesByH, withdrawn: !!w });
      });
      const live = rows.filter(r => !r.withdrawn).sort(cmp);
      assignRanks(live);
      return {
        idx: i,
        label: days.length ? days[i].label : 'تنها روز',
        date: days.length ? days[i].d : (t[5] || ''),
        course: days.length ? days[i].course : +t[3],
        holeIds: hs,
        par: dayHoles[i].reduce((a, h) => a + (holePar[h] || 0), 0),
        rows: live.concat(rows.filter(r => r.withdrawn)),
        complete: rows.filter(r => !r.withdrawn).length > 0 && hs.every(h => rows.some(r => r.strokes[h] != null || r.strokes[i + ':' + h] != null)),
      };
    });

    return {
      multi, days, layout: tourHoleLayout(t), dayTables, total: totalRows, withdrawn: withdrawnRows,
      holePar, holeDay, parTotal: Object.keys(holePar).reduce((a, h) => a + holePar[h], 0),
    };
  }

  /* مسابقات ماهانه: جمعهٔ آخر هر ماه، ۱۸ حفره، زمین مسجدسلیمان */
  const TOURNAMENTS = [
    [1,'جام فروردین',1,1,18,'2026-04-17'],[2,'جام اردیبهشت',1,1,18,'2026-05-15'],
    [3,'جام خرداد',1,1,18,'2026-06-19'],[4,'جام تیر',1,1,18,'2026-07-17'],
    [5,'جام مرداد',1,1,18,'2026-08-21'],[6,'جام شهریور',1,1,18,'2026-09-18'],
    [7,'جام مهر',1,1,18,'2026-10-16'],[8,'جام آبان',1,1,18,'2026-11-20'],
    [9,'جام آذر',1,1,18,'2026-12-18'],[10,'جام دی',1,1,18,'2027-01-15'],
    [11,'جام بهمن',1,1,18,'2027-02-19'],[12,'جام اسفند',1,1,18,'2027-03-19'],
  ];
  /* سطح ۴ = مینی گلف — پیش‌فرض هم‌سطح با سطح ۳؛ از «قوانین امتیازدهی فصل» قابل ویرایش است */
  const PTS_RULE = {1:[20,15,10,5], 2:[15,10,7,3], 3:[10,7,5,2], 4:[10,7,5,2]};
    const RESULT_LABEL = ['اول','دوم','سوم','شرکت‌کننده'];

  /* ── پنهان‌سازی (حذف نرم) مسابقات پایهٔ فصل — از پنل مدیریت؛ بازیابی‌پذیر ── */
  function loadHiddenTours(){ try { return JSON.parse(localStorage.getItem('ga_tour_hidden') || '[]').map(x => +x).filter(x => !isNaN(x)); } catch(e){ return []; } }
  function saveHiddenTours(a){ try { localStorage.setItem('ga_tour_hidden', JSON.stringify(a)); } catch(e){} }
  function isTourHidden(id){ return loadHiddenTours().indexOf(+id) >= 0; }
  function visibleTours(){ return TOURNAMENTS.filter(t => !isTourHidden(t[0])); }

  /* ── قانون مسابقه: «عادی» = همهٔ ضربه‌ها • «فول» = سقف ضربهٔ هر حفره (پار۳≤۷، پار۴≤۹، پار۵≤۱۱) ── */
  function holeCap(par){ return par === 3 ? 7 : par === 4 ? 9 : par === 5 ? 11 : 0; }
  function tourRuleOf(id){
    id = +id;
    if (id >= 1000){
      try { const ex = tourByTid(id); return (ex && ex.rule === 'full') ? 'full' : 'normal'; } catch(e){}
    }
    return 'normal';
  }

  /* ── قوانین امتیازدهی قابل ویرایش + نتایج ثبت‌شده + دوره‌ها ── */
  function loadTourRules(){
    try {
      const r = JSON.parse(localStorage.getItem('ga_tour_rules') || 'null');
      if (r && r[1] && r[2] && r[3]){
        /* قوانین ذخیره‌شدهٔ قدیمی ردیف سطح ۴ (مینی گلف) ندارند — از سطح ۳ پر می‌شود */
        if (!Array.isArray(r[4])) r[4] = (r[3] || [10,7,5,2]).slice();
        return r;
      }
    } catch(e){}
    return JSON.parse(JSON.stringify(PTS_RULE));
  }
  function saveTourRules(r){ try { localStorage.setItem('ga_tour_rules', JSON.stringify(r)); } catch(e){} }
  /* سیاههٔ حذفِ نتیجه‌ها: حذف باید «صریح» باشد تا ادغام ابری آن را زنده نکند. */
  function loadResultsDel(){
    try { return JSON.parse(localStorage.getItem('ga_results_del') || '[]'); } catch(e){ return []; }
  }
  function addResultsTomb(tid){
    try {
      const k = String(tid);
      const a = loadResultsDel().filter(x => x && String(x.k) !== k);
      a.push({ k: k, at: new Date().toISOString() });
      localStorage.setItem('ga_results_del', JSON.stringify(a.slice(-600)));
    } catch(e){}
  }
  function loadResults(){
    let r = {};
    try { r = JSON.parse(localStorage.getItem('ga_results') || '{}'); } catch(e){ return {}; }
    if (!r || typeof r !== 'object') return {};
    const dead = {};
    loadResultsDel().forEach(x => { if (x && x.k != null) dead[String(x.k)] = 1; });
    Object.keys(r).forEach(k => { if (dead[k]) delete r[k]; });
    return r;
  }
  function saveResults(r){
    let changed=false;
    try {
      const next=JSON.stringify(r), previous=localStorage.getItem('ga_results') || '{}';
      localStorage.setItem('ga_results', next);
      changed=previous!==next;
    } catch(e){}
    /* The academy app publishes the public podium after a real, saved results change. */
    if(changed && typeof window!=='undefined'){
      try { window.dispatchEvent(new Event('ga-results-changed')); } catch(e){}
    }
  }
  function loadPrograms(){ try { return JSON.parse(localStorage.getItem('ga_programs') || '[]'); } catch(e){ return []; } }
  function savePrograms(a){ try { localStorage.setItem('ga_programs', JSON.stringify(a)); } catch(e){} }
  function loadDelActs(){ try { return JSON.parse(localStorage.getItem('ga_del_acts') || '[]'); } catch(e){ return []; } }
  function saveDelActs(a){ try { localStorage.setItem('ga_del_acts', JSON.stringify(a)); } catch(e){} }
  /* ═══ TOUR_ID_V1 — شناسهٔ پایدار مسابقه ═════════════════════════════════════
     پیش از این شناسهٔ مسابقهٔ سفارشی = ۱۰۰۰ + جایگاه آرایه بود. هر رکورد اضافه
     (ادغام ابری/حذف/بازآرایی) شناسهٔ همهٔ مسابقات بعدی را جابه‌جا می‌کرد و نتایج،
     پیش‌نویس و کارت‌ها یتیم می‌ماندند (باگ ۱۲ آذر: «روز دوم وارد نمی‌شود»).
     حالا هر رکورد یک tid ثابت دارد؛ اگر نداشت، همان جایگاه یک‌بار به‌عنوان tid
     مهر می‌شود (سازگار با دادهٔ قدیمی). جست‌وجو اول با tid و بعد با جایگاه. */
  function tourIdOf(t, i){
    const tid = t && typeof t === 'object' ? +t.tid : NaN;
    return (Number.isFinite(tid) && tid >= 1000) ? tid : (1000 + i);
  }
  function tourByTid(tid){
    tid = +tid;
    const list = loadExtraTours();
    let found = null;
    list.forEach((t, i) => {
      if (!found && t && typeof t === 'object' && tourIdOf(t, i) === tid) found = t;
    });
    return found;
  }

  function loadExtraTours(){ try { const a = JSON.parse(localStorage.getItem('ga_tournaments') || '[]'); return Array.isArray(a) ? a.map(x => (x && typeof x === 'object' && Array.isArray(x.t)) ? Object.assign({}, x, { name: x.name !== undefined ? x.name : x.t[1], lvl: x.lvl !== undefined ? x.lvl : x.t[2], course: x.course !== undefined ? x.course : x.t[3], holes: x.holes !== undefined ? x.holes : x.t[4], date: x.date !== undefined ? x.date : x.t[5] }) : x) : []; } catch(e){ return []; } }
  /* امتیازهای ۴گانهٔ یک تورنمنت: [اول، دوم، سوم، شرکت] — از override/extra، وگرنه قوانین سطح */
  function prizesOf(t, rules){
    rules = rules || loadTourRules();
    const id = t[0], lvl = t[2] || 2;
    const def = rules[lvl] || rules[2] || [15,10,7,3];
    let p = null;
    if (id >= 1000){
      const ex = tourByTid(id);
      if (ex) p = [ex.p1, ex.p2, ex.p3, ex.entry];
    } else {
      try {
        const ov = JSON.parse(localStorage.getItem('ga_tour_override') || '{}')[id];
        if (ov && (ov.p1 !== undefined || ov.entry !== undefined)) p = [ov.p1, ov.p2, ov.p3, ov.entry];
      } catch(e){}
    }
    if (p && p.every(x => x !== undefined && x !== null && x !== '')) return p.map(x => +x);
    return def.map(x => +x);
  }

  /* ── تولید کارت امتیاز (قطعی — منطبق با نتایج فصل) ──
     قانون گلف: برنده کمترین ضربه را در ۱۸ حفره (پار ۷۲) می‌زند.
     اول: بابک • دوم: مهشید • سوم: متناوب ستایش/روشا — بقیه بر اساس مهارت (هندیکپ) */
  function genScorecards(players){
    const cards = [];
    const ACT = players ? players.filter(p => p[5]) : ACTIVE;
    TOURNAMENTS.forEach((t, ti) => {
      if (isTourHidden(t[0])) return;  /* مسابقهٔ حذف‌شده (پنهان) — امتیاز/کارت تولید نمی‌کند */
      const [code, name, lvl, cid, holes, dstr] = t;
      const d = dateFrom(dstr);
      if (d >= TODAY) return;
      const hs = tourHoleIds(t);
      const parsAll = parsOf(cid);
      const pars = hs.map(h => parsAll[h-1] || 4);
      const parTotal = pars.reduce((a,b)=>a+b,0);
      const field = ACT.filter(p => dateFrom(p[4]) <= d);
      field.forEach(p => {
        const target = targetTotal(p[0], ti, p[3]);
        const st = buildStrokes(pars, target, makeRNG(10000 + ti * 100 + p[0]));
        const strokes = {};
        st.forEach((v, i) => strokes[hs[i]] = v);
        cards.push({ tour: code, pid: p[0], strokes, total: st.reduce((a,b)=>a+b,0) });
      });
    });
    return cards;
    function targetTotal(pid, ti, hcp){
      if (pid === 1) return 68 + (ti % 3);                    // بابک — نفر اول
      if (pid === 2) return 71 + ((ti + 1) % 3);              // مهشید — نفر دوم
      if (pid === (ti % 2 === 0 ? 6 : 7)) return 74 + ((ti * 2 + 1) % 3); // سوم: ستایش، روشا، متناوب
      return 77 + Math.round(hcp * 0.7) + (ti % 2);           // بقیه بر اساس هندیکپ
    }
  }
  function buildStrokes(pars, target, rng){
    const st = pars.slice();
    let diff = target - pars.reduce((a,b)=>a+b,0);
    const n = st.length;
    let guard = 0;
    while (diff !== 0 && guard++ < 3000){
      const i = Math.floor(rng.rnd() * n);
      if (diff > 0 && st[i] < 8){ st[i]++; diff--; }
      else if (diff < 0 && st[i] > 2){ st[i]--; diff++; }
    }
    return st;
  }

  /* ── فعالیت‌ها: تمرین‌های خودکار پنجشنبه حذف شدند — مدیر دوره‌ها/تمرین‌ها را دستی (پنل مدیریت → دوره‌ها) وارد می‌کند ── */
  function genActivities(players){
    return [];
  }

  /* پنجشنبه‌های کل فصل ۱۴۰۵ (برای تقویم — از ابتدای امسال تا پایان سال) */
  function thursdaysSeason(){
    const out = [];
    const first = new Date(SEASON_START.getTime());
    while (first.getUTCDay() !== 4) first.setUTCDate(first.getUTCDate() + 1);
    const end = dateFrom('2027-03-20');
    const d = new Date(first.getTime());
    while (d <= end){
      out.push(dayFmt(d));
      d.setUTCDate(d.getUTCDate() + 7);
    }
    return out;
  }

  /* ── تقویم: شبکهٔ ماه شمسی — منبعِ واحد برای پنل و استوری ──────────────────
     ستون‌ها همیشه «منطقی» هستند: شنبه = ۰ … جمعه = ۶.
       • در پنل، شبکه با CSS `direction: rtl` چیده می‌شود، پس ستون ۰ خودش
         سمت راست می‌افتد — درست است.
       • در استوری (canvas) محور x از چپ به راست است؛ اگر ستون ۰ همان‌جا
         سمت چپ کشیده شود، تصویر «برعکس» می‌شود (شنبه چپ، جمعه راست).
         برای همین از calWeekX استفاده می‌کنیم که ستون را آینه می‌کند.
     این توابع هم‌زمان باعث می‌شوند پنل و استوری هرگز از هم جدا نیفتند. */
  const CAL_WD_SHORT = ['ش','ی','د','س','چ','پ','ج'];                       /* شنبه → جمعه */
  const CAL_WD_LONG  = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
  function jalaliDaysInMonth(jy, jm){
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    const g = jalaaliToDateObject(jy, 12, 30);
    const j = toJalaali(g.gy, g.gm, g.gd);
    return (j[0] === jy && j[1] === 12 && j[2] === 30) ? 30 : 29;
  }
  function calWeekdayIndex(date){               /* شنبه = ۰ … جمعه = ۶ */
    const d = (date instanceof Date) ? date : dateFrom(String(date || '') .slice(0, 10));
    const utc = (d && !isNaN(d)) ? d.getUTCDay() : new Date().getUTCDay();
    return (utc + 1) % 7;
  }
  function calMonthCells(jy, jm){               /* خانه‌های ماه، آماده برای چیدن */
    const first = dateFrom(shamsiToISO(jy, jm, 1));
    const firstCol = calWeekdayIndex(first);
    const days = jalaliDaysInMonth(jy, jm);
    const cells = [];
    for (let d = 1; d <= days; d++){
      const idx = firstCol + d - 1;
      cells.push({ d, col: idx % 7, row: Math.floor(idx / 7) });
    }
    return { jy, jm, firstCol, days, rows: Math.ceil((firstCol + days) / 7), cells };
  }
  /* x ستون روی بوم: آینهٔ RTL — ستون شنبه (۰) راست‌ترین خانه است */
  function calWeekX(col, cell, gx){ return gx + (6 - col) * cell; }

  /* ── تقویم فصل: «رویداد امروز یا بعد» ─────────────────────────────────────
     ورودی: رویدادهای مرتب‌شده ({d: شروع, end: پایان}).
     خروجی: اندیس نخستین رویدادی که هنوز تمام نشده (end >= امروز)، وگرنه −۱.
     • هیچ‌وقت «گذشته» برنمی‌گرداند؛ پایان فصل/وقفه ⇒ −۱ و پنل بالای صفحه چیزی نمی‌نویسد.
     • رویداد چندروزهٔ در جریان هم «امروز به بعد» حساب می‌شود.
     دلیل وجود: قبلاً app.js از Math.max(0, findIndex(...)) استفاده می‌کرد؛ −۱ به ۰ تبدیل
     می‌شد و صفحه به اولین رویداد فصل (فروردین) می‌پرید. */
  function calNextIdx(events, today){
    const list = Array.isArray(events) ? events : [];
    const t = (today instanceof Date) ? today : new Date(today == null ? nowMs() : today);
    for (let i = 0; i < list.length; i++){
      const e = list[i];
      if (!e) continue;
      const end = (e.end instanceof Date && !isNaN(e.end)) ? e.end : ((e.end && !isNaN(e.end)) ? e.end : e.d);
      if (end && end >= t) return i;
    }
    return -1;
  }

  /* ── ذخیره تنظیمات مدیر (بازیکن فعال/غیرفعال + نمایش نمودارها) ── */
  function loadPlayers(){
    // بازیکنان پایه + تغییرات مدیر (فعال/غیرفعال، ویرایش مشخصات)
    let edits = {};
    try { edits = JSON.parse(localStorage.getItem('ga_players') || '{}'); } catch(e){}
    return PLAYERS.map(p => {
      const e = edits[p[0]];
      if (!e) return p;
      const np = p.slice();
      if (e.active !== undefined) np[5] = e.active ? 1 : 0;
      if (e.name || e.family) np[1] = joinName(e.name || p[1], e.family);
      if (e.hcp !== undefined) np[3] = +e.hcp;
      if (e.gender) np[2] = e.gender;
      return np;
    });
  }
  function loadCustomPlayers(){
    try { const rows = JSON.parse(localStorage.getItem('ga_custom_players') || '[]'); return Array.isArray(rows) ? rows : []; } catch(e){ return []; }
  }
  /* IDهای بازیکن سفارشی باید پایدار بمانند؛ رکوردهای legacy بدون ID یا دارای ID خراب
     با یک offset آزاد resolve می‌شوند، بدون اینکه ترتیب/دادهٔ ذخیره‌شده خودکار بازنویسی شود. */
  function customPlayerOffsets(rows){
    rows = Array.isArray(rows) ? rows : [];
    const out = new Array(rows.length).fill(null), used = [];
    rows.forEach((p, i) => {
      const raw = p && p.id;
      const id = raw == null || String(raw).trim() === '' ? NaN : Number(raw);
      if (Number.isSafeInteger(id) && id >= 0 && !used.includes(id)) { out[i] = id; used.push(id); }
    });
    rows.forEach((p, i) => {
      if (out[i] !== null) return;
      let id = i;
      while (used.includes(id)) id++;
      out[i] = id; used.push(id);
    });
    return out;
  }
  function loadPlayerUsers(){
    try { return JSON.parse(localStorage.getItem('ga_player_users') || '{}'); } catch(e){ return {}; }
  }
  function savePlayerUsers(u){
    try { localStorage.setItem('ga_player_users', JSON.stringify(u)); } catch(e){}
  }

  /* ── رتبه و رنگ ── */
  const GOLD_ELITE = 120;
  const RANK_DEF = [
    ['White','سفید',0,'#8A93A6'], ['Green','سبز',50,'#1EBB8A'], ['Blue','آبی',75,'#2E86DE'],
    ['Red','قرمز',100,'#E74C3C'], ['Gold Elite','طلایی',GOLD_ELITE,'#D4AF37'],
  ];
  const RANK_TEXT = {}; RANK_DEF.forEach(r => RANK_TEXT[r[0]] = r[1]);
  function rankOf(pts){
    let r = RANK_DEF[0];
    RANK_DEF.forEach(rk => { if (pts >= rk[2]) r = rk; });
    return r;
  }
  const FORM_META = { 'اول': {c:'w', t:'ق'}, 'دوم': {c:'p2', t:'۲'}, 'سوم': {c:'p3', t:'۳'}, 'شرکت‌کننده': {c:'p4', t:'ش'}, 'انصراف': {c:'p4', t:'✕'} };

  /* مقام‌های رسمی کشوری؛ چهارم/پنجمِ قدیمی فقط از کارت‌های واقعاً ثبت‌شده و کامل
     بازسازی می‌شوند، نه کارت‌های تولیدی و نه ترتیب لیست شرکت‌کنندگان. مساوی/ابهام ← بدون حدس. */
  function nationalPlaces(t, res, recordedCards){
    const out = {}, assigned = new Set();
    if (!t || +t[2] !== 1 || !res || res.active === false) return out;
    const idOf = v => typeof v === 'string' && v.startsWith('free:') ? v :
      (typeof v === 'number' || typeof v === 'string') && Number.isSafeInteger(+v) && +v > 0 ? String(+v) : '';
    const allowed = new Set((res.participants || []).map(idOf).filter(Boolean));
    (res.free || []).forEach(n => allowed.add('free:'+n));
    const top = res.top || {};
    for (let place=1;place<=5;place++){
      const id = idOf(top[place]);
      if (id && allowed.has(id) && !assigned.has(id)){ out[id]=place; assigned.add(id); }
    }
    if (top[4] !== undefined && top[5] !== undefined) return out;
    if (!Array.isArray(recordedCards)){
      try { recordedCards = JSON.parse(localStorage.getItem('ga_scorecards') || '[]'); } catch(e){ recordedCards=[]; }
    }
    if (!Array.isArray(recordedCards) || allowed.size < 4) return out;
    const hs = tourHoleIds(t), cards = new Map();
    recordedCards.filter(c => c && +c.tour === +t[0]).forEach(c => {
      const id = idOf(c.pid);
      if (!allowed.has(id) || !hs.length || !hs.every(h => Number.isFinite(+(c.strokes || {})[h]) && +(c.strokes || {})[h] > 0)) return;
      cards.set(id,{ id,total:hs.reduce((n,h) => n + +c.strokes[h],0) });
    });
    if (cards.size !== allowed.size) return out;
    const order = Array.from(cards.values()).sort((a,b) => a.total-b.total);
    // نتیجهٔ رسمی اول تا سوم باید با اسکورکارت‌ها سازگار باشد؛ وگرنه نتیجهٔ دستی مرجع است.
    for (let p=1;p<=3;p++) if (!top[p] || !order[p-1] || idOf(top[p]) !== order[p-1].id) return out;
    for (const p of [4,5]) if (top[p] && (!order[p-1] || idOf(top[p]) !== order[p-1].id)) return out;
    for (const p of [4,5]){
      if (Object.prototype.hasOwnProperty.call(top,p)) continue;
      const c = order[p-1];
      if (!c || assigned.has(c.id)) continue;
      if ((order[p-2] && order[p-2].total === c.total) || (order[p] && order[p].total === c.total)) continue;
      out[c.id]=p; assigned.add(c.id);
    }
    return out;
  }

  /* ── سابقهٔ کل برای رنک آواتار (مستقل از جدول و بازهٔ فصل) ──
     کل امتیاز ثبت‌شده از اولین روز؛ بدون فیلتر سال/فصل یا فعال‌بودن فعلی بازیکن.
     قهرمانی سطح۲/۳ فقط نفر اول است؛ پنج مقام سطح۱ جداگانه ذخیره می‌شوند.
     تبدیل ارزش این افتخارات در موتور رنک است، نه تغییر تعداد واقعی مدال‌ها.
     هر بار از سوابق بازسازی می‌شود: نه شمارندهٔ انباشتی و نه امتیاز دوباره در reload. */
  function careerStats(state, sources){
    state = state || {}; sources = sources || {};
    const stats = {};
    const pidOf = v => (typeof v === 'number' || typeof v === 'string') && Number.isSafeInteger(+v) && +v > 0 ? +v : null;
    (state.players || []).forEach(p => {
      const pid = p && pidOf(p[0]);
      if (pid) stats[pid] = { pts:0, wins1:0, national2:0,national3:0,national4:0,national5:0, wins2:0, wins3:0 };
    });
    const results = sources.results || loadResults();
    const programs = sources.programs || loadPrograms();
    const rules = sources.rules || loadTourRules();
    let recordedCards = sources.recordedCards;
    if (!recordedCards){ try { recordedCards=JSON.parse(localStorage.getItem('ga_scorecards') || '[]'); } catch(e){ recordedCards=[]; } }
    const add = (pid, value) => {
      pid = pidOf(pid);
      if (pid && stats[pid] && Number.isFinite(+value)) stats[pid].pts += +value;
    };
    const tours = new Map();
    (state.tournaments || []).forEach(t => { if (t) tours.set(+t[0], t); });
    // یک کارت برای هر بازیکن/مسابقه؛ نتیجهٔ ثبت‌شده همیشه بر کارت اولویت دارد.
    const cards = new Map();
    (state.scorecards || []).forEach(c => {
      if (!c || !stats[pidOf(c.pid)] || !tours.has(+c.tour) || !Number.isFinite(+c.total)) return;
      const tid = +c.tour;
      if (!cards.has(tid)) cards.set(tid, new Map());
      cards.get(tid).set(pidOf(c.pid), { pid:pidOf(c.pid), total:+c.total });
    });
    tours.forEach((t, tid) => {
      const res = results[tid];
      const pr = prizesOf(t, rules);
      if (res && typeof res === 'object'){
        if (res.active === false) return;
        const top = res.top || {};
        const participants = new Set((Array.isArray(res.participants) ? res.participants : []).map(pidOf).filter(pid => pid && stats[pid]));
        participants.forEach(pid => {
          const place = pidOf(top[1]) === pid ? 0 : pidOf(top[2]) === pid ? 1 : pidOf(top[3]) === pid ? 2 : 3;
          add(pid, pr[place]);
        });
        const winner = pidOf(top[1]), tier = +t[2];
        if (tier === 1){
          const places = nationalPlaces(t,res,recordedCards);
          Object.keys(places).forEach(id => {
            const pid=pidOf(id), place=places[id];
            if (participants.has(pid)) stats[pid][place === 1 ? 'wins1' : 'national'+place]++;
          });
        } else if (participants.has(winner) && [2,3].includes(tier)) stats[winner]['wins' + tier]++;
      } else if (!Object.prototype.hasOwnProperty.call(results, tid)){
        // امتیاز کارت‌های ثبت‌شده طبق قواعد موجود؛ قهرمانی تا ثبت نتیجه اضافه نمی‌شود.
        const group = Array.from((cards.get(tid) || new Map()).values()).sort((a,b) => a.total - b.total);
        group.forEach((c, i) => add(c.pid, pr[Math.min(i, 3)]));
      }
    });
    (state.activities || []).forEach(a => { if (a && a.active !== false) add(a.pid, a.points); });
    (Array.isArray(programs) ? programs : []).forEach(pr => {
      if (!pr || pr.active === false) return;
      const top = pr.top || {};
      new Set((Array.isArray(pr.participants) ? pr.participants : []).map(pidOf)).forEach(pid => {
        const field = pidOf(top[1]) === pid ? 'p1' : pidOf(top[2]) === pid ? 'p2' : pidOf(top[3]) === pid ? 'p3' : 'entry';
        add(pid, pr[field]);
      });
    });
    let bonus = sources.battleBonus;
    if (!bonus){
      try { bonus = window.Battle && Battle.computeSeasonBonus ? Battle.computeSeasonBonus() : {}; }
      catch(e){ bonus = {}; }
    }
    Object.keys(bonus || {}).forEach(pid => add(pid, bonus[pid]));
    return stats;
  }

  /* ── محاسبه کامل ── */
  function compute(state){
    const { tournaments, players } = state;
    // بازیکن غیرفعال = انگار اصلاً وجود نداشته: کارتها و فعالیتهایش حذف میشوند
    const activeSet = new Set(players.filter(p => p[5]).map(p => p[0]));
    const scorecards = state.scorecards.filter(c => activeSet.has(c.pid));
    const activities = state.activities.filter(a => activeSet.has(a.pid));
    const rules = loadTourRules();
    const results = loadResults();
    const programs = loadPrograms();
    const PTS = {}; players.forEach(p => PTS[p[0]] = 0);
    const MONTH_PTS = {}; const CARDS = {};
    let TOTAL_BIRDIES = 0;
    const info = {};
    tournaments.forEach(t => info[t[0]] = t);
    const scoredTours = new Set(Object.keys(results).map(Number));

    // نتایج ثبتشدهٔ مسابقات: امتیاز از نفرات اول تا سوم + شرکتکنندگان
    Object.keys(results).forEach(tid => {
      const t = info[+tid];
      if (!t) return;
      const res = results[tid];
      const top = res.top || {};
      const pr = prizesOf(t, rules);
      const j = jalaliInfo(dateFrom(t[5]));
      (res.participants || []).forEach(pid => {
        if (!activeSet.has(pid)) return;
        let place = 4;
        if (top['1'] === pid) place = 1;
        else if (top['2'] === pid) place = 2;
        else if (top['3'] === pid) place = 3;
        const pts = pr[Math.min(place, 4) - 1] || 0;
        PTS[pid] += pts;
        MONTH_PTS[j.monthFa] = MONTH_PTS[j.monthFa] || {};
        MONTH_PTS[j.monthFa][pid] = (MONTH_PTS[j.monthFa][pid] || 0) + pts;
      });
    });

    /* MULTIDAY_V1 — کارت‌های یک بازیکن در یک مسابقهٔ چندروزه با هم جمع می‌شوند:
       یک ردیف در کارنامه با «مجموع همهٔ روزها» و تفکیک روزها در c.days.
       مسابقهٔ یک‌روزه دقیقاً مثل قبل (هر کارت = یک ردیف). */
    const mergedCards = (() => {
      if (!scorecards.some(c => c && c.day != null)) return null;   /* هیچ کارتِ روزانه‌ای نیست */
      const out = [], index = new Map();
      scorecards.forEach(c => {
        const t = info[c.tour];
        if (!t || !isMultiDay(t)){ out.push(c); return; }
        const key = String(c.tour) + '|' + String(c.pid);
        if (!index.has(key)){
          const item = { tour: c.tour, pid: c.pid, strokes: {}, _days: [] };
          index.set(key, item); out.push(item);
        }
        const item = index.get(key);
        Object.keys(c.strokes || {}).forEach(h => { if (item.strokes[h] === undefined) item.strokes[h] = c.strokes[h]; });
        item._days.push(c);
      });
      out.forEach(c => {
        if (!c._days) return;
        const t = info[c.tour], days = tourDaysOf(t);
        c.days = days.map((d, i) => {
          const cardsOfDay = c._days.filter(x => +x.day === i);
          const pars = parsOf(d.course) || [];
          let total = 0, par = 0, n = 0;
          cardsOfDay.forEach(x => Object.keys(x.strokes || {}).forEach(h => {
            if (d.holeIds.indexOf(+h) < 0) return;
            const v = +x.strokes[h]; if (!Number.isFinite(v) || v <= 0) return;
            total += v; par += (+pars[+h - 1] || 4); n++;
          }));
          return { idx: i, label: d.label, date: d.d, course: d.course, holeIds: d.holeIds,
                   total, par, n, diff: total - par, played: n > 0 };
        });
        c.total = Object.keys(c.strokes).reduce((a, h) => a + (+c.strokes[h] || 0), 0);
        delete c._days;
      });
      return out;
    })();
    const cardsForCompute = mergedCards || scorecards;

    cardsForCompute.forEach(c => {
      const t = info[c.tour];
      if (!t) return;
      const j = jalaliInfo(dateFrom(t[5]));
      const res = scoredTours.has(c.tour) ? results[c.tour] : null;
      const top = res ? (res.top || {}) : null;
      const wd = (res && res.withdrawn && typeof res.withdrawn === 'object') ? res.withdrawn : {};
      const out_ = !!wd[String(c.pid)];                    /* انصراف: در کارنامه هست، در امتیاز نه */
      let rank = null, place = null, pts = 0;
      if (res){
        // امتیاز قبلاً از نتیجه داده شد؛ اینجا فقط رتبهٔ نمایشی برای کارت
        rank = top && top['1'] === c.pid ? 1 : top && top['2'] === c.pid ? 2 : top && top['3'] === c.pid ? 3 : 4;
        place = rank;
      } else {
        const ptsRule = rules[t[2]];
        const group = cardsForCompute.filter(x => x.tour === c.tour && !wd[String(x.pid)]).sort((a,b) => a.total - b.total);
        rank = group.indexOf(c) + 1;
        place = Math.min(rank, 4);
        pts = out_ ? 0 : (ptsRule[place - 1] || 0);
        if (!out_){
          PTS[c.pid] += pts;
          MONTH_PTS[j.monthFa] = MONTH_PTS[j.monthFa] || {};
          MONTH_PTS[j.monthFa][c.pid] = (MONTH_PTS[j.monthFa][c.pid] || 0) + pts;
        }
      }
      const multi = isMultiDay(t);
      const pars = parsOf(t[3]);
      const layoutPar = {};
      tourHoleLayout(t).forEach(l => { layoutPar[l.h] = l.par; });
      const hs = multi ? Object.keys(c.strokes).map(Number).filter(h => layoutPar[h] !== undefined)
                       : tourHoleIds(t);
      let birdies = 0, parsN = 0, bogeys = 0, dbog = 0;
      hs.forEach(h => {
        const s = c.strokes[h], p = multi ? layoutPar[h] : pars[h-1];
        if (s === p - 1) birdies++;
        else if (s === p) parsN++;
        else if (s === p + 1) bogeys++;
        else if (s > p + 1) dbog++;
      });
      TOTAL_BIRDIES += birdies;
      const parTotal = multi ? hs.reduce((a,h)=>a+(layoutPar[h]||0),0)
                             : hs.reduce((a,h)=>a+(pars[h-1]||0),0);
      const vspar = c.total - parTotal;
      CARDS[c.pid] = CARDS[c.pid] || [];
      const cardRec = {
        tour: c.tour, name: t[1], date: t[5], lvl: t[2], course: t[3],
        total: c.total, par: parTotal, vspar, rank: out_ ? null : rank,
        result: out_ ? 'انصراف' : RESULT_LABEL[place-1],
        birdies, pars: parsN, bogeys, dbog, strokes: c.strokes,
      };
      /* فیلدهای تازه فقط وقتی لازم‌اند اضافه می‌شوند تا خروجی تک‌روزه دست‌نخورده بماند */
      if (multi){ cardRec.multi = true; cardRec.days = c.days || null; }
      if (out_) cardRec.withdrawn = true;
      CARDS[c.pid].push(cardRec);
    });
    /* WITHDRAW_V1 — فهرست انصراف‌ها برای پنل‌ها (نمایش «انصراف» به‌جای نتیجه) */
    const WITHDRAWN = {};
    Object.keys(results).forEach(tid => {
      const w = results[tid] && results[tid].withdrawn;
      if (w && typeof w === 'object') Object.keys(w).forEach(pid => {
        WITHDRAWN[tid] = WITHDRAWN[tid] || {};
        WITHDRAWN[tid][pid] = w[pid];
      });
    });
    const ST = {};
    players.forEach(p => ST[p[0]] = { win:0, second:0, third:0, matches:0, practices:0, courses:0, points:0, attend:0 });
    activities.forEach(a => {
      const s = ST[a.pid];
      if (!s) return;
      s.attend++;
      if (a.type === 'تمرین') s.practices++;
      else if (a.type === 'آموزش') s.courses++;
      const apts = +a.points || 0;
      if (apts){
        PTS[a.pid] += apts;
        const aj = a.date instanceof Date ? jalaliInfo(a.date) : jalaliInfo(dateFrom(a.date));
        MONTH_PTS[aj.monthFa] = MONTH_PTS[aj.monthFa] || {};
        MONTH_PTS[aj.monthFa][a.pid] = (MONTH_PTS[aj.monthFa][a.pid] || 0) + apts;
      }
    });
    // دوره‌های آموزشی / تمرین / اردو: امتیاز شرکت + نفرات برتر
    programs.forEach(pr => {
      const part = (pr.participants || []).filter(pid => activeSet.has(pid));
      if (!part.length) return;
      const j = jalaliInfo(dateFrom(pr.start || pr.date || ''));
      const top = pr.top || {};
      part.forEach(pid => {
        const s = ST[pid];
        if (!s) return;
        s.attend++;
        if (pr.type === 'تمرین') s.practices++;
        else if (pr.type === 'کلاس' || pr.type === 'آموزش') s.courses++;
        let place = 4;
        if (top['1'] === pid) place = 1;
        else if (top['2'] === pid) place = 2;
        else if (top['3'] === pid) place = 3;
        const pts = place === 1 ? (+pr.p1 || 0) : place === 2 ? (+pr.p2 || 0) : place === 3 ? (+pr.p3 || 0) : (+pr.entry || 0);
        PTS[pid] += pts;
        MONTH_PTS[j.monthFa] = MONTH_PTS[j.monthFa] || {};
        MONTH_PTS[j.monthFa][pid] = (MONTH_PTS[j.monthFa][pid] || 0) + pts;
      });
    });
    // نبرد میدانها — امتیاز فصلِ نتایج تیمی (روی رنک/امتیاز فصل اثر میگذارد)
    // اگر هیچ جدالی با نتیجه ثبت نشده باشد، bonus خالی است و چیزی تغییر نمیکند.
    let battleBonus = {};
    try {
      const bM = window.Battle;
      battleBonus = (bM && bM.computeSeasonBonus) ? bM.computeSeasonBonus() : {};
      Object.keys(battleBonus).forEach(pid => {
        if (PTS[pid] !== undefined) PTS[pid] += battleBonus[pid];
      });
    } catch(e){}

    Object.entries(CARDS).forEach(([pid, arr]) => {
      const s = ST[pid];
      if (!s) return;
      arr.forEach(c => {
        s.matches++;
        if (c.result === 'اول') s.win++;
        else if (c.result === 'دوم') s.second++;
        else if (c.result === 'سوم') s.third++;
        s.points += PTS[pid];
      });
    });
    const LB = Object.keys(PTS).filter(pid => activeSet.has(+pid)).map(pid => {
      const cards = CARDS[pid] || [];
      const total = cards.reduce((a,c)=>a+c.total,0);
      const avg = cards.length ? Math.round(total / cards.length * 10) / 10 : 0;
      const bird = cards.reduce((a,c)=>a+c.birdies,0);
      const best = cards.length ? cards.reduce((a,c)=>c.vspar < a.vspar ? c : a, cards[0]) : null;
      const form = cards.slice(-5).map(c => c.result);
      let streak = 0;
      for (let i = cards.length-1; i >= 0; i--){
        if (cards[i].rank <= 3) streak++; else break;
      }
      const holesPlayed = cards.reduce((a,c)=>a+Object.keys(c.strokes).length,0);
      const scoringAvg = cards.length ? Math.round(total / holesPlayed * 18 * 10) / 10 : 0;
      const p = players.find(x => x[0] === +pid) || players[0];
      return {
        pid: +pid, name: (p ? p[1] : (PLAYER_NAME[pid] || '—')), hcp: p ? p[3] : 0, gender: p ? p[2] : 'مرد',
        pts: PTS[pid], color: rankOf(PTS[pid])[0], colorHex: rankOf(PTS[pid])[3],
        rank: 0, change: 0, win: ST[pid].win, matches: ST[pid].matches,
        prac: ST[pid].practices, course: ST[pid].courses, attend: ST[pid].attend,
        avg, bird, form, streak, top3: ST[pid].win + ST[pid].second + ST[pid].third,
        rounds: cards.length, best_vspar: best ? best.vspar : null,
        best_tour: best ? best.name : null, best_total: best ? best.total : null,
        scoring_avg: scoringAvg,
      };
    });
    LB.sort((a,b) => b.pts - a.pts || a.hcp - b.hcp);
    LB.forEach((r,i) => {
      r.rank = i + 1;
      r.change = ((r.pid % 3) - 1) * ((r.pid * 7 + 3) % 5 > 1 ? 1 : 0);
    });
    const norm = (vals, rev) => {
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const span = (hi - lo) || 1;
      return vals.map(v => Math.round(rev ? (100 - (v - lo)/span*100) : (v - lo)/span*100));
    };
    const scA = LB.map(r => r.scoring_avg);
    const bdA = LB.map(r => r.bird / Math.max(1, r.rounds));
    const csA = LB.map(r => {
      const arr = (CARDS[r.pid]||[]).map(c => c.total);
      if (!arr.length) return 0;
      const m = arr.reduce((a,b)=>a+b,0)/arr.length;
      return Math.sqrt(arr.reduce((a,b)=>a+(b-m)*(b-m),0)/arr.length);
    });
    const prA = LB.map(r => r.prac);
    const exA = LB.map(r => r.rounds + r.course);
    const SKILLS = {};
    LB.forEach((r, i) => {
      SKILLS[r.pid] = {
        scoring: norm(scA, true)[i],
        birdie: norm(bdA, false)[i],
        consistency: norm(csA, true)[i],
        practice: norm(prA, false)[i],
        experience: norm(exA, false)[i],
      };
    });
    /* CMD_MONTH_PHASE_V1 — چهار فاز فصل (قبلاً فقط بهار و تابستان بود و پاییز/زمستان نمایش داده نمی‌شد) */
    const PHASES = { 'بهار': ['فروردین','اردیبهشت','خرداد'],
                     'تابستان': ['تیر','مرداد','شهریور'],
                     'پاییز': ['مهر','آبان','آذر'],
                     'زمستان': ['دی','بهمن','اسفند'] };
    const PHASE_PTS = {}; const PHASE_CHAMP = {}; const PHASE_TOT = {};
    Object.keys(PHASES).forEach(ph => {
      const acc = {};
      PHASES[ph].forEach(m => {
        Object.entries(MONTH_PTS[m] || {}).forEach(([pid, v]) => acc[pid] = (acc[pid]||0) + v);
      });
      PHASE_PTS[ph] = acc;
      /* مجموع امتیاز کل بازیکنان در این فاز — همان عددی که کارت «قهرمانان فازها» نشان می‌دهد */
      PHASE_TOT[ph] = Object.values(acc).reduce((a,b) => a + b, 0);
      const best = Object.entries(acc).sort((a,b) => b[1] - a[1])[0];
      PHASE_CHAMP[ph] = best ? { pid: +best[0], name: (players.find(x => x[0] === +best[0]) || [0,'—'])[1], pts: best[1] } : { pid: null, name: '—', pts: 0 };
    });
    const PHASE_ORDER = Object.keys(PHASES);
    const MONTHS_SEASON = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور'];
    const MONTHLY_TOT = MONTHS_SEASON.map(m => Object.values(MONTH_PTS[m]||{}).reduce((a,b)=>a+b,0));
    let champM = null, champMpts = -1, champName = '—';
    MONTHS_SEASON.forEach(m => {
      const ent = Object.entries(MONTH_PTS[m]||{});
      if (ent.length){
        ent.sort((a,b)=>b[1]-a[1]);
        if (ent[0][1] > champMpts){ champMpts = ent[0][1]; champM = m; champName = (players.find(x => x[0] === +ent[0][0]) || [0,'—'])[1]; }
      }
    });
    const BEST_ROUNDS = [];
    LB.forEach(r => (CARDS[r.pid]||[]).forEach(c => BEST_ROUNDS.push({ name: r.name, tour: c.name, total: c.total, vspar: c.vspar, bird: c.birdies, hcp: r.hcp })));
    BEST_ROUNDS.sort((a,b) => a.vspar - b.vspar);
    const HOLE_DIFF = {};
    scorecards.forEach(c => {
      const t = info[c.tour];
      if (!t) return;
      HOLE_DIFF[c.tour] = HOLE_DIFF[c.tour] || {};
      const pars = parsOf(t[3]);
      tourHoleIds(t).forEach(h => {
        HOLE_DIFF[c.tour][h] = HOLE_DIFF[c.tour][h] || [];
        HOLE_DIFF[c.tour][h].push((c.strokes[h]||0) - (pars[h-1]||0));
      });
    });
    Object.keys(HOLE_DIFF).forEach(t => {
      Object.keys(HOLE_DIFF[t]).forEach(h => {
        const arr = HOLE_DIFF[t][h];
        HOLE_DIFF[t][h] = Math.round(arr.reduce((a,b)=>a+b,0)/arr.length * 100) / 100;
      });
    });
    const COURSE_STATS = {};
    COURSES.forEach(c => {
      const acc = {};
      scorecards.forEach(sc => {
        const t = info[sc.tour];
        if (!t || t[3] !== c[0]) return;
        const pars = parsOf(c[0]);
        tourHoleIds(t).forEach(h => {
          acc[h] = acc[h] || [];
          acc[h].push((sc.strokes[h]||0) - (pars[h-1]||0));
        });
      });
      COURSE_STATS[c[0]] = {};
      Object.keys(acc).forEach(h => {
        const arr = acc[h];
        COURSE_STATS[c[0]][h] = Math.round(arr.reduce((a,b)=>a+b,0)/arr.length * 100) / 100;
      });
    });
    const PLAYER_COURSE = {};
    LB.forEach(r => {
      const pc = {};
      (CARDS[r.pid]||[]).forEach(c => {
        pc[c.course] = pc[c.course] || [];
        pc[c.course].push(c.vspar);
      });
      PLAYER_COURSE[r.pid] = {};
      Object.keys(pc).forEach(c => PLAYER_COURSE[r.pid][c] = Math.round(pc[c].reduce((a,b)=>a+b,0)/pc[c].length*100)/100);
    });
    const PAR_TYPE = {};
    LB.forEach(r => {
      const acc = {3:[],4:[],5:[]};
      (CARDS[r.pid]||[]).forEach(c => {
        const pars = parsOf(c.course);
        Object.entries(c.strokes || {}).forEach(([h,s]) => {
          const bucket = acc[pars[h-1]];
          if (bucket) bucket.push(+s);
        });
      });
      PAR_TYPE[r.pid] = {
        p3: acc[3].length ? Math.round(acc[3].reduce((a,b)=>a+b,0)/acc[3].length*100)/100 : null,
        p4: acc[4].length ? Math.round(acc[4].reduce((a,b)=>a+b,0)/acc[4].length*100)/100 : null,
        p5: acc[5].length ? Math.round(acc[5].reduce((a,b)=>a+b,0)/acc[5].length*100)/100 : null,
      };
    });
    const TOT_PTS = Object.values(PTS).reduce((a,b)=>a+b,0);
    const MATCHES_HELD = scorecards.length ? [...new Set(scorecards.map(c=>c.tour))].length : 0;
    /* CMD_STATS_T6_V1 — کارت‌های «فرماندهی»:
       • «کل تعداد مسابقات» = همهٔ مسابقات ثبت‌شده (نه فقط مسابقاتی که کارت امتیاز دارند)
       • «تعداد کل دوره‌های آموزشی» = همهٔ دوره‌های ثبت‌شده (ga_programs)
       • «مجموع بازیکنان Gold Elite» = شمارش روی همهٔ اعضا (فعال و غیرفعال)
       • «میانگین هندیکپ» = میانگین همهٔ اعضا (نه فقط فعال‌ها) */
    const TOTAL_MATCHES = tournaments.length;
    const COURSE_COUNT = programs.length;
    const GOLD_COUNT = players.filter(p => (PTS[p[0]] || 0) >= GOLD_ELITE).length;
    const AVG_HCP = players.length ? Math.round(players.reduce((a,p)=>a+(+p[3]||0),0)/players.length*10)/10 : 0;
    const future = tournaments.filter(t => dateFrom(t[5]) >= TODAY).sort((a,b) => dateFrom(a[5]) - dateFrom(b[5]));
    const NEXT_T = future[0] || null;
    const COUNTDOWN = NEXT_T ? Math.ceil((dateFrom(NEXT_T[5]) - TODAY)/86400000) : 0;
    const RANK_COUNT = {};
    RANK_DEF.forEach(rk => RANK_COUNT[rk[0]] = Object.values(PTS).filter(v => rankOf(v)[0] === rk[0]).length);
    /* «جلسات تمرین» (PRACTICE_DAYS_V2): روزهای تمرین برگزارشدهٔ فصل جاری از همهٔ منابع واقعی —
       رویدادهای تقویم (ga_events) و دوره‌های (ga_programs) با نوع «تمرین» + activities قدیمی.
       برگزارشده = تاریخ شروع از ابتدای فصل تا امروز و دست‌کم یک شرکت‌کنندهٔ فعال. چند جلسه در یک روز = یک روز. */
    const PRACTICE_DAYS = (() => {
      const days = new Set(activities.filter(a=>a.type==='تمرین').map(a=>dayFmt(a.date)));
      const held = (it) => {
        if (!it || it.type !== 'تمرین') return false;
        const d0 = it.start || it.date;
        if (!d0) return false;
        const d = dateFrom(String(d0).slice(0, 10));
        if (isNaN(d) || d < SEASON_START || d > TODAY) return false;
        return (Array.isArray(it.participants) ? it.participants : []).some(pid => activeSet.has(+pid));
      };
      let evs = [];
      try { evs = JSON.parse(localStorage.getItem('ga_events') || '[]'); } catch(e){}
      (Array.isArray(evs) ? evs : []).concat(programs || []).forEach(it => { if (held(it)) days.add(String(it.start || it.date).slice(0, 10)); });
      return days.size;
    })();
    const COURSE_DAYS = new Set(activities.filter(a=>a.type==='آموزش').map(a=>dayFmt(a.date))).size;

    const CAREER = careerStats(state, { results, programs, rules, battleBonus });
    return {
      CAREER, PTS, CARDS, ST, LB, SKILLS, PHASE_PTS, PHASE_CHAMP, MONTH_PTS, MONTHLY_TOT,
      PHASE_TOT, PHASE_ORDER,
      MONTHS_SEASON, champM, champName, BEST_ROUNDS, HOLE_DIFF, COURSE_STATS,
      PLAYER_COURSE, PAR_TYPE, TOT_PTS, MATCHES_HELD, GOLD_COUNT, AVG_HCP, NEXT_T, WITHDRAWN,
      TOTAL_MATCHES, COURSE_COUNT,
      COUNTDOWN, RANK_COUNT, TOTAL_BIRD: TOTAL_BIRDIES, PRACTICE_DAYS, COURSE_DAYS,
    };
  }

  /* ── State با ذخیره localStorage (ابزار طراح) ── */
  function loadState(){
    let extra = { courses: [], tournaments: [], scorecards: [] };
    extra.courses = loadCourseRecords();
    try {
      extra.tournaments = loadExtraTours();
      extra.scorecards = JSON.parse(localStorage.getItem('ga_scorecards') || '[]');
    } catch(e) {}
    const cov = applyCourseOverrides();
    extra.courses.forEach((c, i) => {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return;
      const cid = courseIdOf(c, i);
      if (Array.isArray(c.pars) && c.pars.length) PAR_MAP[cid] = c.pars;
      if (Array.isArray(c.index) && c.index.length) INDEX_MAP[cid] = c.index;
      if (c.name) COURSE_NAME[cid] = c.name;
    });
    const customPlayers = loadCustomPlayers(), customOffsets = customPlayerOffsets(customPlayers);
    const players = loadPlayers().concat(customPlayers.map((p, i) => [9000 + customOffsets[i], (p.name + ' ' + (p.family||'')).trim(), p.gender, +p.hcp, p.join || '2026-01-01', p.active === false ? 0 : 1]));
    // اطمینان: پلیرهای سفارشی که کاربر یوزر/پسورد برایشان ساخته، در USERS معتبرند (در app.js خوانده میشود)
    const PLAYER_NAME_EXT = {}; players.forEach(p => PLAYER_NAME_EXT[p[0]] = p[1]);
    const ACTIVE_EXT = players.filter(p => p[5]);
    return {
      players, active: ACTIVE_EXT,
      courses: COURSES.map(c => {
        const o = cov[c[0]];
        if (!o) return c;
        const holes = (o.pars && o.pars.length) ? o.pars.length : (o.holes || c[3]);
        return [c[0], o.name || c[1], o.loc || c[2], holes];
      }).concat(extra.courses.map((c, i) => {
        if (!c || typeof c !== 'object' || Array.isArray(c) || isArchivedCourse(c)) return null;
        return [courseIdOf(c, i), c.name, c.loc, (c.pars && c.pars.length) ? c.pars.length : c.holes];
      }).filter(Boolean)),
      tournaments: (() => {
        /* MULTIDAY_V1 — مدل روزها به هر مسابقه وصل می‌شود، و اگر چندروزه باشد
           «تعداد میدان» = مجموع میدان‌های همهٔ روزها (نه میدان‌های یک روز). */
        const attach = (arr, t) => {
          let days = null;
          if (Array.isArray(t.days) && t.days.length){ days = t.days; }
          else if (Array.isArray(t.holeIds) && t.holeIds.length){ days = [{ d: t.date, course: +t.course, holeIds: t.holeIds.slice(), label: 'روز ۱' }]; }
          if (days && days.length) arr.days = days;
          /* CAL_TIME_V1 — ساعت شروع مسابقه هم روی ردیف می‌آید تا تقویم/استوری آن را داشته باشد */
          if (t.time) arr.time = String(t.time);
          if (Array.isArray(t.schedule) && t.schedule.length) arr.schedule = t.schedule;
          if (days && days.length > 1){
            const seen = new Set(); let n = 0;
            days.forEach(d => (d.holeIds || []).forEach(h => { if (!seen.has(+h)){ seen.add(+h); n++; } }));
            if (n) arr[4] = n;
            if (!arr[3] && days[0].course) arr[3] = +days[0].course;
          }
          return arr;
        };
        const ovs = loadTourOverride();
        return visibleTours().map(t => {
          const ov = ovs[t[0]];
          if (!ov) return t;
          const holeN = (Array.isArray(ov.holeIds) && ov.holeIds.length) ? ov.holeIds.length : (ov.holes != null ? +ov.holes : t[4]);
          const row = [t[0], ov.name || t[1], ov.lvl != null ? +ov.lvl : t[2], ov.course != null ? +ov.course : t[3], holeN, ov.date || t[5]];
          return attach(row, ov.days ? ov : t);
        }).concat(extra.tournaments.map((t, i) => {
          const n = (Array.isArray(t.holeIds) && t.holeIds.length) ? t.holeIds.length : +t.holes;
          return attach([tourIdOf(t, i), t.name, +t.lvl, +t.course, n, t.date], t);
        }));
      })(),
      scorecards: genScorecards(players).concat(extra.scorecards.map(s => {
        const tour = +s.tour, pid = +s.pid;
        const ex = extra.tournaments[tour - 1000];
        const rule = ex && ex.rule === 'full' ? 'full' : 'normal';   /* قانون فول: سقف ضربهٔ هر حفره (پار۳≤۷ • پار۴≤۹ • پار۵≤۱۱) */
        const parsL = ex ? parsOf(+ex.course) : [];
        const raw = Object.fromEntries(Object.entries(s.strokes).map(([h,v]) => [+h, +v]));
        /* چندروزه: سقف قانون فول با پارِ همان روزِ همان میدان حساب می‌شود */
        let parFor = h => parsL[h-1];
        if (ex && Array.isArray(ex.days) && ex.days.length > 1){
          const dm = {};
          ex.days.forEach(dday => {
            const dp = parsOf(+dday.course) || [];
            (dday.holeIds || []).forEach(h => { if (dm[h] === undefined) dm[h] = +dp[h-1]; });
          });
          parFor = h => dm[h];
        }
        const st = {}; const caps = {};
        let total = 0;
        Object.keys(raw).forEach(hk => {
          const h = +hk; let v = raw[h];
          if (rule === 'full'){ const cap = holeCap(parFor(h)); if (cap && v > cap){ caps[h] = v; v = cap; } }
          st[h] = v; total += v;
        });
        const cappedN = Object.keys(caps).length;
        return { tour, pid, day: (s.day != null ? +s.day : undefined), strokes: st, total, rule, capped: cappedN, caps,
          rawTotal: cappedN ? Object.values(raw).reduce((a,b)=>a+(+b),0) : undefined };
      })),
      activities: genActivities(players).filter((a, i) => !loadDelActs().includes(i)),
    };
  }


  /* ── کمکی: بازیکنان زنده (نام ویرایش‌شده + عکس) ── */
  /* نام نمایشی = نام + نام خانوادگی (اگر قبلاً داخل نام نیامده باشد) */
  function joinName(name, family){
    const n = String(name || '').trim(), f = String(family || '').trim();
    if (!f) return n;
    if (!n) return f;
    return n.indexOf(f) >= 0 ? n : (n + ' ' + f);
  }
  /* ── ویرایش‌های «پروندهٔ بازیکن» فقط تا وقتی معتبرند که از دادهٔ ابری قدیمی‌تر نباشند ──────
     باگ گزارش‌شده (۲ آذر ۱۴۰۵): مدیر در ادمین‌پنل نامِ بازیکن را عوض می‌کرد، سرور درست ذخیره
     می‌شد، ولی همین مرورگر (یا تبِ دیگر) یک ویرایشِ محلیِ قدیمی داشت و `edits[pid].name` نامِ
     قدیمی را دوباره روی سربرگ/بخش اعضا می‌نشاند — «یک نام، دو نتیجه».
     علاج: ویرایشِ محلی فقط وقتی برنده است که وقتی از سرور تازه‌تر باشد (مثل LWW خودِ cloud.js).
     برچسب زمانی = timeStampKeys['ga_players'] که cloud هنگام دریافت از سرور می‌نویسد. */
  function editStampTs(){
    try {
      const ts = JSON.parse(localStorage.getItem('ga_cloud_ts') || '{}');
      const a = ts['ga_players'];
      if (!a) return 0;
      const t = Date.parse(a);
      return Number.isFinite(t) ? t : 0;
    } catch(e){ return 0; }
  }
  function editStampAt(){
    try {
      const m = JSON.parse(localStorage.getItem('ga_edit_at') || '{}');
      const a = m['ga_players'];
      return a ? String(a) : '';
    } catch(e){ return ''; }
  }
  /* ویرایش محلی وقتی معتبر است که بعد از آخرین دریافتِ سرور ثبت شده باشد. */
  function localEditsTrusted(){
    const at = editStampAt();
    if (!at) return true;                        /* ویرایش‌های قدیمیِ بدون برچسب = مالِ همین دستگاه */
    const server = editStampTs();
    if (!server) return true;                    /* هنوز چیزی از سرور نیامده */
    const t = Date.parse(at);
    return !(Number.isFinite(t) && Number.isFinite(server) && server > t);
  }
  function playerRows(){
    const rows = [];
    let edits = {};
    try { edits = JSON.parse(localStorage.getItem('ga_players') || '{}'); } catch(e){}
    if (!localEditsTrusted()) edits = {};        /* ویرایشِ کهنه برندهٔ دادهٔ تازهٔ سرور نیست */
    PLAYERS.forEach(p => {
      const e = edits[p[0]] || {};
      rows.push({ pid: p[0], name: joinName(e.name || p[1], e.family), gender: e.gender || p[2], hcp: e.hcp !== undefined ? +e.hcp : p[3], active: e.active !== undefined ? e.active : !!p[5], photo: e.photo || '' });
    });
    try {
      const cs = loadCustomPlayers(), offsets = customPlayerOffsets(cs);
      cs.forEach((c, i) => rows.push({ pid: 9000 + offsets[i], name: (c.name + ' ' + (c.family || '')).trim(), gender: c.gender, hcp: +c.hcp, active: c.active !== false, photo: c.photo || '' }));
    } catch(e){}
    return rows;
  }
  /* نامِ نمایشیِ بازیکن از روی «پروندهٔ بازیکن» — منبعِ واحدِ نام برای همهٔ صفحه‌ها.
     مشکل گزارش‌شده (۲ آذر ۱۴۰۵): مدیر در ادمین‌پنل نام بازیکن را عوض می‌کرد، «فهرست بازیکنان»
     نام تازه را نشان می‌داد ولی «بخش اعضا»/سربرگ/کارت رنکِ همان عضو نام قدیمیِ حساب (ga_accounts)
     را می‌خواند. حالا هر جا نامِ عضو لازم است از همین تابع می‌آید. */
  function playerFullName(pid){
    pid = +pid;
    if (!Number.isFinite(pid) || pid <= 0) return '';
    try {
      const r = playerRows().find(x => x.pid === pid);
      if (r && String(r.name || '').trim() && r.name !== '—') return String(r.name).trim();
    } catch(e){}
    return '';
  }
  /* نامِ نمایشیِ یک حساب: pid دارد؟ پروندهٔ بازیکن حاکم است؛ وگرنه نامِ حساب. */
  function accountDisplayName(rec, fallback){
    rec = rec || {};
    const p = playerFullName(rec.pid);
    if (p) return p;
    const n = String(rec.name || '').trim();
    return n || String(fallback || rec.user || '').trim();
  }

  /* نام فعلی بازیکن (با ویرایش‌ها — اصلاح باگ نمایش نام قدیمی در کل سایت) */
  function nameOf(pid){
    pid = +pid;
    const r = playerRows().find(x => x.pid === pid);
    if (r) return r.name;
    return PLAYER_NAME[pid] || '—';
  }
  /* آواتار/عکس: اگر عکس گذاشته شده → عکس؛ وگرنه آواتار جنسیتی (خانم/آقا متفاوت) */
  function photoOf(pid){
    pid = +pid;
    const r = playerRows().find(x => x.pid === pid);
    if (!r) return 'assets/avatar_m.webp';
    if (r.photo) return r.photo;
    return r.gender === 'زن' ? (window.__AV_F || 'assets/avatar_f.webp') : (window.__AV_M || 'assets/avatar_m.webp');
  }

  /* ── بذر دادهٔ فصل ۱۴۰۵ (حذف دادهٔ فیک و بارگذاری دادهٔ واقعی) ── */
  /* اگر این دستگاه قبلاً با ابر هم‌گام شده، «بذر فصل» هرگز نباید دادهٔ واقعی را پاک کند.
     حادثهٔ ۱۷ مهر ۱۴۰۵ (پاک‌شدن مشخصات اعضا) و ۳۰ مهر ۱۴۰۵ (گم‌شدن مسابقه) هر دو از همین‌جا
     شروع شدند: مرورگر بدون کلید ga_seed_v2 باز می‌شد و این تابع ۱۵ کلید داده را حذف می‌کرد. */
  function cloudHasData(){
    try {
      if (window.GA_CLOUD && GA_CLOUD.cfg) {
        var c = GA_CLOUD.cfg();
        if (c && c.on && c.url && c.key) return true;
      }
    } catch(e){}
    try {
      var ts = JSON.parse(localStorage.getItem('ga_cloud_ts') || '{}');
      return Object.keys(ts).filter(function (k) { return k.indexOf('ga_') === 0; }).length > 0;
    } catch(e){ return false; }
  }
  function seedSeason(force){
    try {
      if (!force && localStorage.getItem('ga_seed_v2') === '1405') return;
      if (cloudHasData()){
        localStorage.setItem('ga_seed_v2', '1405');   /* فقط پرچم؛ هیچ کلیدی حذف نمی‌شود */
        return;
      }
      if (force && typeof confirm === 'function' &&
          !confirm('بازنشانی کامل دادهٔ فصل: مسابقات، نتایج، کارت‌ها و مشخصات بازیکنان این دستگاه پاک می‌شود. مطمئن هستید؟')) return;
      const keys = ['ga_tour_rules','ga_results','ga_tour_override','ga_tour_hidden','ga_programs','ga_courses','ga_course_override','ga_course_geo','ga_tournaments','ga_scorecards','ga_del_acts','ga_events','ga_custom_players','ga_player_users'];
      keys.forEach(k => { try { localStorage.removeItem(k); } catch(e){} });
      // تولد اعضا (برای نمایش سن/تولد در مدیریت)
      const births = {1:'1987-03-21',2:'2009-03-21',3:'2009-08-01',4:'2008-09-01',5:'2011-04-15',6:'2010-05-10',7:'2010-08-20',8:'2017-03-21'};
      /* پروندهٔ بازیکنان (ga_players) هرگز بازنویسی نمی‌شود — حادثهٔ ۱۴۰۵/۰۹/۱۱:
         اینجا قبلاً یک شیءِ فقط-تاریخ-تولد ساخته و جای کل پرونده (عکس، آدرس، تلفن، کدملی،
         نام پدر…) گذاشته می‌شد. بذر فقط فیلدهای خالی را پر می‌کند. */
      let ed = {};
      try { ed = JSON.parse(localStorage.getItem('ga_players') || '{}') || {}; } catch(e){ ed = {}; }
      Object.keys(births).forEach(pid => { if (!ed[pid]) ed[pid] = {}; if (!ed[pid].birth) ed[pid].birth = births[pid]; });
      localStorage.setItem('ga_players', JSON.stringify(ed));
      /* نتایجِ مسابقات دیگر هرگز «بذر» نمی‌شود: نتایج دادهٔ واقعی است و تولید نسخهٔ ساختگی
         همان چیزی بود که می‌توانست بعداً روی ابر بنشیند و نتیجهٔ واقعی را بازنویسی کند. */
      // دوره‌ها: هیچ بذری ثبت نمی‌شود — مدیر همهٔ دوره‌ها/تمرین‌ها را خودش دستی (پنل مدیریت → دوره‌ها) وارد می‌کند
      localStorage.setItem('ga_seed_v2', '1405');
    } catch(e){}
  }

  const IR_HOLIDAYS = (typeof IR_HOLIDAYS_1405 !== 'undefined' && IR_HOLIDAYS_1405) ? IR_HOLIDAYS_1405 : ((typeof window.IR_HOLIDAYS_1405 !== 'undefined') ? window.IR_HOLIDAYS_1405 : []);
  const HOLI_BY_YEAR = { 1405: () => IR_HOLIDAYS };  /* جدول هر سال که اضافه شود، خودکار فعال می‌شود */
  function holidaysOf(jy, jm, jd){
    const T = HOLI_BY_YEAR[jy];
    return T ? T().filter(h => h[0] === jm && h[1] === jd) : [];
  }
  function isHoliday(d){
    const j = jalaliInfo(d);
    return holidaysOf(j.yy, j.mm, j.dd).some(h => h[3] === 'holiday');
  }

  window.Data = {
    fa, faNum, jalaliInfo, weekOf, dayFmt, dateFrom, todayStart, todayISO, tehranParts, tehranISODate, now, nowMs, syncClock, clockReady, SEASON_START,
    toJalaali, jalaaliToDateObject, j2d, shamsiToISO, isoToShamsi, parseShamsi,
    PLAYERS, PLAYER_NAME, ACTIVE, COURSES, COURSE_PARS, COURSE_NAME, TOURNAMENTS, seasonYear: (function(){ const j = jalaliInfo(SEASON_START); return j.yy; })(),
    PTS_RULE, MINI_LVL, MINI_COURSE_ID, isMiniLvl, lvlName, isMiniTour, RESULT_LABEL, MONTHS_FA, RANK_DEF, RANK_TEXT, rankOf, FORM_META, GOLD_ELITE,
    loadTourRules, saveTourRules, loadResults, loadResultsDel, addResultsTomb, saveResults, loadPrograms, savePrograms,
    loadHiddenTours, saveHiddenTours, isTourHidden, visibleTours, holeCap, tourRuleOf,
    loadDelActs, saveDelActs, loadExtraTours, prizesOf,
    parsOf, PAR_MAP, indexOf, INDEX_MAP, COURSE_INDEX, distancesOf, SCALE, scaleStep, scaleIndex, scaleVsPar, holeName, tourHoleIds, tourPars, tourDaysOf, isMultiDay, tourAllHoleIds, dayPars, dayParTotal, tourParTotal,
    tourPlayDays, tourPlayCount, dayIdxOf, dayKindOf, dayKindFa, DAY_KINDS, DAY_KIND_FA, tourAllDays,
    tourIdOf, tourByTid, tourHoleLayout, rankTournament, tourWithdrawn, isWithdrawn, withdrawInfo, setWithdrawn, loadCourseOverride, loadTourOverride, applyCourseOverrides,
    courseIdOf, isArchivedCourse, courseRecords, courseById, createCourse, updateCourse, archiveCourse, restoreCourse,
    compute, careerStats, nationalPlaces, loadState, loadPlayers, loadCustomPlayers, customPlayerOffsets, loadPlayerUsers, savePlayerUsers,
    IR_HOLIDAYS, holidaysOf, isHoliday,
    playerRows, nameOf, photoOf, playerFullName, accountDisplayName, localEditsTrusted, editStampTs, editStampAt, thursdaysSeason, seedSeason, calNextIdx,
    CAL_WD_SHORT, CAL_WD_LONG, jalaliDaysInMonth, calWeekdayIndex, calMonthCells, calWeekX,
  };
  /* 🧹 مهاجرت یک‌باره: حذف تمرین/دوره‌های بذریِ خودکار از حافظه (تطبیق دقیق نام+تاریخ — ورودی‌های دستی هرگز پاک نمی‌شوند) */
  function cleanupSeededPrograms(){
    try {
      if (localStorage.getItem('ga_cleanup_practice_v1') === '1') return;
      const SEEDED = [
        ['دورهٔ آموزشی ۲روزهٔ گلف — خرداد', '2026-05-26'],
        ['دورهٔ تمرینی ۲روزهٔ اصول پوتینگ — خرداد', '2026-06-09'],
        ['دورهٔ آماده‌سازی جام بزرگ فصل — آذر', '2026-11-25'],
      ];
      const list = loadPrograms();
      const kept = list.filter(p => !SEEDED.some(([n, s]) => p.name === n && p.start === s));
      if (kept.length !== list.length) savePrograms(kept);
      localStorage.removeItem('ga_del_acts');
      localStorage.setItem('ga_cleanup_practice_v1', '1');
    } catch(e){}
  }
  Object.defineProperty(window.Data, 'TODAY', {
    get: todayStart,
    enumerable: true
  });
  seedSeason();
  cleanupSeededPrograms();
})();
