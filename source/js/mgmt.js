/* ═══════════════════════════════════════════════════════════════════
   پات کلاب • Putt Club Golf Academy — پلن مدیریت جامع + تنظیمات نمایش
   CRUD کامل: بازیکن (فرم جامع + عکس + یوزر/پسورد + اکتیو/دیاکتیو)،
   زمین (لوکیشن + نقشهٔ ماهواره‌ای)، مسابقات، نتایج، رویداد تقویم
   ═══════════════════════════════════════════════════════════════════ */
(function(){
  const W = window;
  let D = window.Data;
  const MONTHS_FA = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const L = (id, fallback) => window.UI_LABELS ? UI_LABELS.t(id, fallback) : fallback;
  function gstate(){
    if (!D) D = window.Data;
    return (window.APP && window.APP.state) ? window.APP.state() : { S:null, A:null };
  }

  /* اتصال به مودال تأیید سراسری (تعریف در app.js). اگر app.js بار نشده باشد، برگرد به confirm بومی */
  function confirmPop(options){
    if (window.APP && typeof window.APP.confirmPop === 'function') return window.APP.confirmPop(options);
    return Promise.resolve(window.confirm(((options && options.body) || '') + '\n\n' + ((options && options.itemName) || '')));
  }

  /* 🌐 ارقام فارسی/عربی (۰۱۲۳…) در همهٔ ورودی‌های عددی فوراً به لاتین تبدیل می‌شوند — جلوی NaN/صفرِ صامت در فرمول‌ها (چکِ ممیزی: ۳۴ فیلد بدون تبدیل) */
  document.addEventListener('input', e => {
    const t = e.target;
    if (!t || typeof t.value !== 'string' || !t.value) return;
    if (t.type !== 'number' && t.type !== 'tel' && t.getAttribute('inputmode') !== 'numeric') return;
    const v = t.value.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    if (v !== t.value){
      const at = t.selectionStart;
      t.value = v;
      try{ t.setSelectionRange(at, at); }catch(_){}
    }
  }, true);

  /* ── تنظیمات نمایش نمودارها (localStorage) ── */
  const DEFAULTS = {
    chCmd: true, chMonthly: true, chRace: true, chRaceBars: true,
    chPlayer: true, chPlayerRadar: true, chMatch: true, chCourse: true,
    chRecords: true, chCal: true, chTv: true, chBattle: true,
    /* نمایش آیتم‌ها برای اعضا — پیش‌فرض جهانی روی همهٔ دستگاه‌ها فعال است.
       مدیر همچنان می‌تواند هر بخش را در «تنظیمات نمایش» غیرفعال کند. */
    memCmd: true, memRace: true, memPlayer: true, memMatch: true,
    memCourse: true, memRecords: true, memCal: true, memTv: true, memAvatarLand: true,
  };
  /* ACCESS_TREE_V1: سوییچ‌های نمودار/صفحهٔ قدیمی دیگر چیزی را پنهان نمی‌کنند — کنترل نمایش فقط از
     «اشتراک‌ها ← ماتریس دسترسی» است (مقادیر قدیمی ga_ui یک‌بار در sub.js به ماتریس مهاجرت می‌شوند). */
  function getSettings(){
    let s;
    try { s = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem('ga_ui') || '{}')); }
    catch(e){ s = Object.assign({}, DEFAULTS); }
    Object.keys(DEFAULTS).forEach(k => { s[k] = true; });
    return s;
  }
  function saveSettings(s){
    try { localStorage.setItem('ga_ui', JSON.stringify(s)); } catch(e){}
  }

  /* ── رویدادهای سفارشی تقویم ── */
  function customEvents(){ try { return JSON.parse(localStorage.getItem('ga_events') || '[]'); } catch(e){ return []; } }
  function saveEvents(a){ try { localStorage.setItem('ga_events', JSON.stringify(a)); } catch(e){} }

  /* ── بازیکنان سفارشی (فرم جامع) ── */
  function customPlayers(){ try { const a = JSON.parse(localStorage.getItem('ga_custom_players') || '[]'); return Array.isArray(a) ? a : []; } catch(e){ return []; } }
  function customPlayerOffsets(rows){
    if (window.Data && D.customPlayerOffsets) return D.customPlayerOffsets(rows);
    return (rows || []).map((p, i) => Number.isSafeInteger(+p.id) && +p.id >= 0 ? +p.id : i);
  }
  function customPlayerAtPid(pid, rows){
    rows = rows || customPlayers();
    const index = customPlayerOffsets(rows).findIndex(offset => 9000 + offset === +pid);
    return index >= 0 ? rows[index] : null;
  }
  function nextCustomPlayerPid(rows){
    const used = customPlayerOffsets(rows || customPlayers());
    let offset = 0;
    while (used.includes(offset)) offset++;
    return 9000 + offset;
  }
  function saveCustomPlayers(a){
    try {
      if (window.Data && D.customPlayerOffsets && Array.isArray(a)) {
        const offsets = D.customPlayerOffsets(a);
        a.forEach((p, i) => { if (p && +p.id !== offsets[i]) p.id = offsets[i]; });
      }
      localStorage.setItem('ga_custom_players', JSON.stringify(a));
    } catch(e){}
  }

  /* ── ویرایش بازیکنان پایه ── */
  function playerEdits(){ try { return JSON.parse(localStorage.getItem('ga_players') || '{}'); } catch(e){ return {}; } }
  /* هر ویرایشِ محلی مهرِ زمانی می‌خورد؛ بعد از دریافتِ تازه از سرور، ویرایشِ قدیمی‌تر از
     updated_at سرور دیگر نمایش داده نمی‌شود (data.js: localEditsTrusted). */
  function savePlayerEdits(e){
    try {
      localStorage.setItem('ga_players', JSON.stringify(e));
      let m = {};
      try { m = JSON.parse(localStorage.getItem('ga_edit_at') || '{}') || {}; } catch(_e){ m = {}; }
      m['ga_players'] = new Date().toISOString();
      localStorage.setItem('ga_edit_at', JSON.stringify(m));
    } catch(err){}
  }

  /* ── یوزر/پسورد سایت بازیکنان ── */
  /* رمزها فقط در Supabase Auth‌اند (حساب‌های ابری 2026-10-07): این رجیستری محلی دیگر رمز نگه نمی‌دارد،
     و رمزِ قدیمیِ ذخیره‌شده روی دستگاه هرگز دوباره به حساب ابری فرستاده نمی‌شود. */
  function noPass(u){ const o = {}; Object.keys(u || {}).forEach(k => { const v = u[k]; if (v && typeof v === 'object'){ const c = Object.assign({}, v); delete c.pass; o[k] = c; } }); return o; }
  function playerUsers(){ return noPass(D ? D.loadPlayerUsers() : {}); }
  function savePlayerUsers(u){ try { localStorage.setItem('ga_player_users', JSON.stringify(noPass(u))); } catch(e){} }
  function randomAccountPassword(length){
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#$%';
    const size = Math.max(12, Math.min(32, +length || 16));
    const bytes = new Uint8Array(size);
    try { if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes); else throw new Error('crypto unavailable'); }
    catch(e){ for (let i=0;i<size;i++) bytes[i] = Math.floor(Math.random()*256); }
    return Array.from(bytes, b => chars[b % chars.length]).join('');
  }

  /* ══ همگام‌سازی دوطرفهٔ یوزر/رمز: «بازیکنان» ⇄ «یوزرها» ══
     هر تغییری در فرم بازیکن به لیست یوزرها می‌رود و هر تغییری در لیست یوزرها
     به مشخصات همان بازیکن برمی‌گردد (یوزر، رمز، نام، فعال/غیرفعال). */
  function usersAPI(){ return (window.APP && window.APP.users) ? window.APP.users : null; }
  function syncPlayerToUser(pid, o){
    const U = usersAPI(); if (!U || !pid) return null;
    o = o || {};
    const a = U.list();
    let rec = a.find(x => +x.pid === +pid), created = false, migratedLegacy = false;
    if (!rec && o.user){
      let existing = U.rec ? U.rec(o.user) : null;
      /* اگر فرم در حال تغییر نام legacy است، منبع هویت را از PID همین بازیکن پیدا کن. */
      if (!existing){
        const legacy = playerUsers()[pid];
        const mapped = legacy && legacy.user && U.rec ? U.rec(legacy.user) : null;
        if (mapped && mapped.legacy && +mapped.pid === +pid) existing = mapped;
      }
      if (existing){
        if (!existing.legacy || +existing.pid !== +pid) {
          APP.toast('این نام کاربری به حساب دیگری وصل است؛ یوزر بازیکن تغییر نکرد.', 'red');
          return null;
        }
        const id = Math.max(0, ...a.map(x => +x.id || 0)) + 1;
        rec = { id, user: existing.user, pass: existing.pass, name: existing.name || o.name || ('بازیکن ' + pid),
                role: 'member', active: existing.active !== false, pid: +pid };
        a.push(rec); created = true; migratedLegacy = true;
      }
    }
    if (!rec){
      if (!o.user) return null;
      if (U.rec && U.rec(o.user)) {
        APP.toast('این نام کاربری قبلاً به حساب دیگری تعلق دارد.', 'red');
        return null;
      }
      if (window.GA_SUB && GA_SUB.hasForeignSubscription(o.user, null)) {
        APP.toast('این نام کاربری سابقهٔ اشتراک دارد؛ حساب تازه با آن ساخته نشد.', 'red');
        return null;
      }
      const id = Math.max(0, ...a.map(x => +x.id || 0)) + 1;
      rec = { id, user: o.user, pass: o.pass || randomAccountPassword(), name: o.name || ('بازیکن ' + pid),
              role: 'member', active: o.active !== false, pid: +pid };
      a.push(rec); created = true;
    }
    if (rec.main) return rec;
    const oldUser = String(rec.user || '').trim().toLowerCase();
    if (o.user && String(o.user).trim().toLowerCase() !== oldUser){
      const nextUser = String(o.user).trim().toLowerCase();
      if (a.some(x => x.id !== rec.id && String(x.user || '').trim().toLowerCase() === nextUser) ||
          (U.rec && U.rec(nextUser) && +((U.rec(nextUser) || {}).pid) !== +pid) ||
          (window.GA_SUB && GA_SUB.hasForeignSubscription(nextUser, rec.id))){
        APP.toast('نام کاربری تکراری است یا سابقهٔ اشتراک حساب دیگری را دارد.', 'red');
        return null;
      }
      rec.user = nextUser;
    }
    if (o.pass) rec.pass = o.pass;
    if (o.name) rec.name = o.name;
    if (o.active !== undefined) rec.active = o.active !== false;
    rec.pid = +pid;
    U.save(a);
    if (oldUser && window.GA_SUB && (oldUser !== String(rec.user).toLowerCase() || migratedLegacy)) GA_SUB.relinkUser(oldUser, rec.user, rec.id);
    if (created && o.newAccount && !migratedLegacy && window.GA_SUB) {
      GA_SUB.assign(rec.user, { plan: 'trial', months: 1, user_id: rec.id, payment_status: 'manual' });
    }
    return rec;
  }
  /* نامِ نمایشیِ حساب (مثل «رزا احمدی») → پروندهٔ بازیکن. نامِ حاکم در همهٔ صفحه‌ها
     ga_players است؛ پس تغییر نام از صفحهٔ «یوزرها» هم باید همان‌جا نوشته شود، وگرنه
     ذخیره می‌شود ولی جایی دیده نمی‌شود (دو منبع، دو نتیجه). */
  function applyDisplayNameToPlayer(pid, fullName){
    pid = +pid; fullName = String(fullName || '').trim();
    if (!pid || !fullName) return false;
    const parts = fullName.split(/\s+/);
    const nm = parts[0], fm = parts.slice(1).join(' ');
    if (pid >= 9000){
      const lst = customPlayers();
      const c = customPlayerAtPid(pid, lst);
      if (!c) return false;
      const cur = ((c.name || '') + ' ' + (c.family || '')).trim();
      if (cur === fullName) return false;
      c.name = nm; c.family = fm;
      saveCustomPlayers(lst);
      return true;
    }
    const ed = playerEdits();
    const cur = ed[pid] || {};
    const curFull = ((cur.name || '') + ' ' + (cur.family || '')).trim();
    if (curFull === fullName) return false;
    ed[pid] = Object.assign({}, cur, { name: nm, family: fm });
    savePlayerEdits(ed);
    return true;
  }
  /* نامِ نمایشیِ یک ردیفِ «یوزرها» از پروندهٔ بازیکن (منبعِ واحد) */
  function nameOfUserRec(u){
    if (!u) return '';
    if (u.pid && window.Data && Data.playerFullName) {
      try { return Data.playerFullName(u.pid) || ''; } catch(e){}
    }
    return '';
  }
  function syncUserToPlayer(u){
    if (!u || !u.pid) return;
    const pu = playerUsers();
    const prev = pu[u.pid] || {};
    pu[u.pid] = Object.assign({}, prev, {
      user: u.user || prev.user,
      name: u.name || prev.name,
      active: u.active !== false
    });
    savePlayerUsers(pu);
    /* ← نام: دو طرف یک منبع داشته باشند */
    if (u.name && applyDisplayNameToPlayer(u.pid, u.name) && window.APP && APP.reloadData) APP.reloadData();
  }
  function removeUserOfPlayer(pid){
    const U = usersAPI(); if (!U || !pid) return;
    const a = U.list();
    const removed = a.filter(x => +x.pid === +pid && !x.main);
    removed.forEach(u => { if (window.GA_SUB) GA_SUB.revokeUser(u.user, 'حذف بازیکن و حساب متصل', u.id); });
    const keep = a.filter(x => !(+x.pid === +pid && !x.main));
    if (keep.length !== a.length) U.save(keep);
  }
  /* اعتبارِ ورود بازیکن: اول ga_player_users، اگر نبود از لیست یوزرها خوانده می‌شود */
  function credsOf(pid){
    const u = playerUsers()[pid];
    if (u && (u.user || u.pass)) return u;
    const U = usersAPI();
    if (U){
      const rec = U.list().find(x => +x.pid === +pid);
      if (rec) return { user: rec.user, pass: rec.pass, name: rec.name, active: rec.active !== false };
    }
    return {};
  }

  /* ── شبکه‌های اجتماعی: آیکن‌های SVG داخلی + ادیتور «آیکن + آدرس + ➕ افزودن» ── */
  window.PUTT_SOCIALS = [
    { net:'instagram', fa:'اینستاگرام', svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.4"/><circle cx="17.7" cy="6.3" r="1.2" fill="currentColor" stroke="none"/></svg>` },
    { net:'telegram',  fa:'تلگرام',    svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M21.4 3.6 3 10.9l6.3 2.4 2.3 6.5 9.8-16.2z"/><path d="M9.3 13.3 21.4 3.6"/></svg>` },
    { net:'whatsapp',  fa:'واتساپ',    svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 20.8a8.8 8.8 0 1 0-7.6-4.4L3.2 21l4.7-1.2a8.8 8.8 0 0 0 4.1 1z"/><path d="M8.7 8.6c0 3.8 3 6.8 6.7 6.8l1.6-1.6-2.3-1.4-1 .9a5 5 0 0 1-2.8-2.8l.9-1-1.4-2.3z"/></svg>` },
    { net:'youtube',   fa:'یوتیوب',    svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="5.5" width="19" height="13" rx="4.2"/><path d="M10.3 9.2v5.6l4.9-2.8z" fill="currentColor" stroke="none"/></svg>` },
    { net:'linkedin',  fa:'لینکدین',   svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="2.5" y="2.5" width="19" height="19" rx="4"/><path d="M7.2 10.2v6.6M7.2 7.2v.05M11 16.8v-3.6c0-1.2.9-2.1 2-2.1s2 .9 2 2.1v3.6"/></svg>` },
    { net:'x',         fa:'ایکس (توییتر)', svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4.5 4.5l15 15M19.5 4.5l-15 15"/></svg>` },
    { net:'aparat',    fa:'آپارات',    svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M10 8.7v6.6l5.8-3.3z" fill="currentColor" stroke="none"/></svg>` },
    { net:'other',     fa:'وب‌سایت/دیگر', svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M10 13.5a5 5 0 0 0 7.1 0l2.8-2.8a5 5 0 0 0-7.1-7.1l-1.5 1.5"/><path d="M14 10.5a5 5 0 0 0-7.1 0l-2.8 2.8a5 5 0 0 0 7.1 7.1l1.5-1.5"/></svg>` },
  ];
  function socialSvg(net, size){
    const it = (window.PUTT_SOCIALS || []).find(x => x.net === net) || PUTT_SOCIALS[PUTT_SOCIALS.length - 1];
    return it.svg.replace('<svg ', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '" ');
  }
  function socialsFaText(arr){ return (arr || []).map(s2 => ((window.PUTT_SOCIALS || []).find(x => x.net === s2.net) || {}).fa || s2.net).join(' · '); }
  /* host ← عنصر کان‌تینر؛ contact ← آبجکت تماس (arr زنده بایند می‌شود و هنگام ذخیره خوانده؛ لینک باید با https یا دات باشد) */
  function bindSocialEditor(host, contact){
    if (!host) return;
    const arr = (contact.socials || []).slice();
    const draw = () => {
      host.innerHTML = `<label>📱 شبکه‌های اجتماعی <span style="font-weight:400;font-size:10px;color:var(--muted)">— آیکن شبکه را انتخاب، آدرسش را بنویس و «➕ افزودن» بزن؛ برای هر شبکه یک‌بار</span></label>
      <div class="soc-list">${
        arr.length ? arr.map((s2, i) => { const it = PUTT_SOCIALS.find(x => x.net === s2.net) || PUTT_SOCIALS[PUTT_SOCIALS.length-1];
          return `<span class="soc-chip" title="${esc(s2.url)}">${socialSvg(s2.net, 15)}<b>${it.fa}</b><code dir="ltr">${esc(s2.url.length > 32 ? s2.url.slice(0, 32) + '…' : s2.url)}</code><button type="button" data-soc-del="${i}" title="حذف">✕</button></span>`; }).join('')
        : '<span class="soc-empty">هنوز شبکه‌ای ثبت نشده — از ردیف پایین یکی‌یکی اضافه کن ⬇</span>'
      }</div>
      <div class="soc-add">
        <select class="sel" data-soc-net>${PUTT_SOCIALS.map(x => `<option value="${x.net}">${x.fa}</option>`).join('')}</select>
        <input class="input" data-soc-url dir="ltr" placeholder="https://instagram.com/puttclub" autocomplete="off">
        <button type="button" class="btn sm" data-soc-add style="background:linear-gradient(135deg,var(--gold),#b08a28);color:#1a1407;font-weight:900;white-space:nowrap">➕ افزودن</button>
      </div>`;
      host.querySelectorAll('[data-soc-del]').forEach(b => b.addEventListener('click', () => { arr.splice(+b.dataset.socDel, 1); draw(); }));
      host.querySelector('[data-soc-add]').addEventListener('click', () => {
        const net = host.querySelector('[data-soc-net]').value;
        let url = (host.querySelector('[data-soc-url]').value || '').trim();
        if (!url){ APP.toast('آدرس شبکهٔ اجتماعی را وارد کن (مثلاً instagram.com/puttclub)','red'); return; }
        if (!/^https?:\/\//i.test(url)) url = 'https://' + (url[0] === '@' ? url : url.replace(/^\/+/, ''));
        arr.push({ net, url }); draw(); APP.toast('شبکهٔ اجتماعی اضافه شد — با ذخیرهٔ فرم نهایی می‌شود ✓','green');
      });
      host.querySelector('[data-soc-url]').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); host.querySelector('[data-soc-add]').click(); } });
    };
    draw();
    host._socGet = () => arr;
  }

  /* ── اطلاعات سایت (تماس با ما + معرفی آکادمی) — قابل ویرایش از مدیریت، خوانده‌شده در صفحهٔ اصلی ── */
  const SITE_DEFAULTS = {
    contact: {
      phone: '۰۶۱-۳۲۴۴۵۶۷۸',
      email: 'info@puttclub.ir',
      address: 'زمین گلف مسجدسلیمان، خیابان ورزش',
      website: 'puttclub.ir',
      social: 'اینستاگرام · تلگرام · واتساپ',
      hours: 'شنبه تا پنجشنبه ۸ تا ۲۰',
      qr: 'https://puttclub.ir',
    },
    reception: { signup: '', courses: '', tuition: '', rules: '' }, /* خالی = متن پیش‌فرض صفحهٔ ورود */
    info: {
      intro: 'آکادمی گلف پات کلاب — مرکز تخصصی گلف مسجدسلیمان.\nزمین رسمی ۱۸ حفره‌ای (پار ۷۲) با چمن استاندارد · باشگاه با امکانات کامل · مربیان رسمی فدراسیون گلف.\nتمرین گروهی اعضا هر پنجشنبه · مسابقهٔ ماهانه آخرین جمعهٔ هر ماه · دوره‌های ۲ روزه در خرداد و آذر.',
      address: 'زمین گلف مسجدسلیمان، خیابان ورزش',
      hours: 'شنبه تا پنجشنبه، ۸ تا ۲۰',
    },
  };
  /* مهاجرت برند: جایگزینی خودکار نام/دامنهٔ قدیمی در مقادیر ذخیره‌شدهٔ کاربر */
  function brandFix(v){
    if (typeof v !== 'string') return v;
    return v.split('info@golfacademy.sa').join('info@puttclub.ir')
            .split('https://golfacademy.sa').join('https://puttclub.ir')
            .split('GolfAcademy.sa').join('puttclub.ir').split('golfacademy.sa').join('puttclub.ir')
            .split('آکادمی گلف ۱۴۰۵').join('آکادمی گلف پات کلاب');
  }
  function deepBrand(o){ if (typeof o === 'string') return brandFix(o); if (o && typeof o === 'object'){ Object.keys(o).forEach(k => o[k] = deepBrand(o[k])); } return o; }
  function getSiteInfo(){
    const d = JSON.parse(JSON.stringify(SITE_DEFAULTS));
    try {
      const s = deepBrand(JSON.parse(localStorage.getItem('ga_siteinfo') || '{}'));
      return {
        contact: deepBrand(Object.assign({}, d.contact, (s.contact || {}))),
        reception: Object.assign({}, d.reception, (s.reception || {})),
        info: deepBrand(Object.assign({}, d.info, (s.info || {}))),
      };
    } catch(e){ if (!d.reception) d.reception = { signup:'', courses:'', tuition:'', rules:'' }; return d; }
  }
  function saveSiteInfo(o){
    try { localStorage.setItem('ga_siteinfo', JSON.stringify(o)); } catch(e){}
  }

  /* ── کمکی: مشخصات کامل یک بازیکن ── */
  function playerFull(pid){
    const { S } = gstate();
    const p = S.players.find(x => x[0] === pid);
    if (!p) return null;
    const isCustom = pid >= 9000;
    const cu = isCustom ? customPlayerAtPid(pid) : null;
    const ed = !isCustom ? playerEdits()[pid] : null;
    const u = credsOf(pid) || {};
    return {
      pid, isCustom,
      name: isCustom ? (cu ? cu.name : p[1]) : (ed && ed.name ? ed.name : p[1]),
      family: isCustom ? (cu ? cu.family || '' : '') : (ed && ed.family ? ed.family : ''),
      gender: isCustom ? (cu ? cu.gender : p[2]) : (ed && ed.gender ? ed.gender : p[2]),
      hcp: isCustom ? (cu ? cu.hcp : p[3]) : (ed && ed.hcp !== undefined ? ed.hcp : p[3]),
      active: isCustom ? (cu ? cu.active !== false : true) : (ed && ed.active !== undefined ? ed.active : !!p[5]),
      join: isCustom ? (cu ? cu.join || '' : '') : (ed && ed.join ? ed.join : ''),
      birth: isCustom ? (cu ? cu.birth || '' : '') : (ed && ed.birth ? ed.birth : ''),
      phone: isCustom ? (cu ? cu.phone || '' : '') : (ed && ed.phone ? ed.phone : ''),
      national: isCustom ? (cu ? cu.national || '' : '') : (ed && ed.national ? ed.national : ''),
      email: isCustom ? (cu ? cu.email || '' : '') : (ed && ed.email ? ed.email : ''),
      address: isCustom ? (cu ? cu.address || '' : '') : (ed && ed.address ? ed.address : ''),
      father: isCustom ? (cu ? cu.father || '' : '') : (ed && ed.father ? ed.father : ''),
      fatherPhone: isCustom ? (cu ? cu.fatherPhone || '' : '') : (ed && ed.fatherPhone ? ed.fatherPhone : ''),
      mother: isCustom ? (cu ? cu.mother || '' : '') : (ed && ed.mother ? ed.mother : ''),
      motherPhone: isCustom ? (cu ? cu.motherPhone || '' : '') : (ed && ed.motherPhone ? ed.motherPhone : ''),
      photo: isCustom ? (cu ? cu.photo || '' : '') : (ed && ed.photo ? ed.photo : ''),
      user: u.user || '',
      pass: u.pass || '',
      hasUser: !!u.user,
    };
  }

  /* ═══════════════ صفحه: تنظیمات نمایش ═══════════════ */
  /* ═══ اشتراک‌ها — ماتریس دسترسی پلن × صفحه/تب/بخش (ACCESS_TREE_V1) ═══
     «تنظیمات نمایش» در همین صفحه ادغام شد. هر صفحهٔ اعضا یک ردیف بازشونده است و
     تب‌ها و نمودارهای داخلش به‌صورت جداگانه برای هر پلن روشن/خاموش می‌شوند. */
  let subsTab = 'access';
  const accOpen = new Set();
  let accQuery = '';
  let accToastT = 0;
  const ACX_SVG = {
    shield:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
    coin:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1.1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5"/><line x1="12" y1="6" x2="12" y2="8"/><line x1="12" y1="16" x2="12" y2="18"/></svg>',
    users:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    card:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
    search:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    lock:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  };
  /* آیکن هر صفحه = همان آیکن SVG منوی کناری (یکدست با طراحی و مستقل از فونت ایموجی دستگاه) */
  function acxIcon(id, fallback, svg){
    if (svg) return svg;
    const el = document.querySelector('#app .nav-item[data-page="' + id + '"] .ico');
    return el ? el.innerHTML : esc(fallback || '');
  }

  function pageSubs(){
    if (!requireAdminPage('اشتراک‌ها')) return;
    const v = $('#view');
    const TABS = [
      ['access', ACX_SVG.shield, 'ماتریس دسترسی', 'چه کسی چه چیزی را ببیند'],
      ['pricing', ACX_SVG.coin, 'قیمت و تخفیف', 'قیمت پایه و تخفیف مدت'],
      ['members', ACX_SVG.users, 'اشتراک یوزرها', 'ثبت، تمدید و وضعیت'],
    ];
    v.innerHTML = `
    <div class="glass gold-border acx-hero">
      <div class="acx-hero-top">
        <span class="acx-hero-ic">${ACX_SVG.card}</span>
        <div class="acx-hero-txt">
          <h3>${esc(L('nav.subs','اشتراک‌ها'))}</h3>
          <p>برای هر پلن تعیین کنید اعضا چه چیزی را ببینند؛ هر صفحه، هر تب و هر نمودار به‌صورت جداگانه.</p>
        </div>
      </div>
      <div class="acx-tabs" role="tablist" aria-label="بخش‌های اشتراک‌ها">
        ${TABS.map(t => `<button type="button" role="tab" class="acx-tab ${subsTab===t[0]?'on':''}" data-subs-tab="${t[0]}" aria-selected="${subsTab===t[0]}"><span class="i">${t[1]}</span><span><b>${t[2]}</b><small>${t[3]}</small></span></button>`).join('')}
      </div>
    </div>
    <div id="subs-pane"></div>`;
    v.querySelectorAll('[data-subs-tab]').forEach(b => b.addEventListener('click', () => { subsTab = b.dataset.subsTab; pageSubs(); }));
    const pane = $('#subs-pane');
    if (subsTab === 'pricing') renderSubPricing(pane);
    else if (subsTab === 'members') renderSubUserList(pane);
    else renderAccessMatrix(pane);
  }

  function renderAccessMatrix(host){
    if (!window.GA_SUB || !GA_SUB.ACCESS_TREE){ host.innerHTML = '<div class="glass">ماژول اشتراک بارگذاری نشده است.</div>'; return; }
    const SUB = GA_SUB;
    const fa = (n) => (window.Data && Data.fa) ? Data.fa(n) : String(n);
    const faN = (n) => (window.Data && Data.faNum) ? Data.faNum(n, 0) : String(n);
    host.innerHTML = `
    <div class="glass acx-panel">
      <div class="acx-bar">
        <div class="acx-search">${ACX_SVG.search}<input class="input" id="acx-q" type="search" placeholder="جستجوی صفحه، تب یا نمودار…" value="${esc(accQuery)}" aria-label="جستجو در ماتریس دسترسی"></div>
        <button type="button" class="btn sm ghost" id="acx-expand">باز کردن همه</button>
        <button type="button" class="btn sm ghost" id="acx-collapse">بستن همه</button>
      </div>
      <div class="acx-legend">
        <span><i class="lg on"></i> روشن</span>
        <span><i class="lg off"></i> خاموش</span>
        <span><i class="lg inh"></i> خاموش به‌خاطر صفحه/تب بالاتر</span>
        <span class="acx-note">${ACX_SVG.shield} مدیران همیشه همه‌چیز را می‌بینند • هر تغییر فوراً ذخیره و روی همهٔ دستگاه‌ها همگام می‌شود</span>
      </div>
      <div class="acx-scroll"><div class="acx-grid" id="acx-grid" role="table" aria-label="ماتریس دسترسی پلن‌ها"></div></div>
    </div>`;
    const grid = host.querySelector('#acx-grid');

    function descendants(n){ const out = []; (function w(k){ (k || []).forEach(c => { out.push(c); w(c.kids); }); })(n.kids); return out; }
    function leafCount(n, f){
      const d = descendants(n).filter(c => !(c.kids && c.kids.length));
      const on = f ? d.filter(c => SUB.featOn(f, c.id)).length : 0;
      return { total: d.length, on };
    }
    function matches(n){
      if (!accQuery) return true;
      const q = accQuery.trim().toLowerCase();
      return n.t.toLowerCase().indexOf(q) > -1 || descendants(n).some(c => c.t.toLowerCase().indexOf(q) > -1);
    }
    function selfMatch(n){ return !accQuery || n.t.toLowerCase().indexOf(accQuery.trim().toLowerCase()) > -1; }

    function draw(){
      const feats = SUB.loadFeatures();
      const plans = SUB.loadPlans();
      const allLeaves = []; SUB.walkTree(n => { if (!(n.kids && n.kids.length)) allLeaves.push(n); });
      const cols = SUB.PLAN_ORDER.length;
      grid.style.setProperty('--acx-cols', cols);
      let html = `<div class="acx-row acx-head" role="row">
        <div class="acx-cell acx-lbl" role="columnheader"><b>صفحه / بخش</b><small>${fa(SUB.ACCESS_TREE.length)} صفحه • ${fa(allLeaves.length)} آیتم قابل‌کنترل</small></div>
        ${SUB.PLAN_ORDER.map(c => {
          const p = plans[c] || {};
          const f = feats[c];
          const on = allLeaves.filter(n => SUB.featOn(f, n.id)).length;
          const pct = allLeaves.length ? Math.round(on / allLeaves.length * 100) : 0;
          return `<div class="acx-cell acx-plan" role="columnheader" data-plan-col="${c}">
            <div class="acx-plan-fa">${esc(p.nameFa || c)}</div>
            <div class="acx-plan-en">${esc(p.nameEn || c)}</div>
            <div class="acx-plan-price">${+p.monthly ? faN(+p.monthly) + ' <small>/ ماه</small>' : 'رایگان'}</div>
            <div class="acx-meter" title="${fa(on)} از ${fa(allLeaves.length)} آیتم روشن"><i style="width:${pct}%"></i></div>
            <div class="acx-plan-cnt">${fa(on)} / ${fa(allLeaves.length)}</div>
            <div class="acx-plan-bulk">
              <button type="button" data-bulk-plan="${c}" data-bulk-val="1" title="روشن کردن همه برای ${esc(p.nameEn || c)}">همه</button>
              <button type="button" data-bulk-plan="${c}" data-bulk-val="0" title="خاموش کردن همه برای ${esc(p.nameEn || c)}">هیچ</button>
            </div>
          </div>`;
        }).join('')}
      </div>`;

      SUB.ACCESS_TREE.forEach(page => {
        if (!matches(page)) return;
        const open = accOpen.has(page.id) || !!accQuery;
        const hasKids = !!(page.kids && page.kids.length);
        const tot = leafCount(page).total;
        html += row(page, 0, null, { open, hasKids, tot, feats });
        if (hasKids && open){
          page.kids.forEach(k => {
            if (accQuery && !matches(k) && !selfMatch(page)) return;
            const kHas = !!(k.kids && k.kids.length);
            html += row(k, 1, page, { hasKids: kHas, tot: kHas ? leafCount(k).total : 0, feats });
            if (kHas) k.kids.forEach(g => {
              if (accQuery && !selfMatch(g) && !selfMatch(k) && !selfMatch(page)) return;
              html += row(g, 2, k, { feats });
            });
          });
        }
      });
      grid.innerHTML = html;
      bind();
    }

    function row(n, lv, parent, o){
      const always = n.id === 'memberzone';
      const lbl = lv === 0
        ? `<button type="button" class="acx-toggle" data-acx-open="${n.id}" aria-expanded="${o.open ? 'true' : 'false'}" ${o.hasKids ? '' : 'disabled'}>
             <span class="acx-chev">${o.hasKids ? '▾' : '•'}</span><span class="acx-ic">${acxIcon(n.id, n.ic, n.svg)}</span>
             <span class="acx-t">${esc(n.t)}</span>${n.ext ? `<span class="acx-chip ghost" dir="ltr" title="اپ جداگانه با دیتابیس اختصاصی">${esc(n.ext.replace(/^https?:\/\//, ''))}</span>` : ''}
             ${o.hasKids ? `<span class="acx-chip">${fa(o.tot)} بخش</span>` : `<span class="acx-chip ghost">کل صفحه</span>`}
           </button>`
        : `<div class="acx-t2">${n.tab ? '<span class="acx-tabtag">تب</span>' : '<span class="acx-dot"></span>'}<span>${esc(n.t)}</span>${o.hasKids ? `<span class="acx-chip">${fa(o.tot)}</span>` : ''}</div>`;
      const cells = SUB.PLAN_ORDER.map(c => {
        const f = o.feats[c];
        if (always) {
          const lc = leafCount(n, f);
          return `<div class="acx-cell acx-sw" role="cell"><span class="acx-always" title="خانهٔ اعضا همیشه باز است؛ بخش‌های داخلش را جدا کنترل کنید">همیشه</span><small class="acx-sub">${fa(lc.on)}/${fa(lc.total)}</small></div>`;
        }
        const self = f[n.id] !== false;
        const inherited = parent && !SUB.featOn(f, parent.id);
        const lc = (o.hasKids || lv === 0) && o.tot ? leafCount(n, f) : null;
        const partial = lc && self && !inherited && lc.on < lc.total;
        return `<div class="acx-cell acx-sw ${inherited ? 'inh' : ''}" role="cell">
          <label class="acx-switch ${lv ? 'sm' : ''}" title="${inherited ? 'به‌خاطر خاموشی صفحه/تب بالاتر در این پلن دیده نمی‌شود' : esc(n.t) + ' — ' + c}">
            <input type="checkbox" data-acx-plan="${c}" data-acx-id="${n.id}" ${self ? 'checked' : ''} ${inherited ? 'disabled' : ''} aria-label="${esc(n.t)} برای ${c}">
            <span class="trk"></span>
          </label>
          ${lc ? `<small class="acx-sub ${partial ? 'part' : ''}">${fa(self && !inherited ? lc.on : 0)}/${fa(lc.total)}</small>` : ''}
        </div>`;
      }).join('');
      const bulk = always ? '' : `<span class="acx-rowbulk">
          <button type="button" data-row-id="${n.id}" data-row-val="1" title="روشن برای همهٔ پلن‌ها">✓</button>
          <button type="button" data-row-id="${n.id}" data-row-val="0" title="خاموش برای همهٔ پلن‌ها">✕</button>
        </span>`;
      return `<div class="acx-row lv${lv} ${lv === 0 && o.open ? 'open' : ''}" role="row" data-acx-row="${n.id}">
        <div class="acx-cell acx-lbl" role="rowheader">${lbl}${bulk}</div>${cells}</div>`;
    }

    function save(mut, msg){
      const all = SUB.loadFeatures();
      mut(all);
      SUB.saveFeatures(all);
      const sx = host.querySelector('.acx-scroll'); const keep = sx ? sx.scrollLeft : 0;
      draw();
      const sx2 = host.querySelector('.acx-scroll'); if (sx2) sx2.scrollLeft = keep;
      clearTimeout(accToastT);
      accToastT = setTimeout(() => APP.toast(msg || 'دسترسی پلن ذخیره شد ✓', 'green'), 120);
    }
    function setNode(f, id, val){
      if (val) {
        f[id] = true;
        /* روشن کردن یک بخش، والدهای خاموشش را هم روشن می‌کند تا واقعاً دیده شود */
        const parts = id.split('.');
        for (let i = 1; i < parts.length; i++) f[parts.slice(0, i).join('.')] = true;
      } else f[id] = false;
    }
    function bind(){
      grid.querySelectorAll('[data-acx-open]').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.acxOpen;
        if (accOpen.has(id)) accOpen.delete(id); else accOpen.add(id);
        draw();
      }));
      grid.querySelectorAll('[data-acx-plan]').forEach(inp => inp.addEventListener('change', () => {
        const pl = inp.dataset.acxPlan, id = inp.dataset.acxId, on = !!inp.checked;
        save(all => { all[pl] = all[pl] || {}; setNode(all[pl], id, on); });
      }));
      grid.querySelectorAll('[data-row-id]').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.rowId, on = b.dataset.rowVal === '1';
        save(all => SUB.PLAN_ORDER.forEach(c => { all[c] = all[c] || {}; setNode(all[c], id, on); }),
          on ? 'برای همهٔ پلن‌ها روشن شد ✓' : 'برای همهٔ پلن‌ها خاموش شد ✓');
      }));
      grid.querySelectorAll('[data-bulk-plan]').forEach(b => b.addEventListener('click', () => {
        const pl = b.dataset.bulkPlan, on = b.dataset.bulkVal === '1';
        const name = (SUB.loadPlans()[pl] || {}).nameEn || pl;
        const doIt = () => save(all => {
          const f = all[pl] = all[pl] || {};
          SUB.walkTree(n => { if (n.id !== 'memberzone') f[n.id] = on; });
          if (on) f.memberzone = true;
        }, on ? 'همه برای ' + name + ' روشن شد ✓' : 'همه برای ' + name + ' خاموش شد ✓');
        if (on) doIt();
        else confirmPop({ title:'خاموش کردن همهٔ بخش‌ها', itemName:'پلن ' + name, body:'اعضای این پلن فقط «بخش اعضا» را بدون محتوای داخلی خواهند دید.', confirmLabel:'بله، همه خاموش شود', onYes: doIt });
      }));
    }

    host.querySelector('#acx-expand').addEventListener('click', () => { SUB.ACCESS_TREE.forEach(n => { if (n.kids && n.kids.length) accOpen.add(n.id); }); draw(); });
    host.querySelector('#acx-collapse').addEventListener('click', () => { accOpen.clear(); draw(); });
    const q = host.querySelector('#acx-q');
    q.addEventListener('input', () => { accQuery = q.value; draw(); });
    draw();
  }

  /* قیمت پایهٔ یک‌ماه + تخفیف مدت (همان داده‌های قبلی، در تب جدا) */
  function renderSubPricing(host){
    const SUB = window.GA_SUB;
    if (!SUB){ host.innerHTML = '<div class="glass">ماژول اشتراک بارگذاری نشده است.</div>'; return; }
    const faN = (n) => (window.Data && Data.faNum) ? Data.faNum(n, 0) : String(n);
    const fa = (n) => (window.Data && Data.fa) ? Data.fa(n) : String(n);
    host.innerHTML = `
    <div class="grid cols-2 acx-price-grid">
      <div class="glass">
        <div class="card-head"><span class="ic">💰</span><h3>قیمت پایهٔ یک‌ماه</h3><span class="tag">تومان</span></div>
        <div id="sub-plan-prices"></div>
      </div>
      <div class="glass">
        <div class="card-head"><span class="ic">📆</span><h3>تخفیف مدت اشتراک</h3><span class="tag">۱ / ۳ / ۶ / ۱۲ ماه</span></div>
        <div id="sub-cycles"></div>
      </div>
    </div>`;
    function drawPrices(){
      const p = SUB.loadPlans();
      const box = host.querySelector('#sub-plan-prices');
      box.innerHTML = SUB.PLAN_ORDER.map(c => {
        const x = p[c];
        return `<div class="plan-price-row">
          <div><b>${esc(x.nameEn)}</b><small> — ${esc(x.nameFa)}</small></div>
          <input class="input" type="number" min="0" step="1" data-plan-price="${c}" value="${+x.monthly || 0}" style="width:100%;direction:ltr;text-align:center">
          <small>${faN(+x.monthly || 0)} / ماه</small>
        </div>`;
      }).join('');
      box.querySelectorAll('[data-plan-price]').forEach(inp => inp.addEventListener('change', () => {
        const all = SUB.loadPlans();
        all[inp.dataset.planPrice].monthly = Math.max(0, +inp.value || 0);
        SUB.savePlans(all);
        drawPrices(); drawCycles();
        APP.toast('قیمت پلن ذخیره شد ✓', 'green');
      }));
    }
    function drawCycles(){
      const box = host.querySelector('#sub-cycles');
      box.innerHTML = SUB.loadCycles().map(c => {
        const pr = SUB.priceOf('professional', c.months);
        return `<div class="plan-price-row">
          <div><b>${fa(c.months)} ماه</b></div>
          <input class="input" type="number" min="0" max="100" step="1" data-cyc="${c.months}" value="${+c.discount || 0}" style="width:100%;direction:ltr;text-align:center">
          <small>تخفیف٪ — نمونه Professional: ${faN(pr.pay)}</small>
        </div>`;
      }).join('');
      box.querySelectorAll('[data-cyc]').forEach(inp => inp.addEventListener('change', () => {
        const a = SUB.loadCycles().map(c => +c.months === +inp.dataset.cyc ? Object.assign({}, c, { discount: Math.max(0, Math.min(100, +inp.value || 0)) }) : c);
        SUB.saveCycles(a);
        drawCycles();
        APP.toast('تخفیف مدت ذخیره شد ✓', 'green');
      }));
    }
    drawPrices(); drawCycles();
  }

  function subActorHint(){
    try {
      const u = window.APP && APP.currentUser ? APP.currentUser() : '';
      const n = (APP.users && APP.users.label) ? APP.users.label(u) : u;
      return n ? ('ثبت‌کننده: ' + n) : '';
    } catch(e){ return ''; }
  }

  function openSubModal(uname, onSaved, opt){
    if (!window.GA_SUB) return;
    const SUB = GA_SUB;
    opt = opt || {};
    const mode = opt.mode || 'create';
    const editing = mode === 'edit' ? SUB.getById(opt.id) : null;
    if (mode === 'edit' && !editing){ APP.toast('این اشتراک پیدا نشد', 'red'); return; }
    const cur = SUB.view(uname);
    const live = editing ? SUB.viewRec(editing) : null;
    let m = $('#modal-edit');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-edit';
      m.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
      document.body.appendChild(m);
    }
    const selPlan = editing ? editing.plan : '';
    const selMonths = editing ? (+editing.billing_cycle || 1) : 1;
    const planOpts = SUB.PLAN_ORDER.map(c => {
      const p = SUB.loadPlans()[c];
      return `<option value="${c}" ${selPlan===c?'selected':''}>${esc(p.nameEn)} — ${esc(p.nameFa)}</option>`;
    }).join('');
    const cycOpts = SUB.loadCycles().map(c => `<option value="${c.months}" ${+selMonths===+c.months?'selected':''}>${D.fa(c.months)} ماه${c.discount? ' — '+D.fa(c.discount)+'٪ تخفیف':''}</option>`).join('');
    const title = mode === 'edit' ? 'ویرایش اشتراک' : 'ثبت اشتراک جدید';
    const hasLive = !!(cur && cur.sub && !cur.staff);
    const hint = mode === 'edit'
      ? ('دورهٔ انتخاب‌شده ویرایش می‌شود. ' + subActorHint())
      : (hasLive
          ? ('این یوزر الان اشتراک دارد؛ ثبت جدید یک دورهٔ تازه اضافه می‌کند و قبلی را عوض نمی‌کند. ' + subActorHint())
          : ('ثبت دستی بدون درگاه. ' + subActorHint()));
    m.innerHTML = `
    <div class="glass gold-border" style="width:min(480px,94vw);padding:22px;max-height:92vh;overflow:auto">
      <div class="card-head"><span class="ic">💳</span><h3>${esc(title)} — ${esc(uname)}</h3><span class="tag">${esc(mode==='edit'?(live?live.statusFa:''): (hasLive?'افزودن دوره':'جدید'))}</span>
        <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px">✕</button></div>
      <div class="plan-hint">${esc(hint)}</div>
      <div class="field-grid" style="margin-top:12px">
        <div class="span2"><label>پلن</label><select class="sel" id="sub-m-plan" style="width:100%">${planOpts}</select></div>
        <div class="span2"><label>مدت</label><select class="sel" id="sub-m-months" style="width:100%">${cycOpts}</select></div>
      </div>
      <div id="sub-m-price" class="plan-hint" style="margin-top:10px"></div>
      <div style="display:flex;gap:10px;margin-top:16px;justify-content:flex-end">
        <button class="btn sm ghost" id="sub-m-cancel">بستن</button>
        <button class="btn sm" id="sub-m-save">${mode==='edit'?'💾 ذخیره ویرایش':'💾 ثبت اشتراک جدید'}</button>
      </div>
    </div>`;
    m.style.display = 'flex';
    function preview(){
      const plan = $('#sub-m-plan').value;
      const months = +$('#sub-m-months').value || 1;
      const pr = SUB.priceOf(plan, months);
      const faN = (n) => D.faNum ? D.faNum(n, 0) : String(n);
      let line = 'مبلغ این دوره (ثبت دستی، بدون درگاه): ' + faN(pr.pay) + '  —  ماهانه ' + faN(pr.monthly) + ' × ' + D.fa(months) + ' × (۱−' + D.fa(pr.discount) + '٪)';
      const st = mode === 'edit' ? (editing.start_at || editing.start_date) : (SUB.nextStart ? SUB.nextStart(uname) : SUB.todayISO());
      const en = SUB.addMonthsISO(st, months);
      const a = new Date(String(st).length>10 ? st : String(st).slice(0,10)+'T12:00:00');
      const b = new Date(String(en).length>10 ? en : String(en).slice(0,10)+'T12:00:00');
      const nDays = Math.round((b - a) / 86400000);
      line += '  |  ماه شمسی: از ' + SUB.endFa(st) + ' تا ' + SUB.endFa(en) + ' (' + D.fa(nDays) + ' روز)';
      if (mode !== 'edit' && String(st).slice(0,10) > SUB.todayISO()) line += ' — به باقی‌مانده اضافه می‌شود';
      $('#sub-m-price').textContent = line;
    }
    $('#sub-m-plan').addEventListener('change', preview);
    $('#sub-m-months').addEventListener('change', preview);
    preview();
    $('#sub-m-cancel').addEventListener('click', () => m.style.display = 'none');
    $('#sub-m-save').addEventListener('click', () => {
      const recU = (window.APP && APP.users) ? APP.users.list().find(x => String(x.user).toLowerCase() === String(uname).toLowerCase()) : null;
      const plan = $('#sub-m-plan').value;
      const months = +$('#sub-m-months').value || 1;
      const start = mode === 'edit' ? (editing.start_at || editing.start_date || SUB.todayISO()) : (SUB.nextStart ? SUB.nextStart(uname) : SUB.todayISO());
      const endRaw = SUB.addMonthsISO(start, months);
      const end = String(endRaw).slice(0, 10);
      const st = plan === 'trial' ? 'trial' : 'active';
      if (mode === 'edit'){
        SUB.updateById(editing.id, { plan, billing_cycle: months, start_date: String(start).slice(0,10), end_date: end, start_at: String(start), end_at: String(endRaw), status: st, user_id: recU ? recU.id : editing.user_id });
        APP.toast('اشتراک ویرایش شد ✓', 'green');
      } else {
        SUB.assign(uname, { plan, months, user_id: recU ? recU.id : null, payment_status: 'manual' });
        APP.toast('اشتراک جدید برای «' + uname + '» ثبت شد ✓', 'green');
      }
      m.style.display = 'none';
      if (typeof onSaved === 'function') onSaved();
      try { if (window.APP && APP.currentUser) GA_SUB.paintSide(APP.currentUser()); } catch (e) {}
    });
    m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
  }

  function openSubStatusModal(uname, onSaved){
    if (!window.GA_SUB) return;
    const SUB = GA_SUB;
    let m = $('#modal-edit');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-edit';
      m.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
      document.body.appendChild(m);
    }
    function paint(){
      const hist = SUB.listOf(uname);
      const cur = SUB.view(uname);
      const staff = !!(SUB.isStaff && SUB.isStaff(uname));
      const rows = hist.length ? hist.map(s => {
        const v = SUB.viewRec(s);
        const evs = (s.events || []).slice().reverse().map(ev => {
          const act = ev.action === 'create' ? 'ثبت' : ev.action === 'edit' ? 'ویرایش' : ev.action === 'delete' ? 'حذف' : ev.action;
          return `<div class="sub-ev">${esc(act)} — ${esc(ev.byName || ev.by || '—')} — ${esc(SUB.atFa ? SUB.atFa(ev.at) : ev.at)}${ev.reason ? ' — دلیل: '+esc(ev.reason) : ''}</div>`;
        }).join('');
        const gone = !!(s.deleted_at || s.status === 'deleted');
        return `<tr class="${gone?'off-row':''}">
          <td><b style="color:var(--gold-l)">${esc(v.nameEn)}</b><div class="muted-sm">${D.fa(s.billing_cycle||1)} ماه</div></td>
          <td>${esc(v.startFa)}<div class="muted-sm">تا ${esc(v.endFa)}</div></td>
          <td><span class="chip ${gone?'red':(v.on?'green':'red')}">${esc(v.statusFa)}</span>${gone && s.delete_reason ? '<div class="muted-sm">دلیل: '+esc(s.delete_reason)+'</div>' : ''}</td>
          <td class="muted-sm">${esc(s.created_by_name || s.created_by || '—')}<div>${esc(SUB.atFa ? SUB.atFa(s.created_at) : (s.created_at||''))}</div></td>
          <td>
            ${gone ? '' : `<div class="row-actions">
              <button class="btn sm ghost" data-ed="${esc(s.id)}">✏️ ویرایش</button>
              <button class="btn sm danger" data-del="${esc(s.id)}">🗑 حذف</button>
            </div>`}
            <div class="sub-evs">${evs || '<span class="muted-sm">بدون رویداد</span>'}</div>
          </td>
        </tr>`;
      }).join('') : `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:16px">سابقه‌ای ثبت نشده</td></tr>`;
      m.innerHTML = `
      <div class="glass gold-border" style="width:min(860px,96vw);padding:22px;max-height:92vh;overflow:auto">
        <div class="card-head"><span class="ic">📋</span><h3>وضعیت اشتراک — ${esc(uname)}</h3>
          <span class="tag">${staff ? 'مدیر — بدون نیاز به اشتراک' : esc(cur.statusFa)}</span>
          <button type="button" class="btn sm ghost" id="sub-st-x" style="padding:2px 9px;font-size:15px">✕</button></div>
        <div class="plan-hint">${staff ? 'مدیران نیاز به اشتراک ندارند.' : ('وضعیت جاری: <b>'+esc(cur.nameEn)+'</b> — '+esc(cur.statusFa)+(cur.endFa && cur.endFa!=='—' ? ' — تمدید: '+esc(cur.endFa) : ''))}</div>
        <div class="form-section" style="margin-top:12px">سوابق اشتراک</div>
        <div style="overflow-x:auto"><table class="tbl"><thead><tr>
          <th>پلن</th><th>بازه</th><th>وضعیت</th><th>ثبت‌کننده</th><th>رویداد / عملیات</th>
        </tr></thead><tbody>${rows}</tbody></table></div>
        <div style="display:flex;gap:10px;margin-top:16px;justify-content:flex-end;flex-wrap:wrap">
          <button class="btn sm ghost" id="sub-st-close">بستن</button>
          <button class="btn sm" id="sub-st-add">➕ ثبت اشتراک جدید</button>
        </div>
      </div>`;
      m.style.display = 'flex';
      const close = () => { m.style.display = 'none'; };
      const x = m.querySelector('#sub-st-x'); if (x) x.onclick = close;
      const c = m.querySelector('#sub-st-close'); if (c) c.onclick = close;
      const add = m.querySelector('#sub-st-add');
      if (add) add.onclick = () => openSubModal(uname, () => { if (onSaved) onSaved(); paint(); }, { mode: 'create' });
      m.querySelectorAll('[data-ed]').forEach(b => b.addEventListener('click', () => {
        openSubModal(uname, () => { if (onSaved) onSaved(); paint(); }, { mode: 'edit', id: b.dataset.ed });
      }));
      m.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
        const reason = prompt('دلیل حذف این اشتراک را بنویس (الزامی):');
        if (reason == null) return;
        const r = SUB.softDelete(b.dataset.del, reason);
        if (!r.ok){ APP.toast(r.err || 'حذف نشد', 'red'); return; }
        APP.toast('اشتراک حذف شد — در سوابق مانده ✓', 'orange');
        if (onSaved) onSaved();
        try { if (window.APP && APP.currentUser) GA_SUB.paintSide(APP.currentUser()); } catch (e) {}
        paint();
      }));
    }
    paint();
    m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
  }

  function showPageDenied(label){
    const v = $('#view');
    if (v) v.innerHTML = '<div class="glass" style="padding:30px;text-align:center">🔒 دسترسی «' + esc(label || 'مدیریت') + '» مجاز نیست.</div>';
    return false;
  }
  function requireAdminPage(label){
    const U = window.APP && APP.users;
    if (U && APP.currentUser && U.isAdmin(APP.currentUser())) return true;
    return showPageDenied(label || 'مدیریت');
  }
  function requireMainPage(label){
    const U = window.APP && APP.users;
    if (U && APP.currentUser && U.isMain(APP.currentUser())) return true;
    return showPageDenied(label || 'مدیریت');
  }

  function renderSubUserList(host){
    if (!host) return;
    const U = window.APP && APP.users;
    if (!U){ host.innerHTML = '<div class="glass">لیست یوزر در دسترس نیست.</div>'; return; }
    const rows = U.list().filter(u => !(u.main || u.role === 'admin' || (window.GA_SUB && GA_SUB.isStaff && GA_SUB.isStaff(u.user))));
    host.innerHTML = `
    <div class="glass">
      <div class="card-head"><span class="ic">👤</span><h3>اشتراک یوزرها</h3><span class="tag">${D.fa(rows.length)} یوزر</span></div>
      <div class="plan-hint">ثبت اشتراک اگر دورهٔ قبلی باشد، دورهٔ تازه اضافه می‌کند. وضعیت اشتراک = سوابق، ویرایش و حذف (با دلیل).</div>
      <div style="overflow-x:auto;margin-top:10px"><table class="tbl"><thead><tr>
        <th>نام</th><th>یوزر</th><th>پلن</th><th>وضعیت</th><th>تمدید</th><th></th>
      </tr></thead><tbody>
        ${rows.map(u => {
          const staff = window.GA_SUB && GA_SUB.isStaff && GA_SUB.isStaff(u.user);
          const v = window.GA_SUB ? GA_SUB.view(u.user) : null;
          return `<tr class="${u.active?'':'off-row'}">
            <td><b>${esc(u.name || u.user)}</b> ${u.main?'<span class="chip gold">مدیر اصلی</span>': (u.role==='admin'?'<span class="chip gold">مدیر</span>':'')}</td>
            <td style="direction:ltr">${esc(u.user)}</td>
            <td>${staff ? '<b style="color:var(--gold-l)">فعال</b>' : (v ? '<b style="color:var(--gold-l)">'+esc(v.nameEn)+'</b>' : '—')}</td>
            <td>${staff ? '<span class="chip green">فعال</span>' : (v ? '<span class="chip '+(v.on?'green':'red')+'">'+esc(v.statusFa)+'</span>' : '—')}</td>
            <td>${staff ? '—' : (v && v.sub ? esc(v.endFa)+'<div class="muted-sm">'+(v.days<0?(D.fa(Math.abs(v.days))+' روز گذشته'):(D.fa(v.days)+' روز باقی'))+'</div>' : '—')}</td>
            <td><div class="row-actions">
              <button class="btn sm ghost" data-sub="${esc(u.user)}">💳 ثبت اشتراک</button>
              <button class="btn sm ghost" data-subst="${esc(u.user)}">📋 وضعیت اشتراک</button>
            </div></td>
          </tr>`;
        }).join('')}
      </tbody></table></div>
    </div>`;
    host.querySelectorAll('[data-sub]').forEach(b => b.addEventListener('click', () => openSubModal(b.dataset.sub, () => renderSubUserList(host), { mode:'create' })));
    host.querySelectorAll('[data-subst]').forEach(b => b.addEventListener('click', () => openSubStatusModal(b.dataset.subst, () => renderSubUserList(host))));
  }

  /* ═══════════════ صفحه: پلن مدیریت (تب‌ها) ═══════════════ */
  let mgmtTab = 'players';
  let kmlDraft = null; /* سطح ماژول: رندر دوبارهٔ تب، پیش‌نویس KML را نمی‌پاکد */
  let kmlReportState = null;
  let kmlCaptureGeneration = 0;
  let kmlEditCaptureGeneration = 0;
  const KML_CAPTURE_INFO = {
    sat: { icon:'🛰', title:'تصویر ماهواره‌ای', subtitle:'نمای واقعی زمین از بالا' },
    topo: { icon:'⛰', title:'تصویر توپوگرافی', subtitle:'پستی‌وبلندی و عوارض زمین' }
  };
  function kmlCount(value){
    const n = Math.max(0, Math.floor(Number(value) || 0));
    return D && D.fa ? D.fa(n) : String(n);
  }
  function kmlPercent(value){
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0;
  }
  function createKmlReportState(summary, hasBounds, canCapture){
    const notices = [];
    if (!summary.teesM) notices.push('تی‌باکس آقایان در فایل پیدا نشد؛ می‌توانید آن را بعداً در ویرایش زمین اضافه کنید.');
    if (!hasBounds) notices.push('محدودهٔ جغرافیایی برای ساخت تصویر ماهواره‌ای و توپوگرافی شناسایی نشد.');
    else if (!canCapture) notices.push('ابزار آماده‌سازی تصویر بارگذاری نشده است؛ تصویرها در این مرحله دریافت نمی‌شوند.');
    const unavailable = !hasBounds ? 'محدودهٔ لازم برای دریافت تصویر در فایل پیدا نشد.' : 'ابزار دریافت تصویر در دسترس نیست.';
    return {
      summary, notices,
      captures: {
        sat: { status:canCapture?'running':'unavailable', progress:0, message:canCapture?'در حال آماده‌سازی درخواست تصویر…':unavailable },
        topo: { status:canCapture?'pending':'unavailable', progress:0, message:canCapture?'پس از تصویر ماهواره‌ای شروع می‌شود.':unavailable }
      }
    };
  }
  function kmlStatMarkup(key, label, value){
    const n = Math.max(0, Math.floor(Number(value) || 0));
    const present = n > 0;
    return `<div class="mc-kml-stat ${present?'is-ok':'is-missing'}" data-kml-stat="${key}">
      <span class="mc-kml-stat-mark" aria-hidden="true">${present?'✓':'!'}</span>
      <span class="mc-kml-stat-copy"><b>${kmlCount(n)}</b><small>${label}</small></span>
    </div>`;
  }
  function kmlCaptureMarkup(mode, capture){
    const info = KML_CAPTURE_INFO[mode];
    const state = capture || { status:'pending', progress:0 };
    const kind = ['pending','running','done','error','unavailable'].indexOf(state.status) >= 0 ? state.status : 'pending';
    const labels = { pending:'در انتظار', running:'در حال دریافت', done:'تکمیل شد', error:'ناموفق', unavailable:'نامشخص' };
    const marks = { pending:'…', running:'↻', done:'✓', error:'!', unavailable:'—' };
    const defaultMessages = {
      pending: mode === 'sat' ? 'آمادهٔ شروع است.' : 'پس از تصویر ماهواره‌ای شروع می‌شود.',
      running: 'در حال دریافت و ترکیب کاشی‌های نقشه…',
      done: 'تصویر با موفقیت دریافت شد.',
      error: 'دریافت تصویر کامل نشد؛ فایل را دوباره انتخاب یا اتصال را بررسی کنید.',
      unavailable: 'محدودهٔ لازم برای دریافت تصویر در دسترس نیست.'
    };
    const pct = kind === 'done' ? 100 : kmlPercent(state.progress);
    const fill = kind === 'unavailable' ? 0 : pct;
    const percentText = kind === 'unavailable' ? '—' : kmlCount(pct) + '٪';
    const message = esc(state.message || defaultMessages[kind]);
    return `<article class="mc-kml-capture is-${kind}" data-kml-capture="${mode}" data-status="${kind}">
      <div class="mc-kml-capture-head">
        <span class="mc-kml-capture-icon" aria-hidden="true">${info.icon}</span>
        <span class="mc-kml-capture-title"><b>${info.title}</b><small>${info.subtitle}</small></span>
        <span class="mc-kml-stage-chip"><i aria-hidden="true">${marks[kind]}</i>${labels[kind]}</span>
      </div>
      <div class="mc-kml-progress" role="progressbar" aria-label="${info.title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${fill}" aria-valuetext="${percentText}"><span style="width:${fill}%"></span></div>
      <div class="mc-kml-capture-foot"><span>${message}</span><b>${percentText}</b></div>
    </article>`;
  }
  function renderKmlReportElement(el, state, showGuide){
    if (!el) return;
    el.className = 'mc-kml-report';
    if (!state){
      if (!showGuide){ el.innerHTML = ''; return; }
      el.innerHTML = `<div class="mc-kml-guide-icon" aria-hidden="true">KML</div>
        <div class="mc-kml-guide-copy"><b>گزارش و آماده‌سازی خودکار زمین</b>
          <span>پس از انتخاب فایل، شمار میدان‌ها و تی‌باکس‌ها تأیید می‌شود و تصاویر ماهواره‌ای و توپوگرافی به‌ترتیب آماده خواهند شد.</span>
          <details class="mc-kml-format"><summary>الگوی تشخیص اجزای فایل</summary><span><b dir="ltr">T.12 -260Y -Par4 -W</b> بانوان · <b dir="ltr">T.12 -260Y -Par4 -M</b> آقایان · <b dir="ltr">Hole 12</b> · <b dir="ltr">fairway 12</b>. تی بدون پسوند جنسیت، بانوان در نظر گرفته می‌شود.</span></details>
        </div>`;
      el.classList.add('is-guide');
      return;
    }
    if (state.error){
      el.innerHTML = `<div class="mc-kml-error-mark" aria-hidden="true">!</div><div class="mc-kml-error-copy"><b>خواندن فایل انجام نشد</b><span>${esc(state.message || 'فرمت و سلامت فایل را بررسی و دوباره انتخاب کنید.')}</span></div>`;
      el.classList.add('is-error');
      return;
    }
    const sm = state.summary || {};
    const notices = (state.notices || []).map(text => `<div class="mc-kml-notice">⚠ <span>${esc(text)}</span></div>`).join('');
    const captures = state.captures || {};
    el.innerHTML = `<div class="mc-kml-report-head">
        <div class="mc-kml-report-title"><span class="mc-kml-report-mark" aria-hidden="true">✓</span><span><b>گزارش فایل گوگل‌ارث</b><small>ساختار فایل با موفقیت خوانده شد</small></span></div>
        <span class="mc-kml-read-badge"><i aria-hidden="true">✓</i> فایل بررسی شد</span>
      </div>
      <div class="mc-kml-stats" aria-label="خلاصهٔ اجزای شناسایی‌شده">
        ${kmlStatMarkup('holes','میدان‌ها',sm.holes)}
        ${kmlStatMarkup('tees-f','تی‌باکس بانوان',sm.teesF)}
        ${kmlStatMarkup('tees-m','تی‌باکس آقایان',sm.teesM)}
        ${kmlStatMarkup('greens','حفره‌ها',sm.greens)}
        ${kmlStatMarkup('fairways','فروی‌ها',sm.fairways)}
      </div>
      ${notices ? `<div class="mc-kml-notices">${notices}</div>` : ''}
      <div class="mc-kml-capture-heading"><b>آماده‌سازی تصاویر زمین</b><span>هر مرحله پس از تکمیل با تیک سبز مشخص می‌شود.</span></div>
      <div class="mc-kml-captures">${kmlCaptureMarkup('sat',captures.sat)}${kmlCaptureMarkup('topo',captures.topo)}</div>`;
    el.classList.add('is-ready');
  }
  function renderCourseKmlReport(){ renderKmlReportElement($('#mc-kml-rep'), kmlReportState, true); }
  function pageMgmt(){
    if (!requireAdminPage('پنل مدیریت')) return;
    const v = $('#view');
    const tabs = [
      ['academy','🏛️',L('admin.academy','تنظیمات آکادمی')],
      ['players','👥',L('admin.players','بازیکنان')], ['courses','🗺️',L('admin.courses','زمین‌ها')], ['tournaments',PC_MEDALS.html(1),L('admin.tournaments','مسابقات')],
      ['programs','🎓',L('admin.programs','دوره‌ها')], ['results','⛳',L('admin.results','نتایج')], ['calendar','📅',L('admin.calendar','تقویم')],
      ['reception','🛎️',L('admin.reception','رسپشن')], ['contact','📞',L('admin.contact','تماس با ما')], ['info','ℹ️',L('admin.info','اطلاعات')], ['users','🔐',L('admin.users','یوزرها')],
      ['coins','🪙',L('admin.coins','درخواست سکه')], ['honor',PC_MEDALS.html(1,'lg'),L('admin.honor','رنک و آواتار')], ['shop','🛍️',L('admin.shop','فروشگاه آواتار')],
      ['battle','⚔️',L('admin.battle','نبرد میدان‌ها')], ['avatars','🌸',L('admin.avatars','سرزمین آواتارها')], ['labels','✏️',L('admin.labels','ویرایش آیتم‌ها')],
    ];
    v.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:18px">
      <div class="card-head"><span class="ic">⚙️</span><h3>${esc(L('nav.mgmt','پنل مدیریت'))} — ساخت، ویرایش، حذف</h3><span class="tag">Admin PRO</span>
        <button class="btn sm ghost" id="mgmt-reseed" title="حذف همهٔ داده و بارگذاری دوبارهٔ دادهٔ استاندارد فصل ۱۴۰۵ (بازیکنان، مسابقات، تمرین‌ها، دوره‌ها)">♻️ بازنشانی دادهٔ فصل ۱۴۰۵</button>
      </div>
      <div class="mgmt-tabs">
        ${tabs.map(([id,ic,n]) => { const pn = (id === 'coins' && window.AV) ? AV.pendingReqs().length : 0;
          return `<div class="mgmt-tab ${mgmtTab===id?'on':''}" data-tab="${id}">${ic} ${esc(n)}${pn ? ` <b style="color:#ffcf6b">(${D.fa(pn)})</b>` : ''}</div>`; }).join('')}
      </div>
    </div>
    <div id="mgmt-body"></div>`;
    $$('.mgmt-tab').forEach(t => t.addEventListener('click', () => { mgmtTab = t.dataset.tab; APP.go('mgmt'); }));
    const reseed = v.querySelector('#mgmt-reseed');
    if (reseed) reseed.addEventListener('click', () => {
      const _jy = (window.Data && D.jalaliInfo ? D.jalaliInfo(new Date()).yy : D.seasonYear);
      const _warn = (_jy !== D.seasonYear) ? '⚠️ توجه: سال جلالی جاری ' + D.fa(_jy) + ' است ولی دادهٔ بذر برای فصل ' + D.fa(D.seasonYear) + ' است — بازنشانی سایت را به محتوای فصل ' + D.fa(D.seasonYear) + ' برمی‌گرداند!\n\n' : '';
      const doReset = () => { try { D.seedSeason(true); APP.reloadData(); APP.go('mgmt'); mgmtTab = 'players'; APP.toast('دادهٔ فصل ۱۴۰۵ بازنشانی شد ✓', 'green'); }
        catch(e){ APP.toast('خطا در بازنشانی: ' + e.message, 'red'); } };
      confirmPop({ title:'بازنشانی کل فصل', itemName:'فصل ۱۴۰۵ — همهٔ داده', body: _warn + 'همهٔ دادهٔ فعلی (نتایج، دوره‌ها، زمین‌ها، بازیکنان سفارشی و…) حذف و دادهٔ استاندارد فصل ۱۴۰۵ دوباره بارگذاری می‌شود.', confirmLabel:'بله، بازنشانی شود', onYes: doReset });
    });
    renderMgmtTab();
  }

  function renderMgmtTab(){
    const body = $('#mgmt-body'); if (!body) return;
    if (mgmtTab === 'academy') mgmtAcademy(body);
    else if (mgmtTab === 'players') mgmtPlayers(body);
    else if (mgmtTab === 'courses') mgmtCourses(body);
    else if (mgmtTab === 'tournaments') mgmtTournaments(body);
    else if (mgmtTab === 'programs') mgmtPrograms(body);
    else if (mgmtTab === 'results') mgmtResults(body);
    else if (mgmtTab === 'calendar') mgmtCalendar(body);
    else if (mgmtTab === 'coins') mgmtCoins(body);
    else if (mgmtTab === 'honor') mgmtHonor(body);
    else if (mgmtTab === 'shop') { if (window.SHOP && SHOP.renderAdmin) SHOP.renderAdmin(body); else mgmtShop(body); }
    else if (mgmtTab === 'reception') mgmtReception(body);
    else if (mgmtTab === 'contact') mgmtContact(body);
    else if (mgmtTab === 'info') mgmtInfo(body);
    else if (mgmtTab === 'users') mgmtUsers(body);
    else if (mgmtTab === 'battle') mgmtBattle(body);
    else if (mgmtTab === 'avatars') mgmtAvatarLand(body);
    else if (mgmtTab === 'labels') mgmtLabels(body);
  }


  function mgmtAcademy(body){
    const B = (window.GA_BRAND && GA_BRAND.get()) || {};
    const logo = (window.GA_BRAND && GA_BRAND.logoUrl()) || 'assets/puttclub_logo.webp';
    const fav = (window.GA_BRAND && GA_BRAND.faviconUrl()) || 'assets/puttclub_favicon.webp';
    const field = (id, lab, val, extra) =>
      '<label style="display:block;margin:0 0 4px"><span style="display:block;font-size:11.5px;color:var(--muted);margin-bottom:5px">' + lab + '</span>' +
      '<input id="' + id + '" class="inp" value="' + esc(val || '') + '" ' + (extra || '') + ' style="width:100%"></label>';
    const fx = (B.lobbyFocusX != null && B.lobbyFocusX !== '') ? Math.max(0, Math.min(100, +B.lobbyFocusX)) : 50;
    const fy = (B.lobbyFocusY != null && B.lobbyFocusY !== '') ? Math.max(0, Math.min(100, +B.lobbyFocusY)) : 50;
    body.innerHTML =
      '<div class="glass gold-border" style="margin-bottom:16px;padding:18px 20px">' +
        '<div class="card-head"><span class="ic">🏛️</span><b>پوستهٔ آکادمی</b></div>' +
        '<p style="color:var(--muted);font-size:13px;line-height:1.9;margin:8px 0 0">نام، لوگو، دامنه، ایمیل برند، فاویکن، پس‌زمینهٔ ورود و حروف افتتاحیه از اینجا عوض می‌شود. منطق گلف ثابت می‌ماند — همین پنل را می‌توان برای باشگاه دیگر هم پوشاند.</p>' +
      '</div>' +
      '<div class="glass" style="padding:18px 20px;margin-bottom:14px">' +
        '<div style="font-weight:800;margin-bottom:14px">نام و هویت</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px 16px">' +
          field('ac-nameFa','نام فارسی', B.nameFa) +
          field('ac-nameShortFa','نام کوتاه فارسی', B.nameShortFa) +
          field('ac-nameEn','نام انگلیسی', B.nameEn) +
          field('ac-nameShortEn','نام کوتاه انگلیسی (سایدبار)', B.nameShortEn) +
          field('ac-loginTitle','عنوان صفحهٔ ورود', B.loginTitle) +
          field('ac-letters','حروف افتتاحیه (لاتین، بدون فاصله)', B.letters, 'dir="ltr"') +
          field('ac-domain','دامنه', B.domain, 'dir="ltr"') +
          field('ac-email','ایمیل برند', B.email, 'dir="ltr"') +
          field('ac-instagram','اینستاگرام (بدون @)', B.instagram, 'dir="ltr"') +
        '</div>' +
      '</div>' +
      '<div class="glass" style="padding:18px 20px;margin-bottom:14px">' +
        '<div style="font-weight:800;margin-bottom:12px">تصاویر برند</div>' +
        '<div style="display:flex;gap:28px;flex-wrap:wrap;align-items:flex-start">' +
          '<div><div style="font-size:12px;color:var(--muted);margin-bottom:6px">لوگو</div>' +
            '<img id="ac-logo-prev" src="' + esc(logo) + '" alt="" style="width:88px;height:88px;border-radius:50%;object-fit:cover;border:2px solid var(--gold,#d4af37)">' +
            '<div style="margin-top:8px"><input type="file" id="ac-logo" accept="image/*"></div></div>' +
          '<div><div style="font-size:12px;color:var(--muted);margin-bottom:6px">فاویکن</div>' +
            '<img id="ac-fav-prev" src="' + esc(fav) + '" alt="" style="width:48px;height:48px;border-radius:8px;object-fit:cover;border:1px solid rgba(212,175,55,.4)">' +
            '<div style="margin-top:8px"><input type="file" id="ac-fav" accept="image/*"></div></div>' +
          '<div><div style="font-size:12px;color:var(--muted);margin-bottom:6px">پس‌زمینه ورود</div>' +
            '<img id="ac-bg-prev" src="' + esc(B.loginBg || "assets/login_bg.webp") + '" alt="" style="width:160px;height:90px;border-radius:10px;object-fit:cover;border:1px solid rgba(255,255,255,.12)">' +
            '<div style="margin-top:8px"><input type="file" id="ac-bg" accept="image/*"></div></div>' +
          '<div><div style="font-size:12px;color:var(--muted);margin-bottom:6px">صفحهٔ اول — رسپشن (دسکتاپ)</div>' +
            '<img id="ac-lobby-prev" src="' + esc(B.lobbyBg || "assets/lobby_bg_v3.webp") + '" alt="" style="width:160px;height:90px;border-radius:10px;object-fit:cover;border:1px solid rgba(255,255,255,.12)">' +
            '<div style="margin-top:8px"><input type="file" id="ac-lobby" accept="image/*"></div></div>' +
          '<div><div style="font-size:12px;color:var(--muted);margin-bottom:6px">صفحهٔ اول — موبایل (اختیاری)</div>' +
            '<img id="ac-lobby-m-prev" src="' + esc(B.lobbyBgMobile || B.lobbyBg || "assets/lobby_bg_v3.webp") + '" alt="" style="width:90px;height:140px;border-radius:10px;object-fit:cover;object-position:' + fx + '% ' + fy + '%;border:1px solid rgba(255,255,255,.12)">' +
            '<div style="margin-top:8px"><input type="file" id="ac-lobby-m" accept="image/*"></div>' +
            '<div style="font-size:10.5px;color:var(--muted);margin-top:6px;max-width:160px;line-height:1.6">خالی = همان تصویر دسکتاپ با برش زیر</div></div>' +
        '</div>' +
        '<div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)">' +
          '<div style="font-weight:700;margin-bottom:6px">نمایش روی موبایل — کدام قسمت تصویر</div>' +
          '<div style="font-size:11.5px;color:var(--muted);margin-bottom:10px;line-height:1.7">اگر تصویر جدا نگذارید، با این اسلایدر بگویید خانم رسپشن کجای عکس وسط قاب باشد.</div>' +
          '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center">' +
            '<div id="ac-lobby-crop" style="width:110px;height:196px;border-radius:14px;border:1px solid rgba(212,175,55,.35);background-size:cover;background-image:url(' + esc(B.lobbyBgMobile || B.lobbyBg || "assets/lobby_bg_v3.webp") + ');background-position:' + fx + '% ' + fy + '%"></div>' +
            '<div style="flex:1;min-width:220px">' +
              '<label style="display:block;font-size:12px;margin-bottom:8px">افقی <b id="ac-fx-v">' + fx + '</b>٪' +
              '<input id="ac-fx" type="range" min="0" max="100" value="' + fx + '" style="width:100%;margin-top:4px"></label>' +
              '<label style="display:block;font-size:12px">عمودی <b id="ac-fy-v">' + fy + '</b>٪' +
              '<input id="ac-fy" type="range" min="0" max="100" value="' + fy + '" style="width:100%;margin-top:4px"></label>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<button class="btn gold" id="ac-save">💾 ذخیره پوسته</button>' +
        '<button class="btn" id="ac-reset">بازگشت به پیش‌فرض پات‌کلاب</button>' +
      '</div>';

    const pending = {};
    function readImg(file, max, quality, cb){
      if (!file) return;
      if (file.size > 25 * 1024 * 1024){ APP.toast('حجم فایل زیاد است (حداکثر ۲۵ مگابایت)', 'red'); return; }
      /* IMG_FIT_V1 — هر قالبی؛ اگر مرورگر WebP نسازد، JPEG. هرگز رد نمی‌شود. */
      const fit = (window.PC_IMG_FIT && PC_IMG_FIT.fit);
      if (!fit){ APP.toast('ماژول تبدیل عکس بارگذاری نشده است؛ صفحه را تازه کنید.', 'red'); return; }
      fit(file, { max: max || 1400, quality: quality || .9, maxBytes: 1500000 }).then(res => {
        if (!res || !res.url){ APP.toast('تصویر خوانده نشد', 'red'); return; }
        cb(res.url, res);
        if (res.note && !/WebP$/.test(res.note)) APP.toast(res.note, 'orange');
      }, () => APP.toast('فایل تصویر خوانده نشد', 'red'));
    }
    $('#ac-logo').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      readImg(f, 512, 0.9, u => { pending.logo = u; $('#ac-logo-prev').src = u; });
    });
    $('#ac-fav').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      readImg(f, 128, 0.96, u => { pending.favicon = u; $('#ac-fav-prev').src = u; });
    });
    $('#ac-bg').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      readImg(f, 1400, 0.86, u => { pending.loginBg = u; $('#ac-bg-prev').src = u; });
    });
    $('#ac-lobby').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      readImg(f, 1600, 0.86, u => { pending.lobbyBg = u; $('#ac-lobby-prev').src = u; syncCrop(); });
    });
    $('#ac-lobby-m').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      readImg(f, 1400, 0.86, u => { pending.lobbyBgMobile = u; $('#ac-lobby-m-prev').src = u; syncCrop(); });
    });
    function cropSrc(){ return pending.lobbyBgMobile || pending.lobbyBg || B.lobbyBgMobile || B.lobbyBg || 'assets/lobby_bg_v3.webp'; }
    function syncCrop(){
      const box = $('#ac-lobby-crop'); if (!box) return;
      const x = $('#ac-fx') ? $('#ac-fx').value : 50;
      const y = $('#ac-fy') ? $('#ac-fy').value : 50;
      box.style.backgroundImage = 'url(' + cropSrc() + ')';
      box.style.backgroundPosition = x + '% ' + y + '%';
      box.style.backgroundSize = 'cover';
      if ($('#ac-fx-v')) $('#ac-fx-v').textContent = x;
      if ($('#ac-fy-v')) $('#ac-fy-v').textContent = y;
    }
    ['ac-fx','ac-fy'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', syncCrop);
    });
    $('#ac-save').addEventListener('click', () => {
      if (!window.GA_BRAND){ APP.toast('ماژول پوسته بار نشده', 'red'); return; }
      const letters = ($('#ac-letters').value || '').replace(/\s+/g, '').toUpperCase().slice(0, 16);
      GA_BRAND.save(Object.assign({
        nameFa: $('#ac-nameFa').value.trim(),
        nameShortFa: $('#ac-nameShortFa').value.trim(),
        nameEn: $('#ac-nameEn').value.trim(),
        nameShortEn: $('#ac-nameShortEn').value.trim(),
        loginTitle: $('#ac-loginTitle').value.trim(),
        letters: letters,
        domain: $('#ac-domain').value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, ''),
        email: $('#ac-email').value.trim(),
        instagram: (function(){
          let s = $('#ac-instagram').value.trim().replace(/^@/, '');
          s = s.replace(/^https?:\/\//i,'').replace(/^www\./i,'');
          const m = s.match(/instagram\.com\/([^/?#]+)/i);
          if (m) s = m[1];
          s = s.replace(/\/+$/,'').split('?')[0];
          return s;
        })(),
        lobbyFocusX: +(($('#ac-fx') && $('#ac-fx').value) || 50),
        lobbyFocusY: +(($('#ac-fy') && $('#ac-fy').value) || 50)
      }, pending));
      APP.toast('پوسته ذخیره شد. اگر دستگاه دیگری کش قدیمی دارد، هاردریفرش کنید.', 'gold');
    });
    $('#ac-reset').addEventListener('click', () => {
      const doReset = () => { GA_BRAND.reset(); mgmtAcademy(body); APP.toast('پوسته به پات‌کلاب برگشت', 'gold'); };
      confirmPop({ title:'بازنشانی برند', itemName:'هویت پیش‌فرض پات‌کلاب', body:'لوگو و نام سفارشی پاک می‌شود.', danger:false, confirmLabel:'بله، برگرد', onYes: doReset });
    });
  }

  /* ═══════════════ نبرد میدان‌ها: مدیریت تیم‌ها و جدال‌های تیمی ═══════════════ */
  function mgmtBattle(body){
    const B = window.Battle;
    if (!B){ body.innerHTML = '<div class="glass" style="color:#ff8f82">ماژول نبرد بارگذاری نشده است.</div>'; return; }
    let data = B.ensure();
    const settings = data.settings;
    const teams = data.teams;

    function activePlayers(){
      try { return D.playerRows().filter(p => p.active); } catch(e){ return []; }
    }
    function teamSel(sel){
      return teams.map(t => `<option value="${t.id}" ${sel===t.id?'selected':''}>${esc((t.icon||'')+' '+(t.name||''))}</option>`).join('');
    }

    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">⚔️</span><h3>${esc(L('admin.battle','نبرد میدان‌ها'))} — مدیریت تیم‌ها و جدال‌های تیمی</h3><span class="tag">Team Battle</span></div>
      <div class="form-section" style="margin-top:10px">🎛 تنظیمات امتیازدهی</div>
      <div class="field-grid">
        <div><label>امتیاز برد (جدول تیمی)</label><input class="input" id="bt-win" type="number" min="0" value="${+settings.winPts||0}"></div>
        <div><label>امتیاز مساوی</label><input class="input" id="bt-draw" type="number" min="0" value="${+settings.drawPts||0}"></div>
        <div><label>امتیاز باخت</label><input class="input" id="bt-loss" type="number" min="0" value="${+settings.lossPts||0}"></div>
        <div><label>امتیاز فصلِ هر بازیکن — برد</label><input class="input" id="bt-swin" type="number" min="0" value="${+settings.seasonWinPts||0}"></div>
        <div><label>امتیاز فصل — مساوی</label><input class="input" id="bt-sdraw" type="number" min="0" value="${+settings.seasonDrawPts||0}"></div>
        <div><label>امتیاز فصل — باخت</label><input class="input" id="bt-sloss" type="number" min="0" value="${+settings.seasonLossPts||0}"></div>
        <div class="span2"><label class="lbl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="bt-season" ${settings.seasonEnabled?'checked':''}> نتایج نبرد روی امتیاز/رنک فصلِ بازیکنان اثر بگذارد</label></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
        <button class="btn sm" id="bt-settings-save">💾 ذخیره تنظیمات</button>
        <button class="btn sm ghost" id="bt-reset">♻️ بازنشانی نمونه‌ی تیم‌ها</button>
      </div>
    </div>

    <div class="glass" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">🛡️</span><h3>تیم‌ها</h3><span class="tag">${D.fa(teams.length)} تیم</span>
        <button class="btn sm" id="bt-add-team" style="margin-right:auto">➕ تیم جدید</button>
      </div>
      <div id="bt-team-list" style="margin-top:10px"></div>
    </div>

    <div class="glass">
      <div class="card-head"><span class="ic">⚔️</span><h3>جدال‌های رودررو</h3><span class="tag">${D.fa(data.matches.length)} جدال</span></div>
      <div class="form-section" style="margin-top:10px">➕ ثبت جدال جدید</div>
      <div class="field-grid">
        <div><label>تیم میزبان</label><select class="sel" id="bt-m-home" style="width:100%">${teamSel('')}</select></div>
        <div><label>تیم مهمان</label><select class="sel" id="bt-m-away" style="width:100%">${teamSel('')}</select></div>
        <div><label>تاریخ (شمسی)</label><div id="bt-m-date"></div></div>
        <div><label>ساعت</label><input class="input" id="bt-m-time" type="time" style="width:100%"></div>
        <div class="span2"><label class="lbl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="bt-m-counted" checked> این جدال در رنک/امتیاز فصل شمرده شود</label></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:12px">
        <button class="btn sm" id="bt-add-match">⚔️ ثبت جدال</button>
      </div>
      <div id="bt-match-list" style="margin-top:14px"></div>
    </div>`;

    if (window.JDate && $('#bt-m-date')) JDate.render($('#bt-m-date'), { value: D.todayISO(), onChange(){} });

    function renderTeamList(){
      const box = $('#bt-team-list'); if (!box) return;
      const dt = B.ensure();
      box.innerHTML = dt.teams.length ? dt.teams.map(t => {
        const act = (t.members||[]).map(B.nameOf).join('، ') || '— بدون بازیکن';
        return `<div class="bt-item" style="display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line-soft);border-radius:13px;margin-bottom:9px;background:rgba(255,255,255,.03)">
          <span style="font-size:26px">${esc(t.icon||'')}</span>
          <div style="flex:1;min-width:0">
            <div style="font-size:14.5px;font-weight:900;color:${esc(t.color||'#fff')}">${esc(t.name||'')}</div>
            <div style="font-size:11px;color:var(--muted);margin-top:2px">${D.fa((t.members||[]).length)} بازیکن • ${esc(act)}</div>
          </div>
          <button class="btn sm ghost" data-btteam="${t.id}" title="ویرایش">✏️</button>
          <button class="btn sm ghost" data-btdel="${t.id}" title="حذف">🗑</button>
        </div>`;
      }).join('') : '<div style="color:var(--muted);font-size:12px;padding:8px">تیمی ساخته نشده است.</div>';
      box.querySelectorAll('[data-btteam]').forEach(b => b.addEventListener('click', () => battleTeamModal(b.dataset.btteam)));
      box.querySelectorAll('[data-btdel]').forEach(b => b.addEventListener('click', () => {
        const doDelete = () => { B.deleteTeam(b.dataset.btdel); B.refresh(); refreshBattle(); };
        confirmPop({ title:'حذف تیم', itemName: t.name, body:'جدال‌های وابسته هم حذف می‌شوند.', confirmLabel:'بله، حذف شود', onYes: doDelete });
      }));
    }
    function renderMatchList(){
      const box = $('#bt-match-list'); if (!box) return;
      const dt = B.ensure();
      const matches = dt.matches.slice().sort((a,b) => (b.date||'').localeCompare(a.date||''));
      box.innerHTML = matches.length ? matches.map(m => {
        if (!m.home || !m.away) return '';
        const res = m.status==='done' && m.winner ? `${D.faNum(m.homeScore,0)} - ${D.faNum(m.awayScore,0)} (${m.winner==='home'?'میزبان':m.winner==='away'?'مهمان':'مساوی'})` : 'برنامه‌ریزی‌شده';
        return `<div class="bt-item" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line-soft);border-radius:13px;margin-bottom:9px;background:rgba(255,255,255,.03)">
          <div style="flex:1;min-width:0;font-size:12.5px">${esc(B.teamIcon(m.home))} <b style="color:${esc(B.teamColor(m.home))}">${esc(B.teamName(m.home))}</b>
            <span class="chip gold">VS</span> ${esc(B.teamIcon(m.away))} <b style="color:${esc(B.teamColor(m.away))}">${esc(B.teamName(m.away))}</b></div>
          <div style="font-size:11px;color:var(--muted);direction:ltr">${esc(m.counted===false?'بدون اثر فصل':'اثر فصل')}</div>
          <span class="chip ${m.status==='done'?'green':'orange'}">${res}</span>
          <button class="btn sm ghost" data-btmatch="${m.id}" title="نتیجه/ویرایش">🎯</button>
          <button class="btn sm ghost" data-bmdel="${m.id}" title="حذف">🗑</button>
        </div>`;
      }).join('') : '<div style="color:var(--muted);font-size:12px;padding:8px">جدالی ثبت نشده است.</div>';
      box.querySelectorAll('[data-btmatch]').forEach(b => b.addEventListener('click', () => battleMatchModal(b.dataset.btmatch)));
      box.querySelectorAll('[data-bmdel]').forEach(b => b.addEventListener('click', () => {
        B.deleteMatch(b.dataset.bmdel); B.refresh(); refreshBattle();
      }));
    }
    function refreshBattle(){
      APP.reloadData(); APP.go('mgmt'); mgmtTab = 'battle';
    }

    /* ── مودال تیم ── */
    function battleTeamModal(id){
      const d = B.ensure();
      const t = id ? d.teams.find(x => x.id === id) : null;
      let m = $('#modal-battle');
      if (!m){
        m = document.createElement('div'); m.id = 'modal-battle';
        m.style.cssText = 'position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
        document.body.appendChild(m);
        m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
      }
      const act = activePlayers();
      const members = t ? (t.members||[]).slice() : [];
      m.innerHTML = `
      <div class="glass gold-border" style="width:min(620px,94vw);padding:22px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch">
        <div class="card-head"><span class="ic">🛡️</span><h3>${t?'ویرایش تیم':'تیم جدید'}</h3><span class="tag">${t?esc(t.name):'Team'}</span> <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px;line-height:1.4">✕</button></div>
        <div class="field-grid" style="margin-top:12px">
          <div><label>نام تیم</label><input class="input" id="tm-name" style="width:100%" value="${t?esc(t.name):''}"></div>
          <div><label>آیکن</label><input class="input" id="tm-icon" style="width:100%" value="${t?esc(t.icon):'⚔️'}"></div>
          <div><label>رنگ</label><input class="input" id="tm-color" type="color" style="width:100%;height:38px" value="${t?esc(t.color):'#D4AF37'}"></div>
        </div>
        <div class="form-section" style="margin-top:10px">👥 بازیکنان تیم (دابل‌کلیک برای افزودن/حذف) — ${D.fa(members.length)} نفر</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <div style="font-size:11px;color:var(--muted);margin-bottom:5px">بازیکنان موجود</div>
            <input class="input" id="tm-search" placeholder="جست‌وجو…" style="width:100%;margin-bottom:6px">
            <div id="tm-all" class="rp-list" style="max-height:200px;overflow:auto"></div>
          </div>
          <div>
            <div style="font-size:11px;color:var(--muted);margin-bottom:5px">اعضای تیم</div>
            <div id="tm-part" class="rp-list" style="max-height:200px;overflow:auto"></div>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:16px;justify-content:flex-end">
          <button class="btn sm ghost" id="tm-cancel">انصراف</button>
          <button class="btn sm" id="tm-save">💾 ذخیره</button>
        </div>
      </div>`;
      m.style.display = 'flex';
      const allBox = m.querySelector('#tm-all'), partBox = m.querySelector('#tm-part'), qbox = m.querySelector('#tm-search');
      const nameOf = pid => { const x = act.find(p => p.pid === +pid); return x ? x.name : B.nameOf(pid); };
      function paint(){
        const q = (qbox.value || '').trim();
        const partSet = new Set(members);
        allBox.innerHTML = act.filter(p => !partSet.has(p.pid) && (!q || p.name.includes(q))).map(p => `<div class="rp-item" data-pid="${p.pid}">${esc(p.name)}</div>`).join('') || '<div style="color:var(--muted);font-size:12px;padding:8px">—</div>';
        partBox.innerHTML = members.map(pid => `<div class="rp-item sel" data-pid="${pid}">${esc(nameOf(pid))}</div>`).join('') || '<div style="color:var(--muted);font-size:12px;padding:8px">—</div>';
      }
      allBox.addEventListener('dblclick', e => { const it = e.target.closest('.rp-item'); if (!it) return; members.push(+it.dataset.pid); paint(); });
      partBox.addEventListener('dblclick', e => { const it = e.target.closest('.rp-item'); if (!it) return; members.splice(members.indexOf(+it.dataset.pid),1); paint(); });
      qbox.addEventListener('input', paint);
      paint();
      m.querySelector('#tm-cancel').addEventListener('click', () => m.style.display = 'none');
      m.querySelector('#tm-save').addEventListener('click', () => {
        const name = (m.querySelector('#tm-name').value || '').trim();
        if (!name){ APP.toast('نام تیم را وارد کنید', 'red'); return; }
        const patch = { name, icon: m.querySelector('#tm-icon').value || '⚔️', color: m.querySelector('#tm-color').value || '#D4AF37', members };
        if (t) B.updateTeam(t.id, patch); else B.addTeam(patch);
        B.refresh(); m.style.display = 'none'; refreshBattle();
        APP.toast(t?'تیم ویرایش شد ✓':'تیم جدید ثبت شد ✓', 'green');
      });
    }

    /* ── مودال جدال: تعریف + ثبت نتیجه ── */
    function battleMatchModal(id){
      const d = B.ensure();
      const mm = d.matches.find(x => x.id === id);
      if (!mm || !mm.home || !mm.away){ APP.toast('جدال معتبر نیست', 'red'); return; }
      let m = $('#modal-battle2');
      if (!m){
        m = document.createElement('div'); m.id = 'modal-battle2';
        m.style.cssText = 'position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
        document.body.appendChild(m);
        m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
      }
      m.innerHTML = `
      <div class="glass gold-border" style="width:min(560px,94vw);padding:22px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch">
        <div class="card-head"><span class="ic">🎯</span><h3>نتیجهٔ جدال — ${esc(B.teamName(mm.home))} در برابر ${esc(B.teamName(mm.away))}</h3><span class="tag">${mm.status==='done'?'ثبت‌شده':'برنامه'}</span> <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px;line-height:1.4">✕</button></div>
        <div class="field-grid" style="margin-top:12px">
          <div><label>برنده</label><select class="sel" id="bm-winner" style="width:100%">
            <option value="" ${!mm.winner?'selected':''}>— انتخاب —</option>
            <option value="home" ${mm.winner==='home'?'selected':''}>${esc(B.teamName(mm.home))} (میزبان)</option>
            <option value="away" ${mm.winner==='away'?'selected':''}>${esc(B.teamName(mm.away))} (مهمان)</option>
            <option value="draw" ${mm.winner==='draw'?'selected':''}>مساوی</option>
          </select></div>
          <div><label>امتیاز میزبان</label><input class="input" id="bm-hs" type="number" min="0" value="${mm.homeScore!=null?mm.homeScore:''}"></div>
          <div><label>امتیاز مهمان</label><input class="input" id="bm-as" type="number" min="0" value="${mm.awayScore!=null?mm.awayScore:''}"></div>
          <div class="span2"><label class="lbl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="bm-counted" ${mm.counted!==false?'checked':''}> این جدال در رنک/امتیاز فصل شمرده شود</label></div>
        </div>
        <div style="display:flex;gap:10px;margin-top:16px;justify-content:flex-end">
          <button class="btn sm ghost" id="bm-cancel">انصراف</button>
          <button class="btn sm" id="bm-save">💾 ثبت نتیجه</button>
        </div>
      </div>`;
      m.style.display = 'flex';
      m.querySelector('#bm-cancel').addEventListener('click', () => m.style.display = 'none');
      m.querySelector('#bm-save').addEventListener('click', () => {
        const winner = m.querySelector('#bm-winner').value;
        if (!winner){ APP.toast('برنده را انتخاب کنید', 'red'); return; }
        const hs = +(m.querySelector('#bm-hs').value||0), as = +(m.querySelector('#bm-as').value||0);
        B.updateMatch(id, { winner, status:'done', homeScore:hs, awayScore:as, counted: m.querySelector('#bm-counted').checked });
        B.refresh(); m.style.display = 'none'; refreshBattle();
        APP.toast('نتیجهٔ جدال ثبت شد — امتیاز فصل به‌روز شد ✓', 'green');
      });
    }

    /* ── رویدادهای اصلی ── */
    $('#bt-settings-save').addEventListener('click', () => {
      B.saveSettings({
        winPts:+($('#bt-win').value||0), drawPts:+($('#bt-draw').value||0), lossPts:+($('#bt-loss').value||0),
        seasonWinPts:+($('#bt-swin').value||0), seasonDrawPts:+($('#bt-sdraw').value||0), seasonLossPts:+($('#bt-sloss').value||0),
        seasonEnabled: $('#bt-season').checked,
      });
      B.refresh(); refreshBattle(); APP.toast('تنظیمات نبرد ذخیره شد ✓', 'green');
    });
    $('#bt-reset').addEventListener('click', () => {
      const doReset = () => { B.reset(); B.refresh(); refreshBattle(); APP.toast('نمونهٔ تیم‌ها بازنشانی شد ✓', 'green'); };
      confirmPop({ title:'بازنشانی تیم‌ها و جدال‌ها', itemName:'نمونهٔ پیش‌فرض', body:'تیم‌ها و جدال‌های سفارشی حذف و نمونهٔ پیش‌فرض بارگذاری می‌شود.', confirmLabel:'بله، بازنشانی شود', onYes: doReset });
    });
    $('#bt-add-team').addEventListener('click', () => battleTeamModal(null));
    $('#bt-add-match').addEventListener('click', () => {
      const home = $('#bt-m-home').value, away = $('#bt-m-away').value;
      if (!home || !away || home === away){ APP.toast('دو تیم متفاوت را انتخاب کنید', 'red'); return; }
      const dEl = $('#bt-m-date'); const iso = (dEl && dEl._value) ? dEl._value() : null;
      if (!iso){ APP.toast('تاریخ را وارد کنید', 'red'); return; }
      B.addMatch({ home, away, date: iso, time: $('#bt-m-time').value || '', counted: $('#bt-m-counted').checked, status:'scheduled', winner:null, homeScore:null, awayScore:null });
      B.refresh(); refreshBattle(); APP.toast('جدال ثبت شد ✓', 'green');
    });

    renderTeamList();
    renderMatchList();
  }

  /* ═══════════════ سرزمین آواتارها: قوانین مرتب‌سازی و باشگاه‌ها ═══════════════ */
  function mgmtAvatarLand(body){
    const KEY = 'ga_avatarland_cfg';
    function load(){
      const def = { sort:['spent','income','lv','join'], dir:{ spent:-1, income:-1, lv:-1, join:1 }, club:[[1,5,'par'],[6,10,'birdie'],[11,15,'eagle']], onlySpenders:true };
      try { return Object.assign(def, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch(e){ return def; }
    }
    function save(c){ try { localStorage.setItem(KEY, JSON.stringify(c)); } catch(e){} }
    function saveAndReload(c){ save(c); APP.reloadData(); APP.go('mgmt'); mgmtTab = 'avatars'; APP.toast('قوانین سرزمین آواتارها ذخیره شد ✓', 'green'); }
    let cfg = load();
    const DIMS = { spent:'بیشترین خرج', income:'بیشترین درآمد', lv:'سطح بالاتر', join:'عضو قدیمی‌تر' };
    const DIM_KEYS = Object.keys(DIMS);
    const orderSel = cur => DIM_KEYS.map(k => `<option value="${k}" ${cur===k?'selected':''}>${DIMS[k]}</option>`).join('');
    const clubRows = cfg.club.slice();
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">🌸</span><h3>${esc(L('admin.avatars','سرزمین آواتارها'))} — قوانین نمایش و مرتب‌سازی</h3><span class="tag">Avatar Land ⚙️</span></div>
            <div class="form-section" style="margin-top:12px">🔀 ترتیب مرتب‌سازی (اولویت ۱ تا ۴)</div>
      <div class="field-grid">
        ${[0,1,2,3].map(i => `
          <div><label>اولویت ${['اول','دوم','سوم','چهارم'][i]}</label>
            <div style="display:flex;gap:6px;align-items:center">
              <select class="sel" data-order-i="${i}" style="flex:1">${orderSel(cfg.sort[i])}</select>
              <select class="sel" data-dir="${cfg.sort[i]||'spent'}" data-dir-i="${i}" style="width:82px">
                <option value="-1" ${(cfg.dir[cfg.sort[i]]||-1)===-1?'selected':''}>نزولی</option>
                <option value="1" ${(cfg.dir[cfg.sort[i]]||-1)===1?'selected':''}>صعودی</option>
              </select>
            </div>
          </div>`).join('')}
      </div>
      <div class="form-section" style="margin-top:12px">🏳️ باشگاه‌ها (محدودهٔ سطح)</div>
      <div class="field-grid">
        ${['par','birdie','eagle'].map((id,ci) => {
          const row = clubRows.find(r => r[2] === id) || (id==='par'?[1,5,'par']:id==='birdie'?[6,10,'birdie']:[11,15,'eagle']);
          return `<div style="display:flex;gap:6px;align-items:center">
            <span style="flex:0 0 auto;width:92px;font-size:12px;font-weight:800" class="${id==='eagle'?'al-club eagle':id==='birdie'?'al-club birdie':'al-club par'}">${id==='eagle'?'🦅 Eagle':id==='birdie'?'🐦 Birdie':'⛳ Par'}</span>
            <input class="input" type="number" data-club-lo="${id}" value="${row[0]}" style="width:70px" min="1" max="15">
            <span style="color:var(--muted)">تا</span>
            <input class="input" type="number" data-club-hi="${id}" value="${row[1]}" style="width:70px" min="1" max="15">
          </div>`;
        }).join('')}
      </div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">
        <label class="lbl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="al-only" ${cfg.onlySpenders?'checked':''}> فقط اعضایی که حداقل ۱ سکه خرج کرده‌اند</label>
        <button class="btn sm" id="al-save" style="margin-right:auto">💾 ذخیره قوانین</button>
      </div>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">👑</span><h3>پیش‌نمایش برترین‌ها</h3><span class="tag">${D.fa(avLandPreview().length)} آواتار</span></div>
      <div id="al-prev" style="margin-top:10px"></div>
    </div>`;
    function avLandPreview(){
      // reuse the same aggregation used by the member page (mirrored here to keep admin independent)
      let out = [];
      try {
        const st = gstate().S || {};
        const plist = st.players || [];
        const users = (window.APP && APP.users && APP.users.list) ? APP.users.list().filter(u => u.role==='member' && u.active!==false) : [];
        users.forEach(u => {
          const pid = +u.pid; if (!pid || !window.AV) return;
          const prow = plist.find(x => x[0]===pid);
          const c = AV.coinOf(u.user);
          const log = c.log || [];
          const income = log.filter(l => (+l.amount||0) > 0 && (String(l.source||'').indexOf('req:')===0 || String(l.source||'')==='admin')).reduce((a,l)=>a+(+l.amount||0),0);
          const spent = log.filter(l => (+l.amount||0) < 0).reduce((a,l)=>a+Math.abs(+l.amount||0),0);
          out.push({ user:u.user, name:u.name, spent, income });
        });
      } catch(e){}
      return out;
    }
    function clubColor(c){ return c==='eagle'?'#f6e27a':c==='birdie'?'#5FE3B0':'#CBD4E1'; }
    function paintPreview(){
      const box = $('#al-prev'); if (!box) return;
      let lst = avLandPreview();
      if ($('#al-only').checked) lst = lst.filter(m => m.spent > 0);
      const dir = cfg.dir || { spent:-1, income:-1, lv:-1, join:1 };
      const sort = cfg.sort || ['spent','income','lv','join'];
      lst.sort((a,b) => {
        for (let i=0;i<sort.length;i++){
          const k = sort[i]; const d = (+dir[k]||0)===1?1:-1;
          const av = (a[k]??0), bv = (b[k]??0);
          if (av === bv) continue; return (av-bv)*d;
        }
        return 0;
      });
      box.innerHTML = lst.length ? lst.slice(0,10).map((m,i) => `
        <div style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;border:1px solid var(--line-soft);background:rgba(255,255,255,.03);margin-bottom:7px">
          <span style="width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px;background:linear-gradient(135deg,#f6e27a,#d4af37);color:#0B0F14">${D.fa(i+1)}</span>
          <b style="flex:1;font-size:13px">${esc(m.name)}</b>
          <span style="font-size:11px;color:var(--muted)">💸 ${D.faNum(m.spent,0)}</span>
          <span style="font-size:11px;color:var(--muted)">💵 ${D.faNum(m.income,0)}</span>
        </div>`).join('') : '<div style="color:var(--muted);padding:10px;font-size:12px">آواتاری با این قوانین پیدا نشد.</div>';
    }
    paintPreview();
    $('#al-only').addEventListener('change', paintPreview);
    $$('[data-order-i]').forEach(sel => sel.addEventListener('change', e => {
      const i = +e.target.dataset.orderI || +e.target.dataset.order_i;
      cfg.sort[i] = e.target.value;
      save(cfg); APP.go('mgmt'); mgmtTab = 'avatars';
    }));
    $$('[data-dir-i]').forEach(sel => sel.addEventListener('change', e => {
      const i = +e.target.dataset.dirI || +e.target.dataset.dir_i;
      const k = cfg.sort[i]; cfg.dir[k] = +e.target.value;
      save(cfg); APP.go('mgmt'); mgmtTab = 'avatars';
    }));
    $('#al-save').addEventListener('click', () => {
      const club = ['par','birdie','eagle'].map(id => {
        const lo = +($('[data-club-lo="'+id+'"]').value||1);
        const hi = +($('[data-club-hi="'+id+'"]').value||1);
        return [Math.min(lo,hi), Math.max(lo,hi), id];
      });
      cfg.club = club;
      cfg.onlySpenders = $('#al-only').checked;
      saveAndReload(cfg);
    });
  }

  /* ═══════════════ ویرایش مرکزی نام همهٔ آیتم‌ها و تب‌ها ═══════════════ */
  function mgmtLabels(body){
    const api = window.UI_LABELS;
    if (!api){
      body.innerHTML = '<div class="glass" style="color:#ff8f82">سامانهٔ نام‌ها بارگذاری نشده است.</div>';
      return;
    }
    const defs = api.defs();
    const customCount = defs.filter(d => d.custom).length;
    const groups = [];
    defs.forEach(d => {
      let g = groups.find(x => x.name === d.group);
      if (!g){ g = { name:d.group, rows:[] }; groups.push(g); }
      g.rows.push(d);
    });
    const link = api.shareLink();
    body.innerHTML = `
      <div class="glass gold-border label-hero">
        <div class="card-head"><span class="ic">✏️</span><h3>${esc(L('admin.labels','ویرایش آیتم‌ها'))}</h3><span class="tag">${D.fa(defs.length)} نام قابل ویرایش</span></div>
        <div class="label-help">
          نام هر تب یا آیتم را یک‌بار تغییر دهید تا در منوی اصلی، عنوان صفحه، پنل اعضا، موبایل، تنظیمات و فروشگاه همان نام نمایش داده شود.
          نمونه: «${esc(L('nav.cmd','فرماندهی'))}» را به «داشبورد» تغییر دهید.
        </div>
        <div class="label-toolbar">
          <input class="input" id="lbl-search" placeholder="🔎 جست‌وجوی نام یا گروه…" autocomplete="off">
          <button class="btn sm" id="lbl-save">💾 ذخیره و اعمال همه‌جا</button>
          <button class="btn sm ghost" id="lbl-reset-all">♻️ بازنشانی همه نام‌ها</button>
          <span class="label-count">${D.fa(customCount)} نام تغییرکرده</span>
        </div>
      </div>

      <div id="label-groups">
        ${groups.map(g => `
          <section class="glass label-group" data-label-group="${esc(g.name)}">
            <div class="card-head"><span class="ic">🗂️</span><h3>${esc(g.name)}</h3><span class="tag">${D.fa(g.rows.length)} آیتم</span></div>
            <div class="label-list">
              ${g.rows.map(d => `
                <div class="label-row ${d.custom?'changed':''}" data-label-row data-search="${esc((d.group+' '+d.def+' '+d.value).toLowerCase())}">
                  <div class="label-meta"><span class="label-icon">${d.icon}</span><span><b>${esc(d.def)}</b><small>${esc(d.id)}</small></span></div>
                  <input class="input label-input" data-label-input="${esc(d.id)}" data-default="${esc(d.def)}" value="${esc(d.value)}" maxlength="80" aria-label="نام جدید ${esc(d.def)}">
                  <button class="btn sm ghost label-reset" data-label-reset="${esc(d.id)}" title="بازگشت به نام پیش‌فرض">↺ پیش‌فرض</button>
                </div>`).join('')}
            </div>
          </section>`).join('')}
      </div>

      <div class="glass gold-border label-sync">
        <div class="card-head"><span class="ic">📱</span><h3>اعمال همین نام‌ها روی گوشی و دستگاه دیگر</h3><span class="tag">همگام‌سازی</span></div>
                <div class="label-sync-grid">
          <div>
            <label>لینک همگام‌سازی موبایل</label>
            <div class="label-link-row"><input class="input" id="lbl-link" value="${esc(link)}" readonly><button class="btn sm" id="lbl-copy">📋 کپی لینک</button></div>
            <label style="margin-top:12px;display:block">ورود لینک یا کد دریافت‌شده</label>
            <div class="label-link-row"><textarea class="input" id="lbl-import" rows="2" placeholder="لینک یا کد همگام‌سازی را اینجا قرار دهید"></textarea><button class="btn sm ghost" id="lbl-import-btn">📥 اعمال کد</button></div>
          </div>
          <div class="label-qr" id="lbl-qr"><span>در حال ساخت QR…</span></div>
        </div>
      </div>`;

    const inputs = $$('[data-label-input]', body);
    inputs.forEach(inp => inp.addEventListener('input', () => {
      const row = inp.closest('[data-label-row]');
      if (row) row.classList.toggle('changed', inp.value.trim() !== inp.dataset.default);
    }));
    $$('[data-label-reset]', body).forEach(btn => btn.addEventListener('click', () => {
      const inp = body.querySelector(`[data-label-input="${btn.dataset.labelReset}"]`);
      if (inp){ inp.value = inp.dataset.default; inp.dispatchEvent(new Event('input')); }
    }));
    $('#lbl-search', body).addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      $$('[data-label-row]', body).forEach(r => { r.style.display = !q || (r.dataset.search || '').includes(q) ? '' : 'none'; });
      $$('[data-label-group]', body).forEach(g => {
        g.style.display = $$('[data-label-row]', g).some(r => r.style.display !== 'none') ? '' : 'none';
      });
    });
    $('#lbl-save', body).addEventListener('click', () => {
      const values = {};
      inputs.forEach(inp => { values[inp.dataset.labelInput] = inp.value; });
      api.setMany(values);
      APP.toast('نام‌ها ذخیره شد و در همهٔ بخش‌های سایت اعمال شد ✓', 'green');
    });
    $('#lbl-reset-all', body).addEventListener('click', () => {
      const doReset = () => { api.resetAll(); APP.toast('همهٔ نام‌ها به حالت پیش‌فرض برگشت', 'orange'); };
      confirmPop({ title:'بازنشانی نام‌ها', itemName:'نام‌های سفارشی', body:'همهٔ نام‌های سفارشی به حالت پیش‌فرض برمی‌گردد.', danger:false, confirmLabel:'بله، بازنشانی شود', onYes: doReset });
    });
    function copyText(text){
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch(e){} t.remove(); return Promise.resolve();
    }
    $('#lbl-copy', body).addEventListener('click', () => {
      copyText($('#lbl-link', body).value).then(() => APP.toast('لینک همگام‌سازی کپی شد ✓', 'green')).catch(() => APP.toast('لینک را دستی کپی کنید', 'orange'));
    });
    $('#lbl-import-btn', body).addEventListener('click', () => {
      const code = $('#lbl-import', body).value.trim();
      if (!code){ APP.toast('ابتدا لینک یا کد را وارد کنید', 'red'); return; }
      if (api.importToken(code)) APP.toast('نام‌ها از کد دریافت و روی این دستگاه اعمال شد ✓', 'green');
      else APP.toast('کد همگام‌سازی معتبر نیست', 'red');
    });
    setTimeout(() => {
      const host = $('#lbl-qr', body); if (!host) return;
      try {
        if (typeof qrcode === 'undefined') throw new Error('qr');
        const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
        const img = document.createElement('img'); img.alt = 'QR همگام‌سازی نام‌ها';
        const qrImage = window.PC_QR ? window.PC_QR.toWebP(qr, 4, 8) : Promise.resolve(qr.createDataURL(4, 8));
        host.innerHTML = ''; host.appendChild(img); host.insertAdjacentHTML('beforeend','<small>برای اعمال روی موبایل اسکن کنید</small>');
        qrImage.then(src => { img.src = src; }).catch(() => { img.src = qr.createDataURL(4, 8); });
      } catch(e){ host.innerHTML = '<span>لینک را با دکمهٔ «کپی لینک» به گوشی بفرستید.</span>'; }
    }, 30);
  }

  /* ───────── فرم جامع بازیکن (مشترک ساخت/ویرایش) ───────── */
  function playerFormHTML(p){
    p = p || { name:'', family:'', gender:'مرد', hcp:'10', join:'', birth:'', phone:'', national:'', email:'', address:'', father:'', fatherPhone:'', mother:'', motherPhone:'', photo:'', user:'', pass:'' };
    const iso = (p.birth || '').length === 10 ? p.birth : '';
    const today = new Date().toISOString().slice(0,10);
    return `
    <div class="form-section">🪪 مشخصات اصلی</div>
    <div class="field-grid">
      <div class="photo-upload span2">
        <img id="pf-photo" class="ph-prev ${p.photo?'':'empty'}" src="${p.photo || ''}" alt="" ${p.photo?'':'data-empty="1"'}>
        <div style="flex:1">
          <label>عکس بازیکن (آپلود یا لمس برای انتخاب)</label>
          <input class="input" type="file" id="pf-file" accept="image/*" style="width:100%;margin-top:5px;font-size:11.5px">
          <div style="font-size:10.5px;color:var(--muted);margin-top:4px">عکس بارگذاری‌شده خودکار به WebP تبدیل می‌شود — حداکثر ~۲ مگابایت</div>
        </div>
      </div>
      <div><label>نام</label><input class="input" id="pf-name" value="${esc(p.name)}" style="width:100%" placeholder="مثلاً علی"></div>
      <div><label>نام خانوادگی</label><input class="input" id="pf-family" value="${esc(p.family)}" style="width:100%" placeholder="مثلاً محمدی"></div>
      <div><label>جنسیت</label><select class="sel" id="pf-gender" style="width:100%"><option ${p.gender==='مرد'?'selected':''}>مرد</option><option ${p.gender==='زن'?'selected':''}>زن</option></select></div>
      <div><label>تاریخ تولد <small style="color:var(--dim)">(شمسی)</small></label><div id="pf-birth" data-iso="${iso}"></div></div>
      <div><label>تاریخ عضویت <small style="color:var(--dim)">(شمسی)</small></label><div id="pf-join"></div></div>
      <div><label>هندیکپ</label><input class="input" type="number" id="pf-hcp" min="0" max="36" value="${p.hcp}" style="width:100%"></div>
    </div>
    <div class="form-section">📞 اطلاعات تماس</div>
    <div class="field-grid">
      <div><label>شماره موبایل</label><input class="input" id="pf-phone" value="${esc(p.phone)}" style="width:100%" placeholder="۰۹۱۲..."></div>
      <div><label>کد ملی</label><input class="input" id="pf-national" value="${esc(p.national)}" style="width:100%"></div>
      <div><label>ایمیل</label><input class="input" id="pf-email" value="${esc(p.email)}" style="width:100%" placeholder="example@mail.com"></div>
      <div class="span2"><label>آدرس</label><input class="input" id="pf-address" value="${esc(p.address)}" style="width:100%" placeholder="آدرس محل سکونت"></div>
    </div>
    <div class="form-section">👨‍👩‍👧 والدین / سرپرست</div>
    <div class="field-grid">
      <div><label>نام پدر</label><input class="input" id="pf-father" value="${esc(p.father)}" style="width:100%"></div>
      <div><label>شماره پدر</label><input class="input" id="pf-fatherPhone" value="${esc(p.fatherPhone)}" style="width:100%" placeholder="۰۹۱۲..."></div>
      <div><label>نام مادر</label><input class="input" id="pf-mother" value="${esc(p.mother)}" style="width:100%"></div>
      <div><label>شماره مادر</label><input class="input" id="pf-motherPhone" value="${esc(p.motherPhone)}" style="width:100%" placeholder="۰۹۱۲..."></div>
    </div>
    <div class="form-section">🔐 یوزر و پسورد ورود به سایت</div>
    <div class="field-grid">
      <div><label>نام کاربری (login)</label><input class="input" id="pf-user" value="${esc(p.user)}" style="width:100%;direction:ltr" placeholder="player123"></div>
      <div><label>رمز عبور</label>
        <input class="input" id="pf-pass" value="" placeholder="${p.hasUser ? 'برای تغییر رمز وارد کنید (حداقل ۸ نویسه)' : 'خالی = رمز تصادفی'}" autocomplete="new-password" style="width:100%;direction:ltr">
        <span class="gen-pass" id="pf-gen">⚡ تولید خودکار رمز</span>
      </div>
    </div>`;
  }
  function readPlayerForm(root){
    root = root || document;
    const q = sel => root.querySelector(sel);
    const gv = (el, fallback) => el ? el.value.trim() : (fallback || '');
    return {
      name: gv(q('#pf-name')),
      family: gv(q('#pf-family')),
      gender: q('#pf-gender') ? q('#pf-gender').value : 'مرد',
      birth: (q('#pf-birth') && q('#pf-birth')._value) ? q('#pf-birth')._value() : gv(q('#pf-birth')),
      join: (q('#pf-join') && q('#pf-join')._value) ? q('#pf-join')._value() : gv(q('#pf-join')),
      hcp: Math.max(0, Math.min(36, +(q('#pf-hcp') ? q('#pf-hcp').value : 10) || 10)),
      phone: gv(q('#pf-phone')),
      national: gv(q('#pf-national')),
      email: gv(q('#pf-email')),
      address: gv(q('#pf-address')),
      father: gv(q('#pf-father')),
      fatherPhone: gv(q('#pf-fatherPhone')),
      mother: gv(q('#pf-mother')),
      motherPhone: gv(q('#pf-motherPhone')),
      user: gv(q('#pf-user')),
      pass: q('#pf-pass') ? q('#pf-pass').value : '',
    };
  }
  function wirePlayerForm(root){
    root = root || document;
    const q = sel => root.querySelector(sel);
    // عکس
    const file = q('#pf-file');
    if (file) file.addEventListener('change', () => {
      const f = file.files && file.files[0];
      if (!f) return;
      if (f.size > 25*1024*1024){ APP.toast('حجم عکس زیاد است (حداکثر ۲۵ مگابایت)', 'red'); return; }
      /* IMG_FIT_V1: هر قالبی پذیرفته می‌شود (jpg/png/heic/webp/gif…).
         If the browser can make WebP we use it; if not we silently fall back to
         JPEG. Never rejects a valid photo with «مرورگر را به‌روز کنید». */
      const fit = (window.PC_IMG_FIT && PC_IMG_FIT.fit);
      if (!fit){ APP.toast('ماژول تبدیل عکس بارگذاری نشده است؛ صفحه را تازه کنید.', 'red'); return; }
      fit(f, { max: 320, square: true, quality: .86, maxBytes: 900000 }).then(res => {
        const url = res && res.url;
        if (!url){ APP.toast('عکس خوانده نشد؛ فایل دیگری انتخاب کنید.', 'red'); return; }
        const img = q('#pf-photo');
        if (img){
          img.src = url; img.classList.remove('empty');
          img.removeAttribute('data-empty'); /* فیکس باگ: بدون این، عکس جدید در ذخیره نادیده گرفته می‌شد */
        }
        /* نوع واقعی خروجی را نگه می‌داریم تا هنگام ذخیره هم درست باشد */
        try { file.setAttribute('data-mime', res.mime || ''); } catch(e){}
        if (res.note && !/WebP$/.test(res.note)) APP.toast(res.note, 'orange');
      }, err => APP.toast('عکس خوانده نشد: ' + ((err && err.message) || ''), 'red'));
    });
    // تاریخ‌های شمسی (تولد + عضویت) — iso از data-iso خود عنصر یا data-birth/data-join والد
    const birthEl = q('#pf-birth');
    if (birthEl && !birthEl.classList.contains('jdate')){
      const wrap = root.querySelector('[data-birth]');
      const iso = birthEl.dataset.iso || (wrap ? wrap.getAttribute('data-birth') : '');
      JDate.render(birthEl, { value: iso || D.shamsiToISO(1390,1,1), onChange(){} });
      if (iso){ const p = D.parseShamsi(D.isoToShamsi(iso)); if (p) birthEl._set(iso); }
    }
    const joinEl = q('#pf-join');
    if (joinEl && !joinEl.classList.contains('jdate')){
      const wrap = root.querySelector('[data-join]');
      const jiso = birthEl ? '' : ''; // placeholder no-op
      const jv = (wrap ? wrap.getAttribute('data-join') : '') || '';
      JDate.render(joinEl, { value: jv || D.todayISO(), onChange(){} });
      if (jv && joinEl._set) joinEl._set(jv);
    }
    // تولید رمز
    const gen = q('#pf-gen');
    if (gen) gen.addEventListener('click', () => {
      const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
      let pw = '';
      for (let i=0;i<8;i++) pw += chars[Math.floor(Math.random()*chars.length)];
      const passEl = q('#pf-pass');
      if (passEl) passEl.value = pw;
      APP.toast('رمز تصادفی ساخته شد — حتماً ذخیره کنید', 'gold');
    });
  }

  /* ── تب بازیکنان ── */
  function mgmtPlayers(body){
    const S = gstate().S, A = gstate().A;
    const players = S.players;
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">➕</span><h3>ثبت بازیکن جدید</h3><span class="tag">فرم جامع</span></div>
      <div id="np-form" style="margin-top:8px">${playerFormHTML()}</div>
      <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
        <button class="btn sm" id="np-add">+ ثبت بازیکن در آکادمی</button>
        <span style="color:var(--muted);font-size:11.5px;align-self:center">با ثبت، یوزر/پسورد برای ورود به سایت فعال می‌شود</span>
      </div>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">👥</span><h3>بازیکنان آکادمی</h3><span class="tag">${D.fa(players.length)} نفر</span></div>
      <div class="toolbar" style="margin:10px 0">
        <input class="input" id="pl-search" placeholder="🔍 جستجو در نام / موبایل / کد ملی..." style="width:260px">
        <select class="sel" id="pl-filter"><option value="">همه</option><option value="active">فعال</option><option value="inactive">غیرفعال</option></select>
      </div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr>
        <th>عکس</th><th>بازیکن</th><th>تولد</th><th>موبایل</th><th>یوزر سایت</th><th>وضعیت</th><th>رنک</th><th>عملیات</th>
      </tr></thead><tbody id="pl-rows"></tbody></table></div>
    </div>`;
    wirePlayerForm();

    function renderRows(){
      const q = ($('#pl-search').value || '').trim().toLowerCase();
      const f = $('#pl-filter').value;
      const rows = players.filter(p => {
        if (f === 'active' && !p[5]) return false;
        if (f === 'inactive' && p[5]) return false;
        if (q){
          const full = playerFull(p[0]);
          const hay = (p[1] + ' ' + (full ? full.phone + ' ' + full.national + ' ' + full.user : '')).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      $('#pl-rows').innerHTML = rows.map(p => {
        const full = playerFull(p[0]);
        const rankRow = A.LB.find(r => r.pid === p[0]);
        const rank = rankRow ? rankRow.color : 'White';
        const col = D.RANK_DEF.find(r=>r[0]===rank)[3];
        const isCustom = p[0] >= 9000;
        const photo = full.photo || (p[2] === 'زن' ? (W.__AV_F || 'assets/avatar_f.webp') : (W.__AV_M || 'assets/avatar_m.webp'));
        const birthFa = full.birth ? (() => { try { const j = D.jalaliInfo(D.dateFrom(full.birth)); return `${D.fa(j.dd)} ${j.monthFa} ${D.fa(j.yy)}`; } catch(e){ return ''; } })() : '—';
        return `<tr data-pid="${p[0]}" class="${p[5]?'':'off-row'}">
          <td><img src="${photo}" style="width:38px;height:38px;border-radius:10px;object-fit:cover;border:1px solid ${col}66" alt=""></td>
          <td><b>${esc(p[1])}</b><br><small style="color:var(--muted)">${isCustom?'جدید':'پایه'} • HCP ${D.fa(full.hcp)}</small></td>
          <td style="font-size:11.5px;color:var(--muted)">${birthFa}</td>
          <td style="font-size:11.5px;direction:ltr" class="num">${esc(full.phone || '—')}</td>
          <td style="font-size:11.5px">${full.user ? `<span class="chip green">${esc(full.user)}</span>` : '<span class="chip dim">—</span>'}</td>
          <td><span class="chip ${p[5]?'green':'red'}">${p[5]?'فعال':'غیرفعال'}</span></td>
          <td><span class="rank-pill" style="background:${col}22;color:${col};border:1px solid ${col}55">${D.RANK_TEXT[rank]}</span></td>
          <td><div class="row-actions">
            <button class="btn sm ghost" data-act="edit" data-p="${p[0]}">✏️ ویرایش</button>
            ${p[5] ? `<button class="btn sm danger" data-act="deact" data-p="${p[0]}">⛔ غیرفعال</button>` : `<button class="btn sm green-ghost" data-act="act" data-p="${p[0]}">✔ فعال</button>`}
            ${isCustom ? `<button class="btn sm danger" data-act="del" data-p="${p[0]}">🗑 حذف</button>` : ''}
          </div></td>
        </tr>`;
      }).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:18px">بازیکنی یافت نشد</td></tr>';
    }
    renderRows();
    $('#pl-search').addEventListener('input', renderRows);
    $('#pl-filter').addEventListener('change', renderRows);

    $('#np-add').addEventListener('click', () => {
      if (!playersReady()) return;
      const d = readPlayerForm();
      const anyFilled = d.name || d.phone || d.national || d.email || d.user || d.father || d.mother;
      if (!anyFilled){ APP.toast('حداقل یک مورد را پر کنید (مثلاً نام یا موبایل)', 'red'); return; }
      const fullName = ((d.name || 'بازیکن') + ' ' + d.family).trim();
      const lst = customPlayers();
      const pid = nextCustomPlayerPid(lst);
      // شناسهٔ بازیکن سفارشی بر پایهٔ offset آزاد است، نه طول/بزرگ‌ترین ID ذخیره‌شده.
      let user = d.user;
      if (!user) user = 'player' + pid;
      let pass = d.pass;
      if (!pass) pass = randomAccountPassword();
      const U = usersAPI();
      if ((U && U.rec && U.rec(user)) || (window.GA_SUB && GA_SUB.hasForeignSubscription(user, null))){
        APP.toast('این نام کاربری یا سابقهٔ اشتراک قبلاً متعلق به حساب دیگری است.', 'red');
        return;
      }
      lst.push({ id: pid - 9000, name: d.name, family: d.family, gender: d.gender, hcp: d.hcp,
        join: d.join, birth: d.birth, phone: d.phone, national: d.national, email: d.email,
        address: d.address, father: d.father, fatherPhone: d.fatherPhone, mother: d.mother,
        motherPhone: d.motherPhone, photo: ($('#pf-photo').src && !$('#pf-photo').hasAttribute('data-empty')) ? $('#pf-photo').src : '',
        active: true });
      const syncedUser = syncPlayerToUser(pid, { user, pass, name: fullName, active: true, newAccount: true });
      if (!syncedUser) return;
      saveCustomPlayers(lst);
      const pu = playerUsers();
      pu[pid] = { user, name: d.name, family: d.family, active: true };
      savePlayerUsers(pu);
      APP.reloadData(); APP.go('mgmt');
      APP.toast('بازیکن «' + fullName + '» ثبت شد — یوزر: ' + user + '؛ برای تغییر رمز از مدیریت یوزرها استفاده کنید.', 'green');
    });

    body.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      const pid = +b.dataset.p, act = b.dataset.act;
      const p = S.players.find(x => x[0] === pid);
      if (!p) return;
      const isCustom = pid >= 9000;
      if ((act === 'deact' || act === 'act' || act === 'edit') && !playersReady()) return;
      if (act === 'deact' || act === 'act'){
        const activeNow = act === 'act';
        if (isCustom){
          const lst = customPlayers();
          const c = customPlayerAtPid(pid, lst);
          if (c) c.active = activeNow;
          saveCustomPlayers(lst);
        } else {
          const ed = playerEdits();
          ed[pid] = Object.assign({}, ed[pid], { active: activeNow });
          savePlayerEdits(ed);
        }
        const pu = playerUsers();
        if (pu[pid]){ pu[pid].active = activeNow; savePlayerUsers(pu); }
        syncPlayerToUser(pid, { active: activeNow });
        APP.reloadData(); APP.go('mgmt');
        APP.toast(activeNow ? 'بازیکن فعال شد ✓ — همهٔ امتیازها برگشت' : 'بازیکن غیرفعال شد ⛔ — امتیازها و کارت‌ها حذف شدند', activeNow ? 'green' : 'orange');
      }
      if (act === 'del'){
        if (isCustom){
          const playerName = (D.nameOf ? D.nameOf(pid) : '') || ('بازیکن #' + pid);
          const doDelete = () => {
            const allCustom = customPlayers(), offsets = customPlayerOffsets(allCustom);
            const lst = allCustom.filter((x, i) => 9000 + offsets[i] !== pid);
            saveCustomPlayers(lst);
            const pu = playerUsers(); delete pu[pid]; savePlayerUsers(pu);
            removeUserOfPlayer(pid);
            APP.reloadData(); APP.go('mgmt');
            APP.toast('بازیکن حذف شد 🗑', 'orange');
          };
          confirmPop({ title:'حذف بازیکن سفارشی', itemName: playerName, body:'بازیکن، یوزر و همهٔ امتیازهایش حذف می‌شود. بازیکنان پایه فقط غیرفعال می‌شوند.', confirmLabel:'بله، حذف شود', onYes: doDelete });
        } else {
          APP.toast('بازیکنان پایه حذف نمی‌شوند — می‌توانید غیرفعال کنید', 'gold');
        }
      }
      if (act === 'edit') editPlayerModal(pid);
    }));
  }

  /* مشخصات بازیکن (عکس، تلفن، والدین…) فقط روی سرور کامل است؛ قبل از دریافت آن، فرم
     نسخهٔ ناقص دستگاه را نشان می‌دهد و ذخیره‌اش اطلاعات واقعی را پاک می‌کند. */
  function playersReady(){
    if (!window.GA_CLOUD || typeof GA_CLOUD.ready !== 'function' || GA_CLOUD.ready()) return true;
    APP.toast('اطلاعات بازیکنان هنوز از دیتابیس دریافت نشده — چند ثانیه بعد دوباره امتحان کنید.', 'red');
    try { GA_CLOUD.pull && GA_CLOUD.pull(); } catch(e){}
    return false;
  }

  function editPlayerModal(pid){
    if (!playersReady()) return;
    const full = playerFull(pid);
    if (!full) return;
    let m = $('#modal-edit');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-edit';
      m.style.cssText = 'position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    }
    m.innerHTML = `
    <div class="glass gold-border" style="width:min(760px,94vw);padding:22px;max-height:92vh;overflow:auto">
      <div class="card-head"><span class="ic">✏️</span><h3>ویرایش بازیکن</h3><span class="tag">${full.isCustom?'جدید':'پایه'}</span></div>
      <div style="margin-top:6px" data-birth="${full.birth||''}" data-join="${full.join||''}">${playerFormHTML(full)}</div>
      <div style="display:flex;gap:10px;margin-top:20px;justify-content:flex-end;flex-wrap:wrap">
        <button class="btn sm danger" id="ep-cancel">بستن</button>
        <button class="btn sm" id="ep-save">💾 ذخیره تغییرات</button>
      </div>
    </div>`;
    m.style.display = 'flex';
    const sc = m.querySelector('[data-birth]') || m;
    wirePlayerForm(sc);
    $('#ep-cancel').addEventListener('click', () => m.style.display = 'none');
    $('#ep-save').addEventListener('click', () => {
      if (!playersReady()) return;
      const d = readPlayerForm(sc);
      const anyFilled = d.name || d.phone || d.national || d.email || d.user || d.father || d.mother;
      if (!anyFilled){ APP.toast('حداقل یک مورد را پر کنید', 'red'); return; }
      const fullName = ((d.name || 'بازیکن') + ' ' + d.family).trim();
      if (d.user){
        const U = usersAPI(), currentRec = U && U.list().find(x => +x.pid === +pid), existing = U && U.rec ? U.rec(d.user) : null;
        const currentName = String((currentRec && currentRec.user) || (credsOf(pid) || {}).user || '').trim().toLowerCase();
        const nextName = String(d.user).trim().toLowerCase();
        if (nextName !== currentName && ((existing && +existing.pid !== +pid) ||
            (window.GA_SUB && GA_SUB.hasForeignSubscription(nextName, currentRec && currentRec.id)))){
          APP.toast('این نام کاربری یا سابقهٔ اشتراک متعلق به حساب دیگری است.', 'red'); return;
        }
      }
      const phEl = sc.querySelector('#pf-photo');
      const photo = phEl && phEl.src && !phEl.hasAttribute('data-empty') ? phEl.src : full.photo;
      if (full.isCustom){
        const lst = customPlayers();
        const c = customPlayerAtPid(pid, lst);
        if (c) Object.assign(c, { name:d.name, family:d.family, gender:d.gender, hcp:d.hcp, join:d.join,
          birth:d.birth, phone:d.phone, national:d.national, email:d.email, address:d.address,
          father:d.father, fatherPhone:d.fatherPhone, mother:d.mother, motherPhone:d.motherPhone, photo });
        saveCustomPlayers(lst);
      } else {
        const ed = playerEdits();
        /* فیلدِ خالی، مقدارِ موجود را پاک نمی‌کند: ویرایش‌گری که فرمش کامل پر نشده بود
           (مثلاً فیلدهای شخصیِ بازیکن هنوز روی آن دستگاه نیامده بود) نباید تلفن/کد ملی/آدرس را
           پاک کند. برای پاک‌کردن، باید مقدار تازه نوشته شود — نه خالی. */
        const keepEmpty = ['name','family','gender','hcp','join','birth','phone','national','email','address','father','fatherPhone','mother','motherPhone'];
        const prevEd = ed[pid] || {};
        const merged = Object.assign({}, prevEd);
        keepEmpty.forEach(function (f) {
          const nv = d[f];
          const blank = nv === undefined || nv === null || (typeof nv === 'string' && !nv.trim());
          if (blank && prevEd[f] !== undefined && String(prevEd[f] || '').trim() !== '') return;
          if (blank) return;                     /* خالی هرگز روی مقدار نمی‌نشیند — نه فقط وقتی مقدار قبلی در ویرایش‌ها بود */
          merged[f] = nv;
        });
        /* باگ قبلی: بلافاصله بعد از این حلقه، همین فیلدها یک‌بار دیگر بی‌قید نوشته می‌شدند و
           نگهبانِ بالا را خنثی می‌کردند — ذخیرهٔ فرمی که کامل پر نشده بود، تلفن/کد ملی/نام را پاک می‌کرد. */
        if (photo) merged.photo = photo;
        ed[pid] = merged;
        savePlayerEdits(ed);
      }
      // یوزر/پسورد
      const pu = playerUsers();
      const prev = credsOf(pid) || { active: true };
      if (d.user || d.pass){
        pu[pid] = { user: d.user || prev.user || 'player' + pid, name: d.name, family: d.family, active: prev.active !== false };
        savePlayerUsers(pu);
      }
      // ⇄ همگام‌سازی با لیست یوزرها (یوزر/رمز/نام)
      syncPlayerToUser(pid, {
        user: d.user || prev.user || '',
        pass: d.pass || '',   /* فقط رمزِ تازه‌تایپ‌شده؛ رمز ذخیره‌شده دیگر وجود ندارد */
        name: fullName,
        active: prev.active !== false
      });
      /* نام نمایشی پنل عضو از حساب ابری خوانده می‌شود؛ بدون این خط، تغییر نام فقط در ادمین‌پنل می‌ماند. */
      if (!full.isCustom) syncAccountName(pid, fullName);
      APP.reloadData(); APP.go('mgmt');
      m.style.display = 'none';
      APP.toast('مشخصات «' + fullName + '» ذخیره شد ✓', 'green');
    });
  }

  /* ───────── نقشهٔ ماهواره‌ای (نمای شماتیک گوگل‌ارث) ───────── */
  function drawSatellite(cv, course, holes){
    const ctx = cv.getContext('2d');
    const W = cv.width = 680, H = cv.height = 380;
    const rnd = mulberry(course.id * 97 + (holes||18));
    // پس‌زمینهٔ زمین
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#223e22'); g.addColorStop(0.5,'#2d552d'); g.addColorStop(1,'#3a6b34');
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
    // خطوط چمن (mowing stripes)
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i=0;i<14;i++){ ctx.fillRect((i%2?0:18)+i*46, 0, 22, H); }
    // فیروی (مسیر منحنی)
    ctx.save();
    ctx.strokeStyle = 'rgba(180,220,120,.9)'; ctx.lineWidth = 58; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(60, H-40);
    ctx.bezierCurveTo(W*0.25, H*0.5, W*0.5, H*0.8, W*0.62, H*0.42);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(205,240,150,.85)'; ctx.lineWidth = 36; ctx.stroke();
    ctx.strokeStyle = 'rgba(225,250,180,.5)'; ctx.lineWidth = 16; ctx.stroke();
    ctx.restore();
    // بونکرها
    for (let i=0;i<5;i++){
      const bx = 120 + rnd()*(W-240), by = 60 + rnd()*(H-160);
      ctx.fillStyle = 'rgba(226,205,150,.9)';
      ctx.beginPath(); ctx.ellipse(bx, by, 22+rnd()*16, 14+rnd()*10, rnd()*3, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,244,200,.55)';
      ctx.beginPath(); ctx.ellipse(bx-4, by-4, 12, 7, 0, 0, 7); ctx.fill();
    }
    // دریاچه
    ctx.fillStyle = 'rgba(58,123,213,.85)';
    ctx.beginPath(); ctx.ellipse(W*0.86, H*0.2, 52, 30, -0.4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,180,240,.4)';
    ctx.beginPath(); ctx.ellipse(W*0.86-10, H*0.2-8, 30, 14, -0.4, 0, 7); ctx.fill();
    // سبزه‌ها و پرچم‌ها
    const n = Math.min(holes||18, 18);
    for (let i=0;i<n;i++){
      const t = 0.08 + 0.84*(i/(n-1 || 1));
      const x = 70 + t*(W*0.55) + Math.sin(i*2.7)*16;
      const y = (H-44) + (0.5 - t)*(H*0.6) + Math.cos(i*1.9)*12;
      ctx.fillStyle = 'rgba(120,200,90,.95)';
      ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.stroke();
      // پرچم
      ctx.fillStyle = '#F8FAFC'; ctx.fillRect(x-1, y-30, 2, 30);
      ctx.fillStyle = '#E74C3C';
      ctx.beginPath(); ctx.moveTo(x+1, y-30); ctx.lineTo(x+13, y-26); ctx.lineTo(x+1, y-22); ctx.fill();
    }
    // سایهٔ دور (vignette)
    const vg = ctx.createRadialGradient(W/2, H/2, H*0.3, W/2, H/2, H*0.85);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = vg; ctx.fillRect(0,0,W,H);
    // مختصات گوشه
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '12px Consolas, monospace';
    ctx.textAlign = 'left'; ctx.fillText('LAT ' + course.lat.toFixed(5), 14, 24);
    ctx.fillText('LNG ' + course.lng.toFixed(5), 14, 40);
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.fillText('© Satellite view — ' + ((window.GA_BRAND && GA_BRAND.get().nameShortEn) || 'Putt Club') + ' 1405', W-14, H-12);
  }
  function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

  /* ── انتخاب لوکیشن روی نقشه (map picker) ── */
  function openMapPicker(cb, initial){
    initial = initial || { lat: 24.7136, lng: 46.6753 };
    let m = $('#modal-map');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-map';
      m.style.cssText = 'position:fixed;inset:0;z-index:210;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.75);backdrop-filter:blur(6px)';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    }
    m.innerHTML = `
    <div class="glass gold-border" style="width:min(640px,94vw);padding:20px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch">
      <div class="card-head"><span class="ic">📍</span><h3>انتخاب موقعیت زمین روی نقشه</h3><span class="tag">کلیک = انتخاب</span> <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px;line-height:1.4">✕</button></div>
      <div class="map-picker" id="mp-canvas-wrap" style="margin-top:12px">
        <canvas id="mp-canvas" width="600" height="340"></canvas>
        <div class="mk" id="mp-mk"></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;align-items:center;flex-wrap:wrap">
        <span style="font-size:12px;color:var(--muted)">مختصات:</span>
        <input class="input" id="mp-lat" value="${initial.lat}" style="width:110px;direction:ltr">
        <input class="input" id="mp-lng" value="${initial.lng}" style="width:110px;direction:ltr">
        <span class="chip blue" id="mp-name"></span>
        <div style="flex:1"></div>
        <button class="btn sm ghost" id="mp-cancel">انصراف</button>
        <button class="btn sm" id="mp-ok">✓ انتخاب</button>
      </div>
    </div>`;
    m.style.display = 'flex';
    const cv = $('#mp-canvas'), wrap = $('#mp-canvas-wrap'), mk = $('#mp-mk');
    const LATS = [29.2, 24.7, 26.4, 21.5, 25.9, 27.5];  // شهرهای عربستان (ریاض، جده...)
    const LNGS = [47.9, 46.7, 45.2, 39.2, 43.8, 41.7];
    const NAMES = ['ریاض','ریاض','قصیم','جده','حائل','مدینه'];
    function redraw(lat, lng){
      const ctx = cv.getContext('2d');
      ctx.clearRect(0,0,600,340);
      // پس‌زمینهٔ نقشه
      const g = ctx.createLinearGradient(0,0,600,340);
      g.addColorStop(0,'#16242e'); g.addColorStop(1,'#1d3138');
      ctx.fillStyle = g; ctx.fillRect(0,0,600,340);
      // شبکه
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
      for (let i=0;i<13;i++){ ctx.beginPath(); ctx.moveTo(i*50,0); ctx.lineTo(i*50,340); ctx.stroke(); }
      for (let i=0;i<8;i++){ ctx.beginPath(); ctx.moveTo(0,i*48); ctx.lineTo(600,i*48); ctx.stroke(); }
      // بلوک‌های شهری
      ctx.fillStyle = 'rgba(212,175,55,.12)';
      [[60,40],[420,90],[180,220],[480,240],[90,270],[330,120],[540,40]].forEach(([x,y]) => {
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x,y,70+ (x%3)*20, 50+(y%2)*16, 8) : ctx.rect(x,y,70,50); ctx.fill();
      });
      // جاده‌ها
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0,200); ctx.lineTo(600,140); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(300,0); ctx.lineTo(240,340); ctx.stroke();
      // شهرها
      ctx.fillStyle = 'rgba(248,250,252,.85)'; ctx.font = '11px Tahoma';
      ctx.textAlign = 'center';
      LATS.forEach((la,i) => {
        const x = 30 + (LNGS[i]-39)*45, y = 320 - (la-21)*34;
        ctx.fillStyle = 'rgba(248,250,252,.6)';
        ctx.beginPath(); ctx.arc(x,y,4,0,7); ctx.fill();
        ctx.fillText(NAMES[i], x, y-8);
      });
      // مارکر انتخاب
      const x = 30 + (lng-39)*45, y = 320 - (lat-21)*34;
      mk.style.left = (x-9) + 'px'; mk.style.top = (y-18) + 'px';
      ctx.fillStyle = 'rgba(231,76,60,.9)';
      ctx.beginPath(); ctx.arc(x,y,7,0,7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x,y,12,0,7); ctx.stroke();
    }
    redraw(+$('#mp-lat').value, +$('#mp-lng').value);
    wrap.addEventListener('click', e => {
      const r = wrap.getBoundingClientRect();
      const x = (e.clientX - r.left) * (600 / r.width);
      const y = (e.clientY - r.top) * (340 / r.height);
      const lat = +(21 + (320-y)/34).toFixed(4);
      const lng = +(39 + (x-30)/45).toFixed(4);
      $('#mp-lat').value = lat; $('#mp-lng').value = lng;
      redraw(lat, lng);
    });
    $('#mp-lat').addEventListener('input', () => redraw(+$('#mp-lat').value||0, +$('#mp-lng').value||0));
    $('#mp-lng').addEventListener('input', () => redraw(+$('#mp-lat').value||0, +$('#mp-lng').value||0));
    $('#mp-cancel').addEventListener('click', () => m.style.display = 'none');
    $('#mp-ok').addEventListener('click', () => {
      cb({ lat: +$('#mp-lat').value || initial.lat, lng: +$('#mp-lng').value || initial.lng });
      m.style.display = 'none';
    });
  }

  function previewKmlMap(el, g){
    if (!el || typeof window.L === 'undefined' || !g || !g.holes) return;
    el.style.display = 'block';
    if (el._leaf){ try { el._leaf.remove(); } catch(e){} el._leaf = null; }
    el.innerHTML = '';
    const map = window.L.map(el, { zoomControl:true, attributionControl:false }).setView([31.90, 49.31], 16);
    el._leaf = map;
    window.L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { maxZoom:20, subdomains:'abcd' }).addTo(map);
    const group = [];
    Object.keys(g.holes).forEach(function(k){
      const h = g.holes[k];
      (h.fairways||[]).forEach(function(fw){
        group.push(window.L.polygon(fw.latlngs, { color:'#3d9e6a', weight:1.4, fillOpacity:0.22 }).addTo(map));
      });
      if (h.teeF || h.tee){
        const t = h.teeF || h.tee;
        group.push(window.L.circleMarker([t.lat,t.lng], { radius:6, color:'#f0d989', fillColor:'#f0d989', fillOpacity:1 }).bindTooltip('T'+k+' W', { permanent:false }).addTo(map));
      }
      if (h.teeM){
        group.push(window.L.circleMarker([h.teeM.lat,h.teeM.lng], { radius:6, color:'#2E86DE', fillColor:'#2E86DE', fillOpacity:1 }).bindTooltip('T'+k+' M', { permanent:false }).addTo(map));
      }
      if (h.green){
        group.push(window.L.circleMarker([h.green.lat,h.green.lng], { radius:7, color:'#1e3d2f', fillColor:'#1e3d2f', fillOpacity:1 }).bindTooltip('H'+k, { permanent:false }).addTo(map));
      }
    });
    if (group.length){
      try { map.fitBounds(window.L.featureGroup(group).getBounds().pad(0.2), { maxZoom:18 }); } catch(e){}
    }
    setTimeout(function(){ try { map.invalidateSize(); } catch(e){} }, 80);
  }

  /* ── تب زمین‌ها ── */
  const COURSE_ZOOM_LOCK_MIN = 14, COURSE_ZOOM_LOCK_MAX = 20, COURSE_ZOOM_LOCK_STEP = 1/3;
  function normalizeCourseZoomLock(value){
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.max(COURSE_ZOOM_LOCK_MIN, Math.min(COURSE_ZOOM_LOCK_MAX, Math.round(n * 3) / 3));
  }
  function courseZoomLockOf(rec){
    if (!rec || typeof rec !== 'object') return null;
    /* مقدار maxLock نسخه‌های قبلی را به‌عنوان مرز زوم‌اوت حفظ می‌کنیم. */
    const raw = rec.minZoomLock != null ? rec.minZoomLock : rec.maxLock;
    return normalizeCourseZoomLock(raw);
  }
  function courseZoomText(value){
    const n = normalizeCourseZoomLock(value);
    if (n == null) return '';
    let text = String(Math.round(n * 100) / 100);
    if (text.indexOf('.') >= 0) text = text.replace(/0+$/,'').replace(/\.$/,'');
    return D.fa(text.replace('.', '٫'));
  }
  function saveCourseZoomLock(rec, value){
    const n = normalizeCourseZoomLock(value);
    if (n == null) return;
    rec.minZoomLock = n;
    delete rec.maxLock;
  }

  function mgmtCourses(body){
    const S = gstate().S;
    const extra = extraCourses();
    const ov = (D.loadCourseOverride ? D.loadCourseOverride() : {}) || {};
    const rows = D.COURSES.map((c) => {
      const o = ov[c[0]] || {};
      const pars = (o.pars && o.pars.length) ? o.pars : (D.parsOf(c[0]) || D.COURSE_PARS[c[0]] || []);
      const index = (o.index && o.index.length) ? o.index : ((D.indexOf && D.indexOf(c[0])) || []);
      const distancesF = Array.isArray(o.distancesF) ? o.distancesF : (Array.isArray(o.distances) ? o.distances : []);
      const distancesM = Array.isArray(o.distancesM) ? o.distancesM : [];
      const isMis = c[0] === 1 || String(c[1]).indexOf('مسجدسلیمان') >= 0;
      return { id:c[0], name: o.name || c[1], loc: o.loc || c[2], holes: pars.length || c[3], pars, index, distances:distancesF, distancesF, distancesM, base:true, lat: o.lat != null ? o.lat : (isMis ? 31.90494 : 24.7136), lng: o.lng != null ? o.lng : (isMis ? 49.31398 : 46.6753) };
    });
    extra.forEach((c,i) => {
      if (!c || (D.isArchivedCourse && D.isArchivedCourse(c))) return;
      const id = D.courseIdOf ? D.courseIdOf(c, i) : (1000 + i);
      const distancesF = Array.isArray(c.distancesF) ? c.distancesF : (Array.isArray(c.distances) ? c.distances : []);
      const distancesM = Array.isArray(c.distancesM) ? c.distancesM : [];
      rows.push({ id, name:c.name, loc:c.loc||'ریاض', holes:(c.pars&&c.pars.length)?c.pars.length:c.holes, pars:c.pars||[], index:c.index||[], distances:distancesF, distancesF, distancesM, base:false, idx:i, geoId:c.geoId, lat:c.lat, lng:c.lng });
    });
    const archived = extra.filter(c => c && D.isArchivedCourse && D.isArchivedCourse(c));
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">➕</span><h3>طراح زمین — ثبت زمین جدید</h3><span class="tag">افزودن / حذف میدان</span></div>
      <div class="field-grid" style="margin-top:10px">
        <div><label>نام زمین</label><input class="input" id="mc-name" style="width:100%" placeholder="زمین جدید"></div>
        <div><label>محل / شهر</label><input class="input" id="mc-loc" style="width:100%" value="ریاض"></div>
        <div><label>مختصات (lat, lng)</label>
          <div style="display:flex;gap:6px"><input class="input" id="mc-lat" value="24.7136" style="width:50%;direction:ltr"><input class="input" id="mc-lng" value="46.6753" style="width:50%;direction:ltr"></div>
        </div>
      </div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <button class="btn sm ghost" id="mc-pick">📍 انتخاب روی نقشه</button>
        <button class="btn sm ghost" id="mc-map">🛰 پیش‌نمایش ماهواره‌ای</button>
      </div>
      <div style="margin-top:12px">
        <label>فایل گوگل‌ارث (KML)</label>
        <input class="input" type="file" id="mc-kml" accept=".kml,.xml,application/vnd.google-earth.kml+xml" style="width:100%">
        <div id="mc-kml-rep" class="mc-kml-report"></div>
        <div id="mc-kml-map" style="display:none;height:280px;margin-top:10px;border-radius:14px;overflow:hidden;border:1px solid var(--line-soft)"></div>
      </div>
      <div id="mc-pars" class="hp-par-wrap"></div>
      <button class="btn sm" id="mc-add" style="margin-top:14px">+ ثبت زمین</button>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">🗺️</span><h3>زمین‌های آکادمی</h3><span class="tag">${D.fa(S.courses.length)} زمین فعال</span></div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr>
        <th>شناسه</th><th>نام</th><th>محل</th><th>میدان</th><th>پار کل</th><th>موقعیت</th><th>عملیات</th>
      </tr></thead><tbody id="mc-rows"></tbody></table></div>
    </div>
    <div class="glass" style="margin-top:14px">
      <div class="card-head"><span class="ic">♻️</span><h3>زمین‌های بایگانی‌شده</h3><span class="tag">قابل‌بازیابی</span></div>
      <div id="mc-archived"></div>
    </div>`;
    renderCourseKmlReport();
    let parVals = Array.from({length:18}, () => 4);
    let idxVals = Array.from({length:18}, (_,i) => i + 1);
    let distanceFVals = Array.from({length:18}, () => '');
    let distanceMVals = Array.from({length:18}, () => '');
    bindParEditor($('#mc-pars'), parVals, idxVals, distanceFVals, distanceMVals);
    const kmlInp = $('#mc-kml');
    if (kmlInp) kmlInp.addEventListener('change', function(){
      const f = kmlInp.files && kmlInp.files[0];
      const generation = ++kmlCaptureGeneration;
      const mapEl = $('#mc-kml-map');
      if (mapEl){ mapEl.style.display = 'none'; mapEl.innerHTML = ''; }
      if (!f){ kmlDraft = null; kmlReportState = null; renderCourseKmlReport(); return; }
      kmlDraft = null; kmlReportState = null; renderCourseKmlReport();
      if (!window.CourseGeo){
        kmlReportState = { error:true, message:'ابزار خواندن فایل زمین بارگذاری نشده است؛ صفحه را تازه‌سازی و دوباره تلاش کنید.' };
        renderCourseKmlReport(); APP.toast('ماژول زمین بار نشده', 'red'); return;
      }
      const reader = new FileReader();
      reader.onload = function(){
        if (generation !== kmlCaptureGeneration) return;
        try {
          const g = CourseGeo.parseKml(String(reader.result || ''));
          const sm = CourseGeo.summary(g);
          const hasBounds = !!(g.bounds && isFinite(g.bounds.south) && isFinite(g.bounds.north) && isFinite(g.bounds.west) && isFinite(g.bounds.east));
          const hasCapture = !!(hasBounds && window.EarthShot && typeof EarthShot.captureFor === 'function');
          kmlReportState = createKmlReportState(sm, hasBounds, hasCapture);
          kmlDraft = g;
          renderCourseKmlReport();
          /* عکس‌های زمین (ماهواره + توپوگرافی، ۴ برابر محدوده) همان‌جا گرفته می‌شوند */
          if (hasCapture){
            const updateCapture = (mode, p, meta) => {
              if (generation !== kmlCaptureGeneration || !kmlReportState || !kmlReportState.captures[mode]) return;
              const capture = kmlReportState.captures[mode];
              if (meta && typeof meta === 'object' && meta.complete){
                capture.status = meta.ok ? 'done' : 'error';
                capture.progress = meta.ok ? 100 : kmlPercent(p);
                capture.message = meta.ok ? 'تصویر با موفقیت دریافت شد.' : 'دریافت تصویر کامل نشد؛ اتصال نقشه را بررسی و دوباره فایل را انتخاب کنید.';
              } else {
                capture.status = 'running';
                capture.progress = kmlPercent(p);
                capture.message = 'در حال دریافت کاشی‌های نقشه…';
              }
              renderCourseKmlReport();
            };
            kmlDraft._shots = EarthShot.captureFor('pending', g.bounds, updateCapture).then(shots => {
              if (generation === kmlCaptureGeneration && kmlReportState){
                ['sat','topo'].forEach(mode => {
                  const capture = kmlReportState.captures[mode];
                  const ready = !!(shots && shots[mode] && shots[mode].blob);
                  capture.status = ready ? 'done' : 'error';
                  if (ready) capture.progress = 100;
                  if (!ready && !capture.message) capture.message = 'دریافت تصویر کامل نشد؛ اتصال نقشه را بررسی و دوباره فایل را انتخاب کنید.';
                });
                renderCourseKmlReport();
              }
              return shots;
            }).catch(() => {
              if (generation === kmlCaptureGeneration && kmlReportState){
                ['sat','topo'].forEach(mode => {
                  const capture = kmlReportState.captures[mode];
                  if (capture.status !== 'done'){
                    capture.status = 'error';
                    capture.message = 'دریافت تصویر کامل نشد؛ اتصال نقشه را بررسی و دوباره فایل را انتخاب کنید.';
                  }
                });
                renderCourseKmlReport();
              }
              return null;
            });
          }
          if (sm.pars && sm.pars.length){
            parVals = sm.pars.slice();
            while (idxVals.length < parVals.length) idxVals.push(idxVals.length + 1);
            idxVals.length = parVals.length;
            while (distanceFVals.length < parVals.length) distanceFVals.push('');
            distanceFVals.length = parVals.length;
            while (distanceMVals.length < parVals.length) distanceMVals.push('');
            distanceMVals.length = parVals.length;
            bindParEditor($('#mc-pars'), parVals, idxVals, distanceFVals, distanceMVals);
          }
          if (g.center){
            $('#mc-lat').value = g.center.lat.toFixed(6);
            $('#mc-lng').value = g.center.lng.toFixed(6);
          }
          if (!($('#mc-name').value || '').trim() && f.name) $('#mc-name').value = f.name.replace(/\.kml$/i,'');
          previewKmlMap($('#mc-kml-map'), g);
        } catch(err){
          try { console.error('mc-kml parse:', err); } catch(e){}
          kmlDraft = null;
          kmlReportState = { error:true, message:'ساختار فایل KML خوانده نشد. قالب و سلامت فایل را بررسی و دوباره انتخاب کنید.' };
          renderCourseKmlReport();
          APP.toast('خواندن KML ناموفق بود', 'red');
        }
      };
      reader.onerror = function(){
        if (generation !== kmlCaptureGeneration) return;
        kmlDraft = null;
        kmlReportState = { error:true, message:'فایل خوانده نشد؛ دوباره انتخابش کنید یا از سالم‌بودن فایل مطمئن شوید.' };
        renderCourseKmlReport();
        APP.toast('خواندن فایل ناموفق بود', 'red');
      };
      reader.readAsText(f);
    });
    $('#mc-pick').addEventListener('click', () => openMapPicker(c => {
      $('#mc-lat').value = c.lat; $('#mc-lng').value = c.lng;
      APP.toast('موقعیت انتخاب شد: ' + c.lat + ' , ' + c.lng, 'green');
    }, { lat:+$('#mc-lat').value, lng:+$('#mc-lng').value }));
    $('#mc-map').addEventListener('click', () => showSatelliteModal({ id:999, name:$('#mc-name').value||'زمین جدید', lat:+$('#mc-lat').value, lng:+$('#mc-lng').value }, parVals.length));
    $('#mc-add').addEventListener('click', async () => {
      const name = $('#mc-name').value.trim();
      if (!name){ APP.toast('نام زمین را وارد کنید', 'red'); return; }
      const pars = parVals.slice();
      if (!pars.length){ APP.toast('حداقل یک میدان لازم است', 'red'); return; }
      const distancesF = normalizeHoleDistances(distanceFVals, pars.length);
      const distancesM = normalizeHoleDistances(distanceMVals, pars.length);
      const rec = { name, loc: $('#mc-loc').value.trim() || 'ریاض', holes: pars.length, pars, index: idxVals.slice(0, pars.length), distances:distancesF, distancesF, distancesM, lat:+$('#mc-lat').value, lng:+$('#mc-lng').value };
      if (kmlDraft && window.CourseGeo){
        rec.geoId = 'c' + Date.now();
        kmlDraft.name = name;
        /* اگر عکس‌ها هنوز در حال گرفته‌شدن‌اند، همین‌جا کامل شوند */
        let satMeta = null, shots = null;
        if (kmlDraft._shots){
          APP.toast('در حال آماده‌سازی تصویر زمین…', 'blue');
          try { shots = await kmlDraft._shots; if (shots && shots.sat) satMeta = shots.sat.meta; } catch(e){}
        }
        if (!satMeta && kmlDraft.bounds && window.EarthShot) satMeta = EarthShot.expand(kmlDraft.bounds);
        delete kmlDraft._shots;
        if (satMeta) kmlDraft.sat = { south: satMeta.south, west: satMeta.west, north: satMeta.north, east: satMeta.east, zoom: satMeta.zoom, src: satMeta.src || 'earthshot' };
        /* ثبت فوری؛ عکس‌های فشرده در پس‌زمینه، دائمی داخل خود رکورد می‌نشینند */
        CourseGeo.set(rec.geoId, kmlDraft);
        if (window.EarthShot) EarthShot.rekey('pending', rec.geoId).catch(()=>{});
        if (kmlDraft.sat && window.EarthShot && EarthShot.toCompact && shots){
          const cap = 360000; /* هر عکس حداکثر ~۳۶۰KB کاراکتر */
          const pImg  = (shots.sat  && shots.sat.blob)  ? EarthShot.toCompact(shots.sat.blob, cap)  : Promise.resolve(null);
          const pTopo = (shots.topo && shots.topo.blob) ? EarthShot.toCompact(shots.topo.blob, cap) : Promise.resolve(null);
          Promise.all([pImg, pTopo]).then(([img, imgTopo]) => {
            if (!img && !imgTopo) return;
            try {
              const all = JSON.parse(localStorage.getItem('ga_course_geo') || '{}');
              const r = all[rec.geoId];
              if (!r || !r.sat) return;
              r.sat = Object.assign({}, r.sat);
              if (img) r.sat.img = img;
              if (imgTopo) r.sat.imgTopo = imgTopo;
              CourseGeo.set(rec.geoId, r);
            } catch(e){}
          }).catch(() => {});
        }
      }
      try {
        if (D.createCourse) D.createCourse(rec);
        else {
          const latest = extraCourses(); latest.push(rec); saveCourses(latest);
        }
      } catch(err){
        APP.toast('ذخیرهٔ زمین ناموفق بود؛ فهرست تغییر نکرد. فضای دستگاه را بررسی کنید.', 'red');
        return;
      }
      APP.reloadData(); APP.go('mgmt'); mgmtTab='courses';
      APP.toast('زمین «' + name + '» ثبت شد ✓', 'green');
    });
    const geoLocks = (() => { try { const all = JSON.parse(localStorage.getItem('ga_course_geo') || '{}'); const m = {}; Object.keys(all).forEach(k => { const z = courseZoomLockOf(all[k]); if (z != null) m[k] = z; }); return m; } catch (e) { return {}; } })();
    const lockChip = r => {
      const course = !r.base && D.courseById ? D.courseById(r.id) : null;
      const gid = r.base ? (String(r.id) === '1' ? '1' : null) : (course && course.geoId) || r.geoId;
      return (gid && geoLocks[gid] != null) ? ` <span class="chip dim" title="مرز زوم‌اوت قفل‌شده">🔒 z${courseZoomText(geoLocks[gid])}</span>` : '';
    };
    $('#mc-rows').innerHTML = rows.map((r,i) => `<tr class="${r.base?'':'custom-row'}">
      <td class="num">${D.fa(r.id)}</td><td><b>${esc(r.name)}</b> ${r.base?'<span class="chip dim">پایه</span>':'<span class="chip purple">سفارشی</span>'}${lockChip(r)}</td>
      <td>${esc(r.loc)}</td><td class="num">${D.fa(r.holes)}</td>
      <td class="num" style="color:var(--gold-l)">${D.fa(r.pars.reduce((a,b)=>a+b,0))}</td>
      <td><button class="btn sm ghost" data-act="sat" data-idx="${i}">🛰 نقشه</button></td>
      <td><div class="row-actions">
        <button class="btn sm ghost" data-act="editc" data-idx="${i}">✏️ ویرایش</button>
        ${r.base ? '' : `<button class="btn sm danger" data-act="delc" data-course-id="${r.id}">🗑 بایگانی</button>`}
      </div></td></tr>`).join('');
    const archivedWrap = $('#mc-archived');
    if (archivedWrap){
      archivedWrap.innerHTML = archived.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>شناسه</th><th>نام</th><th>محل</th><th>عملیات</th></tr></thead><tbody>
        ${archived.map(c => `<tr><td class="num">${D.fa(D.courseIdOf ? D.courseIdOf(c, 0) : c.courseId)}</td><td><b>${esc(c.name||'زمین بدون نام')}</b></td><td>${esc(c.loc||'—')}</td><td><button class="btn sm ghost" data-act="restorec" data-course-id="${D.courseIdOf ? D.courseIdOf(c, 0) : c.courseId}">↩ بازیابی</button></td></tr>`).join('')}
      </tbody></table></div>` : `<div style="padding:12px;color:var(--muted);font-size:12px">زمین بایگانی‌شده‌ای وجود ندارد.</div>`;
    }
    body.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      const act = b.dataset.act;
      if (act === 'delc'){
        const courseId = +b.dataset.courseId;
        const course = D.courseById ? D.courseById(courseId) : null;
        if (!course || (D.isArchivedCourse && D.isArchivedCourse(course))){ APP.toast('این زمین دیگر فعال نیست؛ فهرست را تازه کنید.', 'orange'); return; }
        if (!confirm('زمین «' + (course.name || 'بدون نام') + '» بایگانی شود؟ اطلاعات نقشه و سوابق حذف نمی‌شوند و امکان بازیابی دارید.')) return;
        try {
          if (D.archiveCourse) D.archiveCourse(courseId);
          else throw new Error('API بایگانی زمین موجود نیست');
        } catch(err){ APP.toast('بایگانی انجام نشد؛ داده‌ها تغییر نکردند.', 'red'); return; }
        APP.reloadData(); APP.go('mgmt'); mgmtTab='courses'; APP.toast('زمین بایگانی شد؛ شناسه و سابقه ثابت ماندند ♻️','orange');
        return;
      }
      if (act === 'restorec'){
        const courseId = +b.dataset.courseId;
        try { if (D.restoreCourse) D.restoreCourse(courseId); else throw new Error('API بازیابی زمین موجود نیست'); }
        catch(err){ APP.toast('بازیابی انجام نشد؛ داده‌ها تغییر نکردند.', 'red'); return; }
        APP.reloadData(); APP.go('mgmt'); mgmtTab='courses'; APP.toast('زمین بازیابی شد ✓','green');
        return;
      }
      const idx = +b.dataset.idx;
      const r = rows[idx];
      if (!r) return;
      if (act === 'sat') showSatelliteModal(r, r.holes);
      if (act === 'editc') editCourseModal(r);
    }));
  }

  function showSatelliteModal(course, holes){
    let m = $('#modal-sat');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-sat';
      m.style.cssText = 'position:fixed;inset:0;z-index:210;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.75);backdrop-filter:blur(6px)';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    }
    m.innerHTML = `
    <div class="glass gold-border" style="width:min(720px,94vw);padding:18px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch">
      <div class="card-head"><span class="ic">🛰</span><h3>نمای زمین — ${esc(course.name)}</h3><span class="tag">${D.fa(holes)} حفره</span> <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px;line-height:1.4">✕</button></div>
      <div style="display:flex;gap:6px;margin-top:12px;align-items:center;flex-wrap:wrap">
        <div class="em-bg" style="display:flex;gap:4px">
          <button type="button" class="em-btn on" data-satmode="sat">🛰 ماهواره‌ای</button>
          <button type="button" class="em-btn" data-satmode="topo">⛰ توپوگرافی</button>
        </div>
        <span id="sat-status" style="font-size:12px;color:var(--muted)"></span>
      </div>
      <div class="sat-wrap" style="margin-top:10px">
        <img id="sat-img" alt="نمای زمین" style="display:none;width:100%;aspect-ratio:2/1;object-fit:cover" />
        <canvas id="sat-canvas" style="display:none"></canvas>
        <div class="sat-overlay">${esc(course.name)} • ${esc(course.loc||'')}</div>
        <div class="sat-coords">${(course.lat||24.7136).toFixed(5)}, ${(course.lng||46.6753).toFixed(5)}</div>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;justify-content:flex-end;flex-wrap:wrap">
        <button class="btn sm ghost" id="sat-gmaps">🗺 باز کردن در Google Maps</button>
        <button class="btn sm" id="sat-close">بستن</button>
      </div>
    </div>`;
    m.style.display = 'flex';
    /* عکس واقعی زمین: اول نسخهٔ دائمی رکورد (همه‌جا هست)، بعد نسخهٔ این دستگاه، بعد گرفتن تازه.
       فقط اگر هیچ‌کدام نبود، طرح شماتیک قدیمی نشان داده می‌شود. */
    const st = $('#sat-status'), im = $('#sat-img'), cvEl = $('#sat-canvas');
    const courseId = course.base ? 'mis' : String(course.id || '');
    function satRec(){ try { return (window.CourseGeo && CourseGeo.pack) ? (CourseGeo.pack(courseId).sat || null) : null; } catch(e){ return null; } }
    function geoKey(){ try { return (window.CourseGeo && CourseGeo.keyOf) ? CourseGeo.keyOf(courseId) : String(courseId); } catch(e){ return String(courseId); } }
    function geoBounds(){ try { const p = (window.CourseGeo && CourseGeo.pack) ? CourseGeo.pack(courseId) : null; return (p && p.bounds) || null; } catch(e){ return null; } }
    let mode = 'sat';
    function resolve(){
      const rec = satRec();
      const recUrl = mode === 'topo' ? (rec && (rec.imgTopo || rec.topo)) : (rec && (rec.img || rec.url));
      if (recUrl) return Promise.resolve({ url: recUrl, from: 'permanent' });
      if (!window.EarthShot) return Promise.resolve(null);
      const have = EarthShot.urlFor(geoKey(), mode);
      if (have) return Promise.resolve({ url: have, from: 'device' });
      const ext = (rec && isFinite(rec.south)) ? rec : (geoBounds() ? EarthShot.expand(geoBounds()) : null);
      if (!ext) return Promise.resolve(null);
      st.textContent = 'در حال آماده‌سازی تصویر زمین…';
      return EarthShot.ensure(geoKey(), mode, ext).then(u => u ? { url: u, from: 'fresh' } : null).catch(() => null);
    }
    function fallback(){
      st.textContent = 'تصویر واقعی این زمین هنوز در دسترس نیست؛ با واردکردن KML به‌صورت خودکار ساخته می‌شود.';
      im.style.display = 'none'; cvEl.style.display = 'block';
      drawSatellite(cvEl, { id: course.id||1, lat: course.lat||24.7136, lng: course.lng||46.6753 }, holes);
    }
    function render(){
      st.textContent = '';
      resolve().then(r => {
        if (r && r.url){
          im.style.display = 'block'; cvEl.style.display = 'none';
          im.onerror = () => { im.style.display = 'none'; fallback(); };
          im.src = r.url;
          st.textContent = r.from === 'permanent' ? 'عکس واقعی زمین — ذخیرهٔ دائمی و در همه‌جا در دسترس' :
                           (r.from === 'device' ? 'عکس واقعی زمین — نسخهٔ همین دستگاه' : 'عکس واقعی زمین — همین حالا گرفته شد');
        } else fallback();
      }).catch(() => fallback());
    }
    m.querySelectorAll('[data-satmode]').forEach(b => b.addEventListener('click', () => {
      mode = b.getAttribute('data-satmode') || 'sat';
      m.querySelectorAll('[data-satmode]').forEach(x => x.classList.toggle('on', x === b));
      render();
    }));
    render();
    $('#sat-close').addEventListener('click', () => m.style.display = 'none');
    $('#sat-gmaps').addEventListener('click', () => {
      window.open('https://www.google.com/maps?q=' + (course.lat||24.7136) + ',' + (course.lng||46.6753), '_blank');
    });
  }

  function editCourseModal(r){
    let m = $('#modal-edit');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-edit';
      m.style.cssText = 'position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    }
    m.innerHTML = `
      <div class="glass gold-border" style="width:min(920px,96vw);padding:22px;max-height:92vh;overflow:auto">
      <div class="card-head"><span class="ic">✏️</span><h3>ویرایش زمین — ${esc(r.name)}</h3><span class="tag">${r.base?'پایه':'سفارشی'}</span></div>
      <div class="field-grid" style="margin-top:12px">
        <div><label>نام</label><input class="input" id="ec-name" style="width:100%" value="${esc(r.name)}"></div>
        <div><label>محل</label><input class="input" id="ec-loc" style="width:100%" value="${esc(r.loc)}"></div>
        <div><label>مختصات lat</label><input class="input" id="ec-lat" style="width:100%;direction:ltr" value="${r.lat||24.7136}"></div>
        <div><label>مختصات lng</label><input class="input" id="ec-lng" style="width:100%;direction:ltr" value="${r.lng||46.6753}"></div>
      </div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn sm ghost" id="ec-pick">📍 انتخاب روی نقشه</button>
        <label class="btn sm ghost" style="cursor:pointer">📥 جایگزینی KML<input type="file" id="ec-kml" accept=".kml,.xml" style="display:none"></label>
      </div>
      <div id="ec-kml-rep" class="mc-kml-report"></div>
      <div style="margin-top:12px">
        <div class="earth-stage" dir="ltr" style="height:300px;border-radius:14px;overflow:hidden;border:1px solid var(--line-soft)">
          <div id="ec-geo-map" class="earth-map" dir="ltr"></div>
        </div>
        <div class="earth-tools" style="margin-top:8px;align-items:center">
          <select class="sel" id="earth-hole"></select>
          <div class="em-seg" id="ec-geo-gender">
            <button type="button" class="em-seg-btn on" data-gender="F">زن</button>
            <button type="button" class="em-seg-btn" data-gender="M">مرد</button>
          </div>
          <button type="button" class="btn sm ghost on" id="earth-edit-geo">✏️ ویرایش تی / حفره / فروی</button>
          <div class="em-bg" style="display:flex;gap:4px">
            <button type="button" class="em-btn on" data-earth-bg="sat" title="ماهواره"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 2.2v1.8M8 12v1.8M2.2 8h1.8M12 8h1.8M4.1 4.1l1.3 1.3M10.6 10.6l1.3 1.3M4.1 11.9l1.3-1.3M10.6 5.4l1.3-1.3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>
            <button type="button" class="em-btn" data-earth-bg="topo" title="توپوگرافی"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.6 12.6L5.2 6.2l2.6 3.6L11.2 3.8 14.4 12.6Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg></button>
          </div>
          <span id="earth-geo-hint" style="font-size:12px;color:var(--muted);line-height:1.5"></span>
        </div>
        <div id="ec-zoomlock" style="display:flex;gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap;font-size:12.5px">
          <span style="color:var(--muted)">🔒 مرز زوم‌اوت این زمین:</span>
          <b id="ec-zl-val">آزاد (پیش‌فرض)</b>
          <span id="ec-zl-cur" style="color:var(--muted)"></span>
          <button type="button" class="btn sm ghost" id="ec-zl-lock" title="قفل زوم‌اوت روی همین اندازه">🔒 قفل زوم‌اوت فعلی</button>
          <button type="button" class="btn sm ghost" id="ec-zl-minus" aria-label="اجازهٔ زوم‌اوت بیشتر" title="اجازهٔ زوم‌اوت بیشتر" style="display:none;padding:2px 10px">−</button>
          <button type="button" class="btn sm ghost" id="ec-zl-plus" aria-label="محدودکردن زوم‌اوت" title="محدودکردن زوم‌اوت" style="display:none;padding:2px 10px">＋</button>
          <button type="button" class="btn sm ghost" id="ec-zl-open" style="display:none">🔓 حذف قفل</button>
          <span style="color:var(--muted);flex-basis:100%;line-height:1.7">پس از قفل، تصویر از این حد کوچک‌تر نمی‌شود؛ به زمین نزدیک‌شدن آزاد است و می‌توانید تا سقف زوم نقشه پیش بروید. این حد برای هر زمین جداست. دکمه‌های + و − هر بار یک‌سوم گام زوم حرکت می‌کنند.</span>
        </div>
      </div>
            <div id="ec-pars" class="hp-par-wrap"></div>
      <div style="display:flex;gap:10px;margin-top:18px;justify-content:flex-end">
        <button class="btn sm ghost" id="ec-cancel">انصراف</button>
        <button class="btn sm" id="ec-save">💾 ذخیره</button>
      </div>
    </div>`;
    m.style.display = 'flex';
    ++kmlEditCaptureGeneration;
    let editKmlState = null;
    renderKmlReportElement($('#ec-kml-rep'), null, true);
    const parVals = (r.pars && r.pars.length) ? r.pars.slice() : Array.from({length: r.holes || 18}, () => 4);
    const idxVals = (r.index && r.index.length) ? r.index.slice() : ((D.indexOf && r.id != null) ? D.indexOf(r.id).slice() : Array.from({length: parVals.length}, (_,i) => i + 1));
    const legacyDistanceF = Array.isArray(r.distancesF) ? r.distancesF : r.distances;
    const distanceFVals = Array.isArray(legacyDistanceF) ? legacyDistanceF.slice(0, parVals.length).map(v => v == null ? '' : String(v)) : [];
    const distanceMVals = Array.isArray(r.distancesM) ? r.distancesM.slice(0, parVals.length).map(v => v == null ? '' : String(v)) : [];
    while (idxVals.length < parVals.length) idxVals.push(idxVals.length + 1);
    idxVals.length = parVals.length;
    while (distanceFVals.length < parVals.length) distanceFVals.push('');
    while (distanceMVals.length < parVals.length) distanceMVals.push('');
    bindParEditor($('#ec-pars'), parVals, idxVals, distanceFVals, distanceMVals);
    let geoGender = 'F';
    function mountGeoEdit(){
      if (!window.EarthMap) return;
      try { EarthMap.destroy(); } catch(e){}
      const el = $('#ec-geo-map');
      if (!el) return;
      EarthMap.mount(el, {
        center: { lat: +$('#ec-lat').value || 31.90494, lng: +$('#ec-lng').value || 49.31398 },
        zoom: 16,
        courseId: r.base ? 'mis' : String(r.id),
        tourCourse: r.id,
        holeCount: parVals.length,
        gender: geoGender
      });
      if (EarthMap.setEdit) EarthMap.setEdit(true);
      const b = $('#earth-edit-geo');
      if (b) b.classList.add('on');
    }
    function closeEditModal(){
      ++kmlEditCaptureGeneration;
      try { if (window.EarthMap) EarthMap.destroy(); } catch(e){}
      m.style.display = 'none';
    }
    /* ── قفل حداکثر زوم زمین: مدیر روی نقشه زوم می‌کند، سطح مناسب را قفل می‌کند ── */
    function zlGeoId(){
      const course = !r.base && D.courseById ? D.courseById(r.id) : null;
      return r.base ? String(r.id) : ((course && course.geoId) || r.geoId || ('c'+r.id));
    }
    function zlRec(){ try { return (JSON.parse(localStorage.getItem('ga_course_geo') || '{}'))[zlGeoId()] || null; } catch(e){ return null; } }
    const zlVal = () => $('#ec-zl-val'), zlCur = () => $('#ec-zl-cur');
    function zlPaint(){
      const v = courseZoomLockOf(zlRec());
      const el = zlVal(); if (!el) return;
      el.textContent = v != null ? ('زوم‌اوت تا z' + courseZoomText(v) + ' قفل است') : 'آزاد (پیش‌فرض)';
      const show = v != null ? '' : 'none';
      ['#ec-zl-minus','#ec-zl-plus','#ec-zl-open'].forEach(id => { const b = $(id); if (b) b.style.display = show; });
      const minus = $('#ec-zl-minus'), plus = $('#ec-zl-plus');
      if (minus) minus.disabled = v != null && v <= COURSE_ZOOM_LOCK_MIN + 1e-6;
      if (plus) plus.disabled = v != null && v >= COURSE_ZOOM_LOCK_MAX - 1e-6;
    }
    function zlSave(fn){
      const gid = zlGeoId();
      let all = {}; try { all = JSON.parse(localStorage.getItem('ga_course_geo') || '{}'); } catch(e){}
      if (!all[gid]){ if (gid === '1') all[gid] = {}; else return; }
      fn(all[gid]);
      if (window.CourseGeo) CourseGeo.set(gid, all[gid]);
      zlPaint();
    }
    function zlAdjustLock(delta){
      const current = courseZoomLockOf(zlRec());
      const base = current != null ? current : normalizeCourseZoomLock((window.EarthMap && EarthMap.zoom()) || 16);
      if (base == null) return;
      zlSave(rec => saveCourseZoomLock(rec, base + delta * COURSE_ZOOM_LOCK_STEP));
    }
    (function zlBind(){
      if (!window.EarthMap || !EarthMap.onZoom) return;
      try { EarthMap.onZoom(z => { const c = zlCur(); if (c) c.textContent = 'زوم فعلی: z' + courseZoomText(z); }); } catch(e){}
      const lb = $('#ec-zl-lock');
      if (lb) lb.addEventListener('click', () => {
        const z = normalizeCourseZoomLock(window.EarthMap && EarthMap.zoom());
        if (z == null) return;
        zlSave(rec => saveCourseZoomLock(rec, z));
        APP.toast('مرز زوم‌اوت این زمین روی z' + courseZoomText(z) + ' قفل شد 🔒', 'green');
      });
      const pm = $('#ec-zl-minus');
      if (pm) pm.addEventListener('click', () => zlAdjustLock(-1));
      const pp = $('#ec-zl-plus');
      if (pp) pp.addEventListener('click', () => zlAdjustLock(1));
      const po = $('#ec-zl-open');
      if (po) po.addEventListener('click', () => { zlSave(rec => { delete rec.minZoomLock; delete rec.maxLock; }); APP.toast('قفل زوم‌اوت برداشته شد — نمایش آزاد 🔓', 'orange'); });
      zlPaint();
    })();
    mountGeoEdit();
    document.querySelectorAll('#ec-geo-gender [data-gender]').forEach(b => {
      b.addEventListener('click', () => {
        geoGender = b.getAttribute('data-gender') || 'F';
        document.querySelectorAll('#ec-geo-gender [data-gender]').forEach(x => x.classList.toggle('on', x === b));
        mountGeoEdit();
      });
    });
    $('#ec-pick').addEventListener('click', () => openMapPicker(c => { $('#ec-lat').value = c.lat; $('#ec-lng').value = c.lng; }, { lat:+$('#ec-lat').value, lng:+$('#ec-lng').value }));
    const ecKml = $('#ec-kml');
    if (ecKml) ecKml.addEventListener('change', function(){
      const f = ecKml.files && ecKml.files[0];
      const generation = ++kmlEditCaptureGeneration;
      if (!f){ editKmlState = null; renderKmlReportElement($('#ec-kml-rep'), editKmlState, true); return; }
      editKmlState = null; renderKmlReportElement($('#ec-kml-rep'), editKmlState, true);
      if (!window.CourseGeo){
        editKmlState = { error:true, message:'ابزار خواندن فایل زمین بارگذاری نشده است؛ صفحه را تازه‌سازی و دوباره تلاش کنید.' };
        renderKmlReportElement($('#ec-kml-rep'), editKmlState, true); APP.toast('ماژول زمین بار نشده', 'red'); return;
      }
      const reader = new FileReader();
      reader.onload = function(){
        if (generation !== kmlEditCaptureGeneration) return;
        try {
          const g = CourseGeo.parseKml(String(reader.result || ''));
          const sm = CourseGeo.summary(g);
          const hasBounds = !!(g.bounds && isFinite(g.bounds.south) && isFinite(g.bounds.north) && isFinite(g.bounds.west) && isFinite(g.bounds.east));
          const canCapture = !!(hasBounds && window.EarthShot && typeof EarthShot.captureFor === 'function');
          editKmlState = createKmlReportState(sm, hasBounds, canCapture);
          renderKmlReportElement($('#ec-kml-rep'), editKmlState, true);
          const course = !r.base && D.courseById ? D.courseById(r.id) : null;
          const geoId = r.base ? String(r.id) : ((course && course.geoId) || r.geoId || ('c'+r.id));
          g.name = ($('#ec-name').value || '').trim() || g.name;
          /* عکس‌های قبلی فقط تا زمانی حفظ می‌شوند که تصویر تازه واقعاً جایگزین شود. */
          let oldSat = null;
          try { const allGeo = JSON.parse(localStorage.getItem('ga_course_geo') || '{}'); oldSat = (allGeo[geoId] && allGeo[geoId].sat) || null; } catch(e){}
          if (hasBounds && window.EarthShot){
            const ext = EarthShot.expand(g.bounds);
            if (ext) g.sat = Object.assign({ img: oldSat && oldSat.img, imgTopo: oldSat && oldSat.imgTopo }, ext, { src: 'earthshot' });
          } else if (oldSat){ g.sat = oldSat; }
          CourseGeo.set(geoId, g);
          if (canCapture){
            const updateCapture = (mode, p, meta) => {
              if (generation !== kmlEditCaptureGeneration || !editKmlState || !editKmlState.captures[mode]) return;
              const capture = editKmlState.captures[mode];
              if (meta && typeof meta === 'object' && meta.complete){
                capture.status = meta.ok ? 'done' : 'error';
                capture.progress = meta.ok ? 100 : kmlPercent(p);
                capture.message = meta.ok ? 'تصویر با موفقیت دریافت شد.' : 'دریافت تصویر کامل نشد؛ اتصال نقشه را بررسی و دوباره فایل را انتخاب کنید.';
              } else {
                capture.status = 'running';
                capture.progress = kmlPercent(p);
                capture.message = 'در حال دریافت کاشی‌های نقشه…';
              }
              renderKmlReportElement($('#ec-kml-rep'), editKmlState, true);
            };
            EarthShot.captureFor(geoId, g.bounds, updateCapture).then(async shots => {
              const compacted = { sat:false, topo:false };
              if (shots && EarthShot.toCompact){
                const cap = 360000;
                try {
                  const all = JSON.parse(localStorage.getItem('ga_course_geo') || '{}');
                  const rec = all[geoId];
                  if (rec){
                    if (shots.sat && shots.sat.blob){ const img = await EarthShot.toCompact(shots.sat.blob, cap); if (img){ rec.sat = Object.assign({}, rec.sat, { img }); compacted.sat = true; } }
                    if (shots.topo && shots.topo.blob){ const imgTopo = await EarthShot.toCompact(shots.topo.blob, cap); if (imgTopo){ rec.sat = Object.assign({}, rec.sat, { imgTopo }); compacted.topo = true; } }
                    CourseGeo.set(geoId, rec);
                  }
                } catch(e){}
              }
              if (generation === kmlEditCaptureGeneration && editKmlState){
                ['sat','topo'].forEach(mode => {
                  const capture = editKmlState.captures[mode];
                  const ready = !!(shots && shots[mode] && shots[mode].blob);
                  capture.status = ready ? 'done' : 'error';
                  if (ready) capture.progress = 100;
                  capture.message = ready ? (compacted[mode] ? 'تصویر دریافت و در رکورد زمین ذخیره شد.' : 'تصویر با موفقیت دریافت شد.') : 'دریافت تصویر کامل نشد؛ اتصال نقشه را بررسی و دوباره فایل را انتخاب کنید.';
                });
                renderKmlReportElement($('#ec-kml-rep'), editKmlState, true);
              }
              return shots;
            }).catch(() => {
              if (generation === kmlEditCaptureGeneration && editKmlState){
                ['sat','topo'].forEach(mode => {
                  const capture = editKmlState.captures[mode];
                  if (capture.status !== 'done'){
                    capture.status = 'error';
                    capture.message = 'دریافت تصویر کامل نشد؛ اتصال نقشه را بررسی و دوباره فایل را انتخاب کنید.';
                  }
                });
                renderKmlReportElement($('#ec-kml-rep'), editKmlState, true);
              }
            });
          }
          if (!r.base){
            try {
              if (D.updateCourse) D.updateCourse(r.id, { geoId });
              else {
                const lst = extraCourses();
                const item = lst.find((c,i) => c && (D.courseIdOf ? D.courseIdOf(c,i) : 1000+i) === r.id);
                if (!item) throw new Error('زمین پیدا نشد');
                item.geoId = geoId; saveCourses(lst);
              }
              r.geoId = geoId;
            } catch(err){ APP.toast('نقشه ثبت شد، اما پیوند آن به زمین ذخیره نشد؛ دوباره ذخیره کنید.', 'red'); }
          }
          if (sm.pars && sm.pars.length){
            parVals.splice(0, parVals.length, ...sm.pars);
            while (idxVals.length < parVals.length) idxVals.push(idxVals.length + 1);
            idxVals.length = parVals.length;
            while (distanceFVals.length < parVals.length) distanceFVals.push('');
            distanceFVals.length = parVals.length;
            while (distanceMVals.length < parVals.length) distanceMVals.push('');
            distanceMVals.length = parVals.length;
            bindParEditor($('#ec-pars'), parVals, idxVals, distanceFVals, distanceMVals);
          }
          if (g.center){ $('#ec-lat').value = g.center.lat.toFixed(6); $('#ec-lng').value = g.center.lng.toFixed(6); }
          APP.toast('نقشهٔ زمین از KML به‌روز شد ✓', 'green');
        } catch(e){
          try { console.error('ec-kml parse:', e); } catch(_){}
          editKmlState = { error:true, message:'ساختار فایل KML خوانده نشد. قالب و سلامت فایل را بررسی و دوباره انتخاب کنید.' };
          renderKmlReportElement($('#ec-kml-rep'), editKmlState, true);
          APP.toast('خواندن KML ناموفق بود', 'red');
        }
      };
      reader.onerror = function(){
        if (generation !== kmlEditCaptureGeneration) return;
        editKmlState = { error:true, message:'فایل خوانده نشد؛ دوباره انتخابش کنید یا از سالم‌بودن فایل مطمئن شوید.' };
        renderKmlReportElement($('#ec-kml-rep'), editKmlState, true);
        APP.toast('خواندن فایل ناموفق بود', 'red');
      };
      reader.readAsText(f);
    });
    $('#ec-cancel').addEventListener('click', () => closeEditModal());
    $('#ec-save').addEventListener('click', () => {
      const name = $('#ec-name').value.trim();
      if (!name){ APP.toast('نام زمین را وارد کنید','red'); return; }
      const pars = parVals.map(v => Math.max(3, Math.min(6, +v || 4)));
      if (!pars.length){ APP.toast('حداقل یک میدان لازم است','red'); return; }
      const lat = +$('#ec-lat').value || 24.7136, lng = +$('#ec-lng').value || 46.6753;
      /* هر میدان Distance دستی و مستقل برای خانم‌ها و آقایان دارد؛ مقدار legacy همان Distance خانم‌هاست. */
      const idxSave = idxVals.slice(0, pars.length).map((v,i) => Math.max(1, Math.min(pars.length, +v || (i + 1))));
      const distanceFemaleSave = normalizeHoleDistances(distanceFVals, pars.length);
      const distanceMaleSave = normalizeHoleDistances(distanceMVals, pars.length);
      if (r.base){
        let ov = {};
        try { ov = JSON.parse(localStorage.getItem('ga_course_override') || '{}'); } catch(e){}
        ov[r.id] = Object.assign({}, ov[r.id], { name, loc: $('#ec-loc').value.trim(), pars, holes: pars.length, lat, lng, index: idxSave, distances:distanceFemaleSave, distancesF:distanceFemaleSave, distancesM:distanceMaleSave });
        localStorage.setItem('ga_course_override', JSON.stringify(ov));
        if (D.PAR_MAP) D.PAR_MAP[r.id] = pars.slice();
        if (D.INDEX_MAP) D.INDEX_MAP[r.id] = idxSave.slice();
        if (D.COURSE_NAME) D.COURSE_NAME[r.id] = name;
      } else {
        try {
          if (D.updateCourse) D.updateCourse(r.id, { name, loc: $('#ec-loc').value.trim(), pars, holes: pars.length, lat, lng, index: idxSave, distances:distanceFemaleSave, distancesF:distanceFemaleSave, distancesM:distanceMaleSave });
          else {
            const lst = extraCourses();
            const c = lst.find((item,i) => item && (D.courseIdOf ? D.courseIdOf(item,i) : 1000+i) === r.id);
            if (!c) throw new Error('زمین پیدا نشد');
            Object.assign(c, { name, loc: $('#ec-loc').value.trim(), pars, holes: pars.length, lat, lng, index: idxSave, distances:distanceFemaleSave, distancesF:distanceFemaleSave, distancesM:distanceMaleSave });
            saveCourses(lst);
          }
        } catch(err){ APP.toast('ذخیرهٔ زمین ناموفق بود؛ اطلاعات قبلی حفظ شد.', 'red'); return; }
      }
      APP.reloadData(); APP.go('mgmt'); mgmtTab='courses';
      try { if (window.EarthMap) EarthMap.destroy(); } catch(err){}
      m.style.display = 'none';
      APP.toast('زمین ذخیره شد ✓', 'green');
    });
  }

  function courseSelectOptions(courses, selectedId){
    const list = Array.isArray(courses) ? courses : [];
    const selected = selectedId == null ? null : Number(selectedId);
    const isActive = selected != null && list.some(c => Number(c[0]) === selected);
    const archived = !isActive && selected != null && D.COURSE_NAME[selected]
      ? `<option value="${selected}" selected>${esc(D.COURSE_NAME[selected])} — بایگانی‌شده (برای حفظ سابقه)</option>` : '';
    return archived + list.map(c => `<option value="${c[0]}" ${selected != null && Number(c[0]) === selected ? 'selected' : ''}>${esc(c[1])}</option>`).join('');
  }

  /* ── تب مسابقات ── */
  /* ═══ MULTIDAY_V1 — طراحی روزهای مسابقه ══════════════════════════════════
     برای هر روز: تاریخ + زمین + میدان‌ها. تعداد روزها از بازهٔ تاریخ شروع/پایان می‌آید.
     «یکسان برای همه»: میدان‌های هر روز روی خود مسابقه ذخیره می‌شود، نه روی بازیکن. */
  function multiDayBoxHtml(days, courses){
    const n = days.length;
    const parOf = d => (D.parsOf(d.course) || []).filter((_p, i) => d.holeIds.indexOf(i + 1) >= 0).reduce((a, p) => a + (+p || 4), 0);
    /* DAY_NO_V2: شمارهٔ «روز مسابقه» (۱،۲،۳…) — شمارهٔ تقویمی جای دیگری نمایش داده می‌شود */
    const dayNo = d => { const i = days.indexOf(d); return i >= 0 ? i + 1 : 1; };
    return `<div class="form-section" style="margin-top:6px" id="mt-days-title">🗓 میدان‌های هر روز مسابقه <span class="chip gold" style="font-size:10px">برای همهٔ بازیکنان یکسان</span></div>
      <div style="font-size:11px;color:var(--muted);margin:2px 0 8px">فقط روزهایی که در «برنامه» نوع <b style="color:var(--gold-l)">مسابقه</b> دارند اینجا می‌آیند. برای هر روز زمین و میدان‌های همان روز را مشخص کنید — برای همهٔ بازیکنان همان روز یکسان است. یک‌روزه را خالی بگذارید تا از «میدان‌های مسابقه» بالا استفاده شود.</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:9px">
      ${days.map((d, i) => `<div class="md-day" data-day="${i}" style="border:1px solid rgba(212,175,55,.28);border-radius:12px;padding:9px 10px;background:rgba(212,175,55,.04)">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
          <b style="font-size:11.5px;color:var(--gold-l)">روز ${D.fa(dayNo(d))} مسابقه</b>
          <span style="font-size:10px;color:var(--muted)" title="تاریخ این روز در تقویم">(${D.fa((D.jalaliInfo(new Date(D.dateFrom(d.d)))).dd)} ${(D.jalaliInfo(new Date(D.dateFrom(d.d)))).monthFa})</span>
          <span class="chip ${d.holeIds.length ? 'green' : 'dim'}" style="font-size:9.5px;margin-inline-start:auto" data-md-chip="${i}">${d.holeIds.length ? D.fa(d.holeIds.length) + ' میدان' : 'غیرفعال'}</span>
        </div>
        <div style="display:flex;gap:5px;margin-bottom:6px">
          <select class="sel md-crs" data-i="${i}" style="width:100%;font-size:11px">${courseSelectOptions(courses, d.course)}</select>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(38px,1fr));gap:4px" data-md-holes="${i}">
          ${(D.parsOf(d.course) || []).map((p, hi) => `<button type="button" class="md-h${d.holeIds.indexOf(hi + 1) >= 0 ? ' on' : ''}" data-h="${hi + 1}" data-i="${i}" title="پار ${D.fa(p)}">${D.fa(hi + 1)}</button>`).join('')}
        </div>
        <div style="display:flex;gap:4px;margin-top:6px;flex-wrap:wrap">
          <button type="button" class="btn sm ghost md-q" data-i="${i}" data-q="all" style="font-size:9px;padding:2px 7px">همه</button>
          <button type="button" class="btn sm ghost md-q" data-i="${i}" data-q="none" style="font-size:9px;padding:2px 7px">هیچ</button>
          <button type="button" class="btn sm ghost md-q" data-i="${i}" data-q="copy" style="font-size:9px;padding:2px 7px">= روز قبل</button>
          <span style="font-size:9.5px;color:var(--muted);margin-inline-start:auto" data-md-par="${i}">پار ${D.fa(parOf(d))}</span>
        </div>
      </div>`).join('')}
      </div>
      <style>.md-h{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);color:inherit;border-radius:7px;padding:4px 0;font-size:11px;cursor:pointer}.md-h.on{background:rgba(30,187,138,.16);border-color:rgba(30,187,138,.55);color:#8ef0c9;font-weight:800}</style>`;
  }
  function bindMultiDay(box, days){
    if (!box) return days;
    const sync = () => {
      days.forEach((d, i) => {
        const sel = box.querySelector('.md-crs[data-i="' + i + '"]');
        if (sel) d.course = +sel.value;
        const chips = [...box.querySelectorAll('[data-md-holes="' + i + '"] .md-h.on')].map(b => +b.dataset.h);
        d.holeIds = chips.sort((a, b) => a - b);
        const chip = box.querySelector('[data-md-chip="' + i + '"]');
        if (chip){
          chip.textContent = d.holeIds.length ? D.fa(d.holeIds.length) + ' میدان' : 'غیرفعال';
          chip.className = 'chip ' + (d.holeIds.length ? 'green' : 'dim');
        }
        const pars = D.parsOf(d.course) || [];
        const par = d.holeIds.reduce((a, h) => a + (+pars[h - 1] || 4), 0);
        const pt = box.querySelector('[data-md-par="' + i + '"]');
        if (pt) pt.textContent = 'پار ' + D.fa(par);
      });
    };
    box.querySelectorAll('.md-h').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); sync(); }));
    box.querySelectorAll('.md-crs').forEach(sel => sel.addEventListener('change', () => {
      /* با تغییر زمین، شبکهٔ میدان‌های روز از نو ساخته می‌شود (همه انتخاب) */
      const i = +sel.dataset.i;
      const grid = box.querySelector('[data-md-holes="' + i + '"]');
      const pars = D.parsOf(+sel.value) || [];
      if (grid){
        grid.innerHTML = pars.map((p, hi) => `<button type="button" class="md-h on" data-h="${hi + 1}" data-i="${i}" title="پار ${D.fa(p)}">${D.fa(hi + 1)}</button>`).join('');
        grid.querySelectorAll('.md-h').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); sync(); }));
      }
      days[i].course = +sel.value;
      days[i].holeIds = pars.map((_p, hi) => hi + 1);
      sync();
    }));
    box.querySelectorAll('.md-q').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i, q = b.dataset.q;
      const grid = box.querySelector('[data-md-holes="' + i + '"]');
      const all = [...grid.querySelectorAll('.md-h')];
      if (q === 'all') all.forEach(x => x.classList.add('on'));
      else if (q === 'none') all.forEach(x => x.classList.remove('on'));
      else if (q === 'copy' && i > 0){
        const prev = new Set(days[i - 1].holeIds);
        const prevCourse = days[i - 1].course;
        const sel = box.querySelector('.md-crs[data-i="' + i + '"]');
        if (sel && +sel.value !== prevCourse){ /* زمین را هم هم‌سان کن */
          sel.value = String(prevCourse);
          const pars = D.parsOf(prevCourse) || [];
          grid.innerHTML = pars.map((p, hi) => `<button type="button" class="md-h" data-h="${hi + 1}" data-i="${i}" title="پار ${D.fa(p)}">${D.fa(hi + 1)}</button>`).join('');
          grid.querySelectorAll('.md-h').forEach(x => x.addEventListener('click', () => { x.classList.toggle('on'); sync(); }));
          days[i].course = prevCourse;
        }
        [...grid.querySelectorAll('.md-h')].forEach(x => { x.classList.toggle('on', prev.has(+x.dataset.h)); });
      }
      sync();
    }));
    sync();
    return days;
  }
  /* روزهای پیش‌فرض از بازهٔ شروع/پایان: هر روز = کل میدان‌های مسابقه روی زمینِ اصلی */
  function defaultDays(startISO, endISO, course, holeIds, kinds){
    const n = Math.max(1, Math.min(14, Math.round((D.dateFrom(endISO) - D.dateFrom(startISO)) / 86400000) + 1));
    const out = [];
    for (let i = 0; i < n; i++){
      const iso = new Date(D.dateFrom(startISO).getTime() + i * 86400000).toISOString().slice(0, 10);
      out.push({ d: iso, course: +course, holeIds: (holeIds || []).slice(),
        label: 'روز ' + D.fa(i + 1), kind: (kinds && kinds[i]) || 'play', idx: i });
    }
    return out;
  }
  /* تعداد روزهای «مسابقه» در یک آرایهٔ روز — همان تعدادی که در جدول و رتبه‌بندی می‌آید */
  function playDaysCount(days){ const p = (days || []).filter(d => (d.kind || 'play') === 'play'); return p.length; }

  function mgmtTournaments(body){
    const S = gstate().S;
    const rules = D.loadTourRules ? D.loadTourRules() : D.PTS_RULE;
    const base = D.TOURNAMENTS.filter(t => !D.isTourHidden(t[0])).map(t => ({ t, base:true }));
    const extra = extraTours().map((t,i) => ({ t: [1000+i, t.name, +t.lvl, +t.course, +t.holes, t.date], base:false, idx:i, rule: t.rule || 'normal' }));
    const rows = base.concat(extra);
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">➕</span><h3>طراح مسابقه — ثبت مسابقه جدید</h3><span class="tag">تاریخ شمسی • چندروزه</span></div>
      <div class="rules-box" style="background:rgba(212,175,55,.06);border:1px solid rgba(212,175,55,.25);border-radius:12px;padding:10px 12px;margin-top:10px">
        <div style="font-size:11.5px;color:var(--gold-l);margin-bottom:8px">⚙️ قوانین امتیازدهی فصل (قابل ویرایش — نفر اول / دوم / سوم / شرکت)</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px">
          ${[1,2,3,4].map(lv => `
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-size:11px;color:var(--muted)">${D.lvlName ? D.lvlName(lv) : ('سطح ' + D.fa(lv))}:</span>
              ${['p1','p2','p3','entry'].map((k,i) => `<input class="input" id="r${lv}${k}" type="number" min="0" value="${(rules[lv] || rules[2] || [15,10,7,3])[i]}" style="width:52px;padding:5px 6px;text-align:center" title="${['اول','دوم','سوم','شرکت'][i]}">`).join('')}
            </div>`).join('')}
          <button class="btn sm ghost" id="rules-save" style="align-self:center">💾 ذخیره قوانین</button>
        </div>
      </div>
      <div class="field-grid" style="margin-top:10px">
        <div class="span2"><label>نام مسابقه</label><input class="input" id="mt-name" style="width:100%" placeholder="جام جدید"></div>
        <div><label>سطح</label><select class="sel" id="mt-lvl" style="width:100%"><option value="1">سطح ۱ (حرفه‌ای)</option><option value="2" selected>سطح ۲ (نیمه‌حرفه‌ای)</option><option value="3">سطح ۳ (آماتور)</option><option value="4">⛳ مینی گلف</option></select></div>
        <div class="span2" id="mt-rule-wrap"><label>⚖️ قانون مسابقه</label><select class="sel" id="mt-rule" style="width:100%">
          <option value="normal" selected>قانون عادی — همهٔ ضربه‌ها محاسبه می‌شود</option>
          <option value="full">قانون فول — سقف ضربهٔ هر حفره: پار۳ حداکثر ۷ • پار۴ حداکثر ۹ • پار۵ حداکثر ۱۱</option>
        </select></div>
        <div class="span2" id="mt-crs-wrap"><label>زمین</label><select class="sel" id="mt-crs" style="width:100%">${courseSelectOptions(S.courses)}</select></div>
        <div class="span2" id="mt-mini-wrap" style="display:none">
          <label>⛳ تعداد حفره</label>
          <input class="input" id="mt-mini-holes" type="number" min="1" max="36" step="1" value="18" inputmode="numeric" style="width:100%">
          <div style="font-size:10.5px;color:var(--muted);margin-top:4px">مینی گلف زمین و قانون مسابقه ندارد؛ فقط تعداد حفره‌ها را وارد کنید (۱ تا ۳۶).</div>
        </div>
        <div><label>${PC_MEDALS.html(1)} امتیاز نفر اول</label><input class="input" id="mt-p1" type="number" min="0" value="20" style="width:100%"></div>
        <div><label>${PC_MEDALS.html(2)} امتیاز نفر دوم</label><input class="input" id="mt-p2" type="number" min="0" value="15" style="width:100%"></div>
        <div><label>${PC_MEDALS.html(3)} امتیاز نفر سوم</label><input class="input" id="mt-p3" type="number" min="0" value="10" style="width:100%"></div>
        <div><label>🎟 امتیاز شرکت</label><input class="input" id="mt-entry" type="number" min="0" value="5" style="width:100%"></div>
      </div>
      <div id="mt-holes-box" style="margin-top:12px"></div>
      <div id="mt-days-box" style="margin-top:12px"></div>
      <div class="field-grid" style="margin-top:10px">
        <div><label>تاریخ شروع <small>(شمسی)</small></label><div id="mt-start"></div></div>
        <div><label>تاریخ پایان <small>(شمسی)</small></label><div id="mt-end"></div></div>
        <div><label>ساعت شروع</label><input class="input" id="mt-time" type="time" value="08:00" style="width:100%;direction:ltr"></div>
      </div>
      <div id="mt-schedule" style="margin-top:12px"></div>
      <button class="btn sm" id="mt-add" style="margin-top:14px">+ ثبت مسابقه</button>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">📅</span><h3>مسابقات فصل</h3><span class="tag">${D.fa(S.tournaments.length)} رویداد</span></div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr>
        <th>#</th><th>نام</th><th>سطح</th><th>زمین</th><th>میدان‌ها</th><th>تاریخ</th><th>وضعیت</th><th>عملیات</th>
      </tr></thead><tbody id="mt-rows"></tbody></table></div>
      <div id="mt-hidden"></div>
    </div>`;
    $('#mt-rows').innerHTML = rows.map(({t, base, idx, rule}, ri) => {
      const pr = D.prizesOf(t);
      const past = D.dateFrom(t[5]) < D.TODAY;
      const j = D.jalaliInfo(D.dateFrom(t[5]));
      return `<tr>
        <td class="num">${D.fa(t[0])}</td><td><b>${esc(t[1])}</b> ${base?'<span class="chip dim">پایه</span>':'<span class="chip purple">سفارشی</span>'}${!base && rule==='full'?' <span class="chip gold" title="سقف ضربهٔ هر حفره: پار۳≤۷، پار۴≤۹، پار۵≤۱۱">⚖️ فول</span>':''}
          <div style="font-size:10px;color:var(--muted);margin-top:3px">${PC_MEDALS.html(1)}${D.fa(pr[0])} ${PC_MEDALS.html(2)}${D.fa(pr[1])} ${PC_MEDALS.html(3)}${D.fa(pr[2])} 🎟${D.fa(pr[3])}</div></td>
        <td><span class="chip ${t[2]===4?'purple':t[2]===1?'gold':t[2]===2?'green':'blue'}">${D.isMiniTour && D.isMiniTour(t) ? '⛳ مینی گلف' : ('سطح ' + D.fa(t[2]))}</span></td>
        <td style="color:var(--muted)">${D.isMiniTour && D.isMiniTour(t) ? '—' : esc(D.COURSE_NAME[t[3]]||'—')}</td>
        <td style="color:var(--muted);font-size:11px">${D.isMultiDay && D.isMultiDay(t)
          ? `<span class="chip purple" style="font-size:9.5px">${D.fa(D.tourDaysOf(t).length)} روزه</span> ${D.fa(D.tourDaysOf(t).length ? D.tourDaysOf(t).reduce((a, d) => a + d.holeIds.length, 0) : t[4])} میدان`
          : (D.isMiniTour && D.isMiniTour(t) ? (D.fa(t[4]) + ' حفره') : esc((D.tourHoleIds(t)||[]).map(h => holeName(h)).join('، ') || (D.fa(t[4]) + ' میدان')))}</td>
        <td class="ltr" style="color:var(--muted);font-size:11.5px">${D.fa(j.dd)} ${j.monthFa}</td>
        <td><span class="chip ${past?'dim':'green'}">${past?'برگزار شده':'آینده'}</span></td>
        <td><div class="row-actions">
          <button class="btn sm ghost" data-act="editt" data-idx="${ri}" title="ویرایش مسابقه">✏️</button>
          <button class="btn sm danger" data-act="delt" data-idx="${ri}" title="حذف مسابقه${base ? ' (بازیابی‌پذیر — از فصل پنهان می‌شود)' : ''}">🗑</button>
        </div></td></tr>`;
    }).join('');
    /* ردیف بازیابی مسابقات پایهٔ حذف‌شده (حذف نرم) — زیر جدول */
    const hidTours = D.loadHiddenTours().map(id => D.TOURNAMENTS.find(t => t[0] === id)).filter(Boolean);
    const hb = $('#mt-hidden');
    if (hb) hb.innerHTML = hidTours.length ? `<div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;font-size:11px;color:var(--muted);margin-top:10px;border-top:1px dashed var(--line-soft);padding-top:10px"><span>🗑 حذف‌شده از فصل:</span>${hidTours.map(t => `<span class="chip dim" style="display:inline-flex;align-items:center;gap:6px">${esc(t[1])}<button class="btn sm ghost" data-act="unhide" data-id="${t[0]}" style="padding:2px 8px;font-size:10px">↩ بازیابی</button></span>`).join('')}</div>` : '';
    /* چندروزه: تعداد روز از بازهٔ تاریخ‌ها؛ میدان‌های هر روز برای همه یکسان.
       ⚠️ این متغیرها باید قبل از هر فراخوانیِ renderTourSch تعریف شوند (TDZ). */
    let mdDays = [];
    let mdTouched = false;
    function tourDays(){
      try {
        if (!$('#mt-end')._value || !$('#mt-start')._value) return 1;
        return Math.max(1, Math.min(14, Math.round((D.dateFrom($('#mt-end')._value()) - D.dateFrom($('#mt-start')._value()))/86400000) + 1));
      } catch(e){ return 1; }
    }
    /* DAY_KIND_V1 — «برنامهٔ روزانه» تنها منبعِ حقیقت برای نوع هر روز است.
       انتخاب «مسابقه» ⇒ آن روز میدان می‌گیرد و در رتبه‌بندی می‌آید.
       انتخاب «ورود / تمرین / …» ⇒ روزِ غیرمسابقه: در بازه می‌ماند ولی بازی حساب نمی‌شود. */
    const DAY_OPTS = [['play','مسابقه'],['entry','ورود'],['practice','تمرین'],['cup','اهدای جام'],['meeting','جلسه'],['free','آزاد']];
    function curKinds(){
      const sels = $$('.mt-day-sel');
      if (!sels.length) return mdDays.map(d => d.kind || 'play');
      const out = [];
      sels.forEach(s => out[+s.dataset.i] = s.value || 'play');
      return out;
    }
    function renderTourSch(){
      const box = $('#mt-schedule'); if (!box) return;
      if (!$('#mt-start')._value || !$('#mt-end')._value) return;
      const n = tourDays();
      const a = $('#mt-start')._value();
      const prev = curKinds();
      let html = `<div class="form-section">🗓 برنامهٔ روزهای مسابقه <span class="chip gold" style="font-size:10px">${D.fa(n)} روز در بازه</span></div>
        <div style="font-size:11px;color:var(--muted);margin:2px 0 8px;line-height:1.9">
          نوع هر روز را انتخاب کنید. فقط روزهایی که <b style="color:var(--gold-l)">«مسابقه»</b> انتخاب شده‌اند میدان می‌گیرند و در رتبه‌بندی و جدول روزها می‌آیند —
          روزهای «ورود»، «تمرین» و … بخشی از بازه‌اند ولی بازی حساب نمی‌شوند.
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">`;
      for (let i=0;i<n;i++){
        const j = D.jalaliInfo(new Date(D.dateFrom(a).getTime() + i*86400000));
        const cur = prev[i] || (mdDays[i] && mdDays[i].kind) || 'play';
        const on = cur === 'play';
        html += `<div class="mt-day-cell" data-i="${i}" style="background:${on?'rgba(30,187,138,.07)':'rgba(255,255,255,.02)'};border:1px solid ${on?'rgba(30,187,138,.35)':'rgba(255,255,255,.06)'};border-radius:10px;padding:8px 10px">
          <div style="font-size:10.5px;color:var(--gold-l);margin-bottom:5px">روز ${D.fa(i+1)} · ${D.fa(j.dd)} ${j.monthFa} ${j.wd}</div>
          <select class="sel mt-day-sel" data-i="${i}" style="width:100%;font-size:11.5px">
            ${DAY_OPTS.map(o => `<option value="${o[0]}" ${o[0]===cur?'selected':''}>${o[1]}</option>`).join('')}
          </select></div>`;
      }
      html += `</div><div style="font-size:11.5px;margin-top:8px;color:var(--muted)">🏌️ روزهای مسابقه: <b style="color:var(--gold-l)" id="mt-playcount">—</b></div>`;
      box.innerHTML = html;
      const upd = () => {
        const k = curKinds();
        const cnt = k.filter(x => (x||'play') === 'play').length;
        const el = $('#mt-playcount'); if (el) el.textContent = D.fa(cnt) + ' روز';
        let pk = 0;
        $$('.mt-day-cell').forEach(c => {
          const sel = c.querySelector('.mt-day-sel');
          const on = !!sel && sel.value === 'play';
          c.style.background = on ? 'rgba(30,187,138,.07)' : 'rgba(255,255,255,.02)';
          c.style.borderColor = on ? 'rgba(30,187,138,.35)' : 'rgba(255,255,255,.06)';
          /* بج «روز N مسابقه» روی هر کارت تا دقیقاً معلوم باشد کدام روز چندمِ مسابقه است */
          let tag = c.querySelector('.mt-day-tag');
          if (on){
            pk++;
            if (!tag){ tag = document.createElement('div'); tag.className = 'mt-day-tag';
              tag.style.cssText = 'font-size:9.5px;color:#8ef0c9;font-weight:800;margin-top:4px';
              c.appendChild(tag);
            }
            tag.textContent = '🏌️ روز ' + D.fa(pk) + ' مسابقه';
          } else if (tag){ tag.remove(); }
        });
      };
      $$('.mt-day-sel').forEach(sel => sel.addEventListener('change', () => { mdTouched = true; upd(); paintDays(); }));
      upd();
      paintDays();
    }
    function paintDays(){
      const box = $('#mt-days-box'); if (!box) return;
      if (!$('#mt-start')._value() || !$('#mt-end')._value()) return;
      const n = tourDays();
      const course = +($('#mt-crs') ? $('#mt-crs').value : 0);
      const holeIds = selectedHoleIds($('#mt-holes-box'));
      const kinds = curKinds();
      if (!mdTouched || mdDays.length !== n){
        mdDays = defaultDays($('#mt-start')._value(), $('#mt-end')._value(), course, holeIds, kinds);
        mdTouched = false;
      } else {
        /* تاریخ‌ها را با بازه هم‌تراز کن (میدان‌ها دست‌نخورده می‌مانند) */
        mdDays.forEach((d, i) => { d.d = new Date(D.dateFrom($('#mt-start')._value()).getTime() + i * 86400000).toISOString().slice(0, 10); });
      }
      /* نوع‌ها از «برنامهٔ روزانه» می‌آیند — منبع واحد */
      mdDays.forEach((d, i) => { d.kind = kinds[i] || 'play'; d.idx = i; });

      const playDays = mdDays.filter(d => d.kind === 'play');
      const boxTitle = $('#mt-days-title');
      if (boxTitle){
        boxTitle.innerHTML = `🗓 میدان‌های هر روز مسابقه <span class="chip gold" style="font-size:10px">${D.fa(playDays.length)} روز مسابقه از ${D.fa(mdDays.length)} روز بازه</span>`;
      }
      if (!playDays.length){
        box.innerHTML = `<div class="form-section">🗓 میدان‌های هر روز مسابقه</div>
          <div style="font-size:12px;color:#ffb0b0;background:rgba(229,57,53,.08);border:1px solid rgba(229,57,53,.35);border-radius:12px;padding:12px 14px;line-height:2">
            ⚠ هیچ روزی «مسابقه» انتخاب نشده است. در «برنامهٔ روزهای مسابقه» بالا، حداقل یک روز را روی <b>مسابقه</b> بگذارید.
          </div>`;
        return;
      }
      box.innerHTML = multiDayBoxHtml(playDays, gstate().S.courses);
      bindMultiDay(box, playDays);
      box.querySelectorAll('.md-h, .md-crs, .md-q').forEach(el => el.addEventListener('click', () => { mdTouched = true; }, true));
      box.querySelectorAll('.md-crs').forEach(el => el.addEventListener('change', () => { mdTouched = true; }));
    }
    /* JDate.render فقط بعد از تعریف کاملِ روزها صدا زده می‌شود — onChange آن همگام اجرا می‌شود */
    JDate.render($('#mt-start'), { value: D.todayISO(), mirror:'#mt-end', onChange(){ try { renderTourSch(); } catch(e){} } });
    JDate.render($('#mt-end'),   { value: D.todayISO(), onChange(){ try { renderTourSch(); } catch(e){} } });
    renderTourSch();
    $('#rules-save').addEventListener('click', () => {
      const r = {};
      [1,2,3,4].forEach(lv => r[lv] = ['p1','p2','p3','entry'].map(k => +($('#r'+lv+k).value||0)));
      D.saveTourRules(r);
      APP.toast('قوانین امتیازدهی فصل ذخیره شد ✓', 'green');
    });
    function paintMtHoles(){
      const box = $('#mt-holes-box'); if (!box) return;
      box.innerHTML = holePickerHtml(+$('#mt-crs').value);
      bindHolePicker(box);
    }
    paintMtHoles();
    $('#mt-holes-box').addEventListener('click', () => { setTimeout(() => { try { paintDays(); } catch(e){} }, 0); });
    $('#mt-crs').addEventListener('change', paintMtHoles);
    $('#mt-crs').addEventListener('change', () => { try { paintDays(); } catch(e){} });
    /* مینی گلف: زمین، قانون مسابقه و انتخاب میدان پنهان — فقط «تعداد حفره» */
    function syncMtLevel(){
      const mini = D.isMiniLvl ? D.isMiniLvl(+$('#mt-lvl').value) : +$('#mt-lvl').value === 4;
      const cw = $('#mt-crs-wrap'), rw = $('#mt-rule-wrap'), mw = $('#mt-mini-wrap'), hb = $('#mt-holes-box');
      if (cw) cw.style.display = mini ? 'none' : '';
      if (rw) rw.style.display = mini ? 'none' : '';
      if (mw) mw.style.display = mini ? '' : 'none';
      if (hb) hb.style.display = mini ? 'none' : '';
    }
    syncMtLevel();
    $('#mt-lvl').addEventListener('change', syncMtLevel);
    $('#mt-lvl').addEventListener('change', () => {
      const r = D.loadTourRules ? D.loadTourRules() : D.PTS_RULE;
      const pr = r[+$('#mt-lvl').value] || [15,10,7,3];
      $('#mt-p1').value = pr[0]; $('#mt-p2').value = pr[1]; $('#mt-p3').value = pr[2]; $('#mt-entry').value = pr[3];
    });
    $('#mt-add').addEventListener('click', () => {
      const name = $('#mt-name').value.trim();
      const start = $('#mt-start')._value();
      const end = $('#mt-end')._value();
      if (!name && !start){ APP.toast('حداقل نام یا تاریخ را وارد کنید', 'red'); return; }
      /* برنامه: روز + نوع (kind) + تاریخ. فقط روزهای «مسابقه» در days ذخیره می‌شوند. */
      const kinds = curKinds();
      const nDays = tourDays();
      const schedule = [];
      for (let i = 0; i < nDays; i++){
        const kind = kinds[i] || 'play';
        schedule.push({ offset: i, kind, label: D.dayKindFa(kind),
          date: new Date(D.dateFrom(start).getTime() + i * 86400000).toISOString().slice(0, 10) });
      }
      /* 🐞 فیکس: «extra» آرایهٔ تبدیل‌شدهٔ نمایشی بود و با push به همان فرم ذخیره می‌شد ⟸ آبجکت مسابقهٔ بعدی روی قبلی می‌نشست */
      const rawTours = extraTours();
      const lvl = +$('#mt-lvl').value;
      const mini = D.isMiniLvl ? D.isMiniLvl(lvl) : lvl === 4;
      let course = 0, holeIds = [], holes = 0, rule = 'normal';
      if (mini){
        /* مینی گلف: بدون زمین، بدون قانون مسابقه، بدون انتخاب میدان */
        holes = Math.max(1, Math.min(36, Math.round(+($('#mt-mini-holes') ? $('#mt-mini-holes').value : 18) || 18)));
        holeIds = Array.from({ length: holes }, (_, i) => i + 1);
      } else {
        holeIds = selectedHoleIds($('#mt-holes-box'));
        if (!holeIds.length){ APP.toast('حداقل یک میدان را با کلیک انتخاب کنید', 'red'); return; }
        course = +$('#mt-crs').value;
        holes = holeIds.length;
        rule = ($('#mt-rule') ? $('#mt-rule').value : 'normal');
      }
      /* چندروزه: هر روز میدان‌های خودش را دارد؛ اگر تعداد روز > ۱ باشد ذخیره می‌شود.
         میدان‌های «کل مسابقه» = اجتماع میدان‌های همهٔ روزها (برای سازگاری با کدهای قدیمی). */
      /* DAY_KIND_V1 — فقط «روزهای مسابقه» ذخیره می‌شوند.
         روز «ورود» یا «تمرین» در days نمی‌آید، پس نه میدان می‌گیرد و نه در رتبه‌بندی حساب می‌شود.
         (این‌طوری ایندکس کارت‌ها هم همیشه ۰..n-1 روی همان روزهای مسابقه می‌ماند.) */
      const allDays = mdDays.slice();
      allDays.forEach((d, i) => { d.kind = kinds[i] || 'play'; });
      const playDays = allDays.filter(d => d.kind === 'play');
      let days = null;
      if (playDays.length > 1 && playDays.every(d => d.holeIds.length)){
        /* DAY_NO_V2: برچسب = شمارهٔ روزِ مسابقه (۱، ۲، ۳…) نه شمارهٔ روز در بازه.
           شمارهٔ روزِ تقویم هم جدا ذخیره می‌شود (calNo) تا هیچ اطلاعاتی گم نشود. */
        days = playDays.map((d, i) => ({
          d: d.d,
          course: +d.course,
          holeIds: d.holeIds.slice(),
          label: 'روز ' + D.fa(i + 1) + ' مسابقه',
          kind: 'play',
          dayNo: i + 1,
          calNo: (d.idx != null ? d.idx : i) + 1,
        }));
        const all = [];
        days.forEach(d => d.holeIds.forEach(h => { if (all.indexOf(h) < 0) all.push(h); }));
        if (all.length) holeIds = all.sort((a, b) => a - b);
        holes = holeIds.length;
        course = days[0].course;
      }
      /* اعتبارسنجی: اگر بیش از یک روز «مسابقه» است ولی میدان ندارد، ذخیره نکن */
      if (playDays.length > 1 && playDays.some(d => !d.holeIds.length)){
        APP.toast('برای هر روز مسابقه حداقل یک میدان انتخاب کنید', 'red'); return;
      }
      if (!playDays.length){
        APP.toast('حداقل یک روز را در «برنامهٔ روزها» روی «مسابقه» بگذارید', 'red'); return;
      }
      rawTours.push({ name: name || 'مسابقه ' + D.fa(rawTours.length+1), lvl, course, holes, holeIds, date: start, end, time: $('#mt-time').value,
        rule, days: days || undefined,
        p1: +($('#mt-p1').value||0), p2: +($('#mt-p2').value||0), p3: +($('#mt-p3').value||0), entry: +($('#mt-entry').value||0), schedule });
      saveTours(rawTours); APP.reloadData(); APP.go('mgmt'); mgmtTab='tournaments';
      APP.toast('مسابقه «' + (name||'بدون نام') + '» ثبت شد ✓', 'green');
    });
    body.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      const act = b.dataset.act;
      if (act === 'unhide'){
        const id = +b.dataset.id;
        D.saveHiddenTours(D.loadHiddenTours().filter(x => x !== id));
        APP.reloadData(); APP.go('mgmt'); mgmtTab='tournaments';
        APP.toast('مسابقه بازیابی شد ✓', 'green');
        return;
      }
      const row = rows[+b.dataset.idx];
      if (!row) return;
      if (act === 'delt'){
        /* 🧹 حذف از همه‌جا: پیش‌نویس ابری اسکورکارت + کارت‌های ضربه + نتایج ثبت‌شده */
        const _tid = row.t[0];
        const _dd = scDraftLoad(); if (_dd[_tid]){ delete _dd[_tid]; scDraftSave(_dd); }
        if (extraCards().some(c => c.tour === _tid)) saveCards(extraCards().filter(c => c.tour !== _tid));
        const _rr = D.loadResults(); if (_rr[_tid]){ delete _rr[_tid]; D.saveResults(_rr); }
        if (D.addResultsTomb) D.addResultsTomb(_tid);
        if (row.base){
          /* حذف نرم مسابقهٔ پایه: از فصل پنهان می‌شود و قابل‌بازیابی است (داده‌ها بازنمی‌گردند) */
          const hid = D.loadHiddenTours();
          if (hid.indexOf(row.t[0]) < 0){ hid.push(row.t[0]); D.saveHiddenTours(hid); }
          APP.reloadData(); APP.go('mgmt'); mgmtTab='tournaments';
          APP.toast('«' + row.t[1] + '» و همهٔ داده‌هایش (پیش‌نویس/کارت/نتیجه) حذف شد 🗑 — بازیابی‌پذیر از زیر جدول', 'orange');
        } else {
          const lst = extraTours(); lst.splice(row.idx,1);
          reindexTourHistory(row.idx);
          saveTours(lst);
          APP.reloadData(); APP.go('mgmt'); mgmtTab='tournaments';
          APP.toast('مسابقه حذف شد 🗑','orange');
        }
      }
      if (act === 'editt') editTourModal(row.t, row.base, row.idx);
    }));
  }

  function editTourModal(t, base, idx){
    const S = gstate().S;
    let m = $('#modal-edit');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-edit';
      m.style.cssText = 'position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    }
    m.innerHTML = `
    <div class="glass gold-border" style="width:min(560px,94vw);padding:22px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch">
      <div class="card-head"><span class="ic">✏️</span><h3>ویرایش مسابقه — ${esc(t[1])}</h3><span class="tag">${base?'پایه':'سفارشی'}</span> <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px;line-height:1.4">✕</button></div>
      <div class="field-grid" style="margin-top:12px">
        <div class="span2"><label>نام</label><input class="input" id="et-name" style="width:100%" value="${esc(t[1])}"></div>
        <div class="span2"><label>تاریخ</label><div class="jdate" id="et-date" data-iso="${t[5]}"></div></div>
        <div><label>سطح</label><select class="sel" id="et-lvl" style="width:100%"><option value="1" ${t[2]===1?'selected':''}>سطح ۱</option><option value="2" ${t[2]===2?'selected':''}>سطح ۲</option><option value="3" ${t[2]===3?'selected':''}>سطح ۳</option><option value="4" ${t[2]===4?'selected':''}>⛳ مینی گلف</option></select></div>
        <div class="span2" id="et-crs-wrap"><label>زمین</label><select class="sel" id="et-crs" style="width:100%">${courseSelectOptions(S.courses, t[3])}</select></div>
        <div class="span2" id="et-mini-wrap" style="display:none">
          <label>⛳ تعداد حفره</label>
          <input class="input" id="et-mini-holes" type="number" min="1" max="36" step="1" value="${Math.max(1, +t[4] || 18)}" inputmode="numeric" style="width:100%">
          <div style="font-size:10.5px;color:var(--muted);margin-top:4px">مینی گلف زمین و قانون مسابقه ندارد؛ فقط تعداد حفره‌ها را وارد کنید.</div>
        </div>
        <div class="span2" id="et-rule-wrap"><label>⚖️ قانون مسابقه</label><select class="sel" id="et-rule" style="width:100%" ${base?'disabled title="فقط برای مسابقات سفارشی"':''}>
          ${(() => { const cr = base ? 'normal' : ((extraTours()[idx] && extraTours()[idx].rule) || 'normal');
            return `<option value="normal" ${cr==='normal'?'selected':''}>قانون عادی — همهٔ ضربه‌ها محاسبه</option><option value="full" ${cr==='full'?'selected':''}>قانون فول — سقف ضربهٔ حفره (پار۳≤۷ • پار۴≤۹ • پار۵≤۱۱)</option>`; })()}
        </select></div>
      </div>
      <div id="et-holes-box" style="margin-top:12px"></div>
      <div id="et-days-box" style="margin-top:12px"></div>
      <div class="form-section" style="margin-top:10px">${PC_MEDALS.trophyHtml(1,'',20)} امتیازهای مسابقه</div>
      <div class="field-grid">
        <div><label>نفر اول</label><input class="input" id="et-p1" type="number" min="0" value="${D.prizesOf(t)[0]}" style="width:100%"></div>
        <div><label>نفر دوم</label><input class="input" id="et-p2" type="number" min="0" value="${D.prizesOf(t)[1]}" style="width:100%"></div>
        <div><label>نفر سوم</label><input class="input" id="et-p3" type="number" min="0" value="${D.prizesOf(t)[2]}" style="width:100%"></div>
        <div><label>شرکت</label><input class="input" id="et-entry" type="number" min="0" value="${D.prizesOf(t)[3]}" style="width:100%"></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:18px;justify-content:flex-end">
        <button class="btn sm ghost" id="et-cancel">انصراف</button>
        <button class="btn sm" id="et-save">💾 ذخیره</button>
      </div>
    </div>`;
    if (window.JDate && $('#et-date')) JDate.render($('#et-date'));
    m.style.display = 'flex';
    function paintEtHoles(){
      const box = $('#et-holes-box'); if (!box) return;
      const cid = +$('#et-crs').value;
      const cur = (D.tourHoleIds && D.tourHoleIds(t)) || [];
      box.innerHTML = holePickerHtml(cid, cid === t[3] ? cur : null);
      bindHolePicker(box);
    }
    paintEtHoles();
    $('#et-crs').addEventListener('change', paintEtHoles);
    /* MULTIDAY_V1 — روزهای مسابقه در ویرایش: اگر مسابقه روز دارد، همان‌ها می‌آیند */
    /* DAY_KIND_V1 در ویرایش: پیش‌فرض همهٔ روزهای موجود «مسابقه»اند؛ می‌توان نوع را عوض کرد
       (مثلاً یک روز را «ورود» کرد تا از رتبه‌بندی خارج شود). */
    let etDays = (D.tourDaysOf(t) || []).map(d => ({ d: d.d, course: d.course, holeIds: d.holeIds.slice(), label: d.label, kind: 'play', idx: null }));
    etDays.forEach((d, i) => { d.idx = i; });
    let etTouched = etDays.length > 0;
    function paintEtDays(force){
      const box = $('#et-days-box'); if (!box) return;
      const mini = D.isMiniLvl ? D.isMiniLvl(+$('#et-lvl').value) : +$('#et-lvl').value === 4;
      if (mini){ box.innerHTML = ''; return; }
      const course = +($('#et-crs') ? $('#et-crs').value : t[3]);
      const holeIds = selectedHoleIds($('#et-holes-box'));
      if (!etTouched || force === true){
        if (!etDays.length || force === true) etDays = defaultDays(t[5], t[5], course, holeIds);
      }
      /* یک روزه: کل میدان‌های انتخاب‌شده روی همان یک روز */
      if (etDays.length === 1){ etDays[0] = { d: (D.tourDaysOf(t)[0] || {}).d || t[5], course, holeIds: holeIds.length ? holeIds : etDays[0].holeIds, label: 'روز ۱' }; }
      box.innerHTML = `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:4px 0 6px">
          <b style="font-size:12px">🗓 چندروزه؟</b>
          <span style="font-size:10.5px;color:var(--muted)">روز اضافه کنید تا مسابقه چندروزه شود (میدان‌های هر روز برای همه یکسان)</span>
          <button type="button" class="btn sm ghost" id="et-day-add" style="font-size:10px;padding:3px 9px">+ روز</button>
          ${etDays.length > 1 ? '<button type="button" class="btn sm ghost" id="et-day-reset" style="font-size:10px;padding:3px 9px">↺ یک‌روزه</button>' : ''}
        </div>`;
      /* نوع هر روز قابل ویرایش است (برای اصلاح مسابقاتی که کل بازه را بازی حساب کرده‌اند) */
      const playEt = etDays.filter(d => (d.kind || 'play') === 'play');
      box.innerHTML += `<div style="margin:10px 0 6px;font-size:11.5px;color:var(--muted)">
        🏌️ روزهای مسابقه در این ویرایش: <b style="color:var(--gold-l)">${D.fa(playEt.length)}</b> از ${D.fa(etDays.length)} روز</div>`;
      if (!playEt.length){
        box.innerHTML += `<div style="font-size:11.5px;color:#ffb0b0;background:rgba(229,57,53,.08);border:1px solid rgba(229,57,53,.35);border-radius:10px;padding:10px">⚠ حداقل یک روز باید «مسابقه» باشد.</div>`;
      } else {
        box.innerHTML += multiDayBoxHtml(playEt, gstate().S.courses);
      }
      const inner = $('#et-days-box');
      if (playEt.length > 1) bindMultiDay(inner, playEt);
      /* دکمهٔ «روز غیرمسابقه» برای هر روز موجود */
      box.innerHTML += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${
        etDays.map((d, i) => `<button type="button" class="btn sm ${((d.kind||'play')==='play')?'':'ghost'} et-kind" data-i="${i}" data-k="${((d.kind||'play')==='play')?'entry':'play'}" style="font-size:10px;padding:3px 8px">${((d.kind||'play')==='play')?'✕ ':'↩ '}روز ${D.fa(i+1)} ${((d.kind||'play')==='play')?'غیرمسابقه کن':'مسابقه کن'}</button>`).join('')
      }</div>`;
      box.querySelectorAll('.et-kind').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.i, k = b.dataset.k;
        if (k === 'entry'){ etDays[i].kind = 'entry'; etDays[i].holeIds = []; }
        else { etDays[i].kind = 'play'; if (!etDays[i].holeIds.length) etDays[i].holeIds = selectedHoleIds($('#et-holes-box')).slice() || etDays[i].holeIds; }
        etTouched = true; paintEtDays();
      }));
      const addB = $('#et-day-add');
      if (addB) addB.addEventListener('click', () => {
        const last = etDays[etDays.length - 1] || { d: t[5], course, holeIds };
        etDays.push({ d: new Date(D.dateFrom(last.d || t[5]).getTime() + 86400000).toISOString().slice(0, 10),
                      course: last.course, holeIds: (last.holeIds || []).slice(), label: 'روز ' + D.fa(etDays.length + 1) });
        etTouched = true; paintEtDays();
      });
      if (etDays.length > 1){
        inner.querySelectorAll('.md-h, .md-crs, .md-q').forEach(el => el.addEventListener('click', () => { etTouched = true; }, true));
        inner.querySelectorAll('.md-crs').forEach(el => el.addEventListener('change', () => { etTouched = true; }));
      }
      const rs = $('#et-day-reset');
      if (rs) rs.addEventListener('click', () => { etDays = etDays.slice(0, 1); etTouched = false; paintEtDays(); });
    }
    paintEtDays();
    $('#et-holes-box').addEventListener('click', () => setTimeout(() => { try { paintEtDays(); } catch(e){} }, 0));
    $('#et-crs').addEventListener('change', () => setTimeout(() => { try { paintEtDays(); } catch(e){} }, 0));
    $('#et-lvl').addEventListener('change', () => setTimeout(() => { try { paintEtDays(); } catch(e){} }, 0));
    function syncEtLevel(){
      const mini = D.isMiniLvl ? D.isMiniLvl(+$('#et-lvl').value) : +$('#et-lvl').value === 4;
      const cw = $('#et-crs-wrap'), rw = $('#et-rule-wrap'), mw = $('#et-mini-wrap'), hb = $('#et-holes-box');
      if (cw) cw.style.display = mini ? 'none' : '';
      if (rw) rw.style.display = mini ? 'none' : '';
      if (mw) mw.style.display = mini ? '' : 'none';
      if (hb) hb.style.display = mini ? 'none' : '';
    }
    syncEtLevel();
    $('#et-lvl').addEventListener('change', syncEtLevel);
    $('#et-cancel').addEventListener('click', () => m.style.display = 'none');
    $('#et-save').addEventListener('click', () => {
      const name = $('#et-name').value.trim();
      if (!name){ APP.toast('نام مسابقه را وارد کنید','red'); return; }
      const etLvl = +$('#et-lvl').value;
      const etMini = D.isMiniLvl ? D.isMiniLvl(etLvl) : etLvl === 4;
      let holeIds = [], etCourse = 0, etHoles = 0;
      if (etMini){
        etHoles = Math.max(1, Math.min(36, Math.round(+($('#et-mini-holes') ? $('#et-mini-holes').value : 18) || 18)));
        holeIds = Array.from({ length: etHoles }, (_, i) => i + 1);
      } else {
        holeIds = selectedHoleIds($('#et-holes-box'));
        if (!holeIds.length){ APP.toast('حداقل یک میدان را انتخاب کنید','red'); return; }
        etCourse = +$('#et-crs').value; etHoles = holeIds.length;
      }
      /* DAY_KIND_V1: فقط «روزهای مسابقه» ذخیره می‌شوند — روز غیرمسابقه میدان نمی‌گیرد. */
      const etPlay = etDays.filter(d => (d.kind || 'play') === 'play');
      let etDayList = null;
      if (!etMini && etPlay.length > 1 && etPlay.every(d => (d.holeIds || []).length)){
        etDayList = etPlay.map((d, i) => ({
          d: d.d, course: +d.course, holeIds: d.holeIds.slice(),
          label: 'روز ' + D.fa(i + 1) + ' مسابقه',
          kind: 'play', dayNo: i + 1,
          calNo: (d.idx != null ? d.idx : i) + 1,
        }));
        const all = [];
        etDayList.forEach(d => d.holeIds.forEach(h => { if (all.indexOf(h) < 0) all.push(h); }));
        holeIds = all.sort((a, b) => a - b); etHoles = holeIds.length; etCourse = etDayList[0].course;
      } else if (!etMini && etPlay.length === 1){
        /* تکِ‌روزه از میان چند روز: میدان‌های همان روز */
        holeIds = (etPlay[0].holeIds || []).slice() || holeIds;
        etCourse = +etPlay[0].course || etCourse;
        etHoles = holeIds.length;
      }
      if (!etMini && etDays.length && !etPlay.length){ APP.toast('حداقل یک روز باید «مسابقه» باشد','red'); return; }
      const data = { name, date: $('#et-date')._value(), lvl: etLvl, course: etCourse, holes: etHoles, holeIds, days: etDayList || null,
        p1: +($('#et-p1').value||0), p2: +($('#et-p2').value||0), p3: +($('#et-p3').value||0), entry: +($('#et-entry').value||0) };
      if (base){
        let ov = {};
        try { ov = JSON.parse(localStorage.getItem('ga_tour_override') || '{}'); } catch(e){}
        ov[t[0]] = data;
        localStorage.setItem('ga_tour_override', JSON.stringify(ov));
      } else {
        const lst = extraTours();
        if (lst[idx]){ Object.assign(lst[idx], data); lst[idx].rule = ($('#et-rule') ? $('#et-rule').value : lst[idx].rule) || 'normal'; lst[idx].holeIds = holeIds; }
        saveTours(lst);
      }
      APP.reloadData(); APP.go('mgmt'); mgmtTab='tournaments';
      m.style.display = 'none';
      APP.toast('مسابقه ذخیره شد ✓', 'green');
    });
  }

  /* ── مودال مشترک: انتخاب شرکت‌کنندگان (دبل‌کلیک) + نفرات اول تا سوم + امتیاز خودکار ── */
  /* 👥 مودال انتخاب شرکت‌کنندگان یک مسابقه (با بازیکن آزاد، بدون نفرات برتر) */
  function openParticipantsModal(t, after){
    const results = D.loadResults();
    openResultsModal({
      title: 'شرکت‌کنندگان «' + t[1] + '»',
      prizes: D.prizesOf(t),
      hideTop: true,
      freePlayers: true,
      players: activePlayersList(),
      participants: results[t[0]] ? (results[t[0]].participants || []) : [],
      top: results[t[0]] ? (results[t[0]].top || {}) : {},
      freeList: results[t[0]] ? (results[t[0]].free || []) : [],
      onSave: (participants, top, free) => {
        const r = D.loadResults();
        r[t[0]] = Object.assign(r[t[0]] || {}, { participants, free: free || [] });
        D.saveResults(r); APP.reloadData();
        APP.toast('شرکت‌کنندگان «' + t[1] + '» ثبت شدند ✓', 'green');
        if (after) after();
      }
    });
  }

  function openResultsModal(opts){
    const all = opts.players; // [{pid, name}]
    let part = (opts.participants || []).slice();
    let top = Object.assign({}, opts.top || {});
    let m = $('#modal-results');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-results';
      m.style.cssText = 'position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.78);backdrop-filter:blur(6px)';
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    }
    const prizeRow = opts.prizes ? `
      <div style="font-size:11.5px;color:var(--muted);margin:8px 0;text-align:center">
        ${PC_MEDALS.html(1)} اول <b class="gold-text">${D.fa(opts.prizes[0])}</b> &nbsp;${PC_MEDALS.html(2)} دوم <b class="gold-text">${D.fa(opts.prizes[1])}</b> &nbsp;${PC_MEDALS.html(3)} سوم <b class="gold-text">${D.fa(opts.prizes[2])}</b> &nbsp;🎟 شرکت <b class="gold-text">${D.fa(opts.prizes[3])}</b> امتیاز
      </div>` : '';
    m.innerHTML = `
    <div class="glass gold-border" style="width:min(860px,95vw);padding:20px;max-height:92vh;overflow:auto">
      <div class="card-head"><span class="ic">🎯</span><h3>${opts.title}</h3><span class="tag">یک ✋ لمس/کلیک = جابه‌جایی</span></div>
      ${prizeRow}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px">
        <div>
          <div class="lbl" style="display:flex;align-items:center;gap:8px">👥 همهٔ بازیکنان
            <button type="button" class="btn sm ghost" id="rp-allin" style="font-size:10px;padding:3px 9px">✓ همه</button>
            <button type="button" class="btn sm ghost" id="rp-none" style="font-size:10px;padding:3px 9px">✕ هیچ</button>
          </div>
          <input class="input" id="rp-search" placeholder="🔍 جستجو..." style="width:100%;margin:6px 0;padding:7px 10px">
          <div id="rp-all" class="rp-list" style="max-height:240px;overflow:auto"></div>
        </div>
        <div>
          <div class="lbl">✅ شرکت‌کنندگان (${D.fa(part.length)} نفر)</div>
          <div id="rp-part" class="rp-list" style="max-height:240px;overflow:auto"></div>
        </div>
      </div>
      ${opts.hideTop ? '' : `
      <div class="form-section" style="margin-top:12px">${PC_MEDALS.html(1)} نفرات برتر (انتخاب از شرکت‌کنندگان — بقیه امتیاز شرکت می‌گیرند)</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
        <label class="lbl">نفر اول:</label><select class="sel" id="rp-1" style="min-width:150px"></select>
        <label class="lbl">نفر دوم:</label><select class="sel" id="rp-2" style="min-width:150px"></select>
        <label class="lbl">نفر سوم:</label><select class="sel" id="rp-3" style="min-width:150px"></select>
      </div>`}
      ${opts.freePlayers ? `
      <div class="form-section" style="margin-top:12px">🆓 بازیکن آزاد</div>
      <div style="display:flex;gap:8px;align-items:center">
        <input class="input" id="rp-free" placeholder="نام شرکت‌کنندهٔ آزاد..." style="flex:1">
        <button type="button" class="btn sm" id="rp-freeadd">➕ ثبت</button>
      </div>
      ` : ''}
      <div id="rp-extra"></div>
      <div style="display:flex;gap:10px;margin-top:16px;justify-content:flex-end;flex-wrap:wrap">
        <button class="btn sm ghost" id="rp-cancel">بستن</button>
        <button class="btn sm" id="rp-save">${opts.hideTop ? '✔ ثبت شرکت‌کنندگان' : '🎯 ثبت نتایج و امتیازدهی خودکار'}</button>
      </div>
    </div>`;
    m.style.display = 'flex';
    const allBox = m.querySelector('#rp-all'), partBox = m.querySelector('#rp-part');
    let free = (opts.freeList || []).slice(); /* بازیکنان آزاد: آرایهٔ نام‌ها */
    function nameOf(pid){ const x = all.find(p => p.pid === +pid); return x ? x.name : '—'; }
    function render(){
      const q = (m.querySelector('#rp-search').value || '').trim();
      const partSet = new Set(part);
      allBox.innerHTML = all.filter(p => !partSet.has(p.pid) && (!q || p.name.includes(q))).map(p =>
        `<div class="rp-item" data-pid="${p.pid}">${esc(p.name)}</div>`).join('') || '<div style="color:var(--muted);font-size:12px;padding:8px">—</div>';
      const freeHtml = free.map((n, fi) => `<div class="rp-item sel" data-free="${fi}" style="border-style:dashed">${esc(n)} - بازیکن آزاد ✕</div>`).join('');
      partBox.innerHTML = (part.map(pid =>
        `<div class="rp-item sel" data-pid="${pid}">${esc(nameOf(pid))} ✕</div>`).join('') + freeHtml) || '<div style="color:var(--muted);font-size:12px;padding:8px">با یک لمس روی نام‌های ستون چپ اضافه می‌شوند — یا «بازیکن آزاد» ثبت کنید</div>';
      if (!opts.hideTop) ['1','2','3'].forEach(k => {
        const sel = m.querySelector('#rp-' + k);
        if (!sel) return;
        const cur = top[k];
        sel.innerHTML = '<option value="">— انتخاب —</option>' + part.map(pid => `<option value="${pid}" ${+cur === +pid ? 'selected' : ''}>${esc(nameOf(pid))}</option>`).join('');
      });
      const lbl = m.querySelector('#rp-part');
      const header = lbl.previousElementSibling;
      if (header) header.textContent = '✅ شرکت‌کنندگان (' + D.fa(part.length + free.length) + ' نفر)';
    }
    allBox.addEventListener('click', e => {
      const it = e.target.closest('.rp-item'); if (!it) return;
      part.push(+it.dataset.pid); render();
    });
    partBox.addEventListener('click', e => {
      const it = e.target.closest('.rp-item'); if (!it) return;
      if (it.dataset.free != null){ free.splice(+it.dataset.free, 1); render(); return; }
      part = part.filter(p => p !== +it.dataset.pid);
      if (!opts.hideTop) ['1','2','3'].forEach(k => { if (+top[k] === +it.dataset.pid) delete top[k]; });
      render();
    });
    if (opts.freePlayers){
      const fin = m.querySelector('#rp-free');
      const addFree = () => {
        const n = (fin.value || '').trim();
        if (n.length < 2){ APP.toast('نام شرکت‌کنندهٔ آزاد را بنویسید', 'red'); return; }
        free.push(n); fin.value = ''; fin.focus(); render();
      };
      m.querySelector('#rp-freeadd').addEventListener('click', addFree);
      fin.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); addFree(); } });
    }
    m.querySelector('#rp-allin').addEventListener('click', () => { part = all.map(p => p.pid); render(); });
    m.querySelector('#rp-none').addEventListener('click', () => { part = []; top = {}; render(); });
    m.querySelector('#rp-search').addEventListener('input', render);
    if (!opts.hideTop) ['1','2','3'].forEach(k => m.querySelector('#rp-' + k) && m.querySelector('#rp-' + k).addEventListener('change', e => {
      if (e.target.value) top[k] = +e.target.value; else delete top[k];
    }));
    m.querySelector('#rp-cancel').addEventListener('click', () => m.style.display = 'none');
    m.querySelector('#rp-save').addEventListener('click', () => {
      if (!part.length && !free.length){ APP.toast('حداقل یک شرکت‌کننده انتخاب کنید (یا بازیکن آزاد ثبت کنید)', 'red'); return; }
      if (!opts.hideTop){
        const topVals = [top['1'], top['2'], top['3']].filter(v => v);
        if (new Set(topVals).size !== topVals.length){ APP.toast('یک بازیکن نمی‌تواند همزمان دو رتبه بگیرد — رتبه‌ها را اصلاح کنید', 'red'); return; }
      }
      opts.onSave(part, top, free);
      m.style.display = 'none';
    });
    render();
    if (opts.afterRender) opts.afterRender(m);
    return m;
  }

  /* ── تب دوره‌ها: کلاس / تمرین / اردو (CRUD کامل + تاریخ + اطلاعات + امتیاز + نتایج) ── */
  function mgmtPrograms(body){
    const PROG_TYPES = [['کلاس','📚'],['تمرین','🏌️'],['اردو','🏕️']];
    let editingIdx = -1;
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">➕</span><h3 id="prg-title">ثبت دورهٔ جدید</h3><span class="tag">کلاس • تمرین • اردو</span></div>
      <div class="field-grid" style="margin-top:10px">
        <div class="span2"><label>نام دوره</label><input class="input" id="pr-name" style="width:100%" placeholder="مثلاً: کلاس پوتینگ مقدماتی"></div>
        <div><label>نوع</label><select class="sel" id="pr-type" style="width:100%">${PROG_TYPES.map(([t,ic]) => `<option value="${t}">${ic} ${t}</option>`).join('')}</select></div>
        <div><label>تاریخ شروع <small>(شمسی)</small></label><div id="pr-start"></div></div>
        <div><label>تاریخ پایان <small>(شمسی)</small></label><div id="pr-end"></div></div>
      </div>
      <div style="margin-top:10px"><label>اطلاعات دوره / توضیحات</label>
        <textarea class="input" id="pr-info" rows="2" style="width:100%;margin-top:5px;resize:vertical" placeholder="مثلاً: تمرین ضربات کوتاه با مربی — شنبه‌ها"></textarea>
      </div>
      <div class="form-section" style="margin-top:10px">${PC_MEDALS.trophyHtml(1,'',20)} امتیازهای دوره</div>
      <div class="field-grid">
        <div><label>${PC_MEDALS.html(1)} نفر اول</label><input class="input" id="pr-p1" type="number" min="0" value="10" style="width:100%"></div>
        <div><label>${PC_MEDALS.html(2)} نفر دوم</label><input class="input" id="pr-p2" type="number" min="0" value="7" style="width:100%"></div>
        <div><label>${PC_MEDALS.html(3)} نفر سوم</label><input class="input" id="pr-p3" type="number" min="0" value="5" style="width:100%"></div>
        <div><label>🎟 امتیاز شرکت</label><input class="input" id="pr-entry" type="number" min="0" value="2" style="width:100%"></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
        <button class="btn sm" id="pr-add">📅 ثبت دوره</button>
        <span style="color:var(--muted);font-size:11.5px;align-self:center">دوره ثبت می‌شود و در تقویم فصل نمایش داده می‌شود؛ برای هر دوره می‌توانید نتایج (شرکت‌کنندگان + نفرات برتر) ثبت کنید</span>
      </div>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">🎓</span><h3>دوره‌های آموزشی / تمرین / اردو</h3><span class="tag">${D.fa(D.loadPrograms().length)} دوره</span></div>
      <div id="pr-list" style="margin-top:8px"></div>
    </div>`;
    JDate.render($('#pr-start'), { value: D.todayISO(), mirror:'#pr-end', onChange(){} });
    JDate.render($('#pr-end'),   { value: D.todayISO(), onChange(){} });
    function renderList(){
      const lst = D.loadPrograms();
      $('#pr-list').innerHTML = lst.length ? lst.map((p, i) => {
        const j = D.jalaliInfo(D.dateFrom(p.start || p.date || ''));
        const n = p.participants ? p.participants.length : 0;
        return `<div class="h-item" style="align-items:flex-start">
          <span class="h-day" style="min-width:80px">${D.fa(j.dd)} ${j.monthFa}</span>
          <span style="flex:1">
            <b>${PROG_TYPES.find(x=>x[0]===p.type)?PROG_TYPES.find(x=>x[0]===p.type)[1]:'📌'} ${esc(p.name)}</b>
            <div style="font-size:10.5px;color:var(--muted);margin-top:3px">
              ${esc(p.type||'')} • ${PC_MEDALS.html(1)}${D.fa(+p.p1||0)} ${PC_MEDALS.html(2)}${D.fa(+p.p2||0)} ${PC_MEDALS.html(3)}${D.fa(+p.p3||0)} 🎟${D.fa(+p.entry||0)} ${p.info ? '• ' + esc(String(p.info).slice(0,60)) : ''}
              ${n ? `• <span class="chip green">${D.fa(n)} شرکت‌کننده</span>` : ''}
            </div>
          </span>
          <button class="btn sm ghost" data-prres="${i}" title="نتایج">🎯</button>
          <button class="btn sm ghost" data-predit="${i}" title="ویرایش">✏️</button>
          <button class="btn sm danger" data-prdel="${i}">🗑</button></div>`;
      }).join('') : '<div style="color:var(--muted);font-size:12.5px;padding:8px">هنوز دوره‌ای ثبت نشده است.</div>';
      $$('#pr-list [data-prdel]').forEach(b => b.addEventListener('click', () => {
        const a = D.loadPrograms(); a.splice(+b.dataset.prdel,1); D.savePrograms(a); APP.reloadData(); APP.go('mgmt'); mgmtTab='programs'; APP.toast('دوره حذف شد 🗑','orange');
      }));
      $$('#pr-list [data-predit]').forEach(b => b.addEventListener('click', () => {
        const a = D.loadPrograms(); const p = a[+b.dataset.predit]; if (!p) return;
        editingIdx = +b.dataset.predit;
        $('#prg-title').textContent = '✏️ ویرایش دوره';
        $('#pr-name').value = p.name || '';
        $('#pr-type').value = p.type || 'کلاس';
        if (p.start) $('#pr-start')._set(p.start);
        if (p.end) $('#pr-end')._set(p.end);
        $('#pr-info').value = p.info || '';
        $('#pr-p1').value = p.p1 || 0; $('#pr-p2').value = p.p2 || 0; $('#pr-p3').value = p.p3 || 0; $('#pr-entry').value = p.entry || 0;
        $('#pr-add').textContent = '💾 ذخیرهٔ ویرایش';
        if ($('#pr-name').scrollIntoView) $('#pr-name').scrollIntoView({ behavior:'smooth', block:'center' });
      }));
      $$('#pr-list [data-prres]').forEach(b => b.addEventListener('click', () => {
        const a = D.loadPrograms(); const p = a[+b.dataset.prres]; if (!p) return;
        openResultsModal({
          title: 'نتایج «' + p.name + '»',
          prizes: [p.p1, p.p2, p.p3, p.entry],
          players: activePlayersList(),
          participants: p.participants || [],
          top: p.top || {},
          onSave: (participants, top) => {
            p.participants = participants; p.top = top;
            D.savePrograms(a); APP.reloadData(); APP.go('mgmt'); mgmtTab='programs';
            APP.toast('نتایج دوره ثبت شد — امتیازها به شرکت‌کنندگان داده شد ✓', 'green');
          }
        });
      }));
    }
    renderList();
    // ── فعالیت‌های خودکار فصل (تمرین/آموزش فیک) — قابل حذف ──
    const actBox = document.createElement('div');
    actBox.className = 'glass';
    actBox.style.marginTop = '16px';
    actBox.innerHTML = '<div class="card-head"><span class="ic">⚡</span><h3>فعالیت‌های خودکار فصل (تمرین / آموزش)</h3><span class="tag">قابل حذف</span></div><div id="act-list" style="margin-top:8px;max-height:260px;overflow:auto"></div>';
    body.appendChild(actBox);
    function renderActs(){
      const st = gstate();
      const acts = (st.S && st.S.activities ? st.S.activities : []).slice();
      acts.sort((a,b) => +new Date(b.date) - +new Date(a.date));
      $('#act-list').innerHTML = acts.length ? acts.slice(0, 40).map((a, i) => {
        const j = D.jalaliInfo(new Date(a.date));
        return `<div class="h-item"><span class="h-day">${D.fa(j.dd)} ${j.monthFa}</span>
          <span style="flex:1">${esc(D.nameOf(a.pid)||'—')} — <span class="chip ${a.type==='تمرین'?'green':'purple'}">${esc(a.type)}</span></span>
          <span class="chip gold">${D.fa(a.points)} امتیاز</span>
          <button class="btn sm danger" data-actdel="${i}">🗑</button></div>`;
      }).join('') : '<div style="color:var(--muted);font-size:12.5px;padding:8px">فعالیتی نیست.</div>';
      $$('#act-list [data-actdel]').forEach(b => b.addEventListener('click', () => {
        const acts2 = (gstate().S ? gstate().S.activities : []);
        // حذف بر اساس تطبیق تاریخ+بازیکن+نوع (ایندکس در آرایهٔ مرتب‌شده)
        const sorted = acts2.slice().sort((a,b) => +new Date(b.date) - +new Date(a.date));
        const target = sorted[+b.dataset.actdel];
        const idx = acts2.indexOf(target);
        if (idx >= 0){
          const del = D.loadDelActs();
          del.push(idx);
          D.saveDelActs(del);
          APP.reloadData(); APP.go('mgmt'); mgmtTab='programs';
          APP.toast('فعالیت حذف شد — امتیازش از سیستم برداشته شد', 'orange');
        }
      }));
    }
    renderActs();

    $('#pr-add').addEventListener('click', () => {
      const name = $('#pr-name').value.trim();
      const start = $('#pr-start')._value();
      const end = $('#pr-end')._value();
      if (!name && !start){ APP.toast('حداقل نام یا تاریخ را وارد کنید', 'red'); return; }
      const obj = {
        name: name || 'دورهٔ ' + D.fa(editingIdx >= 0 ? editingIdx + 1 : D.loadPrograms().length + 1),
        type: $('#pr-type').value, start, end, info: $('#pr-info').value.trim(),
        p1: +($('#pr-p1').value||0), p2: +($('#pr-p2').value||0), p3: +($('#pr-p3').value||0), entry: +($('#pr-entry').value||0),
      };
      const a = D.loadPrograms();
      if (editingIdx >= 0 && a[editingIdx]){
        Object.assign(a[editingIdx], obj);
        APP.toast('دوره ویرایش و ذخیره شد ✓', 'green');
      } else {
        a.push(obj);
        APP.toast('دوره «' + obj.name + '» ثبت شد ✓', 'green');
      }
      D.savePrograms(a); APP.reloadData(); APP.go('mgmt'); mgmtTab='programs';
    });
  }

  /* لیست بازیکنان فعال برای پیکر شرکت‌کنندگان */
  function activePlayersList(){
    const S = gstate().S;
    return S.players.filter(p => p[5]).map(p => ({ pid: p[0], name: p[1] }));
  }

  function mgmtCalendar(body){
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">➕</span><h3>افزودن رویداد به تقویم</h3><span class="tag">تاریخ شمسی • چندروزه</span></div>
      <div class="field-grid" style="margin-top:10px">
        <div class="span2"><label>نام رویداد</label><input class="input" id="me-name" style="width:100%" placeholder="مثلاً: اردوی هفتگی"></div>
        <div><label>نوع</label><select class="sel" id="me-type" style="width:100%">
          <option value="مسابقه">مسابقه</option><option value="تمرین">🏌️ تمرین</option><option value="کلاس">📚 کلاس</option><option value="اردو">⛺ اردو</option>
        </select></div>
        <div><label>رنگ</label><select class="sel" id="me-col" style="width:100%">
          <option value="green">سبز</option><option value="gold">طلایی</option><option value="blue">آبی</option><option value="purple">بنفش</option><option value="orange">نارنجی</option><option value="red">قرمز</option>
        </select></div>
        <div><label>🎯 امتیاز هر شرکت‌کننده</label><input class="input" id="me-pts" type="number" min="0" value="5" style="width:100%"></div>
      </div>
      <div class="field-grid" style="margin-top:10px">
        <div><label>تاریخ شروع <small>(شمسی)</small></label><div id="me-start"></div></div>
        <div><label>تاریخ پایان <small>(شمسی)</small></label><div id="me-end"></div></div>
        <div><label>🕒 ساعت شروع</label><input class="input" id="me-time-from" type="time" value="08:00" style="width:100%;direction:ltr"></div>
        <div><label>🕓 ساعت پایان</label><input class="input" id="me-time-to" type="time" value="12:00" style="width:100%;direction:ltr"></div>
      </div>
      <div style="font-size:10.5px;color:var(--muted);margin-top:-4px">این ساعت‌ها در تقویم، در فهرست رویدادها و در <b style="color:var(--gold-l)">استوری تقویم فصل</b> نشان داده می‌شوند.</div>
      <div id="me-schedule" style="margin-top:12px"></div>
      <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
        <button class="btn sm" id="me-add" style="min-width:150px">📅 ثبت رویداد در تقویم</button>
        <span style="color:var(--muted);font-size:11.5px;align-self:center">شروع و پایان را با تقویم شمسی انتخاب کنید — برای چند روز، برای هر روز برنامه تعیین کنید</span>
      </div>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">🗓️</span><h3>رویدادهای سفارشی تقویم</h3><span class="tag">${D.fa(customEvents().length)} رویداد</span></div>
      <div id="me-list" style="margin-top:8px"></div>
    </div>
    `;

    const SCHED_OPTS = ['ورود','مسابقه','تمرین','کلاس','اهدای جام','تور','جلسه','مراسم','آزاد'];
    JDate.render($('#me-start'), { value: D.todayISO(), mirror:'#me-end', onChange(){ renderSchedule(); } });
    JDate.render($('#me-end'),   { value: D.todayISO(), onChange(){ renderSchedule(); } });

    function daysBetween(aIso, bIso){
      return Math.round((D.dateFrom(bIso) - D.dateFrom(aIso))/86400000) + 1;
    }
    function renderSchedule(){
      const box = $('#me-schedule'); if (!box) return;
      if (!$('#me-start')._value || !$('#me-end')._value) return;
      const a = $('#me-start')._value(), b = $('#me-end')._value();
      let n = 1;
      try { n = Math.max(1, Math.min(14, daysBetween(a, b))); } catch(e){ n = 1; }
      let html = `<div class="form-section">🗓 برنامه روزانه (${D.fa(n)} روز)</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">`;
      for (let i=0;i<n;i++){
        const d = new Date(D.dateFrom(a).getTime() + i*86400000);
        const j = D.jalaliInfo(d);
        html += `<div style="background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:8px 10px">
          <div style="font-size:10.5px;color:var(--gold-l);margin-bottom:5px">${D.fa(j.dd)} ${j.monthFa} ${j.wd}</div>
          <select class="sel me-day-sel" data-i="${i}" style="width:100%;font-size:11.5px">
            ${SCHED_OPTS.map(o => `<option>${o}</option>`).join('')}
          </select>
        </div>`;
      }
      html += '</div>';
      box.innerHTML = html;
    }
    renderSchedule();

    let editingIdx = -1;
    const btn = $('#me-add');
    function setBtn(){
      btn.textContent = editingIdx >= 0 ? '💾 ذخیرهٔ ویرایش رویداد' : '📅 ثبت رویداد در تقویم';
    }
    $('#me-add').addEventListener('click', () => {
      const name = $('#me-name').value.trim();
      const start = $('#me-start')._value();
      const end = $('#me-end')._value();
      if (!name && !start){ APP.toast('حداقل نام یا تاریخ را وارد کنید', 'red'); return; }
      let n = 1;
      try { n = Math.max(1, Math.min(14, daysBetween(start, end))); } catch(e){}
      const schedule = [];
      $$('.me-day-sel').forEach(s => schedule.push({ offset: +s.dataset.i, label: s.value }));
      const lst = customEvents();
      /* CAL_TIME_V1 — ساعت شروع/پایان رویداد (اختیاری، خالی = بدون ساعت) */
      const tFrom = ($('#me-time-from') ? $('#me-time-from').value : '') || '';
      const tTo   = ($('#me-time-to')   ? $('#me-time-to').value   : '') || '';
      /* مقایسهٔ عددی — مقایسهٔ رشته‌ای «۹:۰۰» > «۱۰:۰۰» را غلط می‌سنجد */
      const tMin = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(v || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
      const nFrom = tMin(tFrom), nTo = tMin(tTo);
      if (nFrom !== null && nTo !== null && nTo <= nFrom){
        APP.toast('ساعت پایان باید بعد از ساعت شروع باشد', 'red'); return;
      }
      const obj = { name: name || 'رویداد ' + D.fa(lst.length+1), type: $('#me-type').value, col: $('#me-col').value,
        pts: Math.max(0, +($('#me-pts').value || 0)), start, end, schedule,
        timeFrom: tFrom, timeTo: tTo };
      if (editingIdx >= 0 && lst[editingIdx]){
        Object.assign(lst[editingIdx], obj);
        APP.toast('رویداد «' + name + '» ویرایش و ذخیره شد ✓', 'green');
      } else {
        lst.push(obj);
        APP.toast('رویداد «' + (name || 'بدون نام') + '» ثبت شد ✓', 'green');
      }
      saveEvents(lst);
      editingIdx = -1; setBtn();
      $('#me-name').value = '';
      $('#me-type').value = 'مسابقه'; $('#me-col').value = 'green'; $('#me-pts').value = 5;
      if ($('#me-time-from')) $('#me-time-from').value = '08:00';
      if ($('#me-time-to'))   $('#me-time-to').value = '12:00';
      renderMeList();
    });

    /* 👥 مودال انتخاب شرکت‌کنندگان رویداد — بازیکن انتخاب‌شده امتیاز رویداد را در «مجموع امسال» (TV) دریافت می‌کند */
    /* 👥 مودال انتخاب شرکت‌کنندگان رویداد — تک‌لمس (سبک «نتایج مسابقات»): لیست همه در بالا، انتخاب‌شده‌ها می‌آیند پایین */
    function openEventParticipants(i){
      const lst0 = customEvents();
      let e = lst0[i]; if (!e) return;
      const all = activePlayersList(); /* همهٔ بازیکنان فعال */
      let part = (e.participants || []).map(Number);
      let m = $('#modal-evpart');
      if (!m){
        m = document.createElement('div');
        m.id = 'modal-evpart';
        m.style.cssText = 'position:fixed;inset:0;z-index:9501;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.78);backdrop-filter:blur(6px)';
        document.body.appendChild(m);
        m.addEventListener('click', ev2 => { if (ev2.target === m) { m.style.display = 'none'; renderMeList(); } });
      }
      function nameOf(pid){ const x = all.find(p => +p.pid === +pid); return x ? x.name : '—'; }
      function saveLive(){
        const l2 = customEvents();
        if (l2[i]){ l2[i].participants = part.slice(); saveEvents(l2); }
        if (window.APP) APP.reloadData(); /* امتیازها در TV هم‌درنگ */
      }
      function render(){
        const cur = customEvents()[i] || e;
        const pts = +cur.pts || 0;
        const q = (m.querySelector('#evp-search').value || '').trim();
        const partSet = new Set(part);
        m.querySelector('#evp-all').innerHTML = all.filter(p => !partSet.has(+p.pid) && (!q || p.name.includes(q))).map(p =>
          `<div class="rp-item" data-pid="${p.pid}">${esc(p.name)}</div>`).join('') || '<div style="color:var(--muted);font-size:12px;padding:8px">— همه شدند —</div>';
        m.querySelector('#evp-part').innerHTML = part.map(pid =>
          `<div class="rp-item sel" data-pid="${pid}">${esc(nameOf(pid))} ✕</div>`).join('') || '<div style="color:var(--muted);font-size:12px;padding:8px">با یک لمس روی نام‌های بالا اضافه می‌شوند</div>';
        m.querySelector('#evp-head').textContent = '✅ شرکت‌کنندگان (' + D.fa(part.length) + ' نفر)';
        m.querySelector('#evp-count').textContent = `🎯 ${D.fa(part.length)} نفر × ${D.fa(pts)} امتیاز = ${D.fa(part.length * pts)}`;
      }
      m.innerHTML = `
      <div class="glass gold-border" style="width:min(680px,94vw);padding:20px;max-height:88vh;overflow:auto">
        <div class="card-head"><span class="ic">👥</span><h3>لیست شرکت‌کنندگان — ${esc(e.name)}</h3><span class="tag">یک ✋ لمس = جابه‌جایی</span></div>
        <div style="display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap">
          <input class="input" id="evp-search" placeholder="🔎 جست‌وجوی بازیکن…" style="flex:1;min-width:150px" autocomplete="off">
          <button type="button" class="btn sm ghost" id="evp-allin" style="font-size:10px;padding:3px 9px">✓ همه</button>
          <button type="button" class="btn sm ghost" id="evp-none" style="font-size:10px;padding:3px 9px">✕ هیچ</button>
        </div>
        <div class="lbl" style="margin-top:10px">👥 همهٔ بازیکنان</div>
        <div id="evp-all" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:6px"></div>
        <div class="lbl" id="evp-head" style="margin-top:14px;color:var(--gold-l)"></div>
        <div id="evp-part" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:6px"></div>
        <div style="display:flex;gap:8px;margin-top:14px;align-items:center;justify-content:flex-end">
          <span id="evp-count" style="color:var(--gold-l);font-size:12px;margin-left:auto"></span>
          <button class="btn sm ghost" id="evp-x">بستن</button>
        </div>
        <div style="font-size:10px;color:var(--muted);margin-top:8px">ذخیرهٔ فوری ✔ — امتیاز رویداد به جدول «نمایش تلویزیونی (مجموع امسال)» می‌رود، نه رقابتِ فقط‌مسابقات.</div>
      </div>`;
      m.style.display = 'flex';
      const allBox = m.querySelector('#evp-all'), partBox = m.querySelector('#evp-part');
      allBox.onclick = ev3 => {
        const it = ev3.target.closest('.rp-item'); if (!it) return;
        part.push(+it.dataset.pid); saveLive(); render();
      };
      partBox.onclick = ev3 => {
        const it = ev3.target.closest('.rp-item'); if (!it) return;
        part = part.filter(p => p !== +it.dataset.pid); saveLive(); render();
      };
      m.querySelector('#evp-search').oninput = () => render();
      m.querySelector('#evp-allin').onclick = () => { part = all.map(p => +p.pid); saveLive(); render(); };
      m.querySelector('#evp-none').onclick = () => { part = []; saveLive(); render(); };
      m.querySelector('#evp-x').onclick = () => { m.style.display = 'none'; renderMeList(); };
      render();
    }

    function renderMeList(){
    const lst = customEvents();
    $('#me-list').innerHTML = lst.length ? `<div class="holi-list">
      ${lst.map((e,i) => {
        const j = D.jalaliInfo(D.dateFrom(e.start || e.date));
        const n = e.end && e.start ? daysBetween(e.start, e.end) : 1;
        const sch = (e.schedule||[]).map(s => esc(s.label)).join('، ');
        return `<div class="h-item" style="align-items:flex-start">
          <span class="h-day" style="min-width:86px">${D.fa(j.dd)} ${j.monthFa}</span>
          <span style="flex:1"><b>${esc(e.name)}</b> <span class="chip gold" title="امتیازی که هر شرکت‌کننده می‌گیرد">🎯 ${D.fa(e.pts||0)} امتیاز</span>
            <div style="font-size:10.5px;color:var(--muted)">${esc(e.type||'')}${(e.timeFrom||e.timeTo)?' • 🕒 '+esc(e.timeFrom||'—')+(e.timeTo?' تا '+esc(e.timeTo):''):''}${n>1?' • '+D.fa(n)+' روز':''}${sch?' • '+sch:''}${(e.participants||[]).length?' • 👥 '+D.fa(e.participants.length)+' شرکت‌کننده':''}</div>
          </span>
          <button class="btn sm ghost" data-partme="${i}" title="انتخاب بازیکنان شرکت‌کننده — هرکدام ${D.fa(e.pts||0)} امتیاز می‌گیرند">👥</button>
          <button class="btn sm ghost" data-edme="${i}" title="ویرایش (نام، نوع، رنگ، امتیاز، تاریخ، ساعت)">✏️</button>
          <button class="btn sm danger" data-delme="${i}">🗑</button></div>`;
      }).join('')}</div>` : '<div style="color:var(--muted);font-size:12.5px;padding:8px">رویداد سفارشی ثبت نشده است.</div>';
    $$('#me-list [data-delme]').forEach(b => b.addEventListener('click', () => {
      const a = customEvents(); a.splice(+b.dataset.delme,1); saveEvents(a); APP.go('mgmt'); mgmtTab='calendar'; APP.toast('رویداد حذف شد 🗑','orange');
    }));
    $$('#me-list [data-partme]').forEach(b => b.addEventListener('click', () => openEventParticipants(+b.dataset.partme)));
    $$('#me-list [data-edme]').forEach(b => b.addEventListener('click', () => {
      const lst = customEvents();
      const i = +b.dataset.edme, e = lst[i];
      if (!e) return;
      editingIdx = i; setBtn();
      $('#me-name').value = e.name || '';
      $('#me-type').value = e.type || 'مسابقه';
      $('#me-col').value = e.col || 'green';
      $('#me-pts').value = (e.pts !== undefined && e.pts !== null) ? e.pts : 5;
      if (e.start) $('#me-start')._set(e.start);
      if (e.end) $('#me-end')._set(e.end);
      if ($('#me-time-from')) $('#me-time-from').value = e.timeFrom || '';
      if ($('#me-time-to'))   $('#me-time-to').value = e.timeTo || '';
      renderSchedule();
      if ($('#me-name').scrollIntoView) $('#me-name').scrollIntoView({ behavior:'smooth', block:'center' });
      APP.toast('در حال ویرایش «' + (e.name||'') + '» — پس از تغییر، ذخیرهٔ ویرایش را بزنید', 'gold');
    }));
    }
    renderMeList();
  }


  /* ── تب نتایج ── */
  /* ═══ ویزارد ثبت اسکورکارت (مرحله‌ای — سبک «ثبت رکورد») ═══
     پیش‌نویس اشتراکی همهٔ ادمین‌ها در ga_score_draft (ابری): تا «ثبت نهایی» نخورده، هر زمان ادامه‌پذیر.
     ساختار: { tourId: { pid: { holes: { hole: { s, pen, note } }, final, by, ts } } } */
  function scDraftLoad(){ try { return JSON.parse(localStorage.getItem('ga_score_draft') || '{}'); } catch(e){ return {} } }
  function scDraftSave(d){ try { localStorage.setItem('ga_score_draft', JSON.stringify(d)); } catch(e){} }
  function scDraftTour(tid){ const d = scDraftLoad(); return d[tid] || {}; }

  /* ═══ MULTIDAY_V1 — دسترسی به پیش‌نویس با «روز» ═══════════════════════════
     تک‌روزه: همان ساختار قبلی { holes:{}, final } — بدون هیچ تغییری در داده.
     چندروزه: { days:{ "0":{holes:{}}, "1":{holes:{} } }, finalDays:{ "0":true } }
     هر روز مستقل نهایی می‌شود؛ «final» کل، وقتی همهٔ روزها نهایی شدند. */
  function isMulti(t){ return !!(D.isMultiDay && D.isMultiDay(t)); }
  /* CLOSED_GUARD_V1 — آیا این مسابقه «ثبت نهایی» شده و بسته است؟
     تا پیش از این هیچ‌کدام از مسیرهای نوشتن (ثبت نهایی کارت، جریمه، حذف بازیکن،
     ویزارد) بسته‌بودن را چک نمی‌کردند؛ نتیجه این بود که روی مسابقهٔ بسته می‌شد
     داده را عوض کرد ولی رتبه‌بندی دوباره اجرا نمی‌شد — یک حالت نیمه‌خراب.
     حالا اول باید «🔓 باز کردن مجدد» زده شود. */
  function tourClosed(t){ return !!(D.loadResults()[t[0]] || {}).endedAt; }
  const CLOSED_MSG = 'این مسابقه بسته شده — اول از «نتایج ثبت‌شده» دکمهٔ «🔓 باز کردن مجدد» را بزنید';

  function draftNew(){ return { holes: {}, final: false }; }
  function dayHolesOf(t, dr, dayIdx){
    if (!dr) return {};
    if (!isMulti(t)) return dr.holes || {};
    const d = dr.days && dr.days[dayIdx];
    return (d && d.holes) || {};
  }
  function setDayHoles(t, dr, dayIdx, holes){
    if (!isMulti(t)) { dr.holes = holes; return dr; }
    dr.days = dr.days || {};
    dr.days[dayIdx] = dr.days[dayIdx] || { holes: {} };
    dr.days[dayIdx].holes = holes;
    return dr;
  }
  function dayFinal(t, dr, dayIdx){
    if (!dr) return false;
    if (!isMulti(t)) return !!dr.final;
    return !!(dr.finalDays && dr.finalDays[dayIdx]);
  }
  function setDayFinal(t, dr, dayIdx, on){
    if (!isMulti(t)) { dr.final = !!on; return dr; }
    dr.finalDays = dr.finalDays || {};
    if (on) dr.finalDays[dayIdx] = true; else delete dr.finalDays[dayIdx];
    dr.final = (D.tourDaysOf(t) || []).every((_x, i) => !!dr.finalDays[i]);
    return dr;
  }
  function dayHoleIds(t, dayIdx){
    const days = D.tourDaysOf(t);
    if (!days.length) return D.tourHoleIds(t);
    return days[dayIdx] ? days[dayIdx].holeIds.slice() : [];
  }
  function dayParMap(t, dayIdx){
    const days = D.tourDaysOf(t);
    const course = days.length ? days[dayIdx].course : +t[3];
    const pars = D.parsOf(course) || [];
    const out = {};
    dayHoleIds(t, dayIdx).forEach(h => { out[h] = +pars[h - 1] || 4; });
    return out;
  }
  /* همهٔ میدان‌های مسابقه (برای سنجش کامل‌بودن کارت) */
  function allHoleCount(t){
    if (isMulti(t)) return (D.tourDaysOf(t) || []).reduce((a, d) => a + d.holeIds.length, 0);
    return (D.tourHoleIds ? D.tourHoleIds(t).length : t[4]) || 18;
  }
  /* انصراف یک بازیکن از مسابقه (در ga_results ذخیره می‌شود تا هر دو پنل یکسان ببینند) */
  function scWithdraw(t, pid, on){
    const all = D.loadResults();
    const res = all[t[0]] || { participants: [], top: {} };
    const w = Object.assign({}, (res.withdrawn && typeof res.withdrawn === 'object') ? res.withdrawn : {});
    if (on){
      w[String(pid)] = { at: new Date().toISOString().slice(0, 10), note: '' };
      if (typeof pid === 'number'){
        res.participants = Array.isArray(res.participants) ? res.participants : [];
        if (res.participants.indexOf(pid) < 0) res.participants.push(pid);
      } else {
        const nm = String(pid).slice(5);
        res.free = Array.isArray(res.free) ? res.free : [];
        if (res.free.indexOf(nm) < 0) res.free.push(nm);
      }
    } else delete w[String(pid)];
    res.withdrawn = w;
    all[t[0]] = res;
    D.saveResults(all);
    /* اگر نتایج این مسابقه قبلاً ساخته شده (پایان‌یافته یا همگام‌شده)، با انصراف بازمحاسبه می‌شود */
    if (res.endedAt || Object.keys(res.top || {}).length) syncResultsFromCards(t);
    return true;
  }

  /* ثبت نهایی یک کارت پیش‌نویس: رفتن به ga_scorecards (ضربه+جریمه)
     چندروزه: برای هر روز یک کارت جدا با کلید day نوشته می‌شود. */
  function scFinalize(t, pid, dayIdx, force){
    /* CLOSED_GUARD_V1: نوشتن روی مسابقهٔ بسته ممنوع — مگر از داخل finalizeTournament */
    if (!force && tourClosed(t)) return false;
    const multi = isMulti(t);
    const dr = (scDraftTour(t[0]) || {})[pid];
    if (!dr) return false;
    const dayList = multi ? (D.tourDaysOf(t) || []).map((_d, i) => i) : [0];
    const days = (dayIdx == null) ? dayList : [dayIdx];
    let wrote = false;
    days.forEach(di => {
      const holes = dayHolesOf(t, dr, di);
      if (!Object.keys(holes).length) return;
      const strokes = {};
      /* CARD_DAY_GUARD_V1 — فقط میدان‌های همان روز در کارت همان روز.
         اگر پیش‌نویس روز ۱ با روز ۲ قاطی شده باشد (باگ ۱۲ آذر)، میدان‌های
         اضافی دور ریخته می‌شوند تا مجموع دو بار حساب نشود. */
      const daySet = {};
      (dayHoleIds(t, di) || []).forEach(h => { daySet[String(h)] = 1; });
      Object.entries(holes).forEach(([h, e]) => {
        if (multi && !daySet[String(h)]) return;
        strokes[h] = e.s + (e.pen || 0);
      });
      if (!Object.keys(strokes).length) return;
      const lst = extraCards();
      const i = lst.findIndex(c => c.tour === t[0] && c.pid === pid && (multi ? (+c.day || 0) === di : true));
      const card = multi ? { tour: t[0], pid, day: di, strokes } : { tour: t[0], pid, strokes };
      if (i >= 0){
        /* اگر مقدار عوض نشده، مهر زمانی را جلو نبر (وگرنه ادغام الکی «تازه» می‌شود) */
        const same = JSON.stringify(lst[i].strokes || {}) === JSON.stringify(strokes);
        if (!same) lst[i] = Object.assign({}, lst[i], card, { t: scoreStamp() });
      } else {
        lst.push(Object.assign({}, card, { t: scoreStamp() }));
      }
      saveCards(lst);
      wrote = true;
    });
    if (!wrote) return false;
    const d = scDraftLoad();
    if (d[t[0]] && d[t[0]][pid]){
      if (multi && dayIdx != null) setDayFinal(t, d[t[0]][pid], dayIdx, true);
      else {
        if (multi) dayList.forEach(di => { if (Object.keys(dayHolesOf(t, d[t[0]][pid], di)).length) setDayFinal(t, d[t[0]][pid], di, true); });
        else d[t[0]][pid].final = true;
      }
      if (!multi) d[t[0]][pid].final = true;
    }
    scDraftSave(d);
    return true;
  }
  /* همگام‌سازی ga_results با کارت‌های نهایی (بعد از جریمه/حذف/ثبت نهایی) */
  function syncResultsFromCards(t){
    const r = D.loadResults();
    /* مسابقهٔ در جریان ممکن است هنوز رکورد نتیجه نداشته باشد؛ ساختِ حداقلی، هیچ داده‌ای را پاک نمی‌کند */
    if (!r[t[0]]) r[t[0]] = { participants: [], top: {} };
    const cards = extraCards().filter(c => c.tour === t[0]);
    const freeList = (r[t[0]].free || []).slice();
    const withdrawn = (r[t[0]].withdrawn && typeof r[t[0]].withdrawn === 'object') ? r[t[0]].withdrawn : {};
    let list;
    if (isMulti(t)){
      /* MULTIDAY_V1: رتبه‌بندی چندروزه با «مجموع ضربهٔ همهٔ روزها» و حذف انصرافی‌ها */
      const rk = D.rankTournament(t, cards, { free: freeList, withdrawn, nameOf: pid => D.nameOf ? D.nameOf(pid) : String(pid) });
      list = rk.total.filter(x => x.nH > 0).map(x => ({ pid: x.pid, total: x.total, diff: x.diff, nH: x.nH }));
    } else {
      const pars2 = (D.parsOf(t[3]) || []);
      list = cards.map(c => {
        const hs = Object.keys(c.strokes || {});
        const tot = hs.reduce((a, h) => a + (c.strokes[h] | 0), 0);
        const par = hs.reduce((a, h) => a + (pars2[+h - 1] || 0), 0);
        return { pid: c.pid, diff: tot - par, total: tot };
      });
      list = list.filter(x => !withdrawn[String(x.pid)]).sort((a, b) => a.diff - b.diff || a.total - b.total);
    }
    const ranked = list.filter(x => !withdrawn[String(x.pid)]);
    r[t[0]].participants = ranked.map(x => x.pid).filter(p => typeof p === 'number')
      .concat(Object.keys(withdrawn).filter(k => !k.startsWith('free:') && Number.isFinite(+k)).map(Number)
        .filter(p => ranked.every(x => x.pid !== p)));
    r[t[0]].top = {};
    ranked.slice(0, 3).forEach((x, i) => { r[t[0]].top[String(i + 1)] = x.pid; });
    if (+t[2] === 1) [4, 5].forEach(place => {
      const x = ranked[place - 1]; if (!x) return;
      const same = y => y && y.diff === x.diff && y.total === x.total;
      // مقام چهارم/پنجمِ مساوی بدون تعیین نتیجهٔ رسمی حدس زده نمی‌شود.
      r[t[0]].top[place] = same(ranked[place - 2]) || same(ranked[place]) ? null : x.pid;
    });
    D.saveResults(r);
  }
  /* چندروزه هرگز قبل از پایان آخرین روز بسته نمی‌شود (خواستهٔ کاربر) */
  function lastDayISO(t){
    const days = D.tourDaysOf(t);
    if (!days.length) return String(t[6] || t[5] || '').slice(0, 10);
    return days.reduce((a, d) => (d.d > a ? d.d : a), '');
  }
  function tourTimeOpen(t){
    if (!isMulti(t)) return false;
    const last = lastDayISO(t);
    if (!last) return true;
    const today = new Date().toISOString().slice(0, 10);
    /* OPEN_THRU_LASTDAY_V1 — پیش از این `today < last` بود، پس مسابقه در «خودِ روز آخر»
       هم بسته حساب می‌شد و محافظِ scAutoFinalize از کار می‌افتاد؛ نتیجه: با اولین
       «همگام‌سازی نتایج» مسابقه‌ای که هنوز یک روز دیگر داشت بسته می‌شد.
       حالا تا پایانِ روز آخر (شامل خودش) باز می‌ماند. */
    return today <= last;
  }
  /* پایان خودکار مسابقه: وقتی همهٔ کارت‌های شروع‌شده «ثبت نهایی کارت» خوردند، مسابقه به «نتایج ثبت‌شده» می‌رود و از «نتایج مسابقات» ناپدید می‌شود */
  function scAutoFinalize(t){
    const curr = D.loadResults();
    if (curr[t[0]] && curr[t[0]].endedAt) return false; /* قبلاً پایان یافته */
    if (tourTimeOpen(t)) return false;                   /* چندروزه: تا آخرین روز باز است */
    const dr = scDraftTour(t[0]);
    const started = Object.entries(dr).filter(([k, d]) => k !== '__meta' && d && allHoleCountOf(t, d) > 0);
    if (!started.length) return false; /* هنوز کارتی شروع نشده */
    if (started.some(([, d]) => !allDaysFinal(t, d))) return false; /* هنوز همهٔ روزهای کارتی نهایی نشده */
    if (!extraCards().some(c => c.tour === t[0])) return false;
    const ok = finalizeTournament(t);
    if (ok) APP.toast(`🏁 مسابقه «${t[1]}» پایان یافت — نتیجه به «نتایج ثبت‌شده» منتقل شد ✔`, 'green');
    return ok;
  }
  function allHoleCountOf(t, dr){
    if (!isMulti(t)) return Object.keys(dr.holes || {}).length;
    let n = 0;
    Object.keys(dr.days || {}).forEach(k => { n += Object.keys((dr.days[k] || {}).holes || {}).length; });
    return n;
  }
  function allDaysFinal(t, dr){
    if (!isMulti(t)) return !!dr.final;
    const days = D.tourDaysOf(t) || [];
    return days.every((_d, i) => {
      const has = Object.keys(dayHolesOf(t, dr, i)).length > 0;
      return !has || dayFinal(t, dr, i);
    });
  }
  /* 🏁 ثبت نهایی مسابقه: کارت‌های آماده نهایی می‌شوند، نتیجه به «نتایج ثبت‌شده» می‌رود و امتیازها بر اساس جوایز طراحی‌شده محاسبه می‌گردند */
  function finalizeTournament(t){
    Object.entries(scDraftTour(t[0])).forEach(([pid, d]) => {
      if (pid === '__meta') return;
      const key = pid.startsWith('free:') ? pid : +pid;
      if (!isMulti(t)){
        if (!d.final && Object.keys(d.holes || {}).length >= allHoleCount(t)) scFinalize(t, key, null, true);
      } else {
        (D.tourDaysOf(t) || []).forEach((_x, di) => {
          const holes = dayHolesOf(t, d, di);
          const need = dayHoleIds(t, di).length;
          if (!dayFinal(t, d, di) && Object.keys(holes).length >= need) scFinalize(t, key, di, true);
        });
      }
    });
    if (!extraCards().some(c => c.tour === t[0])){ APP.toast('هنوز هیچ کارت نهایی برای این مسابقه نیست', 'red'); return false; }
    const metaS = ((scDraftLoad()[t[0]] || {}).__meta) || {};
    const r = D.loadResults();
    r[t[0]] = Object.assign(r[t[0]] || {}, { participants: [], top: {}, auto: true, ts: new Date().toISOString().slice(0, 10), startedAt: r[t[0]] && r[t[0]].startedAt || metaS.startedAt || null, endedAt: new Date().toISOString() });
    D.saveResults(r);
    syncResultsFromCards(t);
    APP.reloadData();
    APP.toast(`🏁 «${esc(t[1])}» ثبت نهایی شد — نتایج و امتیازها در بخش «نتایج ثبت‌شده» آمد ✓`, 'green');
    return true;
  }
  /* 🔓 REOPEN_TOUR_V1 — باز کردن مجدد مسابقهٔ بسته.
     پیش از این هیچ مسیری برای حذف endedAt وجود نداشت؛ یک بار که «ثبت نهایی» می‌خورد
     (یا «همگام‌سازی» اشتباهاً آن را می‌بست) مسابقه برای همیشه از «مسابقات باز» ناپدید می‌شد
     و دیگر نمی‌شد روز بعدی اضافه کرد — دقیقاً اتفاق ۱۴۰۵/۰۹/۱۱ روی مسابقهٔ ۱۰۲۱.
     این تابع فقط endedAt را برمی‌دارد: کارت‌ها، پیش‌نویس‌ها، شرکت‌کنندگان و رتبه‌ها
     دست‌نخورده می‌مانند. نتیجهٔ ثبت‌شده (top/participants) هم پاک نمی‌شود تا تا وقتی
     دوباره بسته شود همان‌جا بماند. */
  function reopenTournament(t){
    const r = D.loadResults();
    const rec = r[t[0]];
    if (!rec) return false;
    if (!rec.endedAt) return false;
    delete rec.endedAt;
    delete rec.auto;                    /* دیگر «پایان خودکار» نیست */
    rec.reopenedAt = new Date().toISOString();
    r[t[0]] = rec;
    D.saveResults(r);
    return true;
  }
  /* ⚠️ جریمهٔ بعد از ثبت: روی آخرین میدانِ کارت اعمال و نتایج به‌روز می‌شود
     چندروزه: روی آخرین میدانِ آخرین روزی که کارت دارد. */
  function scPenalty(t, pid, n){
    if (tourClosed(t)){ APP.toast(CLOSED_MSG, 'orange'); return false; }
    const d = scDraftLoad();
    const dr = d[t[0]] && d[t[0]][pid];
    if (!dr) return false;
    let targetDay = 0, hs = [];
    if (isMulti(t)){
      const days = D.tourDaysOf(t) || [];
      for (let i = days.length - 1; i >= 0; i--){
        const hh = Object.keys(dayHolesOf(t, dr, i)).map(Number);
        if (hh.length){ targetDay = i; hs = hh.sort((a, b) => b - a); break; }
      }
    } else hs = Object.keys(dr.holes || {}).map(Number).sort((a, b) => b - a);
    if (!hs.length) return false;
    const holes = dayHolesOf(t, dr, targetDay);
    holes[hs[0]] = holes[hs[0]] || { s: 0, pen: 0 };
    holes[hs[0]].pen = (holes[hs[0]].pen || 0) + n;
    setDayHoles(t, dr, targetDay, holes);
    scDraftSave(d);
    const lst = extraCards();
    const i = lst.findIndex(c => c.tour === t[0] && c.pid === pid && (isMulti(t) ? (+c.day || 0) === targetDay : true));
    if (i >= 0){
      const st = {};
      Object.entries(holes).forEach(([h, e]) => { st[h] = e.s + (e.pen || 0); });
      lst[i].strokes = st; lst[i].t = scoreStamp(); saveCards(lst);
    }
    syncResultsFromCards(t);
    return true;
  }
  /* 🗑 حذف بازیکن از مسابقه بعد از ثبت */
  function scRemovePlayer(t, pid){
    if (tourClosed(t)){ APP.toast(CLOSED_MSG, 'orange'); return false; }
    saveCards(extraCards().filter(c => !(c.tour === t[0] && c.pid === pid)));
    const d = scDraftLoad();
    if (d[t[0]]){ delete d[t[0]][pid]; scDraftSave(d); }
    const r = D.loadResults();
    if (r[t[0]] && r[t[0]].withdrawn){ delete r[t[0]].withdrawn[String(pid)]; D.saveResults(r); }
    syncResultsFromCards(t);
  }
  /* ── موتور PDF (الگوی smartplay: CDN تنبل + html2canvas + jsPDF، دانلود مستقیم) ── */
  let _pdfLibsP2 = null;
  function mgPdfLibs(){
    if (window.html2canvas && window.jspdf && window.jspdf.jsPDF) return Promise.resolve();
    if (!_pdfLibsP2){
      /* چند CDN پشت‌سرهم — اگر جی‌اس‌دلیور روی شبکهٔ کاربر بسته بود، unpkg/cdnjs در می‌آیند */
      const once = src => new Promise((res, rej) => {
        if ([...document.scripts].some(s => s.src === src)) return res();
        const sc = document.createElement('script'); sc.src = src; sc.async = true;
        const tm = setTimeout(() => { sc.remove(); rej(new Error('cdn-timeout')); }, 15000);
        sc.onload = () => { clearTimeout(tm); res(); };
        sc.onerror = () => { clearTimeout(tm); sc.remove(); rej(new Error('cdn')); };
        document.head.appendChild(sc);
      });
      const tryAll = (urls, test) => urls.reduce((p, u) => p.catch(() => test() ? Promise.resolve() : once(u).then(() => {
        if (!test()) return Promise.reject(new Error('bad-lib'));
      })), Promise.reject(new Error('start')));
      const H2C = ['https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
                   'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js',
                   'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'];
      const JSPDF = ['https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
                     'https://unpkg.com/jspdf@2.5.1/dist/jspdf.umd.min.js',
                     'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
      _pdfLibsP2 = tryAll(H2C, () => !!window.html2canvas)
        .then(() => tryAll(JSPDF, () => !!(window.jspdf && window.jspdf.jsPDF)));
      _pdfLibsP2.catch(() => { _pdfLibsP2 = null; });
    }
    return _pdfLibsP2;
  }
  /* ═══ خروجی PDF برنددار — همیشه دقیقاً یک برگهٔ A4 با سربرگ آکادمی (لوگو + نام فارسی/انگلیسی) ═══ */
  function mgPdfA4(opts){
    const btn = opts.btn || null, old = btn ? btn.textContent : '';
    const restore = () => { if (btn){ btn.disabled = false; btn.textContent = old; } };
    if (btn){ btn.disabled = true; btn.textContent = '⏳ در حال ساخت PDF…'; }
    return mgPdfLibs().then(() => {
      const G = '#d4af37', GL = '#f3d779';
      const todayFa = D.isoToShamsi ? D.fa(D.isoToShamsi(D.todayISO ? D.todayISO() : D.tehranISODate())) : '';
      const trow = (r, i) => '<tr style="background:' + (i % 2 ? 'rgba(255,255,255,.024)' : 'transparent') + '">'
        + r.map(c => '<td style="padding:5.5px 6px;font-size:10.5px;text-align:center;border-bottom:1px solid rgba(255,255,255,.05)">' + c + '</td>').join('') + '</tr>';
      const sectHtml = (opts.sections || []).map(sc => {
        let h = '<div style="margin:13px 0 6px;display:flex;align-items:baseline;gap:8px">'
          + '<span style="width:4px;height:13px;border-radius:2px;background:linear-gradient(' + G + ',#8a6d1f);align-self:center"></span>'
          + '<b style="font-size:12px;color:' + GL + '">' + sc.h + '</b>' + (sc.sub ? '<span style="font-size:8.5px;color:#8794a3">' + sc.sub + '</span>' : '') + '</div>';
        if (sc.table) h += '<table style="width:100%;border-collapse:collapse"><thead><tr>'
          + sc.table.head.map(x => '<th style="background:rgba(212,175,55,.12);color:' + GL + ';font-size:9.5px;font-weight:800;padding:6px 5px;border:1px solid rgba(212,175,55,.22)">' + x + '</th>').join('')
          + '</tr></thead><tbody>' + (sc.table.rows || []).map(trow).join('') + '</tbody></table>';
        if (sc.html) h += sc.html;
        return h;
      }).join('');
      const kpiHtml = (opts.kpis && opts.kpis.length) ? '<div style="display:flex;gap:7px;flex-wrap:wrap;margin:11px 0 2px">'
        + opts.kpis.map(k => '<div style="flex:1;min-width:100px;text-align:center;border:1px solid rgba(212,175,55,.25);background:rgba(255,255,255,.025);border-radius:11px;padding:9px 6px">'
          + '<div style="font-size:13.5px;font-weight:900;color:' + GL + '">' + k.v + '</div>'
          + '<div style="font-size:8.5px;color:#8b96a4;margin-top:3px">' + k.l + '</div></div>').join('') + '</div>' : '';
      const metaHtml = (opts.meta && opts.meta.length) ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px">'
        + opts.meta.map(m => '<span style="font-size:9.5px;color:#c9d2dd;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);border-radius:99px;padding:4px 10px">' + m + '</span>').join('') + '</div>' : '';
      const el = document.createElement('div');
      el.dir = 'rtl';
      el.style.cssText = 'position:fixed;left:-40000px;top:0;width:794px;height:1123px;overflow:hidden;background:#0b1017;color:#e9eef5;font-family:Vazirmatn,Tahoma,sans-serif';
      el.innerHTML =
          '<div style="position:absolute;top:0;left:0;right:0;height:5px;background:linear-gradient(90deg,#7a5f17,' + G + ',#f7e7ac,' + G + ',#7a5f17)"></div>'
        + '<div class="pdfk-head" style="display:flex;align-items:center;gap:14px;padding:17px 28px 13px;border-bottom:1px solid rgba(212,175,55,.35)">'
        +   '<img src="' + ((window.GA_BRAND && GA_BRAND.logoUrl()) || 'assets/puttclub_logo.webp') + '" alt="" style="width:58px;height:58px;border-radius:50%;object-fit:cover;border:2px solid ' + G + '">'
        +   '<div style="flex:1"><div style="font-size:20px;font-weight:900;color:' + GL + '">' + ((window.GA_BRAND && GA_BRAND.get().nameFa) || '') + '</div>'
        +   '<div style="font-size:8.5px;letter-spacing:3px;color:rgba(212,175,55,.85);margin-top:4px;direction:ltr;text-align:right">' + ((window.GA_BRAND && GA_BRAND.get().nameEn) || '') + '</div></div>'
        +   '<div style="text-align:left"><div style="font-size:10px;color:#9aa7b5">' + (opts.kind || 'گزارش') + '</div>'
        +   '<div style="font-size:11px;color:#dde5ee;font-weight:800;margin-top:4px">' + todayFa + '</div>'
        +   '<div style="font-size:8.5px;letter-spacing:2px;color:#8a7445;margin-top:4px;direction:ltr;text-align:left">' + ((window.GA_BRAND && GA_BRAND.host()) || '') + '</div></div>'
        + '</div>'
        + '<div class="pdfk-main" style="padding:12px 28px 8px">'
        +   '<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">'
        +     '<div style="font-size:16px;font-weight:900">' + opts.title + '</div>'
        +     (opts.sub ? '<div style="font-size:10px;color:#8a97a6">' + opts.sub + '</div>' : '')
        +   '</div>'
        +   metaHtml + kpiHtml + sectHtml
        + '</div>'
        + '<div class="pdfk-foot" style="position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:10px 28px;background:#0d141e;border-top:2px solid rgba(212,175,55,.45)">'
        +   '<span style="font-size:9px;color:#8a97a6">«' + ((window.GA_BRAND && GA_BRAND.get().nameShortFa) || '') + '» — ' + ((window.GA_BRAND && GA_BRAND.get().nameFa) || '') + '</span>'
        +   '<span style="font-size:9px;color:#8a97a6;direction:ltr">' + ((window.GA_BRAND && GA_BRAND.get().nameEn) || '') + ' — ' + ((window.GA_BRAND && GA_BRAND.host()) || '') + '</span>'
        + '</div>';
      document.body.appendChild(el);
      /* اتوفیت: محتوای بلند به‌تناسب کوچک می‌شود تا دقیقاً یک برگهٔ A4 شود */
      const lim = 1123 - el.querySelector('.pdfk-head').offsetHeight - el.querySelector('.pdfk-foot').offsetHeight - 4;
      const main = el.querySelector('.pdfk-main');
      if (main.scrollHeight > lim){
        const z = Math.max(.4, lim / main.scrollHeight);
        main.style.transform = 'scale(' + z + ')';
        main.style.transformOrigin = 'top right';
      }
      return window.html2canvas(el, { backgroundColor: '#0b1017', scale: 2, useCORS: true, logging: false })
        .then(cv => {
          el.remove();
          const PDF = window.jspdf.jsPDF;
          const pdf = new PDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
          const out = document.createElement('canvas');
          out.width = 1588; out.height = 2246;
          const oc = out.getContext('2d');
          oc.fillStyle = '#0b1017'; oc.fillRect(0, 0, out.width, out.height);
          const fit = Math.min(1, out.height / cv.height, out.width / cv.width);
          oc.drawImage(cv, 0, 0, Math.round(cv.width * fit), Math.round(cv.height * fit));
          pdf.addImage(out.toDataURL('image/jpeg', .94), 'JPEG', 0, 0, 210, 297);
          pdf.save(opts.fileName);
          APP.toast('📄 PDF یک‌برگیِ A4 دانلود شد ✓', 'green');
        }, e => { el.remove(); throw e; });
    })
    .catch(e => { if (window.APP && APP.toast) APP.toast('سرویس PDF در دسترس نیست — اتصال اینترنت را بررسی و دوباره تلاش کنید', 'red'); throw e; })
    .finally(restore);
  }
  function mgPdfA4Pages(opts){
    const pages = opts.pages && opts.pages.length ? opts.pages : [opts];
    const btn = opts.btn || null, old = btn ? btn.textContent : '';
    const restore = () => { if (btn){ btn.disabled = false; btn.textContent = old; } };
    if (btn){ btn.disabled = true; btn.textContent = '⏳ در حال ساخت PDF…'; }
    return mgPdfLibs().then(() => {
      const G = '#d4af37', GL = '#f3d779';
      const todayFa = D.isoToShamsi ? D.fa(D.isoToShamsi(D.todayISO ? D.todayISO() : D.tehranISODate())) : '';
      const trow = (r, i) => '<tr style="background:' + (i % 2 ? 'rgba(255,255,255,.024)' : 'transparent') + '">'
        + r.map(c => '<td style="padding:5.5px 6px;font-size:10.5px;text-align:center;border-bottom:1px solid rgba(255,255,255,.05)">' + c + '</td>').join('') + '</tr>';
      function buildEl(pg, no, tot){
        const sectHtml = (pg.sections || []).map(sc => {
          let h = '<div style="margin:10px 0 4px;display:flex;align-items:baseline;gap:8px">'
            + '<span style="width:4px;height:13px;border-radius:2px;background:linear-gradient(' + G + ',#8a6d1f);align-self:center"></span>'
            + '<b style="font-size:12px;color:' + GL + '">' + sc.h + '</b>' + (sc.sub ? '<span style="font-size:8.5px;color:#8794a3">' + sc.sub + '</span>' : '') + '</div>';
          if (sc.html) h += sc.html;
          if (sc.table) h += '<table style="width:100%;border-collapse:collapse"><thead><tr>'
            + sc.table.head.map(x => '<th style="background:rgba(212,175,55,.12);color:' + GL + ';font-size:9.5px;font-weight:800;padding:6px 5px;border:1px solid rgba(212,175,55,.22)">' + x + '</th>').join('')
            + '</tr></thead><tbody>' + (sc.table.rows || []).map(trow).join('') + '</tbody></table>';
          return h;
        }).join('');
        const kpiHtml = (pg.kpis && pg.kpis.length) ? '<div style="display:flex;gap:7px;flex-wrap:wrap;margin:8px 0 2px">'
          + pg.kpis.map(k => '<div style="flex:1;min-width:90px;text-align:center;border:1px solid rgba(212,175,55,.25);background:rgba(255,255,255,.025);border-radius:11px;padding:7px 6px">'
            + '<div style="font-size:13px;font-weight:900;color:' + GL + '">' + k.v + '</div>'
            + '<div style="font-size:8.5px;color:#8b96a4;margin-top:3px">' + k.l + '</div></div>').join('') + '</div>' : '';
        const metaHtml = (pg.meta && pg.meta.length) ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">'
          + pg.meta.map(m => '<span style="font-size:9.5px;color:#c9d2dd;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);border-radius:99px;padding:4px 10px">' + m + '</span>').join('') + '</div>' : '';
        const el = document.createElement('div');
        el.dir = 'rtl';
        el.style.cssText = 'position:fixed;left:-40000px;top:0;width:794px;height:1123px;overflow:hidden;background:#0b1017;color:#e9eef5;font-family:Vazirmatn,Tahoma,sans-serif';
        el.innerHTML =
            '<div style="position:absolute;top:0;left:0;right:0;height:5px;background:linear-gradient(90deg,#7a5f17,' + G + ',#f7e7ac,' + G + ',#7a5f17)"></div>'
          + '<div class="pdfk-head" style="display:flex;align-items:center;gap:14px;padding:14px 28px 10px;border-bottom:1px solid rgba(212,175,55,.35)">'
          +   '<img src="' + ((window.GA_BRAND && GA_BRAND.logoUrl()) || 'assets/puttclub_logo.webp') + '" alt="" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid ' + G + '">'
          +   '<div style="flex:1"><div style="font-size:18px;font-weight:900;color:' + GL + '">' + ((window.GA_BRAND && GA_BRAND.get().nameFa) || '') + '</div>'
          +   '<div style="font-size:8px;letter-spacing:3px;color:rgba(212,175,55,.85);margin-top:3px;direction:ltr;text-align:right">' + ((window.GA_BRAND && GA_BRAND.get().nameEn) || '') + '</div></div>'
          +   '<div style="text-align:left"><div style="font-size:10px;color:#9aa7b5">' + (opts.kind || pg.kind || 'گزارش') + '</div>'
          +   '<div style="font-size:11px;color:#dde5ee;font-weight:800;margin-top:3px">' + todayFa + '</div>'
          +   '<div style="font-size:8px;color:#8a7445;margin-top:3px">صفحه ' + no + ' از ' + tot + '</div></div>'
          + '</div>'
          + '<div class="pdfk-main" style="padding:8px 28px 6px">'
          +   '<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">'
          +     '<div style="font-size:15px;font-weight:900">' + (pg.title || opts.title || '') + '</div>'
          +     ((pg.sub || opts.sub) ? '<div style="font-size:10px;color:#8a97a6">' + (pg.sub || opts.sub) + '</div>' : '')
          +   '</div>'
          +   metaHtml + kpiHtml + sectHtml
          + '</div>'
          + '<div class="pdfk-foot" style="position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:8px 28px;background:#0d141e;border-top:2px solid rgba(212,175,55,.45)">'
          +   '<span style="font-size:9px;color:#8a97a6">«' + ((window.GA_BRAND && GA_BRAND.get().nameShortFa) || '') + '» — ' + ((window.GA_BRAND && GA_BRAND.get().nameFa) || '') + '</span>'
          +   '<span style="font-size:9px;color:#8a97a6;direction:ltr">' + ((window.GA_BRAND && GA_BRAND.get().nameEn) || '') + '</span>'
          + '</div>';
        return el;
      }
      const PDF = window.jspdf.jsPDF;
      const pdf = new PDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
      let i = 0;
      function paintPage(){
        if (i >= pages.length){
          pdf.save(opts.fileName);
          if (window.APP && APP.toast) APP.toast('📄 PDF ' + pages.length + ' برگیِ A4 دانلود شد ✓', 'green');
          return;
        }
        const el = buildEl(pages[i], i + 1, pages.length);
        document.body.appendChild(el);
        const lim = 1123 - el.querySelector('.pdfk-head').offsetHeight - el.querySelector('.pdfk-foot').offsetHeight - 4;
        const main = el.querySelector('.pdfk-main');
        if (main.scrollHeight > lim){
          const z = Math.max(.42, lim / main.scrollHeight);
          main.style.transform = 'scale(' + z + ')';
          main.style.transformOrigin = 'top right';
        }
        return window.html2canvas(el, { backgroundColor: '#0b1017', scale: 2, useCORS: true, logging: false }).then(cv => {
          el.remove();
          if (i > 0) pdf.addPage();
          const out = document.createElement('canvas');
          out.width = 1588; out.height = 2246;
          const oc = out.getContext('2d');
          oc.fillStyle = '#0b1017'; oc.fillRect(0, 0, out.width, out.height);
          const fit = Math.min(1, out.height / cv.height, out.width / cv.width);
          oc.drawImage(cv, 0, 0, Math.round(cv.width * fit), Math.round(cv.height * fit));
          pdf.addImage(out.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 210, 297);
          i++;
          return paintPage();
        }, e => { el.remove(); throw e; });
      }
      return paintPage();
    })
    .catch(e => { if (window.APP && APP.toast) APP.toast('سرویس PDF در دسترس نیست — اتصال اینترنت را بررسی و دوباره تلاش کنید', 'red'); throw e; })
    .finally(restore);
  }
  window.PDFK = { libs: mgPdfLibs, a4: mgPdfA4, a4pages: mgPdfA4Pages };

  /* ═══ 📱 خروجی عکس استوری اینستاگرام (۱۰۸۰×۱۹۲۰) — برنددار: لوگو بالا + تاریخ/زمین/شرکت‌کنندگان + سکو و نتایج + سایت/شبکه‌های اجتماعی پایین ═══ */
  function storyReportPng(t, btn){
    const old = btn ? btn.textContent : '';
    const finish = () => { if (btn){ btn.disabled = false; btn.textContent = old; } };
    if (btn){ btn.disabled = true; btn.textContent = '⏳ در حال ساخت استوری…'; }
    const pars = (D.parsOf(t[3]) || []);
    const pr = D.prizesOf(t);
    /* RANK_NO_DATA_V1 — رتبهٔ null (هیچ میدانی بازی نشده) امتیازی ندارد */
    const ptsOfRank = k => (k == null) ? 0 : k === 1 ? pr[0] : k === 2 ? pr[1] : k === 3 ? pr[2] : pr[3];
    const nameOf = pid => { const s2 = String(pid); if (s2.startsWith('free:')) return s2.slice(5); const pl = gstate().S.players.find(p => p[0] === pid); return pl ? pl[1] : ('بازیکن ' + D.fa(pid)); };
    const fa = v => D.fa(v);
    const medals = [PC_MEDALS.html(1), PC_MEDALS.html(2), PC_MEDALS.html(3)];
    /* MULTIDAY_V1 — استوری هم از همان موتور رتبه‌بندی می‌آید تا اعداد با پنل یکی باشد */
    const _wdS = (D.loadResults()[t[0]] || {}).withdrawn || {};
    const list2 = (Array.isArray(pars) && pars.length && !(D.isMultiDay && D.isMultiDay(t)))
      ? cardsWithDrafts(t).filter(c => c.tour === t[0]).map(c => {
          const holes = Object.keys(c.strokes || {});
          const total = holes.reduce((a, h) => a + (c.strokes[h] | 0), 0);
          const par = holes.reduce((a, h) => a + (pars[+h - 1] || 0), 0);
          return { pid: c.pid, name: nameOf(c.pid), total, diff: total - par, free: String(c.pid).startsWith('free:') };
        }).sort((a, b) => a.diff - b.diff || a.total - b.total)
          .map((r, i, arr) => { r.rank = (i > 0 && arr[i-1].diff === r.diff && arr[i-1].total === r.total) ? arr[i-1].rank : i + 1; r.pts = ptsOfRank(r.rank); return r; })
      : D.rankTournament(t, cardsWithDrafts(t), { free: (D.loadResults()[t[0]] || {}).free || [], withdrawn: _wdS, nameOf }).total
          .filter(r => !_wdS[String(r.pid)])
          .map(r => ({ pid: r.pid, name: r.name, total: r.total, diff: r.diff, free: r.free, rank: r.rank, pts: ptsOfRank(r.rank) }));
    const dateF = t[5] && D.isoToShamsi ? fa(D.isoToShamsi(String(t[5]).slice(0, 10))) : '—';
    const courseF = D.COURSE_NAME[t[3]] || '—';
    const freeN2 = (((D.loadResults()[t[0]] || {}).free) || []).filter(n => !list2.some(r => String(r.pid) === 'free:' + n)).length;
    const partsN = list2.length + freeN2;
    let si = null; try { si = getSiteInfo(); } catch (e) {}
    const soc = (si && si.contact && Array.isArray(si.contact.socials) ? si.contact.socials : []).filter(x => x && x.url);
    const netFa = n => ((window.PUTT_SOCIALS || []).find(x => x.net === n) || {}).fa || n;
    const netIc = { instagram: '📷', telegram: '✈️', whatsapp: '💬', youtube: '▶️', linkedin: '💼', x: '𝕏', aparat: '🎬', other: '🔗' };
    const handleOf = u => { const h = String(u).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, ''); const p = h.split('/'); return p.length > 1 && p[p.length - 1] ? '@' + p[p.length - 1] : h; };
    const igRaw = ((window.GA_BRAND && GA_BRAND.get && GA_BRAND.get().instagram) || '').trim();
    let ig = igRaw.replace(/^@/, '').replace(/^https?:\/\//i,'').replace(/^www\./i,'');
    const igm = ig.match(/instagram\.com\/([^/?#]+)/i);
    if (igm) ig = igm[1];
    ig = ig.replace(/\/+$/,'').split('?')[0];
    if (!ig || /[?&=]/.test(ig) || /puttclub\.ir/i.test(ig)) ig = 'puttclub';
    const socOthers = soc.filter(x => x && x.net !== 'instagram');
    const socLine = ['📷 اینستاگرام  @' + ig].concat(
      socOthers.map(x => (netIc[x.net] || '🔗') + ' ' + netFa(x.net) + ' ' + handleOf(x.url))
    ).join('   ·   ');

    const build = () => {
      const W = 1080, H = 1920, cvs = document.createElement('canvas');
      cvs.width = W; cvs.height = H;
      /* STORY_SAFE_CTX_V2 — همان لایهٔ مقاوم‌سازی استوری تقویم/سکوی قهرمانی */
      const c = (window.storySafeCtx || (x => x))(cvs.getContext('2d'));
      const GOLD = '#d4af37', GL = '#f3d779', FG = '#e9eff6', MUT = '#9aa7b5';
      const F = (w2, px) => { c.font = w2 + ' ' + px + 'px Vazirmatn, Tahoma, sans-serif'; };
      const rrect = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
      const fitPx = (txt, maxW, px, w2) => { let s2 = px; F(w2, s2); while (s2 > 13 && c.measureText(txt).width > maxW){ s2 -= 2; F(w2, s2); } return s2; };
      /* STORY_SAFE_TEXT — direction پشتیبانی‌نشده دیگر کل paint را نمی‌کشد */
      const txt = (t2, x, y, w2, px, col, align, maxW) => {
        t2 = String(t2 == null ? '' : t2);
        let s2 = px;
        try { s2 = maxW ? fitPx(t2, maxW, px, w2) : px; } catch (e) {}
        try { F(w2, s2); } catch (e) {}
        try {
          c.fillStyle = col; c.textAlign = align || 'center'; c.textBaseline = 'alphabetic';
          c.direction = 'rtl'; c.fillText(t2, x, y);
        } catch (e) {
          try { c.fillStyle = col; c.fillText(t2, x, y); } catch (e2) {}
        }
      };

      /* ═══ STORY_DESIGN_V13 — نتایج مسابقه هم‌خانوادهٔ تقویم و سکو ═══
         قبلاً گرادیان آبی #0a0f16 + کارت‌های قدیمی بود و کنار دو استوری دیگر
         مثل یک برند جدا دیده می‌شد. حالا همان پس‌زمینهٔ اثر، نوار طلایی،
         کادر شیشه‌ای با پخش نور و متن گرادیان طلایی.
         STORY_V13_BG_V1: پس‌زمینه همیشه کشیده می‌شود (تصویر اثر یا گرادیان). */
      const V13 = window.STORY_V13 || null;
      const paintBg = img => {
        if (V13){ try { return V13.bg(c, W, H, img); } catch (e) {} }
        try {
          const g = c.createLinearGradient(0, 0, W * .35, H);
          g.addColorStop(0, '#04140c'); g.addColorStop(.5, '#07200f'); g.addColorStop(1, '#020a06');
          c.fillStyle = g; c.fillRect(0, 0, W, H);
        } catch (e) { c.fillStyle = '#05170e'; c.fillRect(0, 0, W, H); }
        return true;
      };
      const paintBar = () => {
        if (V13){ try { return V13.topBar(c, W); } catch (e) {} }
        c.fillStyle = '#c9a227'; c.fillRect(0, 0, W, 14);
      };
      /* متن گرادیان طلایی + هاله (همان gradText تقویم) */
      const gradText = (t2, x, y, w2, px, top, bot, align, glowA, glowR) => {
        t2 = String(t2 == null ? '' : t2);
        F(w2, px);
        try { c.textAlign = align || 'center'; } catch (e) {}
        try { c.textBaseline = 'alphabetic'; } catch (e) {}
        try { c.direction = 'rtl'; } catch (e) {}
        try { t2 = t2.replace(/[\u06F0-\u06F9]+/g, m => '\u2066' + m + '\u2069'); } catch (e) {}
        let asc = px * .8, desc = px * .2;
        try {
          const m = c.measureText(t2);
          if (m && isFinite(m.actualBoundingBoxAscent)) asc = m.actualBoundingBoxAscent || asc;
          if (m && isFinite(m.actualBoundingBoxDescent)) desc = m.actualBoundingBoxDescent || desc;
        } catch (e) {}
        let paint = top;
        try {
          const lg2 = c.createLinearGradient(0, y - asc, 0, y + desc);
          lg2.addColorStop(0, top); lg2.addColorStop(1, bot);
          paint = lg2;
        } catch (e) { paint = top; }
        if (glowR){
          try {
            c.save();
            c.shadowColor = 'rgba(228,168,30,' + (glowA == null ? .85 : glowA) + ')';
            c.shadowBlur = glowR; c.fillStyle = paint; c.fillText(t2, x, y);
            c.restore();
          } catch (e) { try { c.restore(); } catch (e2) {} }
        }
        try { c.fillStyle = paint; c.fillText(t2, x, y); }
        catch (e) { c.fillStyle = GL; c.fillText(t2, x, y); }
      };
      const glassBox = (x0, y0, x1, y1, r) => {
        if (V13){ try { return V13.glass(c, rrect, x0, y0, x1, y1, r); } catch (e) {} }
        rrect(x0, y0, x1 - x0, y1 - y0, r); c.fillStyle = 'rgba(3,15,9,.90)'; c.fill();
        c.strokeStyle = '#facd52'; c.lineWidth = 2; c.stroke();
      };
      const goldRule = (x0, x1, y, th) => {
        if (V13){ try { return V13.rule(c, x0, x1, y, th); } catch (e) {} }
        c.fillStyle = 'rgba(226,184,52,1)'; c.fillRect(x0, y, x1 - x0, th);
      };

      const drawRest = () => {
        const doneLogo = () => {
          /* ═══ STORY_DESIGN_V13 — هدر عیناً مثل تقویم و سکو ═══ */
          if (V13 && V13.logo){ try { V13.logo(c, W, logoPic, W / 2, 152, 70); } catch (e) {} }
          else {
            c.save(); c.beginPath(); c.arc(W / 2, 172, 82, 0, 7); c.lineWidth = 6; c.strokeStyle = GOLD; c.stroke(); c.restore();
          }
          gradText(((window.GA_BRAND && GA_BRAND.get().nameFa) || 'آکادمی گلف پات کلاب'),
                   W / 2, 286, '900', 50, '#fce89e', '#ccac52', 'center', .62, 16);
          gradText(((window.GA_BRAND && GA_BRAND.get().nameEn) || 'PUTT CLUB GOLF ACADEMY'),
                   W / 2, 324, '500', 19, '#f4da82', '#c4a040', 'center', .45, 10);
          goldRule(176, 904, 344, 2);
          gradText('🏁 گزارش پایانی مسابقه', W / 2, 386, '500', 24, '#f4da82', '#c4a040', 'center', .40, 9);
          gradText('«' + t[1] + '»', W / 2, 452, '900', 54, '#fce89e', '#ccac52', 'center', .55, 14);

          /* STORY_ERROR_GUARD — هر خطای نقاشی نباید کاربر را با عکس نیمه‌کاره تنها بگذارد */
          try {
            const chips = [['📅 تاریخ', dateF], ['⛳ زمین مسابقه', courseF], ['👥 شرکت‌کنندگان', fa(partsN) + ' نفر']];
            chips.forEach((ch, i) => {
              const cw = 304, gap = 26, x0 = (W - (cw * 3 + gap * 2)) / 2, x = x0 + i * (cw + gap), y = 506;
              glassBox(x, y, x + cw, y + 112, 24);
              txt(ch[0], x + cw / 2, y + 40, 500, 21, '#d9c9a4');
              gradText(ch[1], x + cw / 2, y + 86, '800', 29, '#fce89e', '#ccac52', 'center', .35, 8);
            });

            /* ═══ STORY_PODIUM_V13 — سه سکوی شیشه‌ای با پخش نور، هم‌خانوادهٔ استوری سکو ═══ */
            const top3 = list2.length >= 3 ? [list2[2], list2[0], list2[1]] : list2.slice(0, 2).reverse();
            if (top3.length){
              const cardW = 300, gapP = 26;
              const baseY = 648;
              const FLOOR = baseY + 392;          /* کف مشترک سه سکو */
              const x0p = (W - (cardW * top3.length + gapP * (top3.length - 1))) / 2;
              top3.forEach((r, i) => {
                const is1 = r.rank === 1;
                /* STORY_PODIUM_STEPS — پلهٔ واقعی: ۱ بلندترین، ۲ متوسط، ۳ کوتاه */
                const chH = is1 ? 392 : (r.rank === 2 ? 344 : 312), cw = cardW;
                const x = x0p + i * (cardW + gapP);
                const y = FLOOR - chH;
                /* پله: ۱ وسط و بلندتر، ۲ و ۳ پایین‌تر */
                glassBox(x, y, x + cw, y + chH, 26);
                if (is1){
                  /* درخشش طلایی مخصوص رتبهٔ ۱ */
                  try {
                    c.save(); rrect(x, y, cw, chH, 26); c.clip();
                    const gg = c.createLinearGradient(0, y, 0, y + chH);
                    gg.addColorStop(0, 'rgba(226,184,52,.20)'); gg.addColorStop(.55, 'rgba(226,184,52,.05)');
                    gg.addColorStop(1, 'rgba(226,184,52,0)');
                    c.fillStyle = gg; c.fillRect(x, y, cw, chH);
                    c.restore();
                  } catch (e) { try { c.restore(); } catch (e2) {} }
                }
                /* MEDALS_V1 — مدال سه‌بعدی واقعی جای ایموجی.
                   ترتیب نمایش [۳،۱،۲] است، پس رنگ از r.rank گرفته می‌شود نه index. */
                const medalSize = is1 ? 96 : 74;
                try {
                  PC_MEDALS.paint(c, r.rank, x + cw / 2, y + (is1 ? 74 : 62), medalSize, { shadow: true });
                } catch (e) {
                  const medalIcon = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : '🥉';
                  gradText(medalIcon, x + cw / 2, y + (is1 ? 88 : 74),
                           '400', is1 ? 68 : 54, is1 ? '#ffe38a' : '#f0e8d6', is1 ? '#c4a040' : '#b8c2cc', 'center', .5, 12);
                }
                /* نام */
                txt(r.name, x + cw / 2, y + (is1 ? 142 : 118), 800, 30, '#f0e8d6', 'center', cw - 26);
                /* ضربهٔ کل — عدد بزرگ طلایی */
                gradText(fa(r.total), x + cw / 2, y + (is1 ? 222 : 178), '900', is1 ? 62 : 50,
                         '#fce89e', '#ccac52', 'center', .55, 14);
                /* ±پار */
                const dw = 116, dh = 44, dx = x + cw / 2 - dw / 2, dy = y + (is1 ? 250 : 198);
                const dcol = r.diff < 0 ? '40,205,150' : r.diff > 0 ? '229,57,53' : '125,135,148';
                c.fillStyle = 'rgba(' + dcol + ',.13)'; c.strokeStyle = 'rgba(' + dcol + ',.60)';
                c.lineWidth = 2; rrect(dx, dy, dw, dh, 22); c.fill(); c.stroke();
                txt(r.diff === 0 ? 'E' : (r.diff > 0 ? '+' : '−') + fa(Math.abs(r.diff)),
                    x + cw / 2, dy + 31, 800, 25, r.diff < 0 ? '#7ee8b8' : r.diff > 0 ? '#ffb0b0' : '#9aa7b5');
                /* امتیاز فصل */
                const pw = 156, ph = 46, py = dy + dh + 14;
                c.fillStyle = 'rgba(226,184,52,.13)'; c.strokeStyle = 'rgba(226,184,52,.55)';
                c.lineWidth = 2; rrect(x + cw / 2 - pw / 2, py, pw, ph, 23); c.fill(); c.stroke();
                gradText(fa(r.pts) + ' امتیاز', x + cw / 2, py + 31, '800', 23, '#fce89e', '#ccac52', 'center', .30, 0);
              });
            } else {
              glassBox(60, 700, 1020, 900, 30);
              gradText('نتایج این مسابقه هنوز ثبت نهایی نشده', W / 2, 790, '700', 30, '#fce89e', '#ccac52', 'center', .35, 9);
              txt('پس از پایان، جدول رتبه‌بندی همین‌جا می‌آید ⛳', W / 2, 850, 500, 24, '#9aa7b5');
            }

            /* ═══ STORY_RESULTS_LIST_V13 — جدول بقیهٔ رتبه‌ها ═══
               در یک کادر شیشه‌ای V13 تا با کارت‌های بالا هم‌خانواده باشد.
               ارتفاع ردیف از فضای واقعی محاسبه می‌شود: با ۲۰ نفر دوستونه،
               با تعداد کم یک‌ستونی — هیچ ردیفی از کادر بیرون نمی‌زند. */
            const rest = list2.slice(3);
            if (rest.length){
              const BOX_X0 = 60, BOX_X1 = W - 60;
              const BOX_Y0 = top3.length ? 1108 : 940;
              const FOOT_LINE = H - 118 - 46;
              const BOX_Y1 = FOOT_LINE - 22;
              glassBox(BOX_X0, BOX_Y0, BOX_X1, BOX_Y1, 30);
              gradText('سایر رتبه‌ها', W / 2, BOX_Y0 + 44, '700', 25, '#f4da82', '#c4a040', 'center', .35, 8);
              goldRule(BOX_X0 + 40, BOX_X1 - 40, BOX_Y0 + 62, 2);

              const IN_X0 = BOX_X0 + 18, IN_X1 = BOX_X1 - 18;
              const HEAD_Y = BOX_Y0 + 96;
              const LIST_TOP = HEAD_Y + 14;
              const LIST_BOT = BOX_Y1 - 16;
              const COLS_N = rest.length > 10 ? 2 : 1;
              const perCol = Math.ceil(rest.length / COLS_N);
              const avail = LIST_BOT - LIST_TOP;
              const rowH = Math.max(34, Math.min(60, Math.floor(avail / perCol)));
              const fs = rowH >= 52 ? 25 : rowH >= 44 ? 22 : rowH >= 38 ? 19 : 17;
              const COL_GAP = 26;
              const COL_W = COLS_N === 2 ? (IN_X1 - IN_X0 - COL_GAP) / 2 : (IN_X1 - IN_X0);
              const colLeft = c2 => (COLS_N === 2 && c2 === 0) ? IN_X0 + COL_W + COL_GAP : IN_X0;
              const rankX = c2 => colLeft(c2) + COL_W - 46;
              const nameX = c2 => colLeft(c2) + COL_W * 0.60;
              const totX  = c2 => colLeft(c2) + COL_W * 0.33;
              const diffX = c2 => colLeft(c2) + COL_W * 0.18;
              const ptsX  = c2 => colLeft(c2) + COL_W * 0.05;
              for (let c2 = 0; c2 < COLS_N; c2++){
                txt('رتبه', rankX(c2), HEAD_Y, 700, 18, '#d9c9a4', 'center');
                txt('بازیکن', nameX(c2), HEAD_Y, 700, 18, '#d9c9a4', 'center');
                txt('ضربه', totX(c2), HEAD_Y, 700, 18, '#d9c9a4', 'center');
                txt('±پار', diffX(c2), HEAD_Y, 700, 18, '#d9c9a4', 'center');
                txt('امتیاز', ptsX(c2), HEAD_Y, 700, 18, '#d9c9a4', 'center');
              }
              rest.forEach((r, i) => {
                const c2 = COLS_N === 2 ? Math.floor(i / perCol) : 0;
                const rowInCol = COLS_N === 2 ? i % perCol : i;
                if (rowInCol >= perCol) return;
                const yr = LIST_TOP + rowInCol * rowH + rowH * 0.68;
                if (rowInCol % 2 === 0){
                  c.fillStyle = 'rgba(226,184,52,.055)';
                  rrect(colLeft(c2) + 4, yr - rowH * 0.62, COL_W - 8, rowH - 4, 11); c.fill();
                }
                txt(fa(r.rank), rankX(c2), yr, 700, fs, '#b9a97f', 'center');
                txt(r.name, nameX(c2), yr, r.rank <= 5 ? 800 : 600, fs, '#f0e8d6', 'center', COL_W * 0.52);
                gradText(fa(r.total), totX(c2), yr, '800', fs, '#fce89e', '#ccac52', 'center', .22, 0);
                txt(r.diff === 0 ? 'E' : (r.diff > 0 ? '+' : '−') + fa(Math.abs(r.diff)),
                    diffX(c2), yr, 800, Math.max(14, fs - 2),
                    r.diff < 0 ? '#7ee8b8' : r.diff > 0 ? '#ffb0b0' : '#9aa7b5', 'center');
                txt(fa(r.pts), ptsX(c2), yr, 700, fs, '#e2c87e', 'center');
              });
            }

            /* ═══ STORY_FOOTER_V13 — همان فوتر طلاییِ درخشان تقویم ═══ */
            const fy = H - 118;
            goldRule(292, 788, fy - 44, 2);
            try {
              F('900', 44);
              const lg = c.createLinearGradient(0, fy - 30, 0, fy + 14);
              lg.addColorStop(0, '#ecc66c'); lg.addColorStop(1, '#aa842e');
              c.save(); c.shadowColor = 'rgba(228,168,30,.6)'; c.shadowBlur = 14;
              c.textAlign = 'center'; c.textBaseline = 'alphabetic';
              c.fillStyle = lg; c.fillText(((window.GA_BRAND && GA_BRAND.host()) || 'puttclub.ir'), W / 2, fy + 12);
              c.restore();
            } catch (e) { txt(((window.GA_BRAND && GA_BRAND.host()) || 'puttclub.ir'), W / 2, fy + 12, 900, 44, '#ecc66c'); }
            /* BIDI_FIX — «@» باید سمت چپ هندل بماند؛ با LRI/PDI ایزوله می‌شود */
            const socSafe = String(socLine).replace(/(@[A-Za-z0-9._-]+)/g, '\u2066$1\u2069');
            txt(socSafe, W / 2, fy + 62, 500, 25, '#e9eef0', 'center', 960);
            txt(((window.GA_BRAND && GA_BRAND.get().nameFa) || '') + ' — نتیجهٔ کامل در سایت', W / 2, H - 22, 400, 18, 'rgba(200,190,165,.55)');
            save(cvs);
          } catch (err) {
            try { console.error('[story:report]', err); } catch (e) {}
            if (window.APP && APP.toast) APP.toast('⚠️ ساخت استوری ناقص ماند: ' + ((err && err.message) || 'خطای نامشخص'), 'orange');
            finish();
          }
        };
        /* ═══ STORY_DRAW_COORD_V1 — لوگو و پس‌زمینه Settle می‌شوند، سپس به ترتیب قطعی ═══
           BUGFIX: قبلاً پس‌زمینه هرگز در این استوری کشیده نمی‌شد (کد قدیمی فقط لوگو
           را می‌کشید) و روی سایت نتیجه با گرادیان آبی بی‌ربط می‌آمد. */
        let logoPic = null, logoSettled = false, bgPic = null, bgSettled = false, started = false;
        const start = () => {
          if (started || !logoSettled || !bgSettled) return;
          started = true;
          paintBg(bgPic);       /* ۱) پس‌زمینه — همیشه */
          paintBar();           /* ۲) نوار طلایی بالا */
          doneLogo();           /* ۳) لوگو + هدر + محتوا */
        };
        const img = new Image();
        img.onload = () => { logoPic = img; logoSettled = true; start(); };
        img.onerror = () => { logoSettled = true; start(); };
        img.src = (window.GA_BRAND && GA_BRAND.logoUrl()) || 'assets/puttclub_logo.webp';

        const bgi = new Image();
        bgi.onload = () => { bgPic = bgi; bgSettled = true; start(); };
        bgi.onerror = () => { bgSettled = true; start(); };
        /* RESULTS_BG_V1 — استوری نتایج بک اختصاصی «گرین زیر نورافکن مسابقه»
           می‌گیرد؛ بک تقویم و سکو دست‌نخورده می‌مانند. با fallback به بک
           عمومی اگر فایل موجود نبود. */
        bgi.onerror = () => {
          if (bgi.dataset.fb === '1'){ bgSettled = true; return; }
          bgi.dataset.fb = '1';
          bgi.src = 'assets/story_bg.webp';
        };
        bgi.src = 'assets/results_bg_v1.webp';
        /* محافظ: اگر هیچ‌کدام در ۱.۵ ثانیه نیامد، با گرادیان V13 ادامه بده */
        setTimeout(() => {
          if (!started){ logoSettled = true; bgSettled = true; start(); }
        }, 1500);
      };

      const save = cvs => {
        const fname = 'استوری-مسابقه-' + String(t[1]).replace(/\s+/g, '-') + '.png';
        cvs.toBlob(b => {
          const url = URL.createObjectURL(b);
          let pr2 = document.getElementById('story-preview');
          if (!pr2){ pr2 = document.createElement('div'); pr2.id = 'story-preview'; document.body.appendChild(pr2); }
          pr2.style.cssText = 'position:fixed;inset:0;z-index:9600;background:rgba(3,7,12,.92);display:flex;align-items:center;justify-content:center;padding:14px';
          pr2.innerHTML = '<div style="text-align:center;max-width:400px;width:100%">'
            + '<img src="' + url + '" style="width:100%;max-height:70vh;object-fit:contain;border-radius:18px;border:2px solid rgba(212,175,55,.55);box-shadow:0 14px 60px rgba(0,0,0,.6)">'
            + '<div style="color:#cdd7e1;font-size:12.5px;line-height:2;margin:12px 4px">📥 عکس ۱۰۸۰×۱۹۲۰ ساخته شد — اگر خودکار دانلود نشد، روی تصویر <b>لمس طولانی → Add to Photos</b> بزن؛ بعد اینستاگرام ← استوری ← انتخاب عکس</div>'
            + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
            + '<a id="spv-dl" href="' + url + '" download="' + fname + '" style="background:linear-gradient(135deg,#d4af37,#b08a28);color:#1a1407;font-weight:900;text-decoration:none;padding:10px 22px;border-radius:12px;display:inline-block;font-size:13px">⬇ دانلود عکس</a>'
            + '<button class="btn sm" id="spv-share" style="background:linear-gradient(135deg,#d62976,#fa7e1e);font-weight:900;color:#fff">📤 اشتراک (مستقیم استوری)</button>'
            + '<button class="btn sm ghost" id="spv-x">بستن</button></div></div>';
          document.getElementById('spv-x').onclick = () => { pr2.style.display = 'none'; };
          document.getElementById('spv-share').onclick = () => {
            const f = new File([b], fname, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'استوری نتیجهٔ مسابقهٔ ' + t[1] }).catch(() => {});
            else if (window.APP && APP.toast) APP.toast('اشتراک مستقیم روی این مرورگر نیست — همان «⬇ دانلود عکس» را بزن', 'orange');
          };
          const fx = new File([b], fname, { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [fx] })){
            navigator.share({ files: [fx], title: 'استوری نتیجهٔ مسابقهٔ ' + t[1] }).catch(() => {});
          } else {
            const a = document.createElement('a'); a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
          }
          if (window.APP && APP.toast) APP.toast('📱 عکس استوری آماده شد ✓', 'green');
          finish();
        }, 'image/png');
      };

      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(drawRest, 60));
      else setTimeout(drawRest, 120);
    };
    try { build(); } catch (e) { finish(); if (window.APP && APP.toast) APP.toast('ساخت عکس خطا داد: ' + (e && e.message ? e.message : e), 'red'); }
  }

  /* ═══ MULTIDAY_V1 — خروجی تصویری یک روز (استوری/PNG) ══════════════════════ */
  function dayStoryPng(t, dt, rows, wdRows, btn){
    /* ═══ DAY_STORY_V13 — خروجی روز، هم‌خانوادهٔ استوری سکوی قهرمانی/نتایج ═══
       بازنویسی ۱۴۰۵/۰۹/۱۱ بر پایهٔ گزارش کاربر:
         • «فضای خالی عظیم» — ارتفاع ثابت ۱۳۵۰ بود ولی محتوا در ~۷۰۰ تمام می‌شد.
           حالا ارتفاع پویا با کمینهٔ ۱۰۸۰ و سقف ۱۹۲۰ است.
         • «علامت منفی برعکس» — '−' + عدد در direction=rtl به «۷−» تبدیل می‌شد.
           حالا نماد و عدد در یک رشتهٔ LTR با جهت صریح کشیده می‌شوند.
         • «slice(0,12)» — با ۲۰ بازیکن ۸ نفر حذف می‌شدند. حالا همه می‌آیند و
           اندازهٔ فونت با تعداد ردیف تنظیم می‌شود (بدون سرریز).
         • «بدون لوگو/فوتر برند» — سربرگ آکادمی + فوتر سایت/شبکه‌ها مثل بقیهٔ استوری‌ها. */
    const W = 1080;
    const ROWS_RS = Math.max(1, rows.length + (wdRows.length ? 1 : 0));
    /* ارتفاع پویا: سربرگ ۴۶۰ + ردیف‌ها + فوتر ۱۵۰ */
    const rowH = ROWS_RS > 14 ? 46 : ROWS_RS > 9 ? 54 : 62;
    const H = Math.max(1080, Math.min(1920, 460 + ROWS_RS * rowH + 190));
    const cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H;
    const c = cvs.getContext('2d');
    if (btn) btn.disabled = true;
    const finish = () => { if (btn) btn.disabled = false; };
    const fa = D.fa;
    const GOLD = '#d4af37', GL = '#f3d779', FG = '#eef3f8', MUT = '#8b96a4';
    const rrect = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); };
    const F = (w2, px) => { c.font = w2 + ' ' + px + 'px Vazirmatn, Tahoma, Arial, sans-serif'; };
    const txt = (s2, x, y, w2, size, col, align = 'center') => {
      s2 = String(s2 == null ? '' : s2);
      c.fillStyle = col; F(w2, size);
      c.textAlign = align; c.direction = 'rtl';
      c.fillText(s2, x, y);
    };
    /* DIFF_LTR — «−۷» و «+۳» با جهت چپ‌به‌راست تا نماد سمت درست بماند */
    const diffTxt = (d, x, y, size) => {
      const s2 = d === 0 ? 'E' : (d > 0 ? '+' : '−') + fa(Math.abs(d));
      const col = d < 0 ? '#7ee8b8' : d > 0 ? '#ffb0b0' : MUT;
      c.save();
      c.fillStyle = col; F(700, size);
      /* DIFF_LTR — جهت روی خودِ context هم ست می‌شود، وگرنه fillText ارثیِ rtl
         از txt() نماد را به انتهای رشته می‌برد («۱−»). */
      try { c.direction = 'ltr'; } catch (e) {}
      c.textAlign = 'center';
      c.fillText(s2, x, y);
      c.restore();
    };
    /* PLACE_LTR — چیدمان دستیِ «علامت · میدان» در ستون ± :
       canvas با direction=rtl نقطه‌گذاری را جابه‌جا می‌کند، پس دو تکه را
       جدا و با اندازه‌گیری عرض می‌کشیم تا همیشه «−۱ · ۱/۹» باشد. */
    const placeLtr = (aTxt, aCol, aSize, bTxt, bCol, bSize, rightX, y, aW, bW) => {
      c.save();
      try { c.direction = 'ltr'; } catch (e) {}
      c.textAlign = 'right';
      F(700, aSize); c.fillStyle = aCol; c.fillText(aTxt, rightX, y);
      F(600, bSize); c.fillStyle = bCol; c.fillText(bTxt, rightX + aW + 6, y);
      c.restore();
    };
    /* FIT — کوچک‌کردن فونت تا در عرض داده‌شده جا شود */
    const fitPx = (s2, maxW, px, w2) => {
      let v = px; F(w2, v);
      while (v > 12 && c.measureText(String(s2)).width > maxW){ v -= 2; F(w2, v); }
      return v;
    };
    const nameTxt = (s2, x, y, maxW, px, col) => {
      const v = fitPx(s2, maxW, px, 700);
      txt(s2, x, y, 700, v, col);
    };

    const save = () => cvs.toBlob(b => {
      const url = URL.createObjectURL(b);
      const fname = 'خروجی-' + String(t[1]).replace(/\s+/g, '-') + '-' + String(dt.label).replace(/\s+/g, '-') + '.png';
      let pr = document.getElementById('day-preview');
      if (!pr){ pr = document.createElement('div'); pr.id = 'day-preview'; document.body.appendChild(pr); }
      pr.style.cssText = 'position:fixed;inset:0;z-index:9600;background:rgba(3,7,12,.92);display:flex;align-items:center;justify-content:center;padding:14px';
      pr.innerHTML = '<div style="text-align:center;max-width:420px;width:100%">'
        + '<img src="' + url + '" style="width:100%;max-height:72vh;object-fit:contain;border-radius:18px;border:2px solid rgba(212,175,55,.55)">'
        + '<div style="color:#cdd7e1;font-size:12px;line-height:2;margin:12px 4px">📥 خروجی «' + esc(dt.label) + '» آماده شد — این خروجی میان‌مسابقه‌ای است و مسابقه بسته نمی‌شود.</div>'
        + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
        + '<a href="' + url + '" download="' + fname + '" style="background:linear-gradient(135deg,#d4af37,#b08a28);color:#1a1407;font-weight:900;text-decoration:none;padding:10px 22px;border-radius:12px;display:inline-block;font-size:13px">⬇ دانلود عکس</a>'
        + '<button class="btn sm ghost" id="dpv-x">بستن</button></div></div>';
      document.getElementById('dpv-x').onclick = () => { pr.style.display = 'none'; };
      const a = document.createElement('a'); a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
      finish();
    }, 'image/png');

    /* ── پس‌زمینهٔ V13: گرادیان تیره + هالهٔ طلایی + قاب ── */
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#080c11'); g.addColorStop(.55, '#0d141d'); g.addColorStop(1, '#0a1016');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const glow = c.createRadialGradient(W * .5, 180, 20, W * .5, 180, 620);
    glow.addColorStop(0, 'rgba(212,175,55,.16)'); glow.addColorStop(1, 'rgba(212,175,55,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, 700);
    c.strokeStyle = 'rgba(212,175,55,.32)'; c.lineWidth = 3; rrect(22, 22, W - 44, H - 44, 26); c.stroke();

    /* ── سربرگ: لوگو + عنوان آکادمی ── */
    const drawHead = () => {
      /* LOGO_SETTLE — همان الگوی storyReportPng: منتظر load تصویر می‌مانیم، ولی اگر
         هرگز answer نداد (فایل در دسترس نبود) بعد از ۲.۵ ثانیه بدون لوگو ادامه می‌دهیم.
         نسبت ابعاد همیشه حفظ می‌شود — لوگو هرگز بازکشیده/بازرنگ نمی‌شود. */
      let logo = null;
      try {
        logo = (window.GA_BRAND && GA_BRAND.logoUrl && GA_BRAND.logoUrl()) || 'assets/puttclub_logo.webp';
      } catch (e) { logo = null; }

      const paintAfterLogo = (hasLogo) => {
        const o = hasLogo ? 0 : -96;      /* بی‌لوگو: سربرگ بالاتر می‌آید */
        txt('⛳ خروجی روز', W / 2, 118 + 96 + o - 30, 700, 30, MUT);
        txt(t[1], W / 2, 172 + 96 + o - 30, 900, 46, GL);
        txt(dt.label + ' • ' + (D.COURSE_NAME[dt.course] || ''), W / 2, 218 + 96 + o - 30, 800, 28, FG);
        txt(fa(dt.holeIds.length) + ' میدان • مجموع پار ' + fa(dt.par), W / 2, 258 + 96 + o - 30, 600, 24, MUT);
      };

      const done = (pic) => {
        let hasLogo = false;
        if (pic && pic.naturalWidth > 0){
          const maxH = 92, maxW = 250;
          const r0 = pic.naturalWidth / pic.naturalHeight;
          let h0 = maxH, w0 = h0 * r0;
          if (w0 > maxW){ w0 = maxW; h0 = w0 / r0; }
          c.drawImage(pic, (W - w0) / 2, 64, w0, h0);
          hasLogo = true;
        }
        paintAfterLogo(hasLogo);
        build();
      };

      if (!logo){ done(null); return; }
      const im = new Image();
      let settled = false;
      const go = (pic) => { if (settled) return; settled = true; done(pic); };
      im.onload = () => go(im);
      im.onerror = () => go(null);
      setTimeout(() => go(null), 2500);
      try { im.src = logo; } catch (e) { go(null); }
    };

    /* ── بدنه: جدول رتبه‌ها ── */
    const build = () => {
      /* VALIGN_MID — جدول بین سربرگ و فوتر عمودی وسط‌چین می‌شود تا فضای خالی
         فقط پایین نیفتد (ایراد گزارش‌شدهٔ «فضای خالی عظیم»). */
      const tableH = 60 + ROWS_RS * rowH + (wdRows.length ? 12 : 0);
      const availTop = 380, availBottom = H - 150;
      const top = Math.max(availTop, Math.round(availTop + ((availBottom - availTop) - tableH) / 2));
      txt('رتبه', W - 96, top, 700, 22, MUT);
      txt('بازیکن', W - 300, top, 700, 22, MUT);
      txt('ضربه', 300, top, 700, 22, MUT);
      txt('±', 108, top, 700, 22, MUT);
      c.strokeStyle = 'rgba(212,175,55,.35)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(70, top + 16); c.lineTo(W - 70, top + 16); c.stroke();

      const fs = ROWS_RS > 18 ? 22 : ROWS_RS > 14 ? 25 : ROWS_RS > 9 ? 27 : 30;
      let yy = top + 16 + rowH - 14;
      rows.forEach((r, i) => {
        /* ردیف‌های زوج: نوار شیشه‌ای ملایم برای خوانایی */
        if (i % 2 === 0){
          c.fillStyle = 'rgba(255,255,255,.028)';
          rrect(58, yy - rowH + 18, W - 116, rowH - 8, 12); c.fill();
        }
        const medal = (r.rank != null && r.rank <= 3) ? PC_MEDALS.html(r.rank) : null;
        if (medal) txt(medal, W - 96, yy, 700, fs, GL);
        else txt(fa(r.rank), W - 96, yy, 700, fs, FG);
        nameTxt(r.name, W - 300, yy, 380, fs, (r.rank != null && r.rank <= 3) ? '#ffffff' : FG);
        txt(fa(r.total), 300, yy, 800, fs, GL);
        /* ستون ± : «−۱ · ۱/۹» با چیدمان دستی LTR — بدون برخورد و بدون جابه‌جایی علامت.
           PARTIAL_MARK: اگر کارت ناقص است، میدان‌های ثبت‌شده هم همان‌جا می‌آید. */
        const needN = dt.holeIds.length;
        const dSize = Math.max(18, fs - 4);
        const signTxt = r.diff === 0 ? 'E' : (r.diff > 0 ? '+' : '−') + fa(Math.abs(r.diff));
        const signCol = r.diff < 0 ? '#7ee8b8' : r.diff > 0 ? '#ffb0b0' : MUT;
        if (r.nH < needN){
          c.save(); try { c.direction = 'ltr'; } catch (e) {}
          F(700, dSize); c.fillStyle = signCol; c.textAlign = 'left'; c.fillText(signTxt, 62, yy);
          const sw = c.measureText(signTxt).width;
          F(600, Math.max(13, fs - 13)); c.fillStyle = 'rgba(212,175,55,.85)';
          c.fillText('· ' + fa(r.nH) + '/' + fa(needN), 62 + sw + 6, yy);
          c.restore();
        } else {
          c.save(); try { c.direction = 'ltr'; } catch (e) {}
          F(700, dSize); c.fillStyle = signCol; c.textAlign = 'left'; c.fillText(signTxt, 62, yy);
          c.restore();
        }
        yy += rowH;
      });

      if (wdRows.length){
        yy += 12;
        const nm = wdRows.map(r => r.name).join('، ');
        const v = fitPx('انصراف: ' + nm, W - 160, 22, 600);
        txt('انصراف: ' + nm, W / 2, yy, 600, v, '#ffb0b0');
        yy += rowH;
      }

      /* ── فوتر: خط + یادداشت + برند/شبکه‌ها ── */
      const fy = H - 132;
      c.strokeStyle = 'rgba(212,175,55,.22)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(120, fy); c.lineTo(W - 120, fy); c.stroke();
      txt('گزارش میان‌مسابقه‌ای — مسابقه همچنان باز است', W / 2, fy + 40, 600, 22, MUT);
      /* FOOTER_SOC_CLEAN — آدرس‌ها بدون توکن/کوئری و بدون تکرار puttclub.ir */
      let soc = 'puttclub.ir';
      try {
        const si = getSiteInfo();
        const list = (si && si.contact && Array.isArray(si.contact.socials) ? si.contact.socials : []).filter(x => x && x.url);
        const s0 = list.find(x => x.net === 'instagram') || list[0];
        if (s0){
          const u = String(s0.url).replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[?#]/)[0].replace(/\/+$/, '');
          const igm = u.match(/instagram\.com\/([^/]+)/i);
          const handle = igm ? '@' + igm[1] : u;
          if (handle && soc.indexOf(handle) < 0) soc += '   ·   ' + handle;
        }
      } catch (e) {}
      txt(soc, W / 2, fy + 78, 600, 20, 'rgba(212,175,55,.85)');
      save();
    };

    drawHead();
  }

  /* ── گزارش پایانی مسابقه: سکو + رتبه‌بندی بر اساس کمترین ضربه (نسبت به مجموع پار) ── */
  function tourReport(t, onChange){
    const daysDef = D.tourDaysOf(t);
    const multi = !!(D.isMultiDay && D.isMultiDay(t));
    const holeIds = multi ? (D.tourAllHoleIds ? D.tourAllHoleIds(t) : D.tourHoleIds(t)) : (D.tourHoleIds ? D.tourHoleIds(t) : Array.from({length: t[4]||18}, (_,i)=>i+1));
    const pars = (D.parsOf(t[3]) || []);
    const tourPar = multi ? D.tourParTotal(t) : holeIds.reduce((a, h) => a + (pars[h-1] || 0), 0);
    const pr = D.prizesOf(t); /* امتیازهای طراحی‌شدهٔ مسابقه: اول/دوم/سوم/شرکت */
    /* RANK_NO_DATA_V1 — رتبهٔ null (هیچ میدانی بازی نشده) امتیازی ندارد */
    const ptsOfRank = k => (k == null) ? 0 : k === 1 ? pr[0] : k === 2 ? pr[1] : k === 3 ? pr[2] : pr[3];
    const nameOf = pid => {
      const s = String(pid);
      if (s.startsWith('free:')) return s.slice(5);
      const pl = gstate().S.players.find(p => p[0] === pid); return pl ? pl[1] : ('بازیکن ' + D.fa(pid));
    };
    /* MULTIDAY_V1 + انصراف: رتبه‌بندی از موتور مشترک data.js می‌آید تا پنل و پنل مدیریت یکسان ببینند */
    const analysis = () => {
      const rr = D.loadResults()[t[0]] || {};
      /* DRAFT_BRIDGE_V1 — گزارش پایانی و خروجی روز باید پیش‌نویس‌های در جریان را هم ببیند */
      return D.rankTournament(t, cardsWithDrafts(t), {
        free: rr.free || [], withdrawn: (rr.withdrawn && typeof rr.withdrawn === 'object') ? rr.withdrawn : {}, nameOf,
      });
    };
    const rows = () => analysis().total.map(r => Object.assign({}, r, { pts: ptsOfRank(r.rank) }));
    const dayRows = () => analysis().dayTables;
    const withdrawnRows = () => analysis().withdrawn;
    /* PENDING_ANY_V1 — پیش از این فقط کارت‌های «کامل» (همهٔ میدان‌ها) در «در انتظار ثبت نهایی»
       می‌آمدند و کارت ناقص هیچ‌جا دیده نمی‌شد: نه در جدول (چون فقط کارت ثبت‌شده می‌آمد)،
       نه در «در انتظار» (چون شرط «کامل‌بودن» داشت). حالا هر پیش‌نویسی که دست‌کم یک
       میدان دارد در فهرست می‌آید — خواستهٔ صریح کاربر: «حتی یک نفر در یک میدان». */
    const draftStarted = () => Object.entries(scDraftTour(t[0]))
      .filter(([k, d]) => {
        if (k === '__meta' || !d) return false;
        if (multi) return daysDef.some((_x, i) => !dayFinal(t, d, i) && Object.keys(dayHolesOf(t, d, i)).length > 0);
        return !d.final && Object.keys(d.holes || {}).length > 0;
      })
      .map(([pid]) => pid.startsWith('free:') ? pid : +pid);
    /* «آمادهٔ ثبت نهایی» = همان فهرست ولی فقط کارت‌های کامل — دکمهٔ ثبت گروهی فقط این‌ها را می‌بندد */
    const pending = () => draftStarted().filter(pid => {
      const d = scDraftTour(t[0])[String(pid)];
      if (!d) return false;
      if (multi) return daysDef.some((_x, i) => !dayFinal(t, d, i) && Object.keys(dayHolesOf(t, d, i)).length >= dayHoleIds(t, i).length);
      return !d.final && Object.keys(d.holes || {}).length >= holeIds.length;
    });
    const diffChip = d => d === 0
      ? '<span class="chip dim" style="font-weight:800">E</span>'
      : `<span class="chip ${d < 0 ? 'green' : ''}" style="font-weight:800;${d > 0 ? 'background:rgba(229,57,53,.14);border:1px solid rgba(229,57,53,.4);color:#ffb0b0' : ''}">${d > 0 ? '+' : '−'}${D.fa(Math.abs(d))}</span>`;

    let rp = $('#tour-report');
    if (!rp){ rp = document.createElement('div'); rp.id = 'tour-report'; document.body.appendChild(rp); }
    rp.style.cssText = 'position:fixed;inset:0;z-index:9100;background:#0B0F14;display:flex;flex-direction:column;overflow:auto';

    function render(){
      const list = rows(), pend = pending(), live = draftStarted();
      const ana = analysis();
      const dTabs = ana.dayTables;
      const wRows = ana.withdrawn;
      const medals = [PC_MEDALS.html(1), PC_MEDALS.html(2), PC_MEDALS.html(3)];
      const freeList = ((D.loadResults()[t[0]] || {}).free) || [];
      /* LIVE_BAR_V1 — نوار شفافیت: چند نفر در حال ثبت و هر کدام چند میدان.
         تا کاربر بداند چرا کارتی «در انتظار» است، حتی اگر یک میدان بیشتر ثبت نشده باشد. */
      const liveInfo = liveDraftRows(t);
      const liveBar = liveInfo.length ? (() => {
        const byPid = {};
        liveInfo.forEach(x => { byPid[String(x.pid)] = byPid[String(x.pid)] || { pid: x.pid, holes: 0, need: 0, final: true };
          const o = byPid[String(x.pid)]; o.holes += x.holes; o.need += x.need; o.final = o.final && x.final; });
        const items = Object.values(byPid);
        const names = items.slice(0, 4).map(x => `${esc(nameOf(x.pid))} (${D.fa(x.holes)}/${D.fa(x.need)})`).join(' • ');
        const more = items.length > 4 ? ` و ${D.fa(items.length - 4)} نفر دیگر` : '';
        return `<div class="glass" style="border:1px dashed rgba(212,175,55,.4);padding:9px 13px;margin:10px 0;display:flex;align-items:center;gap:9px;flex-wrap:wrap" data-no-pdf>
          <span style="font-size:11.5px;flex:1">⏳ <b>${D.fa(items.length)}</b> نفر در حال ثبت — ${names}${more}</span>
          ${pend.length ? `<button class="btn sm" id="tr-livefin" style="background:linear-gradient(135deg,#1ebb8a,#15996f);color:#fff;font-weight:800;font-size:10px;padding:4px 10px">✅ ثبت نهایی ${D.fa(pend.length)} کارت کامل</button>` : ''}
        </div>`;
      })() : '';
      if (!list.length && !pend.length && !live.length && !freeList.length && !wRows.length){
        /* FIX_EMPTY_REPORT: به‌جای صفحهٔ خالی، شناسنامهٔ مسابقه + راهنمای قدم‌به‌قدم نمایش داده می‌شود */
        const jj = D.jalaliInfo(D.dateFrom(t[5]));
        const dayLine = multi
          ? daysDef.map((d, i) => `${esc(d.label)}: ${D.fa((D.jalaliInfo(new Date(D.dateFrom(d.d)))).dd)} ${(D.jalaliInfo(new Date(D.dateFrom(d.d)))).monthFa} • ${esc(D.COURSE_NAME[d.course] || '—')} • ${D.fa(d.holeIds.length)} میدان`).join('<br>')
          : `${esc(D.COURSE_NAME[t[3]] || '—')} • ${D.fa(holeIds.length)} میدان • مجموع پار ${D.fa(tourPar)}`;
        rp.innerHTML = `<div style="max-width:640px;width:100%;margin:auto;padding:18px 14px">
          <div class="glass gold-border" style="padding:20px">
            <div style="font-size:15px;font-weight:900;margin-bottom:10px">🏁 ${esc(t[1])}</div>
            <div style="font-size:12px;color:var(--muted);line-height:2">
              📅 ${D.fa(jj.dd)} ${jj.monthFa} ${D.fa(jj.yy)} • سطح ${D.fa(t[2])}<br>
              ${dayLine}<br>
              ${PC_MEDALS.html(1)} ${D.fa(pr[0])} • ${PC_MEDALS.html(2)} ${D.fa(pr[1])} • ${PC_MEDALS.html(3)} ${D.fa(pr[2])} • 🎟 ${D.fa(pr[3])} امتیاز
            </div>
            <div style="margin-top:16px;border-top:1px dashed var(--line-soft);padding-top:14px;font-size:12px;line-height:2.1">
              <b style="color:var(--gold-l)">هنوز اسکورکارتی برای این مسابقه ثبت نشده.</b><br>
              ۱) دکمهٔ «👥 شرکت‌کنندگان» را بزنید و بازیکنان را انتخاب کنید.<br>
              ۲) سپس «📋 اسکورکارت» را باز کنید و ضربه‌های هر بازیکن را وارد و «ثبت نهایی» کنید.<br>
              ۳) همین صفحه رتبه‌بندی و سکو را نشان می‌دهد.
            </div>
            <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
              <button class="btn sm" id="tr-empty-part">👥 شرکت‌کنندگان</button>
              <button class="btn sm ghost" id="tr-empty-score">📋 اسکورکارت</button>
              <button class="btn sm ghost" id="tr-x">بستن</button>
            </div>
          </div></div>`;
        $('#tr-x').onclick = () => { rp.style.display = 'none'; if (onChange) onChange(); };
        $('#tr-empty-part').onclick = () => openParticipantsModal(t, () => render());
        $('#tr-empty-score').onclick = () => openScoreWizard(t);
        return;
      }
      rp.innerHTML = `<div style="max-width:760px;width:100%;margin:0 auto;padding:18px 14px 24px" id="tr-capture">
        <div class="tr-head" style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
          <div style="flex:1">
            <div style="font-weight:900;font-size:17px">🏁 گزارش پایانی — ${esc(t[1])}</div>
            <div style="font-size:11px;color:var(--muted);margin-top:4px">${esc(D.COURSE_NAME[t[3]] || '—')} • ${esc(holeIds.map(h => holeName(h)).join('، '))} • <b style="color:var(--gold-l)">مجموع پار: ${D.fa(tourPar)}</b> • ${PC_MEDALS.html(1)}${D.fa(pr[0])} ${PC_MEDALS.html(2)}${D.fa(pr[1])} ${PC_MEDALS.html(3)}${D.fa(pr[2])} 🎟 شرکت ${D.fa(pr[3])} امتیاز • تاریخ ${D.isoToShamsi ? D.fa(D.isoToShamsi(String((t[5] || '')).slice(0, 10))) : ''}</div>
          </div>
          <button class="btn sm ghost" id="tr-part" data-no-pdf title="ویرایش لیست شرکت‌کنندگان (شامل بازیکن آزاد)">👥 شرکت‌کنندگان</button>
          <button class="btn sm ghost" id="tr-x" title="بستن گزارش" data-no-pdf>✕</button>
          ${D.loadResults()[t[0]]
            ? `<span class="chip green" data-no-pdf>✔ در «نتایج ثبت‌شده» ثبت شد</span><button class="btn sm ghost" id="tr-finalize" data-no-pdf title="رتبه‌ها و نتایج با کارت‌های فعلی به‌روز شود">🔄 همگام‌سازی نتایج</button>`
            : `<button class="btn sm" id="tr-finalize" data-no-pdf style="background:linear-gradient(135deg,#1ebb8a,#15996f);color:#fff;font-weight:800" title="امتیازها بر اساس جوایز طراحی‌شدهٔ مسابقه ثبت می‌شود">🏁 ثبت نهایی مسابقه</button>`}
        </div>
        ${pend.length ? `<div class="glass" style="border:1px dashed rgba(212,175,55,.5);padding:10px 13px;display:flex;align-items:center;gap:10px;margin:10px 0" data-no-pdf>
          <span style="flex:1;font-size:11.5px">⏳ ${D.fa(pend.length)} کارت کامل در انتظار «ثبت نهایی» است — ثبت نشوند، در گزارش نمی‌آیند.</span>
          <button class="btn sm" id="tr-finall" style="background:linear-gradient(135deg,#1ebb8a,#15996f);color:#fff;font-weight:800">✅ ثبت نهایی ${D.fa(pend.length)} کارت</button>
        </div>` : ''}
        ${liveBar}
        ${list.some(r => r.rank != null) ? `<div class="tr-podium" style="display:flex;gap:9px;justify-content:center;align-items:flex-end;margin:16px 0 6px">
          ${(() => { const rk = list.filter(r => r.rank != null); return [rk[1], rk[0], rk[2]].filter(Boolean); })().map(r => {
            const idx = list.indexOf(r);
            return `<div class="glass ${idx === 0 ? 'gold-border' : ''}" style="text-align:center;padding:${idx === 0 ? '20px 16px' : '14px 12px'};min-width:112px;border-radius:14px;transform:translateY(${idx === 0 ? '-8px' : '0'})">
              <div style="font-size:${idx === 0 ? '30px' : '22px'}">${(r.rank != null && medals[r.rank - 1]) || medals[idx]}</div>
              <div style="font-weight:800;font-size:13px;margin-top:5px">${esc(r.name)}</div>
              <div style="font-size:19px;font-weight:900;margin-top:4px;direction:ltr">${D.fa(r.total)}</div>
              <div style="margin-top:4px">${diffChip(r.diff)}</div>
              <div style="margin-top:5px"><span class="chip gold" style="font-weight:800">${D.fa(r.pts)} امتیاز</span></div>
            </div>`;
          }).join('')}
        </div>` : ''}
        ${multi ? `<div class="form-section" style="margin-top:16px">📆 خروجی روز‌به‌روز</div>
        ${dTabs.map(dt => `<div class="glass" style="margin-bottom:9px;padding:10px 12px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <b style="font-size:12.5px">${esc(dt.label)}</b>
            <span style="font-size:10.5px;color:var(--muted)">${D.fa((D.jalaliInfo(new Date(D.dateFrom(dt.date)))).dd)} ${(D.jalaliInfo(new Date(D.dateFrom(dt.date)))).monthFa} • ${esc(D.COURSE_NAME[dt.course] || '—')} • ${D.fa(dt.holeIds.length)} میدان • پار ${D.fa(dt.par)}</span>
            ${dt.complete ? '<span class="chip green" style="font-size:9.5px">✔ کامل</span>' : '<span class="chip dim" style="font-size:9.5px">در جریان</span>'}
            <button type="button" class="btn sm ghost" data-dayout="${dt.idx}" style="font-size:9.5px;padding:3px 9px;margin-inline-start:auto" title="خروجی این روز (PNG)">⬇ خروجی این روز</button>
          </div>
          ${(() => {
            /* DAY_BLOCK_LIVE_V1 — دو ایراد در این بلوک:
               ۱) فقط dt.rows (کارت‌های ثبت‌نهایی‌شده) نمایش داده می‌شد و کارت‌های
                  «در جریان» (پیش‌نویس) هیچ‌جا در این جدول نمی‌آمدند.
               ۲) slice(0,12) با ۲۰ بازیکن ۸ نفر را حذف می‌کرد.
               حالا ردیف‌های همین روز از موتورِ bridged (کارت رسمی + پیش‌نویس)
               گرفته می‌شود و همه می‌آیند؛ ناقص‌ها با «۳/۹» علامت می‌خورند. */
            const dayRowsAll = dt.rows.filter(r => !r.withdrawn);
            const liveOfDay = liveInfo.filter(x => x.day === dt.idx);
            const pendOfDay = liveOfDay.filter(x => !x.final);
            const liveNames = {};
            liveOfDay.forEach(x => { liveNames[String(x.pid)] = x; });
            if (!dayRowsAll.length) return '<div style="font-size:11px;color:var(--muted)">هنوز ضربه‌ای برای این روز ثبت نشده است.</div>';
            return `<table class="tbl" style="width:100%;font-size:11.5px">
              <thead><tr><th style="width:40px">#</th><th>بازیکن</th><th>ضربه</th><th>پار</th><th>±</th><th style="width:64px">میدان</th></tr></thead>
              <tbody>${dayRowsAll.map(r => {
                const lv = liveNames[String(r.pid)];
                const partial = lv && !lv.final && r.nH < dt.holeIds.length;
                const mark = r.nH < dt.holeIds.length
                  ? `<span class="chip" style="font-size:9px;padding:1px 6px;background:rgba(212,175,55,.14);border:1px solid rgba(212,175,55,.4);color:var(--gold-l)">${D.fa(r.nH)}/${D.fa(dt.holeIds.length)}</span>`
                  : '<span class="chip green" style="font-size:9px;padding:1px 6px">✔</span>';
                return `<tr>
                  <td class="num">${(r.rank != null && medals[r.rank - 1]) || (r.rank != null ? D.fa(r.rank) : '—')}</td>
                  <td>${esc(r.name)}${partial ? ' <span style="font-size:9.5px;color:var(--muted)">— در جریان</span>' : ''}</td>
                  <td class="num" style="font-weight:800">${D.fa(r.total)}</td>
                  <td class="num" style="color:var(--muted)">${D.fa(r.par)}</td>
                  <td style="text-align:center">${diffChip(r.diff)}</td>
                  <td style="text-align:center">${mark}</td>
                </tr>`;
              }).join('')}</tbody></table>`
              + (() => {
                  if (!pendOfDay.length) return '';
                  /* ناقص‌ها اول — چون آن‌ها هستند که «در جریان»ند و کاربر دنبالشان است */
                  const sorted = pendOfDay.slice().sort((a, b) => (a.holes - b.holes) || (a.need - b.need));
                  const names = sorted.slice(0, 5).map(x => esc(nameOf(x.pid)) + ' (' + D.fa(x.holes) + ' از ' + D.fa(x.need) + ')').join(' • ');
                  const rest = sorted.length > 5 ? ' و ' + D.fa(sorted.length - 5) + ' نفر دیگر' : '';
                  const doneN = pendOfDay.filter(x => x.holes >= x.need).length;
                  const partN = pendOfDay.length - doneN;
                  return `<div style="font-size:10.5px;color:var(--muted);margin-top:6px;line-height:1.9">⏳ <b>${D.fa(pendOfDay.length)}</b> کارت در انتظار «ثبت نهایی»${partN ? ` — ${D.fa(partN)} ناقص` : ''}${doneN ? ` • ${D.fa(doneN)} کامل` : ''} — ${names}${rest}</div>`;
                })()
          })()}
        </div>`).join('')}` : ''}
        <div class="table-wrap tr-table"><table class="tbl" style="width:100%;margin-top:14px">
          <thead><tr><th style="width:54px">رتبه</th><th>بازیکن</th><th>میدان</th><th>${multi ? 'مجموع کل' : 'مجموع ضربه'}</th><th>${multi ? 'پار کل' : 'مجموع پار'}</th><th>نسبت به پار</th><th>امتیاز</th><th data-no-pdf style="width:158px">اقدام (بعد ثبت)</th></tr></thead>
          <tbody>
          ${list.map((r, i) => `<tr${i === 0 ? ' style="background:rgba(212,175,55,.06)"' : ''}>
            <td style="text-align:center;font-weight:800">${(r.rank != null && medals[r.rank - 1]) || (r.rank != null ? D.fa(r.rank) : '—')}</td>
            <td style="font-weight:${(r.rank != null && r.rank <= 3) ? 800 : 500}">${esc(r.name)}${r.free ? ' <span style="font-size:10px;color:var(--muted)">— بازیکن آزاد</span>' : ''}</td>
            <td class="num" style="text-align:center">${D.fa(r.nH)}</td>
            <td class="num" style="text-align:center;font-weight:900">${D.fa(r.total)}</td>
            <td class="num" style="text-align:center;color:var(--muted)">${D.fa(r.par)}</td>
            <td style="text-align:center">${diffChip(r.diff)}</td>
            <td style="text-align:center"><span class="chip ${(r.rank != null && r.rank <= 3) ? 'gold' : ''}" style="font-weight:800">${r.pts ? D.fa(r.pts) + ' امتیاز' : '—'}</span></td>
            <td data-no-pdf style="text-align:center;white-space:nowrap">
              <button class="btn sm ghost" data-pen="${r.pid}" title="افزودن ضربه جریمه بعد از ثبت" style="font-size:10px;padding:4px 8px">⚠️ +جریمه</button>
              <button class="btn sm ghost" data-wd-set="${r.pid}" title="ثبت انصراف ${esc(r.name)}" style="font-size:10px;padding:4px 8px;color:#ffb0b0">✋ انصراف</button>
              <button class="btn sm danger" data-rem="${r.pid}" title="حذف ${esc(r.name)} از این مسابقه" style="font-size:10px;padding:4px 7px">🗑</button>
            </td>
          </tr>`).join('')}
          ${wRows.map(r => `<tr style="opacity:.6;background:rgba(229,57,53,.05)">
            <td style="text-align:center"><span class="chip" style="background:rgba(229,57,53,.14);border:1px solid rgba(229,57,53,.45);color:#ffb0b0;font-weight:800;font-size:9.5px">انصراف</span></td>
            <td style="font-weight:700">${esc(r.name)}${r.withdrawAt ? ` <span style="font-size:9.5px;color:var(--muted)">(${D.fa(r.withdrawAt.slice(0, 10))})</span>` : ''}</td>
            <td class="num" style="text-align:center;color:var(--muted)">${r.nH ? D.fa(r.nH) : '—'}</td>
            <td class="num" style="text-align:center;color:var(--muted)">${r.nH ? D.fa(r.total) : '—'}</td>
            <td class="num" style="text-align:center;color:var(--muted)">${r.nH ? D.fa(r.par) : '—'}</td>
            <td style="text-align:center;color:var(--muted)">—</td>
            <td style="text-align:center;color:var(--muted)">—</td>
            <td data-no-pdf style="text-align:center"><button class="btn sm ghost" data-wd="${r.pid}" style="font-size:10px;padding:4px 8px" title="بازگرداندن به رتبه‌بندی">↩ بازگشت</button></td>
          </tr>`).join('')}
          ${freeList.filter(n => !list.some(r => String(r.pid) === 'free:' + n)).map(n => `<tr style="opacity:.85">
            <td style="text-align:center;color:var(--muted)">🆓</td>
            <td>${esc(n)} <span style="font-size:10px;color:var(--muted)">— بازیکن آزاد</span></td>
            <td class="num" style="text-align:center;color:var(--muted)">—</td>
            <td class="num" style="text-align:center;color:var(--muted)">—</td>
            <td class="num" style="text-align:center;color:var(--muted)">—</td>
            <td style="text-align:center;color:var(--muted)">—</td>
            <td style="text-align:center"><span class="chip" style="font-weight:800">${D.fa(pr[3])} امتیاز</span></td>
            <td data-no-pdf></td>
          </tr>`).join('')}
          </tbody>
        </table></div>
        <div style="font-size:10px;color:var(--muted);margin-top:8px">کمترین مجموع ضربه = نفر اول • − = زیر پار • + = بالای پار • نمرهٔ هر بازیکن = ضربه + جریمهٔ حفره‌ها • امتیاز طبق جوایز طراحی‌شدهٔ مسابقه</div>
      </div>
      <div class="tr-actions" style="position:sticky;bottom:0;display:flex;gap:9px;justify-content:center;padding:12px 0 18px" data-no-pdf>
        <button class="btn" id="tr-pdf" style="background:linear-gradient(135deg,var(--gold),#b08a28);font-weight:900;min-width:200px">⬇ دانلود PDF گزارش</button>
        <button class="btn" id="tr-story" style="background:linear-gradient(135deg,#d62976,#fa7e1e);font-weight:900;min-width:190px" title="خروجی عکس ۱۰۸۰×۱۹۲۰ آمادهٔ استوری اینستاگرام">📱 خروجی عکس استوری</button>
      </div>`;
      $('#tr-x').addEventListener('click', () => { rp.style.display = 'none'; if (onChange) onChange(); });
      const tp = $('#tr-part');
      if (tp) tp.addEventListener('click', () => openParticipantsModal(t, () => render()));
      const lf = $('#tr-livefin');
      if (lf) lf.addEventListener('click', () => {
        pend.forEach(pid => scFinalize(t, pid));
        APP.toast(`📥 ${D.fa(pend.length)} کارت ثبت نهایی شد`, 'green');
        scAutoFinalize(t);
        APP.reloadData();
        if (onChange) onChange();
        render();
      });
      const fz = $('#tr-finall');
      if (fz) fz.addEventListener('click', () => {
        pend.forEach(pid => scFinalize(t, pid));
        APP.toast(`📥 ${D.fa(pend.length)} کارت ثبت نهایی شد`, 'green');
        scAutoFinalize(t); /* اگر دیگر کارتی باز نماند، مسابقه پایان می‌یابد */
        if (onChange) onChange();
        render();
      });
      const fbt = $('#tr-finalize');
      /* SYNC_NOT_CLOSE_V1 — پیش از این «🔄 همگام‌سازی نتایج» و «🏁 ثبت نهایی مسابقه» هر دو
         به finalizeTournament می‌رفتند و آن endedAt را ست می‌کرد؛ یعنی یک «همگام‌سازی»
         ساده مسابقهٔ باز را می‌بست (اتفاق ۱۴۰۵/۰۹/۱۱ روی مسابقهٔ ۱۰۲۱).
         حالا: باز → ثبت نهایی (با تأیید) • بسته → فقط همگام‌سازی، بدون بستن. */
      if (fbt) fbt.addEventListener('click', () => {
        const closed = !!(D.loadResults()[t[0]] || {}).endedAt;
        if (closed){
          syncResultsFromCards(t);
          APP.reloadData();
          APP.toast('🔄 رتبه‌ها و نتایج به‌روز شد — مسابقه بسته نشد', 'green');
          if (onChange) onChange();
          render();
          return;
        }
        confirmPop({
          title: '🏁 ثبت نهایی مسابقه',
          itemName: t[1] || '',
          body: 'این مسابقه از «مسابقات باز» خارج می‌شود و به «نتایج ثبت‌شده» می‌رود. تا وقتی باز است می‌توانید روزهای بعد را اضافه کنید؛ از دکمهٔ «🔓 باز کردن مجدد» هم هر وقت خواستید برمی‌گردانید.',
          danger: false,
          confirmLabel: 'بله، ثبت نهایی و بستن',
          onYes: () => { if (finalizeTournament(t)){ if (onChange) onChange(); render(); } },
        });
      });
      const toENr = s => String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d]/g, '');
      $$('#tour-report [data-pen]').forEach(b => b.addEventListener('click', () => {
        const pid = b.dataset.pen.startsWith('free:') ? b.dataset.pen : +b.dataset.pen;
        const v = prompt(`تعداد ضربه جریمه برای «${nameOf(pid)}» (روی آخرین میدان اعمال می‌شود):`, '1');
        const n = +toENr(v);
        if (!n || n < 1 || n > 10){ if (v != null) APP.toast('عدد جریمه نامعتبر است', 'red'); return; }
        if (scPenalty(t, pid, n)){
          APP.reloadData();
          APP.toast(`⚠️ ${D.fa(n)} ضربه جریمه برای «${nameOf(pid)}» ثبت و رتبه‌ها به‌روز شد`, 'orange');
          if (onChange) onChange();
          render();
        }
      }));
      $$('#tour-report [data-wd]').forEach(b => b.addEventListener('click', () => {
        const raw = b.dataset.wd;
        const pid = raw.startsWith('free:') ? raw : +raw;
        confirmPop({ title:'انصراف بازیکن از مسابقه', itemName: nameOf(pid), body:'از رتبه‌بندی و امتیاز فصل خارج می‌شود؛ کارت‌های ثبت‌شده‌اش به‌عنوان سابقه می‌ماند. هر لحظه می‌توانید برگردانید.', danger:false, confirmLabel:'بله، انصراف بده', onYes: () => {
          scWithdraw(t, pid, true);
          APP.reloadData();
          APP.toast(`✋ «${nameOf(pid)}» انصراف داد — از رتبه‌بندی خارج شد`, 'orange');
          if (onChange) onChange();
          render();
        } });
      }));
      $$('#tour-report [data-wd-set]').forEach(b => b.addEventListener('click', () => {
        const raw = b.dataset.wdSet;
        const pid = raw.startsWith('free:') ? raw : +raw;
        confirmPop({ title:'ثبت انصراف', itemName: nameOf(pid), body:'این بازیکن در جدول با برچسب «انصراف» می‌آید و از رتبه‌بندی و امتیاز فصل خارج می‌شود.', danger:false, confirmLabel:'بله، انصراف ثبت شود', onYes: () => {
          scWithdraw(t, pid, true);
          APP.reloadData();
          APP.toast(`✋ «${nameOf(pid)}» انصراف داد`, 'orange');
          if (onChange) onChange();
          render();
        } });
      }));
      $$('#tour-report [data-dayout]').forEach(b => b.addEventListener('click', () => {
        dayOutput(t, +b.dataset.dayout, b);
      }));
      $$('#tour-report [data-rem]').forEach(b => b.addEventListener('click', () => {
        const pid = b.dataset.rem.startsWith('free:') ? b.dataset.rem : +b.dataset.rem;
        confirmPop({ title:'حذف شرکت‌کننده از مسابقه', itemName: nameOf(pid), body:'کارت او پاک و رتبه‌ها و امتیازها به‌روز می‌شوند.', confirmLabel:'بله، حذف شود', onYes: () => {
          scRemovePlayer(t, pid);
          APP.reloadData();
          APP.toast(`🗑 «${nameOf(pid)}» از مسابقه حذف شد`, 'orange');
          if (onChange) onChange();
          render();
        } });
      }));
      const pb = $('#tr-pdf');
      /* 📄 خروجی PDF برنددار: یک برگهٔ A4 — سربرگ آکادمی + سکوی افتخار + جدول نهایی */
      if (pb) pb.addEventListener('click', () => {
        const list = rows();
        const medals = [PC_MEDALS.html(1), PC_MEDALS.html(2), PC_MEDALS.html(3)];
        const dateF = t[5] && D.isoToShamsi ? D.fa(D.isoToShamsi(String(t[5]).slice(0, 10))) : '—';
        const podium = list.filter((_, i) => i < 3).map((r, i) => ({ v: medals[i] + ' ' + esc(r.name), l: ['قهرمان مسابقه', 'نایب‌قهرمان', 'سه‌نفرهٔ سوم'][i] }));
        podium.push({ v: D.fa(list.filter(r => r.diff < 0).length), l: 'بازیکن زیر پار' });
        podium.push({ v: D.fa(list.length), l: 'شرکت‌کننده' });
        mgPdfA4({
          kind: 'گزارش مسابقه',
          title: '🏁 گزارش پایانی مسابقهٔ «' + esc(t[1]) + '»',
          sub: multi
            ? D.fa(daysDef.length) + ' روز • ' + esc(daysDef.map(d => D.fa((D.jalaliInfo(new Date(D.dateFrom(d.d)))).dd) + ' ' + (D.jalaliInfo(new Date(D.dateFrom(d.d)))).monthFa).join(' / ')) + ' • مجموع پار کل ' + D.fa(tourPar)
            : esc(D.COURSE_NAME[t[3]] || '') + ' • ' + holeIds.map(h => holeName(h)).join('، ') + ' • مجموع پار ' + D.fa(tourPar),
          meta: ['📅 ' + dateF, PC_MEDALS.html(1,'disc') + ' اول ' + D.fa(pr[0]) + ' امتیاز', PC_MEDALS.html(2,'disc') + ' دوم ' + D.fa(pr[1]), PC_MEDALS.html(3,'disc') + ' سوم ' + D.fa(pr[2]), '🎟 شرکت ' + D.fa(pr[3])],
          kpis: podium,
          sections: (multi ? ana.dayTables.filter(d => d.rows.length).map(dt => ({
            h: 'خروجی ' + dt.label + (dt.complete ? ' ✔' : ' (در جریان)'),
            sub: esc(D.COURSE_NAME[dt.course] || '') + ' • ' + D.fa(dt.holeIds.length) + ' میدان • مجموع پار ' + D.fa(dt.par),
            table: { head: ['رتبه', 'بازیکن', 'ضربه', 'پار', 'نسبت به پار'],
              rows: dt.rows.map(r => [
                r.withdrawn ? '<b>انصراف</b>' : (r.rank != null && r.rank <= 3 ? '<b>' + medals[r.rank - 1] + '</b>' : '<b>' + (r.rank != null ? D.fa(r.rank) : '—') + '</b>'),
                '<b>' + esc(r.name) + '</b>' + (r.free ? ' <span style="font-size:8px;color:#8a97a6">(آزاد)</span>' : ''),
                r.withdrawn ? '—' : D.fa(r.total), r.withdrawn ? '—' : D.fa(r.par),
                r.withdrawn ? '—' : (r.diff === 0 ? 'E' : r.diff > 0 ? '+' + D.fa(r.diff) : '−' + D.fa(-r.diff))
              ]) }
          })) : []).concat([{
            h: multi ? 'جدول مجموع کل (همهٔ روزها)' : 'جدول نهایی رتبه‌بندی',
            sub: 'بر مبنای مجموع ضربه نسبت به پار',
            table: { head: ['رتبه', 'بازیکن', 'حفره', multi ? 'مجموع کل' : 'مجموع ضربه', 'مجموع پار', 'نسبت به پار', 'امتیاز'],
              rows: list.map(r => [
                (r.rank != null && r.rank <= 3) ? '<b style="font-size:12px">' + medals[r.rank - 1] + '</b>' : '<b>' + (r.rank != null ? D.fa(r.rank) : '—') + '</b>',
                '<b>' + esc(r.name) + '</b>' + (r.free ? ' <span style="font-size:8px;color:#8a97a6">(آزاد)</span>' : ''),
                D.fa(r.nH), D.fa(r.total), D.fa(r.par),
                r.diff === 0 ? 'E' : r.diff > 0 ? '+' + D.fa(r.diff) : '<span style="color:#7fd6b7;font-weight:800">−' + D.fa(-r.diff) + '</span>',
                '<b style="color:#f3d779">' + D.fa(r.pts) + '</b>'
              ]) }
          }]),
          fileName: `گزارش-مسابقه-${String(t[1]).replace(/\s+/g, '-')}.pdf`,
          btn: pb
        }).catch(() => {});
      });
      const sb = $('#tr-story');
      if (sb) sb.addEventListener('click', () => storyReportPng(t, sb));
    }
    render();
  }


  /* ═══ CARD_TO_DRAFT_V1 — اعداد ثبت‌شده داخل اسکورکارت دیده می‌شوند ═══════════
     باگ ۱۲ آذر (خواستهٔ صریح کاربر): «روز اول در گزارش‌ها هست، ولی وارد اسکورکارت
     می‌شوم، در هر میدان عددی نیست».
     ریشه: ویزارد فقط از پیش‌نویس (ga_score_draft) می‌خواند، در حالی که اعدادِ
     «ثبت نهایی‌شده» در ga_scorecards هستند. هر دستگاه تازه یا هر بار که پیش‌نویس
     پاک/جابه‌جا می‌شد، ویزارد خالی می‌شد، در حالی که گزارش پر بود.
     حالا هر کارتِ نهایی که در پیش‌نویس نیست، «بذرِ» همان روز می‌شود:
       • حفره‌هایش با همان ضربه پر می‌شوند (قابل ویرایش، بدون تغییرِ ناخواسته)
       • final همان روز نشانه می‌خورد تا «ثبت نهایی» دوباره لازم نباشد
       • به‌عنوان پیش‌نویس ذخیره نمی‌شود؛ فقط در حافظه ساخته می‌شود و اولین
         ویرایشِ واقعی آن را (با مهر زمانی تازه) به ابر می‌فرستد.
     اگر بعداً «ثبت نهایی» زده شود، همان کارت به‌روزرسانی می‌شود (نه کارت دوم). */
  function cardDraftShape(card){
    const holes = {};
    Object.entries(card.strokes || {}).forEach(([h, v]) => {
      const n = +v;
      if (!Number.isFinite(n) || n <= 0) return;
      holes[h] = { s: n, pen: 0, note: '' };
    });
    return holes;
  }
  function seedDraftFromCards(t, draftAll){
    const tid = t[0];
    const cards = extraCards().filter(c => c && +c.tour === +tid);
    if (!cards.length) return 0;
    const multi = isMulti(t);
    const days = D.tourDaysOf(t) || [];
    draftAll[tid] = draftAll[tid] || {};
    let seeded = 0;
    cards.forEach(c => {
      const pid = String(c.pid);
      if (pid === '__meta') return;
      const di = multi ? Math.max(0, Math.min(Math.max(0, days.length - 1), (+c.day || 0))) : 0;
      const daySet = {};
      (multi ? (days[di] ? days[di].holeIds : []) : (D.tourHoleIds ? D.tourHoleIds(t) : [])).forEach(h => { daySet[String(h)] = 1; });
      const holes = cardDraftShape(c);
      const own = {};
      Object.keys(holes).forEach(h => { if (!multi || daySet[String(h)]) own[h] = holes[h]; });
      if (!Object.keys(own).length) return;
      const root = draftAll[tid][pid] || (draftAll[tid][pid] = { holes: {}, final: false });
      let target;
      if (multi){
        root.days = root.days || {};
        target = root.days[di] || (root.days[di] = { holes: {} });
        target.holes = target.holes || {};
        root.finalDays = root.finalDays || {};
      } else {
        target = root;
        target.holes = target.holes || {};
      }
      let added = 0;
      Object.keys(own).forEach(h => {
        if (target.holes[h] && Number.isFinite(+target.holes[h].s) && +target.holes[h].s > 0) return; /* پیش‌نویسِ تازه‌تر مقدم است */
        target.holes[h] = own[h];
        added++;
      });
      /* کارتْ نهایی است ⇒ آن روز «ثبت نهایی» است (مگر پیش‌نویس صریحاً بگوید نه) */
      if (multi){
        if (root.finalDays[di] === undefined) root.finalDays[di] = true;
        root.final = days.every((_x, i) => !!root.finalDays[i]);
      } else if (root.final !== true && root.final !== false) {
        root.final = true;
      }
      if (added) seeded += added;
    });
    return seeded;
  }
  function openScoreWizard(t){
    /* 🕒 ساعت شروع = نخستین باری که اسکورکارت این مسابقه باز می‌شود */
    const _dA = scDraftLoad();
    if (!_dA[t[0]]) _dA[t[0]] = {};
    if (!_dA[t[0]].__meta) _dA[t[0]].__meta = {};
    /* 🔒 پیش‌نویس به «نام» مسابقه هم بسته است: اگر این آی‌دی بعد از حذف یک مسابقه برای مسابقهٔ دیگری بازاستفاده شده باشد، پیش‌نویس کهنه پاک می‌شود */
    if (_dA[t[0]].__meta.name && _dA[t[0]].__meta.name !== t[1]){ _dA[t[0]] = { __meta: {} }; }
    _dA[t[0]].__meta.name = t[1];
    if (!_dA[t[0]].__meta.startedAt){ _dA[t[0]].__meta.startedAt = new Date().toISOString(); }
    /* CARD_TO_DRAFT_V1 — اعداد ثبت‌نهایی‌شده هم داخل ویزارد دیده شوند.
       این نوشتن «مشتق» است (منبعش همان کارت‌های ابری است)، پس بی‌صدا انجام می‌شود:
       نه صف ارسال می‌سازد و نه پیام «اجازهٔ ذخیره ندارید» می‌دهد. */
    try {
      const _seed = () => { seedDraftFromCards(t, _dA); scDraftSave(_dA); };
      if (window.GA_CLOUD && GA_CLOUD.silentWrite) GA_CLOUD.silentWrite(_seed); else _seed();
    } catch(e){ console.error('CARD_TO_DRAFT_FAIL', e); }
    let w = $('#score-wizard');
    if (!w){
      w = document.createElement('div');
      w.id = 'score-wizard';
      w.style.cssText = 'position:fixed;inset:0;z-index:9000;display:none;flex-direction:column;background:linear-gradient(160deg,#0a0f16,#0d1420);overflow:hidden';
      document.body.appendChild(w);
    }
    /* MULTIDAY_V1 — انتخاب روز در ویزارد */
    const daysDef = D.tourDaysOf(t);
    const multi = !!(D.isMultiDay && D.isMultiDay(t));
    /* ═══ DAY_PICK_V2 — ویزارد روزِ درست را انتخاب‌شده نگه می‌دارد ═══════════════
       باگ ۱۲ آذر: ویزارد همیشه با dayIdx=0 باز می‌شد. مدیر روز ۲ را از فهرست
       انتخاب می‌کرد، ولی با «ثبت و بازگشت به لیست» یا بستن/باز کردن ویزارد،
       انتخاب به روز ۱ برمی‌گشت و ضربه‌های روز ۲ روی کارت روز ۱ می‌نشست.
       نتیجه: یک کارت با ۱۸ میدان، یا کارت روز ۱ بازنویسی‌شده و روز ۲ خالی.
       حالا انتخاب روز در هر مسابقه برای همان دستگاه به یاد می‌ماند، و اگر
       روزی «نیمه‌کاره» باشد ویزارد همان را پیشنهاد می‌دهد. */
    var DAYPICK_KEY = 'ga_wizard_day_' + t[0];
    function rememberedDay(){
      if (!multi || daysDef.length < 2) return 0;
      var v = null;
      try { v = JSON.parse(localStorage.getItem(DAYPICK_KEY) || 'null'); } catch (e) {}
      if (typeof v === 'number' && v >= 0 && v < daysDef.length) return v;
      return 0;
    }
    /* اگر روزی هنوز کامل نشده و روز بعدش خالی است، از همان‌جا ادامه بده */
    function suggestedDay(){
      if (!multi || daysDef.length < 2) return 0;
      var d0 = scDraftTour(t[0]) || {};
      var filled = function (i) {
        return Object.keys(d0).some(function (k) {
          if (k === '__meta' || !d0[k]) return false;
          return Object.keys(((d0[k].days || {})[i] || {}).holes || {}).length > 0;
        });
      };
      for (var i = 0; i < daysDef.length; i++) if (!filled(i)) return i;
      return daysDef.length - 1;
    }
    let dayIdx = rememberedDay();
    const dayCourses = () => daysDef.length ? daysDef[dayIdx].course : +t[3];
    const holeIdsOfDay = () => daysDef.length ? daysDef[dayIdx].holeIds.slice() : (D.tourHoleIds ? D.tourHoleIds(t) : Array.from({length: t[4]||18}, (_,i)=>i+1));
    const parsAllOfDay = () => D.parsOf(dayCourses()) || [];
    let holeIds = holeIdsOfDay();
    let parsAll = parsAllOfDay();
    let pars = holeIds.map(h => parsAll[h-1] || 4);
    let nHoles = holeIds.length;
    const res = (D.loadResults() || {})[t[0]];
    let state = { step: 1, pid: null, hole: null, day: 0 };
    const curU = APP.currentUser();
    function useDay(di){
      dayIdx = Math.max(0, Math.min((daysDef.length || 1) - 1, di));
      state.day = dayIdx;
      try { localStorage.setItem(DAYPICK_KEY, JSON.stringify(dayIdx)); } catch (e) {}
      holeIds = holeIdsOfDay(); parsAll = parsAllOfDay();
      pars = holeIds.map(h => parsAll[h-1] || 4); nHoles = holeIds.length;
    }
    /* DAY_PICK_V2 — روزِ ذخیره‌شده را در شروع هم اعمال کن */
    if (dayIdx > 0) useDay(dayIdx);

    const playersOf = () => {
      const base = (res && Array.isArray(res.participants) && res.participants.length)
        ? S2players().filter(p => res.participants.includes(p.pid))
        : S2players();
      const freeN = (res && res.free) || [];
      return base.concat(freeN.map(n => ({ pid: 'free:' + n, name: n + ' — بازیکن آزاد', free: true })));
    };
    function S2players(){ return activePlayersList(); }

    /* ═══ DRAFT_LIVE_V1 — رفع باگ «عدد وارد می‌کنم، ثبت نمی‌شود» ═══════════════
       قبلاً draftRoot هر بار scDraftTour می‌خواند (پارسِ تازهٔ localStorage) و شیء
       دوریخی برمی‌گرداند؛ draftFor روی همان می‌نوشت و بعد saveDayView ریشهٔ *قدیمی* را
       ذخیره می‌کرد ⇒ همهٔ میدان‌ها به‌جز میدانِ جاری پاک می‌شدند.
       حالا یک نسخهٔ زنده در حافظه نگه می‌داریم و فقط وقتی از بیرون عوض شود دوباره می‌خوانیم. */
    let draftAll = null;           /* { tid: { pid: {holes,final,days,finalDays} } } */
    let draftRaw = null;           /* رشتهٔ خام آخرین خواندن/نوشتن، برای تشخیص تغییر بیرونی */
    function draftAllLoad(){
      const raw = localStorage.getItem('ga_score_draft') || '{}';
      /* فقط وقتی از بیرون (تب دیگر/همگام‌سازی ابری) عوض شده، دوباره می‌خوانیم */
      if (!draftAll || raw !== draftRaw){
        try { draftAll = JSON.parse(raw) || {}; } catch(e){ draftAll = {}; }
        draftRaw = raw;
      }
      return draftAll;
    }
    function draftAllSave(){
      try {
        const raw = JSON.stringify(draftAll || {});
        localStorage.setItem('ga_score_draft', raw);
        draftRaw = raw;
      } catch(e){}
    }
    function draftRoot(pid){
      const all = draftAllLoad();
      if (!all[t[0]]) all[t[0]] = {};
      if (!all[t[0]][pid]) all[t[0]][pid] = { holes: {}, final: false };
      return all[t[0]][pid];      /* ← همان شیء زنده، نه کپی */
    }
    /* نمای «روز جاری» از پیش‌نویس؛ در تک‌روزه همان آبجکت قبلی است */
    function draftFor(pid){
      const root = draftRoot(pid);
      if (!multi) return root;
      root.days = root.days || {};
      root.days[dayIdx] = root.days[dayIdx] || { holes: {} };
      const d = root.days[dayIdx];
      /* getter/نویسندهٔ هم‌سطح تا کدهای موجود بدون تغییر کار کنند */
      return new Proxy(d, {
        get(tg, k){
          if (k === 'holes') return tg.holes || (tg.holes = {});
          if (k === 'final') return !!(root.finalDays && root.finalDays[dayIdx]);
          return tg[k];
        },
        set(tg, k, v){
          if (k === 'final'){ root.finalDays = root.finalDays || {}; if (v) root.finalDays[dayIdx] = true; else delete root.finalDays[dayIdx]; return true; }
          tg[k] = v; return true;
        }
      });
    }
    /* SCORE_NEEDS_SYNC_V1 — اگر عددی وارد شد و اجازهٔ ارسال نبود (مدیر وارد نشده)،
       دور ریخته نمی‌شود: در ga_score_needsync نگه داشته می‌شود و هر بار وضعیت ابر
       عوض شد (ورود، آنلاین شدن، pull) دوباره صف می‌شود. */
    function noteNeedsSync(keys){
      try {
        const cur = JSON.parse(localStorage.getItem('ga_score_needsync') || '{}');
        (keys || []).forEach(k => { cur[k] = new Date().toISOString(); });
        localStorage.setItem('ga_score_needsync', JSON.stringify(cur));
      } catch(e){}
      try { window.dispatchEvent(new CustomEvent('ga-score-needsync')); } catch(e){}
    }
    function flushNeedsSync(){
      try {
        const cur = JSON.parse(localStorage.getItem('ga_score_needsync') || '{}');
        const keys = Object.keys(cur);
        if (!keys.length) return;
        if (!window.GA_CLOUD || !GA_CLOUD.canWrite || !GA_CLOUD.canWrite('ga_score_draft')) return;
        keys.forEach(k => { try { GA_CLOUD.push('score-retry:' + k); } catch(e){} });
        localStorage.setItem('ga_score_needsync', '{}');
      } catch(e){}
    }
    window.addEventListener('ga-score-saved', () => {});   /* قلاب آینده */
    if (!openScoreWizard._syncHooked){
      openScoreWizard._syncHooked = true;
      ['ga-cloud-applied', 'ga-score-needsync', 'online'].forEach(ev =>
        window.addEventListener(ev, () => { try { flushNeedsSync(); } catch(e){} }));
    }
    function savePid(pid, obj){
      const d = draftAllLoad();     /* همان نسخهٔ زنده */
      if (!d[t[0]]) d[t[0]] = {};
      d[t[0]][pid] = Object.assign(obj || {}, { by: (APP.users && APP.users.label ? APP.users.label(curU) : curU), ts: new Date().toISOString() });
      draftAllSave();
    }
    /* ذخیرهٔ نمای روز جاری روی ریشهٔ پیش‌نویس */
    function saveDayView(pid){
      const root = draftRoot(pid);
      if (multi){
        root.days = root.days || {};
        root.days[dayIdx] = root.days[dayIdx] || { holes: {} };
        root.final = daysDef.every((_x, i) => !!(root.finalDays && root.finalDays[i]));
      }
      savePid(pid, root);
    }
    const holesDone = p => Object.keys(draftFor(p).holes).length;
    const isComplete = p => holesDone(p) >= nHoles;
    /* CARD_DAY_GUARD_V1 — اگر روزی قبلاً «ثبت نهایی» شده و کاربر می‌خواهد دوباره
       روی همان روز ضربه بزند، یک هشدار می‌دهد تا اشتباهاً روز دیگر را خراب نکند. */
    function warnIfFinal(pid, di){
      if (!multi) return;
      const all = scDraftTour(t[0]) || {};
      const root = all[pid];
      if (!root || !(root.finalDays && root.finalDays[di])) return;
      APP.toast('⚠️ کارت ' + esc(daysDef[di].label) + ' قبلاً ثبت نهایی شده — با احتیاط تغییر بده', 'orange');
    }
    function dayFinished(di){
      if (!multi) return false;
      const all = scDraftTour(t[0]) || {};
      let any = false, allFinal = true;
      Object.keys(all).forEach(k => {
        if (k === '__meta') return;
        const root = all[k];
        const hh = Object.keys(((root.days || {})[di] || {}).holes || {}).length;
        if (!hh) return;
        any = true;
        if (!(root.finalDays && root.finalDays[di])) allFinal = false;
      });
      return any && allFinal;
    }
    function daySum(pid, di){
      const root = draftRoot(pid);
      const holes = multi ? (((root.days || {})[di] || {}).holes || {}) : (root.holes || {});
      return Object.keys(holes).reduce((a, h) => a + (holes[h].s | 0) + (holes[h].pen || 0), 0);
    }
    function grandSum(pid){
      const root = draftRoot(pid);
      if (!multi) return Object.keys(root.holes || {}).reduce((a, h) => a + (root.holes[h].s | 0) + (root.holes[h].pen || 0), 0);
      let s2 = 0;
      daysDef.forEach((_d, i) => { s2 += daySum(pid, i); });
      return s2;
    }

    /* SCORE_SYNC_BADGE_V1 — کاربر باید ببیند «این عدد در ابر هست یا نه» */
    function syncBadge(){
      try {
        if (!window.GA_CLOUD || typeof GA_CLOUD.status !== 'function') return '';
        const st = GA_CLOUD.status();
        let need = 0;
        try { need = Object.keys(JSON.parse(localStorage.getItem('ga_score_needsync') || '{}')).length; } catch(e){}
        if (need) return `<span class="chip" style="font-size:9.5px;background:rgba(230,126,34,.14);color:#ffcf8a" title="عدد روی همین دستگاه ذخیره شده و به‌محض ورود مدیر/اتصال، خودکار به ابر می‌رود">🔒 ذخیرهٔ محلی — در انتظار اجازهٔ ارسال</span>`;
        if (st.scorePending) return `<span class="chip gold" style="font-size:9.5px" title="در حال ارسال به ابر">⏳ ${D.fa(st.pending)} در صف ارسال</span>`;
        if (st.cards) return `<span class="chip green" style="font-size:9.5px" title="آخرین وضعیت همگام‌سازی">☁️ ${D.fa(st.cards)} کارت در ابر</span>`;
        if (st.err) return `<span class="chip" style="font-size:9.5px;background:rgba(229,57,53,.12);color:#ffb0b0" title="${esc(st.err)}">⚠️ ارسال نشد</span>`;
      } catch(e){}
      return '';
    }
    function headerHtml(){
      const done = playersOf().filter(p => draftFor(p.pid).final).length;
      return `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line-soft);background:rgba(255,255,255,.02)">
        <button class="btn sm ghost" id="sw-close" title="بستن (پیش‌نویس نگه داشته می‌شود)">✕</button>
        <div style="flex:1 1 140px;min-width:0">
          <div style="font-weight:800;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📋 ویزارد اسکورکارت — ${esc(t[1])}</div>
          <div style="font-size:10px;color:var(--muted);margin-top:2px">${esc(D.COURSE_NAME[dayCourses()] || '—')} • ${D.fa(nHoles)} میدان${multi ? ` • ${esc(daysDef[dayIdx].label)}` : ''}</div>
        </div>
        ${multi ? `<select class="sel" id="sw-day" style="max-width:190px;font-size:11.5px" title="روز مسابقه">
          ${daysDef.map((d2, i) => `<option value="${i}" ${i === dayIdx ? 'selected' : ''}>${esc(d2.label)} · ${D.fa((D.jalaliInfo(new Date(D.dateFrom(d2.d)))).dd)} ${(D.jalaliInfo(new Date(D.dateFrom(d2.d)))).monthFa}${dayFinished(i) ? ' ✔' : ''}</option>`).join('')}
        </select>` : ''}
        <div style="display:flex;align-items:center;gap:6px">
          <span class="chip ${done ? 'green' : 'gold'}" style="font-size:10.5px">${D.fa(done)} کارت</span>
          ${syncBadge()}
          <button class="btn sm ghost sw-mini" id="sw-peek" title="جدول اسکورکارت (نمایش)">👁 جدول</button>
          <button class="btn sm sw-mini" id="sw-report" style="background:linear-gradient(135deg,var(--gold),#b08a28);color:#1a1407;font-weight:800" title="ثبت نهایی و گزارش پایانی مسابقه">🏁 گزارش مسابقه</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;padding:8px 12px;font-size:10px;color:var(--muted);border-bottom:1px solid var(--line-soft);flex-wrap:wrap">
        ${['۱. انتخاب بازیکن','۲. انتخاب میدان','۳. ثبت ضربه'].map((s,i) => `<span style="padding:3px 10px;border-radius:99px;${state.step === i+1 ? 'background:rgba(212,175,55,.15);color:var(--gold-l);border:1px solid rgba(212,175,55,.4);font-weight:700' : 'background:rgba(255,255,255,.03)'}">${s}</span>`).join('')}
      </div>`;
    }

    function stepPlayers(){
      const list = playersOf();
      return `<div style="padding:12px 10px;overflow:auto;flex:1">
        <div style="font-size:12px;color:var(--muted);margin-bottom:10px">بازیکن شرکت‌کننده در این مسابقه را انتخاب کنید${res ? '' : ' <span class="chip dim" style="font-size:9.5px">نتایج ثبت نشده — همهٔ اعضای فعال</span>'}</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">
        ${list.map(p => {
          const dr = draftFor(p.pid);
          const n = holesDone(p.pid);
          const full = isComplete(p.pid);
          return `<button type="button" class="sw-player" data-pid="${p.pid}" style="text-align:right;cursor:pointer;border-radius:13px;padding:12px;border:1px solid ${dr.final ? 'rgba(30,187,138,.5)' : 'var(--line-soft)'};background:${dr.final ? 'rgba(30,187,138,.07)' : 'rgba(255,255,255,.025)'};color:inherit">
            <div style="font-weight:800;font-size:13px">${esc(p.name)} ${dr.final ? '✔' : ''}</div>
            <div style="font-size:10px;color:${n ? 'var(--gold-l)' : 'var(--muted)'};margin-top:5px">
              ${dr.final ? 'ثبت نهایی شد ✔ — برای ویرایش انتخاب کنید' : n ? `پیش‌نویس: ${D.fa(n)} از ${D.fa(nHoles)} میدان` : 'شروع نشده'}
            </div>
            ${multi ? `<div style="font-size:9.5px;color:var(--muted);margin-top:3px">مجموع کل: <b style="color:var(--gold-l)">${grandSum(p.pid) ? D.fa(grandSum(p.pid)) : '—'}</b></div>` : ''}
            <div class="pbar" style="margin-top:6px;height:4px"><i style="background:${dr.final ? '#1ebb8a' : 'var(--gold)'};width:${Math.round(n / nHoles * 100)}%"></i></div>
          </button>`;
        }).join('')}
        </div></div>`;
    }

    function stepHoles(){
      const p = playersOf().find(x => x.pid === state.pid);
      const dr = draftFor(state.pid);
      return `<div style="padding:12px 10px;overflow:auto;flex:1">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
          <button class="btn sm ghost" data-swback="1">→ بازیکنان</button>
          <b style="font-size:13.5px">${esc(p ? p.name : '')}</b>
          <span class="chip dim">${D.fa(holesDone(state.pid))}/${D.fa(nHoles)} میدان</span>
          ${multi ? `<span class="chip gold" style="font-size:10px">${esc(daysDef[dayIdx].label)}</span><span class="chip" style="font-size:10px">این روز: <b>${daySum(state.pid, dayIdx) ? D.fa(daySum(state.pid, dayIdx)) : '—'}</b> · کل: <b>${grandSum(state.pid) ? D.fa(grandSum(state.pid)) : '—'}</b></span>` : ''}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:7px">
        ${holeIds.map((h,i) => {
          const e = dr.holes[h];
          return `<button type="button" class="sw-hole" data-hole="${h}" style="cursor:pointer;border-radius:12px;padding:10px 8px;text-align:center;border:1px solid ${e ? 'rgba(30,187,138,.45)' : 'var(--line-soft)'};background:${e ? 'rgba(30,187,138,.07)' : 'rgba(255,255,255,.025)'};color:inherit">
            <div style="font-size:10px;color:var(--muted)">${esc(holeName(h))} • پار <b style="color:var(--gold-l)">${D.fa(pars[i] || '—')}</b></div>
            <div style="font-size:17px;font-weight:800;margin-top:4px;direction:ltr">${e ? D.fa(e.s + (e.pen || 0)) : '—'}</div>
            ${e && e.pen ? `<div style="font-size:9px;color:#ffb3b3">جریمه +${D.fa(e.pen)}</div>` : (e && e.note ? '<div style="font-size:9px;color:var(--muted)">📝 یادداشت</div>' : '')}
          </button>`;
        }).join('')}
        </div>
        ${isComplete(state.pid) && !dr.final ? `<div style="margin-top:14px;text-align:left">
          <button class="btn" id="sw-finalize" style="background:linear-gradient(135deg,#1ebb8a,#15996f);font-weight:800">✅ ثبت نهایی ${multi ? esc(daysDef[dayIdx].label) : 'کارت'} «${esc(p ? p.name : '')}» — ${multi ? 'مجموع کل' : 'مجموع'} ${D.fa(sumOf(state.pid))}</button>
          <div style="font-size:10px;color:var(--muted);margin-top:6px">با ثبت نهایی، ${multi ? 'کارت همین روز' : 'کارت'} به اسکورکارت مسابقه می‌رود و برای همه (از جمله اعضا) نمایش داده می‌شود.${multi ? ' روزهای دیگر را از انتخابگر بالای صفحه عوض کنید.' : ''}</div>
        </div>` : ''}
        ${dr.final ? `<div style="margin-top:14px" class="chip green">این کارت ثبت نهایی شده — برای اصلاح، هر حفره را باز و دوباره ثبت کن (به‌روزرسانی می‌شود)</div>` : ''}
      </div>`;
    }

    function sumOf(pid){ return multi ? grandSum(pid) : daySum(pid, 0); }

    function stepHole(){
      const p = playersOf().find(x => x.pid === state.pid);
      const h = state.hole, par = parsAll[h - 1];
      const dr = draftFor(state.pid);
      const e = dr.holes[h] || {};
      return `<div style="padding:16px;overflow:auto;flex:1;display:flex;justify-content:center">
        <div class="glass gold-border" style="width:min(430px,100%);padding:18px;height:fit-content;margin-top:6px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
            <button class="btn sm ghost" data-swback="2">→ میدان‌ها</button>
            <div style="flex:1;text-align:center">
              <div style="font-weight:800;font-size:15px">${esc(holeName(h))}</div>
              <div style="font-size:10.5px;color:var(--muted);margin-top:3px">${esc(p ? p.name : '')}${multi ? ' • ' + esc(daysDef[dayIdx].label) : ''} • پار این میدان: <b style="color:var(--gold-l)">${D.fa(par || '—')}</b>${D.tourRuleOf && D.tourRuleOf(t[0]) === 'full' ? ` • سقف قانون فول: ${D.fa(D.holeCap(par))}` : ''}</div>
            </div>
          </div>
          <label style="font-size:11px;color:var(--muted)">⛳ تعداد ضربه بازیکن در این میدان</label>
          <input class="input" id="sw-s" type="text" inputmode="numeric" autocomplete="off" value="${e.s != null ? D.fa(e.s) : ''}" style="width:100%;height:56px;font-size:25px;font-weight:800;text-align:center;direction:ltr;margin:7px 0 12px" placeholder="—">
          <label style="font-size:11px;color:var(--muted)">⚠️ ضربه جریمه (در صورت نداشتن، خالی بماند)</label>
          <input class="input" id="sw-pen" type="text" inputmode="numeric" autocomplete="off" value="${e.pen ? D.fa(e.pen) : ''}" style="width:100%;height:46px;font-size:19px;font-weight:800;text-align:center;direction:ltr;margin:7px 0 12px" placeholder="۰">
          <label style="font-size:11px;color:var(--muted)">📝 توضیحات (اختیاری)</label>
          <textarea class="input" id="sw-note" maxlength="300" style="width:100%;resize:vertical;min-height:64px;font-size:12px;line-height:1.8;margin:7px 0 14px" placeholder="مثلاً: توپ رفت توی آب — +۱ جریمه">${e.note ? esc(e.note) : ''}</textarea>
          <button class="btn" id="sw-save" style="width:100%;padding:13px;font-weight:900;font-size:14.5px">✓ ثبت و بازگشت به لیست بازیکن</button>
        </div></div>`;
    }

    function render(){
      w.innerHTML = headerHtml() + `<div id="sw-body" style="flex:1;display:flex;flex-direction:column;min-height:0">${
        state.step === 1 ? stepPlayers() : state.step === 2 ? stepHoles() : stepHole()
      }</div>`;
      w.style.display = 'flex';
      $('#sw-close').addEventListener('click', () => { w.style.display = 'none'; mgmtTab = 'results'; APP.go('mgmt'); });
      const selD = $('#sw-day');
      if (selD) selD.addEventListener('change', () => { useDay(+selD.value); state = { step: 1, pid: null, hole: null, day: dayIdx }; render(); });
      $('#sw-peek').addEventListener('click', () => openScorecardModal(t, true));
      $('#sw-report').addEventListener('click', () => tourReport(t, () => render()));
      $$('#sw-body [data-swback]').forEach(b => b.addEventListener('click', () => { state.step = +b.dataset.swback; render(); }));
      if (state.step === 1){
        $$('#sw-body .sw-player').forEach(b => b.addEventListener('click', () => { const raw = b.dataset.pid; state.pid = raw.startsWith('free:') ? raw : +raw; state.step = 2; render(); }));
      } else if (state.step === 2){
        $$('#sw-body .sw-hole').forEach(b => b.addEventListener('click', () => { state.hole = +b.dataset.hole; state.step = 3; render(); }));
        const fz = $('#sw-finalize');
        if (fz) fz.addEventListener('click', () => {
          scFinalize(t, state.pid, multi ? dayIdx : null);
          try {
            const canSend2 = !!(window.GA_CLOUD && GA_CLOUD.push && (!GA_CLOUD.canWrite || GA_CLOUD.canWrite('ga_scorecards')));
            if (canSend2) GA_CLOUD.push('score-final');
            else noteNeedsSync(['ga_scorecards', 'ga_score_draft']);
          } catch(e){}
          APP.toast(`کارت «${esc((playersOf().find(x => x.pid === state.pid) || {}).name || '')}»${multi ? ' — ' + esc(daysDef[dayIdx].label) : ''} ثبت نهایی شد ✅`, 'green');
          const ended = scAutoFinalize(t); /* همهٔ کارت‌ها نهایی شد → مسابقه پایان یافته */
          const doShow = () => tourReport(t, () => render());
          confirmPop({ title:'گزارش مسابقه', itemName: t[1] || 'این مسابقه', body:'می‌خواهید گزارش کامل مسابقه را ببینید؟', danger:false, confirmLabel:'بله، نمایش بده', onYes: doShow, onNo: () => render() });
        });
      } else {
        const toEN = s => String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d]/g, '');
        const si = $('#sw-s'); if (si) si.focus();
        $('#sw-save').addEventListener('click', () => {
          const s = +toEN($('#sw-s').value), pen = +toEN($('#sw-pen').value) || 0;
          const note = ($('#sw-note').value || '').trim();
          if (!s || s < 1 || s > 30){ APP.toast('تعداد ضربه را درست وارد کنید (۱ تا ۳۰)', 'red'); return; }
          if (pen < 0 || pen > 10){ APP.toast('ضربه جریمه معتبر نیست', 'red'); return; }
          warnIfFinal(state.pid, dayIdx);
          const dr = draftFor(state.pid);
          dr.holes[state.hole] = { s, pen, note };
          saveDayView(state.pid);
          /* اگر قبلاً نهایی شده بود، کارت نهایی همان روز هم به‌روزرسانی شود */
          if (dr.final){
            const lst = extraCards();
            const i = lst.findIndex(c => c.tour === t[0] && c.pid === state.pid && (multi ? (+c.day || 0) === dayIdx : true));
            if (i >= 0){
              const strokes = {};
              Object.entries(dr.holes).forEach(([h, e2]) => { strokes[h] = e2.s + (e2.pen || 0); });
              /* CARD_DAY_GUARD_V1 — کارت هر روز فقط میدان‌های همان روز را دارد.
                 اگر به هر دلیلی کلید میدانی از روز دیگر داخل بیاید (باگ ادغام روز ۱
                 با روز ۲)، اینجا حذف می‌شود تا مجموع دو بار شمرده نشود. */
              const daySet = {};
              holeIdsOfDay().forEach(h => { daySet[String(h)] = 1; });
              Object.keys(strokes).forEach(hk => { if (!daySet[String(hk)]) delete strokes[hk]; });
              lst[i].strokes = strokes; lst[i].t = scoreStamp(); saveCards(lst);
            }
          }
          /* SCORE_PUSH_NOW_V1 — هر عددی که وارد می‌شود، بی‌درنگ به ابر می‌رود
             (نه فقط در حافظهٔ مرورگر/گوشی). clamp: ارسال دسته‌ای در پس‌زمینه ادامه دارد. */
          try {
            const canSend = !!(window.GA_CLOUD && GA_CLOUD.push && (!GA_CLOUD.canWrite || GA_CLOUD.canWrite('ga_score_draft')));
            if (canSend) GA_CLOUD.push('score-now');
            else noteNeedsSync(['ga_score_draft']);
            window.dispatchEvent(new CustomEvent('ga-score-saved', { detail: { tour: t[0], pid: state.pid, hole: state.hole } }));
          } catch(e){}
          APP.toast(`${holeName(state.hole)} ثبت شد ✓`, 'green');
          state = { step: 1, pid: null, hole: null, day: dayIdx }; /* طبق خواسته: برگشت به لیست بازیکن */
          render();
        });
      }
    }
    render();
  }

  /* ═══ MULTIDAY_V1 — خروجی میان‌مسابقه‌ای هر روز ═══════════════════════════
     در پایان هر روز (بدون بستن مسابقه) می‌توان خروجی PNG/چاپ گرفت. */
  function dayOutput(t, dayIdx, btn){
    const days = D.tourDaysOf(t);
    const day = days[dayIdx];
    if (!day) return;
    const rr = D.loadResults()[t[0]] || {};
    /* DRAFT_BRIDGE_V1 — پیش‌نویس‌های در جریان هم دیده می‌شوند (قبلاً فقط کارت‌های ثبت‌نهایی) */
    const ana = D.rankTournament(t, cardsWithDrafts(t), {
      free: rr.free || [], withdrawn: (rr.withdrawn && typeof rr.withdrawn === 'object') ? rr.withdrawn : {},
      nameOf: pid => String(pid).startsWith('free:') ? String(pid).slice(5) : (D.nameOf ? D.nameOf(+pid) : String(pid)),
    });
    const dt = ana.dayTables[dayIdx];
    if (!dt) return;
    const rows = dt.rows.filter(r => !r.withdrawn);
    const wdRows = dt.rows.filter(r => r.withdrawn);
    if (rows.length){
      try { dayStoryPng(t, dt, rows, wdRows, btn); return; }
      catch(e){
        /* DAY_STORY_NOISE_V1 — قبلاً این catch خالی بود و هر خطای رندر بی‌صدا کاربر را
           به «خروجی چاپ» می‌انداخت، بدون اینکه بفهمد چرا استوری نیامد. */
        console.error('DAY_STORY_FAIL', e);
        if (window.APP && APP.toast) APP.toast('⚠️ ساخت عکس روز ممکن نشد — جدول ساده نمایش داده می‌شود', 'orange');
      }
    }
    /* خروجی ساده و مطمئن: صفحهٔ چاپ */
    const jd = D.jalaliInfo(new Date(D.dateFrom(day.d)));
    const win = window.open('', '_blank');
    if (!win){ APP.toast('مرورگر پنجرهٔ خروجی را بست — پاپ‌آپ را مجاز کنید', 'red'); return; }
    win.document.write(`<!DOCTYPE html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><title>خروجی ${esc(dt.label)} — ${esc(t[1])}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;background:#fff;color:#111;padding:24px}h1{font-size:18px;margin:0 0 4px}small{color:#666}table{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px}th,td{border:1px solid #ddd;padding:7px 9px;text-align:center}th{background:#f4f4f4}tr:first-child td{font-weight:800}.wd{color:#b71c1c}@media print{body{padding:0}}</style></head><body>
      <h1>${esc(t[1])} — ${esc(dt.label)}</h1>
      <small>${D.fa(jd.dd)} ${jd.monthFa} • ${esc(D.COURSE_NAME[day.course] || '')} • ${D.fa(day.holeIds.length)} میدان • مجموع پار ${D.fa(dt.par)}</small>
      <table><thead><tr><th>رتبه</th><th>بازیکن</th><th>ضربه</th><th>پار</th><th>نسبت به پار</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${D.fa(r.rank)}</td><td>${esc(r.name)}</td><td><b>${D.fa(r.total)}</b></td><td>${D.fa(r.par)}</td><td>${r.diff === 0 ? 'E' : (r.diff > 0 ? '+' : '−') + D.fa(Math.abs(r.diff))}</td></tr>`).join('')}
      ${wdRows.map(r => `<tr class="wd"><td>انصراف</td><td>${esc(r.name)}</td><td colspan="3">—</td></tr>`).join('')}
      </tbody></table>
      <p style="margin-top:16px;font-size:11px;color:#777">خروجی میان‌مسابقه‌ای — مسابقه هنوز باز است و روزهای بعد اضافه می‌شوند.</p>
      <script>window.onload=function(){setTimeout(function(){window.print();},350);}<\/script>
      </body></html>`);
    win.document.close();
  }

  /* ── مودال اسکورکارت مسابقه: جدول بازیکن × حفره + جمع + نسبت به پار ──
     live=true (از دکمهٔ «👁 جدول» ویزارد): پیش‌نویس‌های در حال ثبت هم زنده در جدول می‌آیند و هر ۳ ثانیه به‌روزرسانی می‌شود */
  function openScorecardModal(t, live){
    if (openScorecardModal._tm){ clearInterval(openScorecardModal._tm); openScorecardModal._tm = null; }
    const S = gstate().S;
    const daysDef = D.tourDaysOf(t);
    const multi = !!(D.isMultiDay && D.isMultiDay(t));
    /* MULTIDAY_V1: جدول برای یک روز (با انتخابگر) یا همهٔ روزها پشت‌سرهم */
    let viewDay = multi ? (openScorecardModal._viewDay != null ? openScorecardModal._viewDay : 0) : -1;
    const curCourse = () => multi && viewDay >= 0 ? daysDef[viewDay].course : +t[3];
    const holeIds = (() => {
      if (multi && viewDay >= 0) return daysDef[viewDay].holeIds.slice();
      return (D.tourHoleIds ? D.tourHoleIds(t) : Array.from({length: t[4]||18}, (_,i)=>i+1));
    })();
    const parsAll = D.parsOf(curCourse()) || [];
    const pars = holeIds.map(h => parsAll[h-1] || 4);
    const parTotal = pars.reduce((a,b)=>a+b,0);
    const j = D.jalaliInfo(D.dateFrom(t[5]));
    let m = $('#modal-scorecard');
    if (!m){
      m = document.createElement('div');
      m.id = 'modal-scorecard';
      m.style.cssText = 'position:fixed;inset:0;z-index:9300;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.78);backdrop-filter:blur(6px);padding:10px';  /* بالاتر از ویزارد (9000) تا با یک کلیک دیده شود */
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m){ m.style.display = 'none'; if (openScorecardModal._tm){ clearInterval(openScorecardModal._tm); openScorecardModal._tm = null; } } });
    }
    /* حفظ موقعیت اسکرول هنگام رفرش زنده */
    const scEl = m.querySelector('.sc-scroll');
    const keepTop = scEl ? scEl.scrollTop : 0;

    /* ── ساخت ردیف‌ها: کارت‌های نهایی + (در حالت زنده) پیش‌نویس‌های در حال ثبت ── */
    const rows = [];
    const wdMap = D.tourWithdrawn ? D.tourWithdrawn(t[0]) : {};
    const dayOf = c => multi ? (+c.day || 0) : 0;
    S.scorecards.filter(sc => +sc.tour === t[0] && (!multi || viewDay < 0 || dayOf(sc) === viewDay)).forEach(sc => {
      rows.push({ pidKey: String(sc.pid), day: dayOf(sc),
        name: String(sc.pid).startsWith('free:') ? String(sc.pid).slice(5) + ' — بازیکن آزاد' : (D.nameOf(+sc.pid) || 'بازیکن'),
        strokes: sc.strokes || {}, caps: sc.caps || null, capped: sc.capped || 0, live: false,
        withdrawn: !!wdMap[String(sc.pid)] });
    });
    if (live){
      const drT = scDraftTour(t[0]) || {};
      Object.keys(drT).forEach(k => {
        if (k === '__meta') return;
        const d = drT[k];
        if (!d) return;
        /* چندروزه: فقط پیش‌نویس همان روز */
        const holes = multi ? ((((d.days || {})[viewDay >= 0 ? viewDay : 0] || {}).holes) || {}) : (d.holes || {});
        if (!Object.keys(holes).length) return;
        if (rows.some(r => r.pidKey === String(k))) return;  /* کارت نهایی‌اش هست */
        const strokes = {};
        Object.entries(holes).forEach(([h, e]) => { strokes[h] = (e.s|0) + (e.pen||0); });
        const pidKey = String(k);
        rows.push({ pidKey, day: multi ? (viewDay >= 0 ? viewDay : 0) : 0,
          name: pidKey.startsWith('free:') ? pidKey.slice(5) + ' — بازیکن آزاد' : (D.nameOf(+pidKey) || 'بازیکن'),
          strokes, caps: null, capped: 0, live: true, withdrawn: !!wdMap[pidKey] });
      });
    }
    rows.forEach(r => {
      const hs = Object.keys(r.strokes).map(Number).filter(h => holeIds.indexOf(h) >= 0);
      r.played = hs.length;
      r.total  = hs.reduce((a,h) => a + (r.strokes[h] || 0), 0);
      r.parP   = hs.reduce((a,h) => a + (parsAll[h-1] || 0), 0);
      r.delta  = r.total - r.parP;   /* نسبت به پارِ میدان‌های بازی‌شده — معیار رتبه‌بندی زنده */
    });
    rows.sort(live
      ? ((a,b) => a.delta - b.delta || a.total - b.total || b.played - a.played)
      : ((a,b) => a.total - b.total));

    const rule = D.tourRuleOf ? D.tourRuleOf(t[0]) : 'normal';
    const holeCell = (r, hi) => {
      const hid = holeIds[hi];
      const v = r.strokes[hid];
      if (v == null) return '<td class="num" style="opacity:.35">—</td>';
      const p = pars[hi];
      const wasCapped = r.caps && r.caps[hid] !== undefined;
      const style = wasCapped ? 'color:#ffcf6b;font-weight:700'
        : (v < p ? 'color:#7ee8b8;font-weight:700' : (v > p ? 'color:#ff9d9d' : ''));
      const title = wasCapped ? ` title="ضربهٔ واقعی: ${D.fa(r.caps[hid])} — سقف قانون فول اعمال شد"` : '';
      return `<td class="num" style="${style}"${title}>${D.fa(v)}${wasCapped ? '<span style="color:#ffcf6b">*</span>' : ''}</td>`;
    };
    const deltaTxt = (r) => {
      if (!r.played) return '—';
      const ref = live ? r.delta : (r.total - parTotal);
      return ref === 0 ? 'E' : (ref > 0 ? '+' : '−') + D.fa(Math.abs(ref));
    };
    const capN = rows.reduce((a,c) => a + (c.capped || 0), 0);
    const liveN = rows.filter(r => r.live).length;
    const now = new Date();

    m.innerHTML = `
    <div class="glass gold-border sc-scroll" style="width:min(920px,96vw);max-height:92vh;overflow:auto;padding:20px 22px">
      <div class="card-head"><span class="ic">${live ? '📡' : '📋'}</span><h3>${live ? 'جدول زندهٔ ' : 'اسکورکارت '}«${esc(t[1])}»</h3>
        <span class="tag">${D.fa(j.dd)} ${j.monthFa} • ${esc(D.COURSE_NAME[curCourse()] || '—')} • ${esc(holeIds.map(h => holeName(h)).join('، '))} • پار ${D.fa(parTotal)}${rule === 'full' ? ' • ⚖️ قانون فول' : ''}${multi && viewDay >= 0 ? ' • ' + esc(daysDef[viewDay].label) : ''}</span></div>
      ${multi ? `<div style="display:flex;align-items:center;gap:6px;margin-top:8px;flex-wrap:wrap" id="sc-daybar">
        <span style="font-size:11px;color:var(--muted)">روز:</span>
        ${daysDef.map((d2, i) => `<button type="button" class="btn sm ${viewDay === i ? '' : 'ghost'}" data-scd="${i}" style="font-size:10.5px;padding:4px 10px">${esc(d2.label)}</button>`).join('')}
        <button type="button" class="btn sm ${viewDay < 0 ? '' : 'ghost'}" data-scd="all" style="font-size:10.5px;padding:4px 10px">همهٔ روزها</button>
      </div>` : ''}
      ${live ? `<div style="display:flex;align-items:center;gap:6px;margin-top:8px;flex-wrap:wrap">
        <span class="chip green" style="font-size:10px">🟢 زنده — با هر ضربهٔ ثبت‌شده به‌روز می‌شود</span>
        <span class="chip dim" style="font-size:10px">${D.fa(liveN)} پیش‌نویس در حال ثبت • ${D.fa(rows.length - liveN)} نهایی</span>
        <span style="font-size:9.5px;color:var(--muted)">آخرین به‌روزرسانی: ${D.fa(now.toLocaleTimeString('fa-IR'))}</span>
      </div>` : ''}
      ${rule === 'full' ? `<div style="margin-top:8px;font-size:11px;color:#ffcf6b;background:rgba(255,207,107,.06);border:1px dashed rgba(255,207,107,.35);border-radius:9px;padding:7px 10px">⚖️ قانون فول فعال: سقف ضربهٔ هر حفره — پار۳ حداکثر ۷ • پار۴ حداکثر ۹ • پار۵ حداکثر ۱۱${capN ? ` • ${D.fa(capN)} ضربه اصلاح شد (*دار)` : ''}</div>` : ''}
      ${rows.length ? `
      <div style="overflow-x:auto;margin-top:12px"><table class="tbl" style="min-width:560px">
        <thead><tr><th>#</th><th>بازیکن</th>${pars.map((p,i) => `<th class="num" title="پار ${esc(holeName(holeIds[i]))}: ${D.fa(p)}">${esc(holeName(holeIds[i]))}</th>`).join('')}<th class="num">جمع</th><th class="num">±</th></tr>
        <tr style="color:var(--muted);font-size:10.5px"><td></td><td style="color:var(--muted)">پار</td>${pars.map(p => `<td class="num">${D.fa(p)}</td>`).join('')}<td class="num">${D.fa(parTotal)}</td><td></td></tr></thead>
        <tbody>${rows.map((r,i) => {
          const ref = live ? r.delta : (r.total - parTotal);
          const medal = r.played && i < 3 ? PC_MEDALS.html(i+1) : '';
          const status = r.withdrawn
            ? `<span class="chip" style="font-size:9px;background:rgba(229,57,53,.14);border:1px solid rgba(229,57,53,.45);color:#ffb0b0;font-weight:800">انصراف</span>`
            : r.live
            ? `<span class="chip gold" style="font-size:9px" title="پیش‌نویس — ثبت نهایی نشده">⏳ زنده ${D.fa(r.played)}/${D.fa(pars.length)}</span>`
            : `<span class="chip green" style="font-size:9px">✔ نهایی</span>`;
          return `<tr${i === 0 ? ' style="background:rgba(212,175,55,.08)"' : (r.live ? ' style="background:rgba(30,187,138,.045)"' : '')}>
            <td class="num">${D.fa(i+1)}</td>
            <td><b>${esc(r.name)}</b> ${medal}<div style="margin-top:3px">${status}</div></td>
            ${pars.map((p,hi) => holeCell(r, hi)).join('')}
            <td class="num"><b>${r.played ? D.fa(r.total) : '—'}</b></td>
            <td class="num" style="color:${ref < 0 ? '#7ee8b8' : (ref > 0 ? '#ff9d9d' : 'var(--muted)')}">${deltaTxt(r)}</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
      `
      : `<div style="padding:30px 14px;text-align:center;color:var(--muted)">📋 ${live ? 'هنوز هیچ ضربه‌ای ثبت نشده — با ثبت اولین میدان هر بازیکن، این جدول زنده پر می‌شود.' : 'هنوز اسکورکارتی برای این مسابقه ثبت نشده است.'}${live ? '' : '<div style="font-size:11.5px;margin-top:8px">از دکمهٔ «📋 اسکورکارت» (ویزارد ثبت) کارت‌های بازیکنان را وارد کنید.</div>'}</div>`}
      <div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="btn sm ghost" id="sc-close">بستن</button></div>
    </div>`;
    m.style.display = 'flex';
    const scEl2 = m.querySelector('.sc-scroll'); if (scEl2 && keepTop) scEl2.scrollTop = keepTop;
    m.querySelectorAll('[data-scd]').forEach(b => b.addEventListener('click', () => {
      viewDay = b.dataset.scd === 'all' ? -1 : +b.dataset.scd;
      openScorecardModal._viewDay = viewDay;
      openScorecardModal(t, live);
    }));
    if (multi) openScorecardModal._viewDay = viewDay;
    $('#sc-close').addEventListener('click', () => { m.style.display = 'none'; if (openScorecardModal._tm){ clearInterval(openScorecardModal._tm); openScorecardModal._tm = null; } });
    if (live) openScorecardModal._tm = setInterval(() => {
      const mm = $('#modal-scorecard');
      if (!mm || mm.style.display !== 'flex'){ clearInterval(openScorecardModal._tm); openScorecardModal._tm = null; return; }
      openScorecardModal(t, true);
    }, 3000);
  }

  /* ── صفحهٔ مستقل «ارسال پیام» — آیتم منوی گروه «مدیریت» (کنار پنل مدیریت/یوزرها/تنظیمات نمایش) ── */
  function pageMessages(){
    if (!requireAdminPage('ارسال پیام')) return;
    const v = $('#view');
    v.innerHTML = `<div class="card-head" style="margin-bottom:14px"><span class="ic">📨</span>
      <h2 style="font-size:16px">${esc(L('nav.messages','ارسال پیام'))}</h2>
      <span class="tag">پیام به اعضا • نمایش اجباری با تأیید «خواندم»</span></div>
      <div id="pm-root"></div>`;
    mgmtMessages($('#pm-root'));
  }

  /* ── 📧 ارسال یک‌طرفهٔ ایمیل از طریق EmailJS (رایگان ~۲۰۰/ماه — بدون سرور و DNS؛ اتصال به حساب Gmail هر ایمیلی) ── */
  const EMAIL_DEFAULTS = { key: 'olblhtePYhlS_a4Rv', svc: 'service_ewdayg4', tpl: 'template_k2dhpqd' };  /* EmailJS — از پنل مدیر اگر مقدار دیگری ذخیره شود اولویت می‌گیرد */
  function emailCfg(){
    let c = EMAIL_DEFAULTS;
    try { c = Object.assign({}, EMAIL_DEFAULTS, JSON.parse(localStorage.getItem('ga_email_cfg') || '{}')); } catch(e){}
    /* CSP_EMAILJS_V1 — شناسهٔ قالب EmailJS همیشه با «template_» شروع می‌شود؛ شکل جمعِ اشتباهی
       («templates_») در ارسال خطای «template ID not found» می‌داد. اینجا خودترمیم می‌شود. */
    if (typeof c.tpl === 'string' && /^templates_/.test(c.tpl)) c.tpl = c.tpl.replace(/^templates_/, 'template_');
    return c;
  }
  function saveEmailCfg(c){ try { localStorage.setItem('ga_email_cfg', JSON.stringify(c)); } catch(e){} }
  function playerEmailOf(u){
    /* S.players به‌صورت آرایه است [id,name,gender,hcp,join,active] — ایمیل در ویرایش‌های ga_players یا بازیکنان سفارشی ذخیره می‌شود */
    try {
      if (!u || u.pid == null) return null;
      const pid = +u.pid; if (!pid) return null;
      if (pid >= 9000){  /* بازیکن سفارشی: در ga_custom_players ذخیره */
        const cs = customPlayers();
        const c = customPlayerAtPid(pid, cs);
        if (c && c.email && String(c.email).includes('@')) return String(c.email).trim();
        return null;
      }
      const edits = JSON.parse(localStorage.getItem('ga_players') || '{}');
      const e = edits[pid] || {};
      if (e.email && String(e.email).includes('@')) return String(e.email).trim();
    } catch(e){}
    return null;
  }
  /* 🎨 سربرگ برنددار PUTTCLUB — لوگو + تماس + سوشال‌ها خودکار از تنظیمات سایت خوانده می‌شوند */
  function buildEmailHtml(subject, text){
    const site = (window.LND_CONFIG ? window.LND_CONFIG() : null) || (window.APP && APP.state ? APP.state().info : null) || {};
    /* منبع اطلاعات تماس: همان فیلدهای بخش «مدیریت ← رسپشن/تماس» (در localStorage ذخیره) */
    let ct = {};
    try { ct = JSON.parse(localStorage.getItem('ga_siteinfo') || '{}').contact || {}; } catch(e){}
    const Br = (window.GA_BRAND && GA_BRAND.get()) || {};
    const phone = (ct.phone && String(ct.phone).trim()) || '—';
    const mail  = (ct.email && String(ct.email).trim()) || Br.email || 'info@puttclub.ir';
    const addr  = (ct.address && String(ct.address).trim()) || 'زمین گلف مسجدسلیمان';
    const web   = (ct.website && String(ct.website).trim()) || Br.domain || 'puttclub.ir';
    let logoSrc = (window.GA_BRAND && GA_BRAND.logoUrl()) || 'assets/puttclub_logo.webp';
    if (!/^data:|^https?:\/\//i.test(logoSrc)) {
      logoSrc = 'https://' + String(web).replace(/^https?:\/\//i,'').replace(/\/.*$/,'') + '/' + String(logoSrc).replace(/^\//,'');
    }
    const socials = (Array.isArray(ct.socials) && ct.socials.length) ? ct.socials : [];
    const SOC = { whatsapp:['واتساپ','#25D366'], telegram:['تلگرام','#229ED9'], instagram:['اینستاگرام','#E1306C'], youtube:['یوتیوب','#FF0000'], linkedin:['لینکدین','#0A66C2'], x:['ایکس','#000000'], aparat:['آپارات','#ED145B'], web:['🌐 وب','#d4af37'] };
    const socHtml = socials.filter(sn => sn && sn.url).map(sn => {
      const it = SOC[sn.net] || SOC.web;
      return `<a href="${sn.url}" target="_blank" style="display:inline-block;background:${it[1]}18;color:${it[1]};border:1px solid ${it[1]}55;padding:7px 13px;border-radius:20px;font-size:12px;text-decoration:none;margin:0 4px 6px 0;font-weight:700">${it[0]}</a>`;
    }).join('');
    const bodyHtml = String(text || '').split('\n').map(l => l.trim() ? `<p style="margin:0 0 10px;line-height:2;color:#374151">${l}</p>` : '').join('');
    return `<!DOCTYPE html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Tahoma,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px"><tr><td align="center">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;border-radius:18px;overflow:hidden;box-shadow:0 8px 30px rgba(6,40,24,.18)">
    <!-- سربرگ تیره برنددار -->
    <tr><td style="background:linear-gradient(135deg,#062b1d,#0a3b28 55%,#0f4a33);padding:26px 24px;text-align:center">
      <img src="${logoSrc}" width="54" height="54" alt="${Br.nameShortEn || Br.nameFa || ''}" style="border-radius:50%;border:2px solid #d4af37;padding:3px;background:#fff" />
      <div style="color:#f6e27a;font-size:19px;font-weight:800;margin-top:9px">${Br.nameFa || ''}</div>
      <div style="color:rgba(255,255,255,.55);font-size:11px;letter-spacing:2px">${String(web || '').toUpperCase()}</div>
    </td></tr>
    <tr><td style="height:3px;background:linear-gradient(90deg,#d4af37,#f6e27a,#d4af37)"></td></tr>
    <!-- بدنهٔ پیام (متنِ تایپ‌شدهٔ مدیر) -->
    <tr><td style="background:#ffffff;padding:30px 26px">
      <h2 style="margin:0 0 18px;font-size:17px;color:#062b1d;border-bottom:2px solid #d4af37;padding-bottom:10px">${subject}</h2>
      ${bodyHtml}
    </td></tr>
    <!-- پاورقی: تماس + شبکه‌ها -->
    <tr><td style="background:#062b1d;padding:22px 24px">
      ${socHtml ? `<div style="text-align:center;margin-bottom:14px">${socHtml}</div>` : ''}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="color:#cfd8d3;font-size:11.5px;line-height:2.1">
        <tr><td style="text-align:right">📞 ${phone} &nbsp;|&nbsp; ✉️ ${mail}</td></tr>
        <tr><td style="text-align:right">📍 ${addr}</td></tr>
        <tr><td style="text-align:right">🌐 <a href="https://${web}" style="color:#f6e27a;text-decoration:none">${web}</a></td></tr>
      </table>
      <div style="text-align:center;color:rgba(255,255,255,.3);font-size:9.5px;margin-top:14px;border-top:1px solid rgba(255,255,255,.09);padding-top:12px">این ایمیل به‌صورت یک‌طرفه از سوی ${Br.nameFa || ''} ارسال شده است — لطفاً به آن پاسخ ندهید.</div>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
  }

  const EMAILJS_HOSTS = ['https://api.emailjs.com', 'https://api.eu.emailjs.com'];
  async function sendEmailJS(toEmail, toName, subject, text){
    const c = emailCfg();
    const bodyJSON = JSON.stringify({
      service_id: c.svc, template_id: c.tpl, user_id: c.key,
      template_params: { to_email: toEmail, to_name: toName || '', name: toName || '', subject: subject, message: text, html: buildEmailHtml(subject, text), email: '', time: new Date().toLocaleString('fa-IR'), academy: ((window.GA_BRAND && GA_BRAND.get().nameFa) || '') + ' — ' + ((window.GA_BRAND && (GA_BRAND.get().domain || GA_BRAND.host())) || '') }
    });
    let lastNet = null;
    /* ── تلاش روی هر دو میزبان (US -> EU) تا اگر یکی فیلتر بود دیگری کار کند ── */
    for (const host of EMAILJS_HOSTS){
      let r;
      try {
        r = await fetch(host + '/api/v1.0/email/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bodyJSON });
      } catch(net){ lastNet = net; continue; }
      if (r.ok) return true;
      const body = (await r.text().catch(() => '')).slice(0, 160);
      throw new Error('EmailJS ' + r.status + ': ' + body);
    }
    /* ── دالان دوم: Supabase Edge Function دالان ایمیل ── */
    let edgeCfg = { url: 'https://iultwqtzvrysugfxwshw.supabase.co', key: 'sb_publishable_058vN6QjD4sUC9Mam5izUg__vjKt9d0' };
    try { const o = JSON.parse(localStorage.getItem('ga_cloud_cfg') || 'null'); if (o) { if (o.url) edgeCfg.url = o.url; if (o.key) edgeCfg.key = o.key; } } catch(_){}
    const edge = edgeCfg.url + '/functions/v1/ga-mail';
    try {
      const key = edgeCfg.key;
      /* ga-mail فقط با توکن مدیرِ واردشده کار می‌کند (کلید عمومی کافی نیست) */
      const jwt = (window.GA_AUTH && GA_AUTH.fresh) ? await GA_AUTH.fresh() : null;
      if (!jwt) throw new Error('دالان دوم (ga-mail) پاسخ 401: نشست مدیر پیدا نشد؛ دوباره وارد شوید.');
      const r2 = await fetch(edge, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + jwt, 'apikey': key },
        body: JSON.stringify({ to: toEmail, to_name: toName || '', subject, html: buildEmailHtml(subject, text), text }) });
      if (r2.ok) return true;
      const j2 = await r2.clone().json().catch(() => null);
      if (j2 && j2.err) throw new Error('دالان دوم (ga-mail) پاسخ ' + r2.status + ': ' + j2.err);
      /* CSP_EMAILJS_V1 — پاسخ واقعی سرور پنهان نشود (قبلاً همه‌چیز «خطای شبکه» گزارش می‌شد) */
      throw new Error('دالان دوم (ga-mail) پاسخ ' + r2.status + ': ' + (await r2.text().catch(() => '')).slice(0, 140));
    } catch(e2){
      if (/^دالان دوم/.test(String(e2 && e2.message))) throw e2;
      throw new Error('ارتباط با سرور ایمیل برقرار نشد (EmailJS و دالان دوم). شبکه را عوض کنید یا VPN روشن کنید — اگر باز هم نشد، پیام «محدودیت امنیتی صفحه (CSP)» نیست چون دامنهٔ EmailJS مجاز شده است.');
    }
  }

  /* ── تب ارسال پیام: فرم + انتخاب مخاطب + تاریخچه با وضعیت خواندن هر عضو ── */
  function mgmtMessages(body){
    const users = APP.users.list().filter(u => u && u.active && u.role === 'member'); /* اکانت‌های پنل (برای کانال پنل اعضا) */
    /* 🎯 لیست کامل مخاطبین ← همهٔ بازیکنان «فعال» (چه اکانت پنل داشته باشن چه نه) */
    const S0 = gstate().S;
    const players = (S0 && S0.players || [])
      .filter(p => p[5])  /* فقط فعال */
      .map(p => {
        const pid = p[0];
        const nm = D && D.nameOf ? D.nameOf(pid) : p[1];
        const us = users.find(u => +u.pid === pid);
        return { pid, name: nm, user: us ? us.user : null, email: playerEmailOf({ pid }) };
      });
    let picked = [];  /* آرایه‌ای از ردیف بازیکن*/
    const PKEY = r => String(r.pid);
    const escU = s => esc(String(s || ''));
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">📨</span><h3>ارسال پیام به اعضا</h3><span class="tag">نمایش اجباری روی پنل عضو تا تأیید «خواندم»</span></div>
      <div class="form-section" style="margin-top:12px">📡 کانال ارسال</div>
      <div id="pm-chans" style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 0;align-items:center">
        <button class="btn sm" data-pmch="panel" title="پیام داخل پنل عضو (مثل قبل)">📨 پنل اعضا</button>
        <button class="btn sm ghost" data-pmch="email" title="فقط ایمیل (یک‌طرفه)">📧 فقط ایمیل</button>
        <button class="btn sm ghost" data-pmch="both" title="هم پنل، هم ایمیل">📨+📧 هر دو</button>
        <button class="btn sm ghost" id="pm-eg-btn" title="تنظیمات اتصال ایمیل (یک‌بار)">⚙️</button>
        <span id="pm-estatus" style="font-size:10px;color:var(--muted)"></span>
      </div>
      <div id="pm-emodal" style="display:none;position:fixed;inset:0;background:rgba(2,12,8,.74);backdrop-filter:blur(4px);z-index:999;align-items:center;justify-content:center;padding:18px">
        <div class="glass gold-border" style="max-width:520px;width:100%;max-height:86vh;overflow:auto;padding:18px 16px;position:relative">
          <button id="pm-emclose" class="btn sm ghost" style="position:absolute;top:12px;left:12px;min-width:34px">✕</button>
          <div class="card-head" style="margin-bottom:12px"><span class="ic">📧</span><h3 style="font-size:15px">اتصال EmailJS</h3><span class="tag">یک‌بار و برای همیشه</span></div>
          <div class="field-grid">
            <div><label>Public Key</label><input class="input" id="ec-key" style="width:100%;direction:ltr" placeholder="از دشبورد EmailJS"></div>
            <div><label>Service ID</label><input class="input" id="ec-svc" style="width:100%;direction:ltr" placeholder="service_…"></div>
            <div><label>Template ID</label><input class="input" id="ec-tpl" style="width:100%;direction:ltr" placeholder="template_…"></div>
            <div style="display:flex;align-items:end"><button class="btn" id="ec-save" style="width:100%">💾 ذخیره اتصال</button></div>
          </div>
          <div style="font-size:10.5px;color:var(--muted);margin-top:14px;line-height:2.05;background:rgba(125,211,252,.06);border:1px solid rgba(125,211,252,.25);border-radius:10px;padding:10px 12px">⚙️ <b>راهنما (تکمیل است):</b> سرویس SMTP به Resend (smtp.resend.com • پورت 465 • کاربر resend • رمز کلید re_…) و قالب: From Name=آکادمی گلف پات کلاب • From Email=info@puttclub.ir • To={{to_email}} • Subject={{subject}} • Content=<code>{{{html}}}</code> (سه‌آکولاد — چرا که سربرگ برنددار خودکار اضافه می‌شود). بعد از ذخیره، این پنجره فقط با دکمهٔ ⚙️ باز می‌شود.</div>
          <div style="font-size:10.5px;color:var(--muted);margin-top:10px;line-height:1.95">🎨 <b>سربرگ خودکار:</b> لوگوی آکادمی + نام + تلفن/نشانی/وب + آیکن شبکه‌های اجتماعی — همه از «مدیریت ← رسپشن/تماس» خوانده می‌شوند و به هر ایمیل الصاق می‌گردند؛ شما فقط عنوان و متن می‌نویسید.</div>
        </div>
      </div>
      <div class="field-grid" style="margin-top:12px">
        <div class="span2"><label>عنوان پیام</label><input class="input" id="pm-subject" maxlength="90" style="width:100%" placeholder="مثلاً: تغییر ساعت کلاس پنجشنبه"></div>
        <div class="span2"><label>متن پیام</label><textarea class="input" id="pm-body" rows="5" maxlength="1200" style="width:100%;resize:vertical;line-height:1.9" placeholder="متن پیام برای اعضا… (سربرگ برنددار خودکار به آن اضافه می‌شود)"></textarea></div>
      </div>
      <div class="form-section" style="margin-top:14px">👥 انتخاب مخاطبین</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <button class="btn sm ghost" id="pm-all">☑ انتخاب همه (${D.fa(players.length)} بازیکن)</button>
        <button class="btn sm ghost" id="pm-none">☐ هیچ‌کدام</button>
        <input class="input" id="pm-search" placeholder="🔍 جست‌وجوی عضو (نام یا یوزرنیم)…" style="flex:1;min-width:170px">
      </div>
      <div id="pm-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:7px;margin:10px 0"></div>
      <div id="pm-picked" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;min-height:34px;padding:8px 10px;border:1px dashed var(--line-soft);border-radius:10px;font-size:11.5px"></div>
      <div style="display:flex;gap:10px;margin-top:14px;justify-content:flex-end;align-items:center">
        <span id="pm-count" style="font-size:11.5px;color:var(--muted)"></span>
        <button class="btn" id="pm-send" style="min-width:180px;font-weight:800">📤 ارسال پیام</button>
      </div>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">🗂</span><h3>تاریخچه پیام‌های ارسال‌شده</h3><span class="tag" id="pm-hcount">${D.fa(GA_MSG.load().length)} پیام</span></div>
      <div id="pm-history" style="margin-top:8px;display:grid;gap:8px"></div>
    </div>`;

    function drawList(){
      const q = ($('#pm-search').value || '').trim().toLowerCase();
      const rows = players.filter(r => !q || (r.name + ' ' + (r.user || '') + ' ' + (r.email || '')).toLowerCase().includes(q));
      $('#pm-list').innerHTML = rows.map(r => {
        const on = picked.some(x => PKEY(x) === PKEY(r));
        const badges = (r.user ? `<small title="اکانت پنل دارد">👤</small>` : '') +
                       (r.email ? `<small style="color:#7dd3fc" title="ایمیل: ${escU(r.email)}"> 📧</small>` : `<small style="color:rgba(248,113,113,.55)" title="ایمیل در پروفایل بازیکن ثبت نشده"> ⚡بدون ایمیل</small>`);
        return `<label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;cursor:pointer;border:1px solid ${on ? 'rgba(212,175,55,.55)' : 'var(--line-soft)'};background:${on ? 'rgba(212,175,55,.08)' : 'rgba(255,255,255,.02)'};font-size:12px;transition:.15s" data-pmu="${escU(PKEY(r))}">
          <input type="checkbox" ${on ? 'checked' : ''} style="accent-color:var(--gold);pointer-events:none">
          <span style="flex:1">${escU(r.name)}${r.user ? `<small style="color:var(--muted)"> @${escU(r.user)}</small>` : `<small style="color:var(--muted)"> (بدون یوزر)</small>`} ${badges}</span>
        </label>`;
      }).join('') || '<div style="color:var(--muted);font-size:11.5px;padding:8px">بازیکنی با این جست‌وجو پیدا نشد</div>';
      $$('#pm-list [data-pmu]').forEach(el => el.addEventListener('click', ev => {
        ev.preventDefault();
        const r = players.find(x => PKEY(x) === el.dataset.pmu);
        if (!r) return;
        if (picked.some(x => PKEY(x) === PKEY(r))) picked = picked.filter(x => PKEY(x) !== PKEY(r));
        else picked.push(r);
        drawList(); drawPicked();
      }));
    }
    function drawPicked(){
      const box = $('#pm-picked');
      box.innerHTML = picked.length
        ? `<span style="color:var(--muted)">مخاطبین انتخاب‌شده (${D.fa(picked.length)}):</span>` + picked.map(r =>
            `<span class="chip gold" style="display:inline-flex;align-items:center;gap:6px">${escU(r.name)}${r.email ? ' <small style="color:#7dd3fc">📧</small>' : ''}<b data-pmx="${escU(PKEY(r))}" style="cursor:pointer" title="حذف از مخاطبین">✕</b></span>`).join('')
        : '<span style="color:var(--muted)">هنوز مخاطبی انتخاب نشده — بالا انتخاب کنید (همه / تکی / جست‌وجو)</span>';
      box.querySelectorAll('[data-pmx]').forEach(x => x.addEventListener('click', () => {
        picked = picked.filter(r => PKEY(r) !== x.dataset.pmx); drawList(); drawPicked();
      }));
      const c = $('#pm-count'); if (c) c.textContent = picked.length ? `مجموعاً ${D.fa(picked.length)} مخاطب` : '';
    }
    drawList(); drawPicked();
    $('#pm-search').addEventListener('input', drawList);
    $('#pm-all').addEventListener('click', () => { picked = players.slice(); drawList(); drawPicked(); });
    $('#pm-none').addEventListener('click', () => { picked = []; drawList(); drawPicked(); });

    const fmtAt = iso => `${D.fa(D.isoToShamsi(String(iso).slice(0, 10)))} ${D.fa(new Date(iso).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }))}`;
    function drawHistory(){
      const reads = GA_MSG.reads();
      const arr = GA_MSG.load().slice().sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const hc = $('#pm-hcount'); if (hc) hc.textContent = D.fa(arr.length) + ' پیام';
      $('#pm-history').innerHTML = arr.length ? arr.map(m => {
        const n = (m.targets || []).length;
        const rd = reads[m.id] || {};
        const okN = (m.targets || []).filter(k => rd[k]).length;
        return `<div class="glass" style="padding:11px 14px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;cursor:pointer" data-pmopen="${escU(m.id)}" title="کلیک: لیست کامل مخاطبین و وضعیت خواندن">
            <span style="color:var(--gold-l)">${m.priority === 'urgent' ? '🚨' : '📨'}</span><b style="font-size:13px">${escU(m.subject)}</b>
            <span class="chip dim">${fmtAt(m.createdAt)}</span>
            <span class="chip dim">از: ${escU(m.sender || 'مدیریت')}</span>
            <span style="flex:1"></span>
            <span class="chip blue" title="تعداد مخاطبین">👥 ${D.fa(n)}</span>
            <span class="chip green" title="خوانده‌شده">✓ ${D.fa(okN)}</span>
            <span class="chip ${n - okN ? 'gold' : 'dim'}" title="خوانده‌نشده">● ${D.fa(n - okN)}</span>
          </div>
          <div data-pmd="${escU(m.id)}" style="display:none;margin-top:10px;border-top:1px dashed var(--line-soft);padding-top:10px"></div>
        </div>`;
      }).join('') : '<div style="padding:18px;text-align:center;color:var(--muted);font-size:12.5px">هنوز پیامی ارسال نشده است.</div>';
      $$('#pm-history [data-pmopen]').forEach(el => el.addEventListener('click', () => {
        const m = GA_MSG.load().find(x => x.id === el.dataset.pmopen);
        const d = body.querySelector(`[data-pmd="${CSS.escape(el.dataset.pmopen)}"]`);
        if (!m || !d) return;
        if (d.style.display === 'block'){ d.style.display = 'none'; return; }
        d.style.display = 'block';
        const rd = (GA_MSG.reads() || {})[m.id] || {};
        d.innerHTML = `<div style="font-size:11.5px;color:var(--muted);margin-bottom:8px;line-height:2;white-space:pre-wrap;background:rgba(255,255,255,.02);border-radius:9px;padding:8px 10px">${escU(m.body)}</div>` +
          (m.targets || []).map(k => {
            const u = users.find(x => String(x.user).toLowerCase() === String(k).toLowerCase());
            const at = rd[k];
            return `<div style="display:flex;align-items:center;gap:8px;padding:6px 4px;font-size:12px;border-bottom:1px solid rgba(255,255,255,.04);flex-wrap:wrap">
              <span style="flex:1;min-width:130px">${escU(u ? u.name : k)} <small style="color:var(--muted)">@${escU(k)}</small></span>
              <span class="chip dim">📤 ارسال‌شده</span>
              ${at ? `<span class="chip green">✓ خوانده شد</span><span class="chip dim" style="font-size:10px">${fmtAt(at)}</span>`
                   : `<span class="chip gold">● خوانده نشده</span>`}
            </div>`;
          }).join('') || '<div style="color:var(--muted);font-size:11px">مخاطبی ثبت نشده</div>';
      }));
    }
    drawHistory();

    /* ── انتخاب کانال ارسال ── */
    let chan = 'panel';
    const chanBtns = $$('#pm-chans [data-pmch]');
    function emailStatus(){
      const c = emailCfg();
      const st = $('#pm-estatus'), eg = $('#pm-eg-btn');
      const shown = (chan !== 'panel');
      if (st){ st.style.display = shown ? '' : 'none'; st.innerHTML = c.key && c.svc && c.tpl ? '🔗 <b style="color:#7ee8b8">ایمیل متصل</b> (آماده ارسال برنددار)' : '⚠️ <b style="color:#ffd34d">اتصال ایمیل ناقص</b> — ⚙️ را بزنید'; }
      if (eg) eg.style.display = shown ? '' : 'none';
    }
    function openEmailModal(){
      const c = emailCfg();
      if (c.key) $('#ec-key').value = c.key; if (c.svc) $('#ec-svc').value = c.svc; if (c.tpl) $('#ec-tpl').value = c.tpl;
      $('#pm-emodal').style.display = 'flex';
    }
    function closeEmailModal(){ $('#pm-emodal').style.display = 'none'; emailStatus(); }
    $('#pm-eg-btn').addEventListener('click', openEmailModal);
    $('#pm-emclose').addEventListener('click', closeEmailModal);
    $('#pm-emodal').addEventListener('click', e => { if (e.target.id === 'pm-emodal') closeEmailModal(); });
    function paintChan(){
      chanBtns.forEach(b => { b.classList.toggle('ghost', b.dataset.pmch !== chan); });
      emailStatus();
    }
    chanBtns.forEach(b => b.addEventListener('click', () => { chan = b.dataset.pmch; paintChan(); }));
    { const ec0 = emailCfg(); if (ec0.key) $('#ec-key').value = ec0.key; if (ec0.svc) $('#ec-svc').value = ec0.svc; if (ec0.tpl) $('#ec-tpl').value = ec0.tpl; }
    $('#ec-save').addEventListener('click', () => {
      const c = { key: $('#ec-key').value.trim(), svc: $('#ec-svc').value.trim(), tpl: $('#ec-tpl').value.trim() };
      if (!c.key || !c.svc || !c.tpl){ APP.toast('هر سه مقدار EmailJS لازم است', 'red'); return; }
      saveEmailCfg(c); APP.toast('اتصال ایمیل ذخیره شد ✓', 'green');
    });
    $('#pm-send').addEventListener('click', async () => {
      const subject = ($('#pm-subject').value || '').trim();
      const text = ($('#pm-body').value || '').trim();
      if (!subject){ APP.toast('عنوان پیام را وارد کنید', 'red'); return; }
      if (!text){ APP.toast('متن پیام را وارد کنید', 'red'); return; }
      if (!picked.length){ APP.toast('حداقل یک مخاطب انتخاب کنید', 'red'); return; }
      const cur = APP.currentUser();
      const btn = $('#pm-send'); const txt0 = btn.textContent;
      try {
        /* ── ایمیل یک‌طرفه ── */
        if (chan !== 'panel'){
          const c = emailCfg();
          if (!c.key || !c.svc || !c.tpl){ APP.toast('اول «اتصال EmailJS» را بالا ذخیره کنید', 'red'); btn.textContent = txt0; return; }
          const wMail = picked.map(r => ({ u: r, em: r.email }));
          const noMail = wMail.filter(x => !x.em).map(x => x.u.name);
          const dests = wMail.filter(x => !!x.em);
          if (!dests.length){ APP.toast('هیچ‌کدام از مخاطبین ایمیل ثبت‌شده ندارند — توی «پروفایل بازیکن» ایمیل بگذارید', 'red'); btn.textContent = txt0; return; }
          btn.disabled = true;
          let ok = 0, fail = 0, firstErr = '';
          for (let i = 0; i < dests.length; i++){
            btn.textContent = `📧 ${D.fa(i + 1)}/${D.fa(dests.length)} …`;
            try { await sendEmailJS(dests[i].em, dests[i].u.name, subject, text); ok++; }
            catch(e){ fail++; if (!firstErr) firstErr = String(e.message || e).slice(0, 140); console.warn('email fail for', dests[i].em, e); }
            await new Promise(rs => setTimeout(rs, 400));
          }
          if (noMail.length) APP.toast(`⚠️ ${D.fa(noMail.length)} نفر بدون ایمیل: ${noMail.slice(0,3).join('، ')}${noMail.length > 3 ? '…' : ''}`, 'gold');
          if (fail > 0 && firstErr){
            APP.toast(`📧 خطا: ${firstErr}`, 'red');
            if (/template not found|Template ID/i.test(firstErr)) APP.toast('💡 Template ID اشتباه است — معمولاً با «template_» (بـ s نه) شروع می‌شود — ⚙️ را بزنید و اصلاحش کنید', 'gold');
          } else {
            APP.toast(`📧 ایمیل: ${D.fa(ok)} موفق${fail ? ' • ' + D.fa(fail) + ' ناموفق' : ''}`, fail ? 'gold' : 'green');
          }
        }
        /* ── پنل اعضا: فقط آن‌هایی که اکانت پنل دارند ── */
        if (chan !== 'email'){
          const wUser = picked.filter(r => !!r.user);
          const noUser = picked.filter(r => !r.user);
          if (noUser.length) APP.toast(`⚠️ ${D.fa(noUser.length)} بازیکن بدون اکانت پنل: ${noUser.slice(0,3).map(r=>r.name).join('، ')}${noUser.length > 3 ? '…' : ''} — پیام به پنلشان نمی‌رسد`, 'gold');
          if (!wUser.length){ APP.toast('هیچ‌کدام از مخاطبین اکانت پنل ندارند', 'red'); btn.textContent = txt0; btn.disabled = false; return; }
          const msg = {
            id: 'm' + Date.now().toString(36),
            subject, body: text,
            sender: APP.users.label(cur),
            senderUser: cur,
            createdAt: new Date().toISOString(),
            targets: wUser.map(r => String(r.user).toLowerCase()),
            channel: chan === 'panel' ? 'popup' : 'popup+email', priority: 'normal', scheduleAt: null, groupKey: null,
          };
          const list = GA_MSG.load(); list.push(msg); GA_MSG.save(list);
          if (chan === 'panel') APP.toast(`پیام «${subject}» برای ${D.fa(wUser.length)} عضو ارسال شد 📨`, 'green');
        }
        $('#pm-subject').value = ''; $('#pm-body').value = ''; picked = [];
        drawList(); drawPicked(); drawHistory();
      } finally { btn.disabled = false; btn.textContent = txt0; }
    });
  }

  function editNationalPlaces(t,after){
    const res=D.loadResults()[t[0]];
    if(!res) return;
    const peers=(res.participants || []).map(pid => ({id:String(+pid),name:D.nameOf(+pid)}));
    (res.free || []).forEach(n => peers.push({id:'free:'+n,name:n+' — آزاد'}));
    const places=D.nationalPlaces(t,res),top={};
    Object.keys(places).forEach(id => top[places[id]]=id);
    const modal=document.createElement('div');modal.id='modal-national-places';modal.className='modal open';modal.style.zIndex='9600';
    modal.innerHTML=`<section class="glass gold-border" role="dialog" aria-modal="true" aria-labelledby="np-title" style="width:min(620px,96vw);padding:22px;max-height:90dvh;overflow:auto">
      <h3 id="np-title">مقام‌های رسمی کشوری — ${esc(t[1])}</h3>
      <p style="font-size:12px;line-height:2;color:var(--muted)">مقام اول تا پنجم هرکدام یک افتخار مستقل برای مسیر رنک هستند. مقام‌های ثبت‌نشده را خالی بگذارید؛ حدس زده نمی‌شوند. این ویرایش نتیجهٔ رسمی را تغییر می‌دهد؛ امتیازها همچنان طبق جوایز فعلی مسابقه‌اند.</p>
      <div class="field-grid" style="margin-top:14px">${AV.NATIONAL_FIELDS.map(f => `<div><label for="np-${f.place}">${esc(f.label)}</label><select class="sel" id="np-${f.place}" style="width:100%"><option value="">ثبت نشده</option>${peers.map(p => `<option value="${esc(p.id)}" ${top[f.place]===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>`).join('')}</div>
      <p id="np-error" role="alert" class="honor-req-error" hidden></p>
      <div style="display:flex;gap:10px;margin-top:16px"><button type="button" class="btn sm" id="np-save">ذخیرهٔ مقام‌ها</button><button type="button" class="btn sm ghost" id="np-close">بستن</button></div>
    </section>`;
    document.body.appendChild(modal);
    const close=() => modal.remove();$('#np-close',modal).onclick=close;
    modal.addEventListener('click',e => {if(e.target===modal) close();});modal.addEventListener('keydown',e => {if(e.key==='Escape') close();});
    $('#np-save',modal).onclick=() => {
      const next={},used=new Set();let duplicate=false;
      AV.NATIONAL_FIELDS.forEach(f => {
        const v=$('#np-'+f.place,modal).value;if(!v) return;
        if(used.has(v)) duplicate=true;used.add(v);next[f.place]=v.startsWith('free:') ? v : +v;
      });
      if(duplicate){const err=$('#np-error',modal);err.hidden=false;err.textContent='یک بازیکن نمی‌تواند هم‌زمان دو مقام داشته باشد.';return;}
      // Empty slots are explicit so a cleared official place is not inferred again from old cards.
      for(let p=1;p<=5;p++) if(next[p]===undefined) next[p]=null;
      const all=D.loadResults();if(!all[t[0]]) return;all[t[0]].top=next;D.saveResults(all);APP.reloadData();
      APP.toast('مقام‌های کشوری و سابقهٔ رنک به‌روز شدند ✓','green');close();if(after) after();
    };
    $('#np-1',modal).focus();
  }

  function mgmtResults(body){
    const S = gstate().S;
    const results = D.loadResults();
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">⛳</span><h3>مسابقات باز</h3><span class="tag">ثبت شرکت‌کنندگان + نفرات برتر + امتیاز خودکار</span></div>
      <div id="mr-tours" style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px"></div>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">📋</span><h3>نتایج ثبت‌شده</h3><span class="tag">${D.fa(Object.keys(results).filter(k => results[k] && results[k].endedAt).length)} مسابقهٔ ثبت نهایی</span></div>
      <div id="mr-list" style="margin-top:8px"></div>
    </div>`;

    // ── ۱) لیست همهٔ مسابقات با دکمهٔ نتایج ──
    const toursBox = $('#mr-tours');
    /* RESULTS_SPLIT_V2 — بازگشت به رفتار موردانتظار کاربر:
       • کادر بالا فقط مسابقاتِ «باز» (بدون endedAt) را نشان می‌دهد؛
       • هر مسابقه‌ای که «ثبت نهایی» شود از این کادر خارج و فقط در «نتایج ثبت‌شده» پایین می‌آید.
       علت باگ قبلی: در نسخهٔ 8c09e9c برای رفع «مسابقه‌ام غیب شد» همهٔ مسابقات را در کادر بالا
       گذاشتم و شرط فیلتر را برداشتم؛ نتیجه این شد که بسته‌ها دو جا دیده می‌شدند. */
    const _closed = t => !!(results[t[0]] && results[t[0]].endedAt);
    const openTours = S.tournaments.filter(t => !_closed(t));
    const closedTours = S.tournaments.filter(_closed);
    /* در جریان = نتیجه دارد ولی بسته نشده → اول؛ بعد مسابقات دست‌نخورده */
    openTours.sort((a, b) => (results[b[0]] ? 1 : 0) - (results[a[0]] ? 1 : 0));
    toursBox.innerHTML = openTours.length ? openTours.map(t => {
      const pr = D.prizesOf(t);
      const j = D.jalaliInfo(D.dateFrom(t[5]));
      const has = results[t[0]];
      const done = !!(has && has.endedAt);
      return `<div class="mr-tour-card ${has?'done':''}" data-tour="${t[0]}" style="${done?'opacity:.92':''}">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <b>${esc(t[1])}</b>
          <span class="chip ${done?'green':has?'gold':'gold'}">${done?'🏁 ثبت نهایی شده':has?'ثبت شده ✓':'بدون نتیجه'}</span>
        </div>
        <div style="font-size:10.5px;color:var(--muted);margin-top:4px">${D.fa(j.dd)} ${j.monthFa} • ${D.isMiniTour && D.isMiniTour(t) ? ('⛳ مینی گلف • ' + D.fa(t[4]) + ' حفره') : ('سطح ' + D.fa(t[2]) + ' • ' + esc(D.COURSE_NAME[t[3]]||'—'))}${has ? ` • 👥 ${D.fa((has.participants||[]).length + (has.free||[]).length)} نفر${(has.free||[]).length ? ' (' + D.fa(has.free.length) + ' آزاد)' : ''}` : ''}</div>
        <div style="font-size:10px;color:var(--muted);margin-top:3px">${PC_MEDALS.html(1)}${D.fa(pr[0])} ${PC_MEDALS.html(2)}${D.fa(pr[1])} ${PC_MEDALS.html(3)}${D.fa(pr[2])} 🎟${D.fa(pr[3])}</div>
        <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
          <button class="btn sm" data-mrset="${t[0]}">👥 انتخاب شرکت‌کنندگان</button>
          <button class="btn sm ghost" data-mrcard="${t[0]}" title="نمایش اسکورکارت مسابقه">📋 اسکورکارت</button>
          <button class="btn sm ghost" data-mrreport="${t[0]}" title="گزارش و رتبه‌بندی مسابقه">🏁 گزارش</button>
          <button class="btn sm" data-mrstory2="${t[0]}" title="عکس استوری اینستاگرام (۱۰۸۰×۱۹۲۰)" style="background:linear-gradient(135deg,#d62976,#fa7e1e);color:#fff;font-weight:800;font-size:10px;padding:4px 9px">📱 استوری</button>
          ${has ? `<button class="btn sm danger" data-mrdel="${t[0]}">🗑</button>` : ''}
        </div>
      </div>`;
    }).join('') : `<div style="color:var(--muted);font-size:12.5px;padding:10px;line-height:1.9">
        ${closedTours.length
          ? `✔ همهٔ ${D.fa(closedTours.length)} مسابقه ثبت نهایی شده‌اند و در بخش «نتایج ثبت‌شده» پایین هستند.<br>برای مسابقهٔ جدید، از تب «مسابقات» یکی بسازید.`
          : 'هنوز مسابقه‌ای وجود ندارد — از تب «مسابقات» یکی بسازید.'}
      </div>`;
    $$('#mr-tours [data-mrset]').forEach(b => b.addEventListener('click', () => {
      const t = S.tournaments.find(x => x[0] === +b.dataset.mrset);
      if (t) openParticipantsModal(t, () => { APP.go('mgmt'); mgmtTab = 'results'; });
    }));
    $$('#mr-tours [data-mrcard]').forEach(b => b.addEventListener('click', () => {
      const t = S.tournaments.find(x => x[0] === +b.dataset.mrcard);
      if (t) openScoreWizard(t);
    }));
    $$('#mr-tours [data-mrreport]').forEach(b => b.addEventListener('click', () => {
      const t = S.tournaments.find(x => x[0] === +b.dataset.mrreport);
      if (t) tourReport(t, () => { APP.go('mgmt'); mgmtTab = 'results'; });
    }));
    $$('#mr-tours [data-mrstory2]').forEach(b => b.addEventListener('click', () => {
      const t = S.tournaments.find(x => x[0] === +b.dataset.mrstory2);
      if (t) storyReportPng(t, b);
    }));
    $$('#mr-tours [data-mrdel]').forEach(b => b.addEventListener('click', () => {
      const r = D.loadResults(); delete r[+b.dataset.mrdel]; D.saveResults(r); APP.reloadData(); APP.go('mgmt'); mgmtTab='results'; APP.toast('نتیجه حذف شد 🗑','orange');
    }));

    // ── ۳) نمایش نتایج ثبت‌شده ──
    renderSavedResults();
    function renderSavedResults(){
      const r = D.loadResults();
      /* RESULTS_SPLIT_V2: «نتایج ثبت‌شده» فقط مسابقات بسته (endedAt) را نشان می‌دهد.
         مسابقهٔ در جریان (نتیجه دارد ولی بسته نشده) بالای صفحه، در کادر «مسابقات باز» است —
         یک مسابقه هرگز هم بالا و هم پایین دیده نمی‌شود. */
      const keys = Object.keys(r).filter(k => r[k] && r[k].endedAt);
      $('#mr-list').innerHTML = keys.length ? keys.map(tid => {
        const t = S.tournaments.find(x => x[0] === +tid);
        if (!t) return '';
        const pr = D.prizesOf(t);
        const res = r[tid]; const top = res.top || {};
        const fmtT = iso => { try { if (!iso) return '—'; const d = new Date(iso); return D.fa(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')); } catch(e){ return '—'; } };
        const tDate = D.isoToShamsi ? D.fa(D.isoToShamsi(String(t[5] || '').slice(0, 10))) : '—';
        return `<div style="background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.07);border-radius:12px;padding:10px 13px;margin-bottom:8px;display:flex;align-items:center;gap:9px;flex-wrap:wrap;font-size:11.5px">
          <b style="font-size:12.5px">${esc(t[1])}</b>
          <span class="chip dim">👥 ${D.fa((res.participants || []).length + (res.free || []).length)} شرکت‌کننده${(res.free || []).length ? ` +${D.fa(res.free.length)} آزاد` : ''}</span>
          <span class="chip dim">📅 ${tDate}</span>
          <span class="chip dim">🕒 شروع ${fmtT(res.startedAt)}</span>
          <span class="chip gold">🏁 پایان ${fmtT(res.endedAt)}</span>
          <span style="flex:1"></span>
          <button class="btn sm ghost" data-mrscard="${tid}" title="نمایش/ویرایش اسکورکارت مسابقه">📋 اسکورکارت</button>
          <button class="btn sm ghost" data-mrrep="${tid}" title="گزارش مسابقه + جریمه/حذف بازیکن">✏️ ویرایش</button>
          ${+t[2] === 1 ? `<button class="btn sm ghost" data-mrnational="${tid}">🏅 مقام‌های ۱ تا ۵ کشوری</button>` : ''}
          <button class="btn sm" data-mrstory="${tid}" title="عکس استوری اینستاگرام (۱۰۸۰×۱۹۲۰) — دانلود/اشتراک" style="background:linear-gradient(135deg,#d62976,#fa7e1e);color:#fff;font-weight:800;font-size:10px;padding:4px 9px">📱 استوری</button>
          <button class="btn sm ghost" data-mrreopen="${tid}" title="این مسابقه را دوباره «باز» می‌کند تا بتوانید روزهای بعدی را اضافه کنید — کارت‌ها و نتایج دست نمی‌خورند" style="font-size:10px;padding:4px 9px">🔓 باز کردن مجدد</button>
        </div>`;
      }).join('') : `<div style="color:var(--muted);font-size:12.5px;padding:8px;line-height:1.9">
        هنوز مسابقه‌ای «ثبت نهایی» نشده است.<br>
        مسابقاتی که نتیجه دارند ولی هنوز بسته نشده‌اند، در کادر «مسابقات باز» بالا هستند — با دکمهٔ «🏁 ثبت نهایی مسابقه» بسته می‌شوند و به اینجا می‌آیند.
      </div>`;
      $$('#mr-list [data-mrnational]').forEach(b => b.addEventListener('click', () => {
        const t=S.tournaments.find(x => +x[0] === +b.dataset.mrnational);
        if(t) editNationalPlaces(t,renderSavedResults);
      }));
      $$('#mr-list [data-mrscard]').forEach(b => b.addEventListener('click', () => {
        const t = S.tournaments.find(x => +x[0] === +b.dataset.mrscard);
        if (t) openScoreWizard(t);
      }));
      $$('#mr-list [data-mrrep]').forEach(b => b.addEventListener('click', () => {
        const t = S.tournaments.find(x => x[0] === +b.dataset.mrrep);
        if (t) tourReport(t, () => { renderSavedResults(); });
      }));
      $$('#mr-list [data-mrreopen]').forEach(b => b.addEventListener('click', () => {
        const t = S.tournaments.find(x => x[0] === +b.dataset.mrreopen);
        if (!t) return;
        confirmPop({
          title: '🔓 باز کردن مجدد مسابقه',
          itemName: t[1] || 'این مسابقه',
          body: 'مسابقه به «مسابقات باز» برمی‌گردد و می‌توانید روزهای بعدی را اضافه کنید. کارت‌های اسکور، شرکت‌کنندگان و رتبه‌ها دست نمی‌خورند؛ فقط برچسب «پایان» برداشته می‌شود. هر وقت خواستید دوباره «ثبت نهایی» بزنید.',
          danger: false,
          confirmLabel: 'بله، بازش کن',
          onYes: () => {
            if (reopenTournament(t)){
              APP.reloadData();
              APP.toast(`🔓 «${t[1]}» دوباره باز شد — در «مسابقات باز» است`, 'green');
              renderSavedResults();
            } else APP.toast('این مسابقه از قبل باز است', 'orange');
          },
        });
      }));
      $$('#mr-list [data-mrstory]').forEach(b => b.addEventListener('click', () => {
        const t = S.tournaments.find(x => x[0] === +b.dataset.mrstory);
        if (t) storyReportPng(t, b);
      }));
    }
  }

  /* ── تب تماس با ما (ویرایش اطلاعات تماس صفحهٔ اصلی) ── */
  /* ── 🛎️ تب رسپشن: ویرایش همهٔ بخش‌های پنل رسپشن صفحهٔ ورود ── */
  function mgmtReception(body){
    const si = getSiteInfo();
    const rc = si.reception || {};
    const area = (id, ic, label, val, ph, tip) => `
    <div class="glass" style="margin-bottom:12px">
      <div class="card-head"><span class="ic">${ic}</span><h3>${label}</h3><span class="tag">${val ? 'متن سفارشی فعال ✔' : 'پیش‌فرض سایت'}</span></div>
      ${tip ? `<div style="font-size:10.5px;color:var(--muted);margin:2px 0 6px">${tip}</div>` : ''}
      <textarea class="input" id="${id}" rows="${val ? Math.min(12, val.split('\n').length + 2) : 5}" style="width:100%;line-height:2" placeholder="${ph}">${esc(val || '')}</textarea>
    </div>`;
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">🛎️</span><h3>${esc(L('admin.reception','رسپشن'))} — محتوای صفحهٔ ورود</h3><span class="tag">فوری در سایت اعمال می‌شود</span></div>

      <button class="btn sm" id="rcp-save" style="margin-top:12px">💾 ذخیرهٔ همهٔ بخش‌های رسپشن</button>
    </div>
    ${area('rcp-intro','🏛️', 'معرفی (خوش‌آمد)', si.info.intro, 'خالی = متن معرفی فعلی سایت', 'در تب‌های «معرفی» رسپشن و «اطلاعات» نمایش داده می‌شود')}
    ${area('rcp-signup','📝', 'ثبت‌نام', rc.signup, 'خالی = متن راهنمای ثبت‌نام فعلی', '')}
    ${area('rcp-courses','🎓', 'دوره‌ها', rc.courses, 'خالی = لیست خودکار دوره‌های تعریف‌شده در تب «دوره‌ها»', 'اگر بنویسی، لیست خودکار دوره‌ها نمایش داده نمی‌شود و همین متن می‌آید')}
    ${area('rcp-tuition','💰', 'شهریه', rc.tuition, 'خالی = جدول پیش‌فرض شهریه', '')}
    ${area('rcp-rules','📜', 'قوانین', rc.rules, 'خالی = قوانین پیش‌فرض آکادمی', '')}
    <div class="glass" style="margin-bottom:12px">
      <div class="card-head"><span class="ic">📞</span><h3>تماس با ما</h3><span class="tag">با تب «تماس با ما» یکسان است</span></div>
      <div class="field-grid" style="margin-top:10px">
        <div><label>📞 تلفن</label><input class="input" id="rcp-phone" value="${esc(si.contact.phone)}" style="width:100%;direction:ltr"></div>
        <div><label>✉️ ایمیل</label><input class="input" id="rcp-email" value="${esc(si.contact.email)}" style="width:100%;direction:ltr"></div>
        <div class="span2"><label>📍 آدرس</label><input class="input" id="rcp-address" value="${esc(si.contact.address)}" style="width:100%"></div>
        <div><label>🌐 وب‌سایت</label><input class="input" id="rcp-website" value="${esc(si.contact.website)}" style="width:100%;direction:ltr"></div>
        <div class="span2" id="rcp-social-host"></div>
        <div><label>⏰ ساعت پاسخ‌گویی</label><input class="input" id="rcp-hours" value="${esc(si.contact.hours)}" style="width:100%"></div>
      </div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px">
      <button class="btn sm" id="rcp-save2" style="background:linear-gradient(135deg,#1ebb8a,#15996f);font-weight:800">💾 ذخیرهٔ همهٔ بخش‌های رسپشن</button>
    </div>`;
    bindSocialEditor($('#rcp-social-host'), si.contact);
    const save = () => {
      const si2 = getSiteInfo();
      const _rsoc = $('#rcp-social-host') && $('#rcp-social-host')._socGet ? $('#rcp-social-host')._socGet() : [];
      si2.info.intro = $('#rcp-intro').value.trim();
      si2.reception = {
        signup: $('#rcp-signup').value.trim(),
        courses: $('#rcp-courses').value.trim(),
        tuition: $('#rcp-tuition').value.trim(),
        rules: $('#rcp-rules').value.trim(),
      };
      si2.contact = {
        phone: $('#rcp-phone').value.trim(), email: $('#rcp-email').value.trim(),
        address: $('#rcp-address').value.trim(), website: $('#rcp-website').value.trim(),
        social: socialsFaText(_rsoc) || si2.contact.social, socials: _rsoc, hours: $('#rcp-hours').value.trim(), qr: si2.contact.qr,
      };
      if (!si2.info.intro) delete si2.info.intro; /* خالی → پیش‌فرض فایل */
      saveSiteInfo(si2);
      APP.toast('محتوای رسپشن ذخیره شد — صفحهٔ ورود هم‌اکنون همین را نشان می‌دهد ✓', 'green');
      mgmtReception(body);
    };
    $('#rcp-save').addEventListener('click', save);
    $('#rcp-save2').addEventListener('click', save);
  }

  function mgmtContact(body){
    const si = getSiteInfo();
    const c = si.contact;
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">📞</span><h3>اطلاعات ${esc(L('admin.contact','تماس با ما'))}</h3><span class="tag">نمایش در صفحهٔ اصلی</span></div>
      <div class="sub-note" style="font-size:11.5px;color:var(--muted);margin-top:6px;line-height:1.9">
        این اطلاعات در صفحهٔ اصلی (پنل «📞 ${esc(L('landing.contact','تماس با ما'))}») و ${esc(L('landing.reception','رسپشن'))} نمایش داده می‌شود — هر جا ویرایش کنید، همان‌جا به‌روز می‌شود.
      </div>
      <div class="field-grid" style="margin-top:12px">
        <div><label>📞 تلفن</label><input class="input" id="ct-phone" value="${esc(c.phone)}" style="width:100%;direction:ltr"></div>
        <div><label>✉️ ایمیل</label><input class="input" id="ct-email" value="${esc(c.email)}" style="width:100%;direction:ltr"></div>
        <div class="span2"><label>📍 آدرس</label><input class="input" id="ct-address" value="${esc(c.address)}" style="width:100%"></div>
        <div><label>🌐 وب‌سایت</label><input class="input" id="ct-website" value="${esc(c.website)}" style="width:100%;direction:ltr"></div>
        <div class="span2" id="ct-social-host"></div>
        <div><label>⏰ ساعت پاسخ‌گویی</label><input class="input" id="ct-hours" value="${esc(c.hours)}" style="width:100%"></div>
        <div><label>🔗 لینک QR (آدرس صفحهٔ تماس)</label><input class="input" id="ct-qr" value="${esc(c.qr)}" style="width:100%;direction:ltr"></div>
      </div>
      <button class="btn sm" id="ct-save" style="margin-top:16px">💾 ذخیرهٔ اطلاعات تماس</button>
    </div>`;
    bindSocialEditor($('#ct-social-host'), c);
    $('#ct-save').addEventListener('click', () => {
      const si = getSiteInfo();
      si.contact = {
        phone: $('#ct-phone').value.trim(), email: $('#ct-email').value.trim(),
        address: $('#ct-address').value.trim(), website: $('#ct-website').value.trim(),
        social: si.contact.social, hours: $('#ct-hours').value.trim(), qr: $('#ct-qr').value.trim() || SITE_DEFAULTS.contact.qr,
      };
      const _cs = $('#ct-social-host') && $('#ct-social-host')._socGet ? $('#ct-social-host')._socGet() : [];
      si.contact.socials = _cs;
      si.contact.social = socialsFaText(_cs) || si.contact.social;
      saveSiteInfo(si);
      APP.toast('اطلاعات تماس ذخیره شد — از این به بعد در صفحهٔ اصلی خوانده می‌شود ✓', 'green');
    });
  }

  /* ── تب اطلاعات (معرفی آکادمی صفحهٔ اصلی) ── */
  function mgmtInfo(body){
    const si = getSiteInfo();
    const i = si.info;
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">ℹ️</span><h3>${esc(L('admin.info','اطلاعات'))} و معرفی آکادمی</h3><span class="tag">نمایش در صفحهٔ اصلی</span></div>
      <div class="sub-note" style="font-size:11.5px;color:var(--muted);margin-top:6px;line-height:1.9">
        متن معرفی و مشخصات در پنل «ℹ️ ${esc(L('landing.info','اطلاعات'))}» صفحهٔ اصلی نمایش داده می‌شود — بعد از ذخیره، همان لحظه به‌روز می‌شود.
      </div>
      <div style="margin-top:12px">
        <label>📝 متن معرفی آکادمی</label>
        <textarea class="input" id="in-intro" rows="6" style="width:100%;margin-top:6px;resize:vertical;line-height:1.9">${esc(i.intro)}</textarea>
      </div>
      <div class="field-grid" style="margin-top:12px">
        <div><label>📍 آدرس</label><input class="input" id="in-address" value="${esc(i.address)}" style="width:100%"></div>
        <div><label>⏰ ساعات کاری</label><input class="input" id="in-hours" value="${esc(i.hours)}" style="width:100%"></div>
      </div>
      <button class="btn sm" id="in-save" style="margin-top:16px">💾 ذخیرهٔ اطلاعات</button>
    </div>`;
    $('#in-save').addEventListener('click', () => {
      const si = getSiteInfo();
      si.info = {
        intro: $('#in-intro').value.trim(), address: $('#in-address').value.trim(), hours: $('#in-hours').value.trim(),
      };
      saveSiteInfo(si);
      APP.toast('اطلاعات آکادمی ذخیره شد — صفحهٔ اصلی به‌روز شد ✓', 'green');
    });
  }

  /* ── صفحهٔ مستقل یوزها (فقط مدیر اصلی) ── */
  function pageUsers(){
    if (!requireMainPage('یوزرها')) return;
    const v = $('#view');
    v.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:18px">
      <div class="card-head"><span class="ic">🔐</span><h3>${esc(L('nav.users','یوزرها'))} — مدیریت دسترسی‌ها</h3><span class="tag">Admin PRO</span>
        <button class="btn sm ghost" id="us-back" style="margin-right:auto">← ${esc(L('nav.mgmt','پنل مدیریت'))}</button>
      </div>
    </div>
    <div id="mgmt-body"></div>`;
    const back = v.querySelector('#us-back');
    if (back) back.addEventListener('click', () => { window.APP.go('mgmt'); mgmtTab = 'players'; });
    mgmtUsers($('#mgmt-body'));
  }

  /* ── تب یوزها (فقط مدیر اصلی) ── */
  function mgmtUsers(body){
    const U = (window.APP && window.APP.users) ? window.APP.users : null;
    if (!U || !U.isMain(window.APP.currentUser())){
      body.innerHTML = `
      <div class="glass" style="padding:34px;text-align:center;color:var(--muted)">
        🔐 مدیریت ${esc(L('nav.users','یوزرها'))} فقط در اختیار <b style="color:var(--gold-l)">مدیر اصلی آکادمی</b> است.<br>
        <span style="font-size:11.5px">برای دسترسی، با یوزر اصلی (admin) وارد شوید.</span>
      </div>`;
      return;
    }
    let users = U.list();
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">🔐</span><h3>${esc(L('admin.users','یوزرها'))} — دسترسی‌ها</h3><span class="tag">فقط مدیر اصلی</span></div>
      <div class="sub-note" style="font-size:11.5px;color:var(--muted);margin-top:6px;line-height:1.9">
        دو سطح دسترسی: <b style="color:var(--gold-l)">مدیر</b> (دسترسی کامل به پلن مدیریت و همهٔ بخش‌ها) و
        <b style="color:var(--green-l)">عضو</b> (فقط بخش ویژهٔ اعضا — بدون هیچ ابزار ویرایشی).<br>
      </div>
      <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
        <button class="btn sm" id="us-add">➕ یوزر جدید</button>
        <button class="btn sm ghost" id="us-sync">👥 ساخت یوزر برای همهٔ اعضا (همگام‌سازی)</button>
        <span style="color:var(--muted);font-size:11.5px;align-self:center">${D.fa(users.length)} یوزر ثبت شده</span>
        <button class="btn sm ghost" id="us-reload" title="خواندن دوبارهٔ فهرست از سرور">⟳ تازه‌سازی از سرور</button>
      </div>
      <div id="us-cloud" class="sub-note" style="font-size:11px;color:var(--muted);margin-top:10px;line-height:1.9"></div>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">👤</span><h3>لیست ${esc(L('nav.users','یوزرها'))}</h3><span class="tag">مدیر / عضو</span></div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px;line-height:1.8">
        نامِ هر عضو از <b style="color:var(--gold-l)">پروندهٔ بازیکن</b> خوانده می‌شود — همان نامی که در «بازیکنان» (و ادمین‌پنل) ویرایش می‌کنید. ویرایش نام از همین صفحه هم همان پرونده را عوض می‌کند.
      </div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr>
        <th>#</th><th>نام</th><th>یوزر</th><th>رمز</th><th>نقش / دسترسی</th><th>پلن</th><th>اشتراک</th><th>وضعیت</th><th>عملیات</th>
      </tr></thead><tbody id="us-rows"></tbody></table></div>
    </div>
    <div id="us-modal"></div>`;
    function cloudNote(){
      const el = $('#us-cloud'); if (!el) return;
      const A = window.GA_AUTH && GA_AUTH.accounts;
      if (!A){ el.innerHTML = ''; return; }
      const e = A.error();
      el.innerHTML = '☁️ حساب‌ها روی سرور (Supabase Auth) نگه‌داری می‌شوند و روی همهٔ دستگاه‌ها یکسان‌اند؛ رمزها فقط به‌صورت هش در سرورند و قابل نمایش نیستند — برای تعیین رمز جدید از «🔑 یوزر و رمز» استفاده کنید (حداقل ۸ نویسه).'
        + (A.pending() ? ' <b style="color:var(--gold-l)">در حال ذخیره در سرور…</b>' : '')
        + (e ? '<br><b style="color:#ff8a80">خطای سرور: ' + esc(e) + '</b>' : (!A.loaded() ? '<br><b style="color:#ff8a80">فهرست حساب‌ها از سرور خوانده نشد.</b>' : ''));
    }
    function render(){
      const rows = U.list();
      cloudNote();
      $('#us-rows').innerHTML = rows.map(u => `
        <tr class="${u.active ? '' : 'off-row'}">
          <td class="num">${D.fa(u.id)}</td>
          <td><b>${esc(u.main ? (u.name || u.user) : (nameOfUserRec(u) || u.name || u.user))}</b> ${u.main ? '<span class="chip gold">مدیر اصلی</span>' : ''}${
            !u.main && u.pid && nameOfUserRec(u) && u.name && nameOfUserRec(u) !== u.name
              ? `<div style="font-size:10px;color:var(--muted)" title="نامِ ثبت‌شده روی حساب">حساب: ${esc(u.name)}</div>` : ''}</td>
          <td style="direction:ltr" class="num">${esc(u.user)}</td>
          <td><code aria-label="رمز ذخیره‌شده" title="برای تغییر رمز از دکمهٔ یوزر و رمز استفاده کنید" style="direction:ltr;background:rgba(255,255,255,.06);padding:3px 8px;border-radius:8px;font-size:12px">••••••••</code></td>
          <td>
            ${u.main ? '<span class="chip gold">مدیر (ثابت)</span>' : `
            <select class="sel us-role" data-id="${u.id}" style="padding:4px 8px;font-size:11.5px">
              <option value="admin" ${u.role==='admin'?'selected':''}>👑 مدیر</option>
              <option value="member" ${u.role==='member'?'selected':''}>👤 عضو</option>
            </select>`}
          </td>
          <td>${(window.GA_SUB ? (function(){ if(GA_SUB.isStaff && GA_SUB.isStaff(u.user)) return '<b style="color:var(--gold-l)">فعال</b>'; var v=GA_SUB.view(u.user); return v ? '<b style="color:var(--gold-l)">'+esc(v.nameEn)+'</b>' : '—'; })() : '—')}</td>
          <td>${(window.GA_SUB ? (function(){ if(GA_SUB.isStaff && GA_SUB.isStaff(u.user)) return '<span class="chip green">فعال</span>'; var v=GA_SUB.view(u.user); if(!v||!v.sub) return '—';
            return '<span class="chip '+(v.on?'green':'red')+'">'+esc(v.statusFa)+'</span><div class="muted-sm">'+(v.days<0 ? (D.fa(Math.abs(v.days))+' روز گذشته') : (D.fa(v.days)+' روز'))+' · '+esc(v.endFa)+'</div>'; })() : '—')}</td>
          <td>${u.main ? '<span class="chip green">فعال</span>' : `
            <label class="switch"><input type="checkbox" class="us-act" data-id="${u.id}" ${u.active?'checked':''}><span class="trk"></span></label>`}</td>
          <td><div class="row-actions">
            <button class="btn sm ghost" data-sub="${esc(u.user)}">💳 ثبت اشتراک</button>
            <button class="btn sm ghost" data-subst="${esc(u.user)}">📋 وضعیت اشتراک</button>
            <button class="btn sm ghost" data-pw="${u.id}" ${u.main?'disabled':''}>🔑 یوزر و رمز</button>
            ${u.main ? '' : `<button class="btn sm danger" data-del="${u.id}">🗑</button>`}
          </div></td>
        </tr>`).join('');
      // رویدادها
      $$('#us-rows .us-role').forEach(sel => sel.addEventListener('change', () => {
        const id = +sel.dataset.id, role = sel.value;
        const a = U.list(); const u = a.find(x => x.id === id);
        if (!u || u.main) return;
        if (u.user === window.APP.currentUser()){ APP.toast('نمی‌توانید دسترسی یوزرِ واردشده را تغییر دهید', 'red'); return; }
        u.role = role;
        U.save(a);
        APP.toast('دسترسی «' + u.name + '» به «' + (role === 'admin' ? 'مدیر' : 'عضو') + '» تغییر کرد ✓', 'green');
      }));
      $$('#us-rows .us-act').forEach(ch => ch.addEventListener('change', () => {
        const id = +ch.dataset.id;
        const a = U.list(); const u = a.find(x => x.id === id);
        if (!u || u.main) return;
        if (u.user === window.APP.currentUser()){ APP.toast('نمی‌توانید یوزر واردشده را غیرفعال کنید', 'red'); ch.checked = true; return; }
        u.active = ch.checked;
        U.save(a);
        syncUserToPlayer(u);
        APP.toast((u.active ? 'یوزر «' + u.name + '» فعال شد ✓' : 'یوزر «' + u.name + '» غیرفعال شد ⛔ — دیگر نمی‌تواند وارد شود'), u.active ? 'green' : 'orange');
      }));
      $$('#us-rows [data-pw]').forEach(b => b.addEventListener('click', () => pwModal(+b.dataset.pw)));
      $$('#us-rows [data-sub]').forEach(b => b.addEventListener('click', () => openSubModal(b.dataset.sub, render, { mode:'create' })));
      $$('#us-rows [data-subst]').forEach(b => b.addEventListener('click', () => openSubStatusModal(b.dataset.subst, render)));
      $$('#us-rows [data-del]').forEach(b => b.addEventListener('click', () => {
        const id = +b.dataset.del;
        const a = U.list(); const u = a.find(x => x.id === id);
        if (!u || u.main) return;
        const doDelete = () => {
          if (window.GA_SUB) GA_SUB.revokeUser(u.user, 'حذف حساب یوزر', u.id);
          U.save(a.filter(x => x.id !== id));
          if (u.pid){ const pu = playerUsers(); delete pu[u.pid]; savePlayerUsers(pu); }
          render();
          APP.toast('یوزر «' + u.name + '» حذف شد 🗑', 'orange');
        };
        confirmPop({ title:'حذف یوزر', itemName: u.name, body:'این حساب و دسترسی‌اش برداشته می‌شود.', confirmLabel:'بله، حذف شود', onYes: doDelete });
      }));
    }
    function subModal(uname){
      openSubModal(uname, render);
      return;
      if (!window.GA_SUB) return;
      const SUB = GA_SUB;
      const cur = SUB.view(uname);
      let m = $('#modal-edit');
      if (!m){
        m = document.createElement('div');
        m.id = 'modal-edit';
        m.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
        document.body.appendChild(m);
      }
      const planOpts = SUB.PLAN_ORDER.map(c => {
        const p = SUB.loadPlans()[c];
        return `<option value="${c}" ${cur.plan===c?'selected':''}>${esc(p.nameEn)} — ${esc(p.nameFa)}</option>`;
      }).join('');
      const cycOpts = SUB.loadCycles().map(c => `<option value="${c.months}" ${+cur.cycle===+c.months?'selected':''}>${D.fa(c.months)} ماه${c.discount? ' — '+D.fa(c.discount)+'٪ تخفیف':''}</option>`).join('');
      m.innerHTML = `
      <div class="glass gold-border" style="width:min(460px,94vw);padding:22px;max-height:92vh;overflow:auto">
        <div class="card-head"><span class="ic">💳</span><h3>اشتراک — ${esc(uname)}</h3><span class="tag">${esc(cur.statusFa)}</span>
          <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px">✕</button></div>
        <div class="plan-hint">وضعیت فعلی: <b>${esc(cur.nameEn)}</b> — ${esc(cur.statusFa)} — تمدید: ${esc(cur.endFa)}</div>
        <div class="field-grid" style="margin-top:12px">
          <div class="span2"><label>پلن</label><select class="sel" id="sub-m-plan" style="width:100%">${planOpts}</select></div>
          <div class="span2"><label>مدت</label><select class="sel" id="sub-m-months" style="width:100%">${cycOpts}</select></div>
        </div>
        <div id="sub-m-price" class="plan-hint" style="margin-top:10px"></div>
        <div style="display:flex;gap:10px;margin-top:16px;justify-content:flex-end">
          <button class="btn sm ghost" id="sub-m-cancel">بستن</button>
          <button class="btn sm" id="sub-m-save">💾 ثبت دستی اشتراک</button>
        </div>
      </div>`;
      m.style.display = 'flex';
      function preview(){
        const plan = $('#sub-m-plan').value;
        const months = +$('#sub-m-months').value || 1;
        const pr = SUB.priceOf(plan, months);
        const faN = (n) => D.faNum ? D.faNum(n, 0) : String(n);
        $('#sub-m-price').textContent = 'مبلغ این دوره (ثبت دستی، بدون درگاه): ' + faN(pr.pay) + '  —  ماهانه ' + faN(pr.monthly) + ' × ' + D.fa(months) + ' × (۱−' + D.fa(pr.discount) + '٪)';
      }
      $('#sub-m-plan').addEventListener('change', preview);
      $('#sub-m-months').addEventListener('change', preview);
      preview();
      $('#sub-m-cancel').addEventListener('click', () => m.style.display = 'none');
      $('#sub-m-save').addEventListener('click', () => {
        const rec = U.list().find(x => String(x.user).toLowerCase() === String(uname).toLowerCase());
        SUB.assign(uname, { plan: $('#sub-m-plan').value, months: +$('#sub-m-months').value || 1, user_id: rec ? rec.id : null, payment_status: 'manual' });
        m.style.display = 'none';
        render();
        APP.toast('اشتراک «' + uname + '» ثبت شد ✓', 'green');
      });
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    }
    function pwModal(id){
      const a = U.list(); const u = a.find(x => x.id === id);
      if (!u || u.main) return;
      let m = $('#modal-edit');
      if (!m){
        m = document.createElement('div');
        m.id = 'modal-edit';
        m.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
        document.body.appendChild(m);
      }
      m.innerHTML = `
      <div class="glass gold-border" style="width:min(440px,94vw);padding:22px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch">
        <div class="card-head"><span class="ic">🔑</span><h3>یوزر و رمز — ${esc(u.name)}</h3><span class="tag">${u.pid ? 'عضو بازیکن' : 'یوزر'}</span> <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px;line-height:1.4">✕</button></div>
        <div class="field-grid" style="margin-top:12px">
          <div class="span2"><label>نام نمایشی</label><input class="input" id="pw-name" value="${esc(u.name || '')}" style="width:100%"></div>
          <div><label>نام کاربری (login)</label><input class="input" id="pw-user" value="${esc(u.user)}" style="width:100%;direction:ltr"></div>
          <div><label>رمز عبور جدید</label>
            <div style="display:flex;gap:8px;margin-top:5px">
              <input class="input" id="pw-val" value="" placeholder="برای تغییر رمز وارد کنید" autocomplete="new-password" style="flex:1;direction:ltr">
              <button class="btn sm ghost" id="pw-gen">⚡</button>
            </div>
          </div>
        </div>
        <div style="font-size:10.5px;color:var(--muted);margin-top:8px">
          ${u.pid ? '🔁 این یوزر به بازیکن شمارهٔ ' + D.fa(u.pid) + ' وصل است — تغییر یوزر/رمز همین‌جا، در فرم «بازیکنان» هم اعمال می‌شود و برعکس.' : 'این یوزر به بازیکنی وصل نیست.'}
        </div>
        <div style="display:flex;gap:10px;margin-top:18px;justify-content:flex-end">
          <button class="btn sm ghost" id="pw-cancel">بستن</button>
          <button class="btn sm" id="pw-save">💾 ذخیره</button>
        </div>
      </div>`;
      m.style.display = 'flex';
      $('#pw-cancel').addEventListener('click', () => m.style.display = 'none');
      $('#pw-gen').addEventListener('click', () => { $('#pw-val').value = randomAccountPassword(); });
      $('#pw-save').addEventListener('click', () => {
        const pw = $('#pw-val').value.trim();
        const un = $('#pw-user').value.trim().toLowerCase();
        const nm = $('#pw-name').value.trim();
        if (!pw || !un){ APP.toast('یوزر و رمز نمی‌تواند خالی باشد', 'red'); return; }
        if (pw.length < 8){ APP.toast('رمز باید حداقل ۸ نویسه باشد', 'red'); return; }
        const a2 = U.list();
        const t = a2.find(x => x.id === id);
        if (!t) return;
        const oldUser = String(t.user || '').trim().toLowerCase();
        const newUser = un;
        const byName = U.rec ? U.rec(newUser) : null;
        if (a2.some(x => x.id !== id && String(x.user || '').trim().toLowerCase() === newUser) ||
            (byName && +byName.id !== id && +byName.pid !== +t.pid) ||
            (newUser !== oldUser && window.GA_SUB && GA_SUB.hasForeignSubscription(newUser, t.id))){
          APP.toast('این نام کاربری یا سابقهٔ اشتراک متعلق به حساب دیگری است.', 'red'); return;
        }
        t.pass = pw; t.user = newUser; if (nm) t.name = nm;
        U.save(a2);
        if (oldUser && oldUser !== newUser && window.GA_SUB) GA_SUB.relinkUser(oldUser, newUser, t.id);
        syncUserToPlayer(t);              // ⇄ برگشت به فرم بازیکن
        m.style.display = 'none';
        render();
        APP.toast('یوزر و رمز «' + (t ? t.name : '') + '» ذخیره شد ✓ — در بخش بازیکنان هم به‌روز شد', 'green');
      });
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    }
    $('#us-add').addEventListener('click', () => {
      let m = $('#modal-edit');
      if (!m){
        m = document.createElement('div');
        m.id = 'modal-edit';
        m.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.72);backdrop-filter:blur(6px)';
        document.body.appendChild(m);
      }
      m.innerHTML = `
      <div class="glass gold-border" style="width:min(440px,94vw);padding:22px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch">
        <div class="card-head"><span class="ic">➕</span><h3>یوزر جدید</h3><span class="tag">دسترسی جدید</span> <button type="button" class="btn sm ghost" onclick="this.closest('[id^=modal]').style.display='none'" style="padding:2px 9px;font-size:15px;line-height:1.4">✕</button></div>
        <div class="field-grid" style="margin-top:12px">
          <div class="span2"><label>نام</label><input class="input" id="nu-name" style="width:100%" placeholder="مثلاً: علی محمدی"></div>
          <div><label>نام کاربری</label><input class="input" id="nu-user" style="width:100%;direction:ltr" placeholder="username"></div>
          <div><label>رمز عبور</label>
            <div style="display:flex;gap:8px;margin-top:5px"><input class="input" id="nu-pass" value="" placeholder="رمز یکتا برای این حساب" autocomplete="new-password" style="flex:1;direction:ltr"><button class="btn sm ghost" id="nu-gen">⚡</button></div>
          </div>
          <div class="span2"><label>نقش / سطح دسترسی</label>
            <select class="sel" id="nu-role" style="width:100%">
              <option value="member" selected>👤 عضو — فقط بخش ویژهٔ اعضا (بدون مدیریت)</option>
              <option value="admin">👑 مدیر — دسترسی کامل مدیریت</option>
            </select>
          </div>
          <div><label>پلن اشتراک</label>
            <select class="sel" id="nu-plan" style="width:100%">
              ${(window.GA_SUB ? GA_SUB.PLAN_ORDER.map(c => {
                const p = GA_SUB.loadPlans()[c];
                return `<option value="${c}" ${c==='trial'?'selected':''}>${esc(p.nameEn)}</option>`;
              }).join('') : '<option value="trial">Free Trial</option>')}
            </select>
          </div>
          <div><label>مدت</label>
            <select class="sel" id="nu-months" style="width:100%">
              ${(window.GA_SUB ? GA_SUB.loadCycles().map(c => `<option value="${c.months}" ${+c.months===1?'selected':''}>${D.fa(c.months)} ماه</option>`).join('') : '<option value="1">۱ ماه</option>')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:18px;justify-content:flex-end">
          <button class="btn sm ghost" id="nu-cancel">بستن</button>
          <button class="btn sm" id="nu-save">💾 ساخت یوزر</button>
        </div>
      </div>`;
      m.style.display = 'flex';
      $('#nu-cancel').addEventListener('click', () => m.style.display = 'none');
      $('#nu-gen').addEventListener('click', () => { $('#nu-pass').value = randomAccountPassword(); });
      $('#nu-save').addEventListener('click', () => {
        const name = $('#nu-name').value.trim();
        const user = $('#nu-user').value.trim().toLowerCase();
        const pass = $('#nu-pass').value.trim();
        if (!name || !user || !pass){ APP.toast('نام، یوزر و رمز را کامل کنید', 'red'); return; }
        if (pass.length < 8){ APP.toast('رمز باید حداقل ۸ نویسه باشد', 'red'); return; }
        if (!/^[a-z0-9][a-z0-9._-]{0,39}$/.test(user)){ APP.toast('نام کاربری فقط حروف انگلیسی کوچک، عدد و . _ - باشد', 'red'); return; }
        const a = U.list();
        if (a.some(x => String(x.user || '').trim().toLowerCase() === user) || (U.rec && U.rec(user)) ||
            (window.GA_SUB && GA_SUB.hasForeignSubscription(user, null))){
          APP.toast('این نام کاربری یا سابقهٔ اشتراک قبلاً متعلق به حساب دیگری است.', 'red'); return;
        }
        const id = Math.max(0, ...a.map(x => +x.id || 0)) + 1;
        a.push({ id, user, pass, name, role: $('#nu-role').value, active: true });
        U.save(a);
        if (window.GA_SUB && $('#nu-role').value !== 'admin'){
          const plan = ($('#nu-plan') && $('#nu-plan').value) || 'trial';
          const months = ($('#nu-months') && +$('#nu-months').value) || 1;
          GA_SUB.assign(user, { plan, months, user_id: id, payment_status: 'manual' });
        }
        m.style.display = 'none';
        render();
        APP.toast('یوزر «' + name + '» ساخته شد — نام کاربری: ' + user, 'green');
      });
      m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    });
    const usReload = $('#us-reload');
    if (usReload) usReload.addEventListener('click', () => {
      const A = window.GA_AUTH && GA_AUTH.accounts; if (!A) return;
      usReload.disabled = true;
      A.load().then(() => APP.toast('فهرست حساب‌ها از سرور تازه شد ✓', 'green'), e => APP.toast('خواندن از سرور انجام نشد: ' + (e && e.message || e), 'red'))
        .then(() => { usReload.disabled = false; render(); });
    });
    if (!mgmtUsers._evt){
      mgmtUsers._evt = true;
      window.addEventListener('ga-accounts-changed', () => { const f = mgmtUsers._render; if (f && document.getElementById('us-rows')) f(); });
    }
    mgmtUsers._render = render;
    $('#us-sync').addEventListener('click', () => {
      const a = U.list();
      let added = 0;
      const addedUsers = [];
      try {
        const S = gstate().S;
        const pu = playerUsers();
        S.players.forEach(p => {
          const exists = a.some(x => +x.pid === +p[0]);
          if (!exists){
            const id = Math.max(0, ...a.map(x => x.id)) + 1;
            const cr = pu[p[0]] || {};
            const rec = { id, user: cr.user || ('p' + p[0]), pass: cr.pass || randomAccountPassword(), name: p[1],
                     role: 'member', active: cr.active !== false, pid: p[0] };
            a.push(rec);
            addedUsers.push(rec);
            added++;
          }
        });
      } catch(e){}
      U.save(a);
      if (window.GA_SUB) addedUsers.forEach(u => GA_SUB.assign(u.user, { plan: 'trial', months: 1, user_id: u.id, payment_status: 'manual' }));
      render();
      APP.toast(added ? added + ' یوزر عضو ساخته شد؛ رمزها تصادفی و پنهان‌اند. برای تعیین و تحویل امن رمز، از دکمهٔ «یوزر و رمز» استفاده کنید.' : 'همهٔ اعضا قبلاً یوزر داشتند ✓', added ? 'green' : 'gold');
    });
    render();
  }

  /* ═══════════════ تب: درخواست‌های سکه (تأیید مدیر) ═══════════════ */
  function memberUsers(){
    const U = (window.APP && window.APP.users) ? window.APP.users : null;
    if (!U) return [];
    return U.list().filter(u => u.role === 'member');
  }
  function faDateStr(d){ return String(d || ''); }
  function mgmtCoins(body){
    const pend = AV.pendingReqs();
    const hist = AV.reqs().filter(r => r.status !== 'pending').sort((a,b) => b.ts - a.ts).slice(0, 40);
    const mem = memberUsers();
    const wallets = mem.map(u => ({ u, c: AV.coinOf(u.user) })).sort((a,b) => b.c.total - a.c.total);
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">⏳</span><h3>درخواست‌های در انتظار تأیید</h3><span class="tag">${D.fa(pend.length)} درخواست</span></div>
      <div class="sub-note" style="font-size:11.5px;color:var(--muted);margin-top:6px;line-height:1.9">
        هر عضو در «${esc(L('nav.memberzone','بخش اعضا'))} ← ${esc(L('member.earn','دریافت سکه'))}» درخواست می‌فرستد؛ سکه فقط بعد از تأیید شما به کیف‌پول او اضافه می‌شود. مقدار سکه را هم می‌توانید قبل از تأیید تغییر دهید.
      </div>
      <div style="margin-top:12px">
        ${pend.length ? pend.map(r => `
          <div class="req-row" data-rid="${r.id}">
            <span style="flex:1;min-width:180px;font-size:12.5px">
              <b class="gold-text">${esc(r.name || r.user)}</b> — ${esc(r.title)}
              ${r.note ? `<div style="font-size:11px;color:var(--muted);margin-top:3px">📝 ${esc(r.note)}</div>` : ''}
              <div style="font-size:10.5px;color:var(--muted);margin-top:2px">یوزر: ${esc(r.user)} • ${esc(faDateStr(r.date))}</div>
            </span>
            <input class="input" type="number" data-amt="${r.id}" value="${+r.amount || 0}" style="width:82px;text-align:center;direction:ltr" title="مقدار سکه">
            <input class="input" data-note="${r.id}" placeholder="یادداشت مدیر (اختیاری)" style="width:190px;font-size:11.5px">
            <button class="btn sm" data-ok="${r.id}">✅ تأیید و پرداخت</button>
            <button class="btn sm ghost" data-no="${r.id}">⛔ رد</button>
          </div>`).join('') : `<div style="color:var(--muted);font-size:12.5px;padding:10px">درخواست بازی در انتظار نیست ✓</div>`}
      </div>
    </div>

    <div class="glass" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">🎁</span><h3>پرداخت مستقیم سکه به عضو</h3><span class="tag">بدون درخواست</span></div>
      <div class="field-grid" style="margin-top:10px">
        <div><label>عضو</label>
          <select class="sel" id="cg-user" style="width:100%">${mem.map(u => `<option value="${esc(u.user)}">${esc(u.name || u.user)} (${esc(u.user)})</option>`).join('')}</select></div>
        <div><label>مقدار سکه</label><input class="input" id="cg-amt" type="number" value="10" style="width:100%;direction:ltr"></div>
        <div class="span2"><label>بابت</label><input class="input" id="cg-note" placeholder="مثلاً: جایزهٔ ویژهٔ مربی" style="width:100%"></div>
      </div>
      <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:12px">
        <button class="btn sm" id="cg-add">＋ افزودن سکه</button>
        <button class="btn sm ghost" id="cg-sub">− کسر سکه</button>
      </div>
    </div>

    <div class="glass" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">👛</span><h3>کیف‌پول اعضا</h3><span class="tag">${D.fa(wallets.length)} عضو</span></div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr>
        <th>عضو</th><th>یوزر</th><th>موجودی کل</th><th>${PC_MEDALS.html(1)} قهرمانی (خودکار)</th><th>ثبت‌شده</th><th>تراکنش‌ها</th><th>عملیات</th>
      </tr></thead><tbody>
        ${wallets.map(w => `<tr data-wu="${esc(w.u.user)}">
          <td>${esc(w.u.name || w.u.user)}</td><td style="direction:ltr">${esc(w.u.user)}</td>
          <td><b class="gold-text">${D.fa(w.c.total)} 🪙</b></td>
          <td class="w-auto">${w.c.auto ? '<span class="chip green">+' + D.fa(w.c.auto) + ' 🪙</span>' : '<span style="color:var(--muted)">—</span>'}</td>
          <td>${D.fa(w.c.base || 0)}</td>
          <td>${D.fa((w.c.log || []).length)}</td>
          <td><button class="btn sm ghost" data-zero="${esc(w.u.user)}" style="font-size:11px">صفر کردن</button></td>
        </tr>`).join('')}
      </tbody></table></div>
      <div class="golfrule" style="margin-top:10px;line-height:2;font-size:11.5px">
        🏆 ستون «قهرمانی (خودکار)» از روی <b>نتایج فعلی مسابقات</b> محاسبه می‌شود و ذخیره نمی‌شود؛
        اگر مسابقه‌ای حذف شود یا قهرمانش عوض شود، همین‌جا و در کیف‌پول عضو هم <b>کم/زیاد</b> می‌شود.
        (قهرمان سطح ۱ = ۲۰ سکه • سطح ۲ = ۱۵ • سطح ۳ = ۱۰) — دکمهٔ «صفر کردن» فقط سکه‌های ثبت‌شده را صفر می‌کند.
      </div>
    </div>

    <div class="glass">
      <div class="card-head"><span class="ic">📚</span><h3>تاریخچهٔ درخواست‌ها</h3><span class="tag">${D.fa(hist.length)} مورد</span>
        <button class="btn sm ghost" id="cr-clear" style="margin-right:auto">🧹 پاک‌کردن تاریخچه</button>
      </div>
      <div style="margin-top:10px">
        ${hist.length ? hist.map(r => `
          <div class="req-row">
            <span style="flex:1;min-width:170px;font-size:12.5px">${esc(r.name || r.user)} — ${esc(r.title)}</span>
            <span class="chip gold">${D.fa(r.amount)} 🪙</span>
            <span class="${r.status === 'ok' ? 'st-ok' : 'st-no'}" style="font-size:11.5px">${r.status === 'ok' ? '✅ تأیید' : '⛔ رد'}</span>
            ${r.adminNote ? `<span style="font-size:11px;color:var(--muted)">${esc(r.adminNote)}</span>` : ''}
            <button class="btn sm ghost" data-del="${r.id}" style="font-size:11px">حذف</button>
          </div>`).join('') : `<div style="color:var(--muted);font-size:12.5px;padding:8px">تاریخچه‌ای نیست.</div>`}
      </div>
    </div>`;

    $$('[data-ok]', body).forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.ok;
      const amt = body.querySelector(`[data-amt="${id}"]`);
      const nt = body.querySelector(`[data-note="${id}"]`);
      AV.decideReq(id, true, window.APP.currentUser(), nt ? nt.value.trim() : '', amt ? amt.value : null);
      APP.toast('درخواست تأیید و سکه پرداخت شد ✓', 'green');
      renderMgmtTab();
    }));
    $$('[data-no]', body).forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.no;
      const nt = body.querySelector(`[data-note="${id}"]`);
      AV.decideReq(id, false, window.APP.currentUser(), nt ? nt.value.trim() : '');
      APP.toast('درخواست رد شد — عضو می‌تواند دوباره درخواست دهد', 'orange');
      renderMgmtTab();
    }));
    $$('[data-del]', body).forEach(b => b.addEventListener('click', () => { AV.deleteReq(b.dataset.del); renderMgmtTab(); }));
    $$('[data-zero]', body).forEach(b => b.addEventListener('click', () => {
      const u = b.dataset.zero;
      const doZero = () => { const d = AV.coinData();
        d[u] = { total: 0, log: [] };
        try { localStorage.setItem('ga_coins', JSON.stringify(d)); } catch(e){}
        APP.toast('کیف‌پول صفر شد', 'orange');
        renderMgmtTab(); };
      confirmPop({ title:'صفر کردن موجودی سکه', itemName: u, body:'موجودی سکهٔ این کاربر صفر می‌شود.', danger:false, confirmLabel:'بله، صفر شود', onYes: doZero });
    }));
    const cl = $('#cr-clear', body);
    if (cl) cl.addEventListener('click', () => { AV.clearDecided(); renderMgmtTab(); });
    const add = $('#cg-add', body), sub = $('#cg-sub', body);
    function grant(sign){
      const u = $('#cg-user', body) ? $('#cg-user', body).value : '';
      const amt = Math.abs(+($('#cg-amt', body).value || 0));
      const note = $('#cg-note', body).value.trim() || 'پرداخت مدیریت';
      if (!u || !amt){ APP.toast('عضو و مقدار سکه را مشخص کنید', 'red'); return; }
      if (sign > 0){ AV.addCoins(u, amt, 'admin', note); APP.toast('+' + D.fa(amt) + ' سکه به ' + u + ' اضافه شد ✓', 'green'); }
      else {
        const res = AV.spendCoins(u, amt, 'admin', note);
        if (res === null){ APP.toast('موجودی این عضو کافی نیست', 'red'); return; }
        APP.toast('−' + D.fa(amt) + ' سکه از ' + u + ' کسر شد', 'orange');
      }
      renderMgmtTab();
    }
    if (add) add.addEventListener('click', () => grant(1));
    if (sub) sub.addEventListener('click', () => grant(-1));
  }

  /* ═══════════════ تب: Avatar Rank Appearance (Honor Rank) ═══════════════ */
  let honorLv = 1;
  function mgmtHonor(body){
    const rs = AV.ranks();
    const r = rs[honorLv - 1];
    const mem = memberUsers();
    const ov = AV.honorStore();
    const prevHonor = { lv: r.lv, rank: r, pts: r.pts, next: rs[r.lv] || null, prog: 60 };
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic" style="display:inline-flex;align-items:center;justify-content:center">${PC_MEDALS.html(1,'lg')}</span><h3>Avatar Rank Appearance — ظاهر آواتار بر اساس رنک</h3><span class="tag">Data Driven</span>
        <button class="btn sm" id="hr-pdf" style="margin-right:auto">📄 PDF همهٔ رنک‌ها</button>
        <button class="btn sm ghost" id="hr-guide">راهنمای رنک‌ها</button>
        <button class="btn sm ghost" id="hr-rules-open">⚙️ منطق ارتقاء</button>
        <button class="btn sm ghost" id="hr-reset">↺ بازگشت به پیش‌فرض</button>
      </div>
      <div class="rank-grid" style="margin-top:12px">
        ${rs.map(x => `<div class="rank-chip ${x.lv === honorLv ? 'on' : ''}" data-hlv="${x.lv}">
          <div style="display:flex;justify-content:center">${AV.badgeSVG(x, 26)}</div>
          <div style="color:${x.title};margin-top:4px">Lv ${D.fa(x.lv)}</div>
          <div style="font-size:9.5px;color:var(--muted)">${esc(x.en)}</div>
        </div>`).join('')}
      </div>
    </div>

    <div class="grid cols-3 honor-editor" style="margin-bottom:16px">
      <div class="glass" style="text-align:center">
        <div class="card-head"><span class="ic">👁️</span><h3>پیش‌نمایش زنده</h3><span class="tag">Level ${D.fa(r.lv)}</span></div>
        <div id="hr-prevwrap" style="margin-top:12px;display:flex;justify-content:center">
          ${AV.rankCard({ user:'preview', name:'Babak', sel: AV.DEFAULT_SEL('m'), gender:'m', honor: prevHonor, size:'md', id:'hr-prev' })}
        </div>
        <button class="btn sm" id="hr-testup" style="margin-top:12px">🎬 تست انیمیشن ارتقاء</button>
      </div>
      <div class="glass" style="grid-column:span 2">
        <div class="card-head"><span class="ic">✏️</span><h3>ویرایش رنک: ${esc(r.en)}</h3><span class="tag">${esc(r.divEn)}</span></div>
        <div class="field-grid" style="margin-top:10px">
          <div><label>عنوان انگلیسی</label><input class="input" data-hf="en" value="${esc(r.en)}" style="width:100%;direction:ltr"></div>
          <div><label>عنوان فارسی</label><input class="input" data-hf="fa" value="${esc(r.fa)}" style="width:100%"></div>
          <div><label>نشان (ایموجی/حرف)</label><input class="input" data-hf="badge" value="${/^(data:|https?:)/.test(r.badge) ? '' : esc(r.badge)}" placeholder="مثلاً 👑" style="width:100%"></div>
        </div>
        <fieldset class="honor-requirements" id="hr-prereqs" aria-describedby="hr-req-help">
          <legend>🔒 پیش‌نیازها</legend>
          <p id="hr-req-help">برای دریافت این رنک، <b>همهٔ پیش‌نیازها باید هم‌زمان و پس از معادل‌سازی مجاز برقرار باشند.</b> امتیاز و قهرمانی‌ها از روز اول و در همهٔ فصل‌ها محاسبه می‌شوند؛ صفر یعنی آن مورد حداقلی ندارد.</p>
          <div class="field-grid honor-req-fields">
            ${AV.PREREQUISITES.map(f => `${f.key === 'wins1' ? '<div class="rg-national-label">سطح ۱ · افتخارات کشوری (مقام اول تا پنجم)</div>' : f.key === 'wins2' ? '<div class="rg-national-label">قهرمانی سطوح ۲ و ۳</div>' : ''}<div${f.key === 'pts' ? ' style="grid-column:1/-1"' : ''}><label for="hr-${f.key}">حداقل ${f.label}</label>
              <input class="input" id="hr-${f.key}" type="number" min="0" step="${f.key === 'pts' ? 'any' : '1'}" inputmode="${f.key === 'pts' ? 'decimal' : 'numeric'}" data-hf="${f.key}" value="${r[f.key]}" required></div>`).join('')}
          </div>
          <div id="hr-req-error" class="honor-req-error" role="alert" hidden></div>
        </fieldset>
        <div class="form-section" style="margin-top:14px">🎨 رنگ پس‌زمینه، گرادینت و نور</div>
        <div class="field-grid" style="margin-top:8px">
          <div><label>گرادینت ۱ (تیره)</label><input class="input" type="color" data-hf="bg1" value="${esc(r.bg1)}" style="width:100%;height:38px;padding:3px"></div>
          <div><label>گرادینت ۲ (میانی)</label><input class="input" type="color" data-hf="bg2" value="${esc(r.bg2)}" style="width:100%;height:38px;padding:3px"></div>
          <div><label>گرادینت ۳ (روشن)</label><input class="input" type="color" data-hf="bg3" value="${esc(r.bg3)}" style="width:100%;height:38px;padding:3px"></div>
          <div><label>Glow / هاله</label><input class="input" type="color" data-hf="glow" value="${esc(r.glow)}" style="width:100%;height:38px;padding:3px"></div>
          <div><label>رنگ نور</label><input class="input" type="color" data-hf="light" value="${esc(r.light)}" style="width:100%;height:38px;padding:3px"></div>
          <div><label>حاشیهٔ کارت</label><input class="input" type="color" data-hf="border" value="${esc(r.border)}" style="width:100%;height:38px;padding:3px"></div>
          <div><label>رنگ متن عنوان</label><input class="input" type="color" data-hf="title" value="${esc(r.title)}" style="width:100%;height:38px;padding:3px"></div>
        </div>
        <div class="form-section" style="margin-top:14px">🎖️ نشان روی سینه</div>
        <div class="field-grid" style="margin-top:8px">
          <div><label>اندازهٔ نشان: <b id="hr-bs-v">${D.fa(r.badgeSize)}</b> px</label>
            <input type="range" min="16" max="70" value="${+r.badgeSize}" data-hf="badgeSize" style="width:100%"></div>
          <div><label>موقعیت افقی (٪): <b id="hr-bx-v">${D.fa(r.badgeX)}</b></label>
            <input type="range" min="5" max="95" value="${+r.badgeX}" data-hf="badgeX" style="width:100%"></div>
          <div><label>موقعیت عمودی (٪): <b id="hr-by-v">${D.fa(r.badgeY)}</b></label>
            <input type="range" min="5" max="95" value="${+r.badgeY}" data-hf="badgeY" style="width:100%"></div>
          <div><label>تصویر نشان (اختیاری)</label><input class="input" type="file" id="hr-img" accept="image/*" style="width:100%;font-size:11px"></div>
        </div>
        <div class="form-section" style="margin-top:14px">✨ افکت‌ها</div>
        <div class="field-grid" style="margin-top:8px">
          <div><label>افکت ذرات</label><select class="sel" data-hf="particle" style="width:100%">
            ${AV.PARTICLES.map(([id, n]) => `<option value="${id}" ${r.particle === id ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div><label>افکت ارتقاء</label><select class="sel" data-hf="up" style="width:100%">
            ${AV.UPFX.map(([id, n]) => `<option value="${id}" ${r.up === id ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        </div>
        <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:14px">
          <button class="btn sm" id="hr-save">💾 ذخیرهٔ این رنک</button>
          <button class="btn sm ghost" id="hr-clear">↺ پیش‌فرض این رنک</button>
        </div>
      </div>
    </div>

    ${rankRulesEditorHTML()}
    <div class="glass honor-member-list">
      <div class="card-head"><span class="ic">👥</span><h3>رنک اعضا</h3><span class="tag">افتخارات واقعی از کل سابقه</span></div>
      <p class="honor-req-note">پنج مقام کشوری جداگانه ثبت می‌شوند. اعداد جدول، افتخارات واقعی‌اند؛ معادل‌سازی فقط هنگام احراز رنک اعمال می‌شود. تعیین دستی نیز نیازمند تکمیل همهٔ پیش‌نیازهاست.</p>
      <div class="honor-table-scroll"><table class="tbl"><thead><tr>
        <th>عضو</th>${AV.PREREQUISITES.map(f => '<th>'+esc(f.label)+'</th>').join('')}<th>رنک فعلی</th><th>حالت</th><th>تعیین دستی</th>
      </tr></thead><tbody>
        ${mem.map(u => {
          const stats = careerOfPid(u.pid);
          const hn = AV.honorOf(u.user, stats);
          return `<tr data-hmember="${esc(u.user)}">
            <td>${esc(u.name || u.user)} <span style="color:var(--muted);font-size:11px;direction:ltr">(${esc(u.user)})</span></td>
            ${AV.PREREQUISITES.map(f => `<td data-hstat="${f.key}">${D.faNum(stats[f.key], f.key === 'pts' && !Number.isInteger(stats.pts) ? 2 : 0)}</td>`).join('')}
            <td data-hlevel="${hn.lv}"><span style="color:${hn.rank.title};font-weight:800">${esc(hn.rank.en)}</span> <span style="font-size:11px;color:var(--muted)">${esc(hn.rank.fa)}</span></td>
            <td>${hn.manual ? '<span class="chip gold">دستی؛ واجد شرایط</span>' : hn.manualBlocked ? '<span class="chip dim">خودکار؛ پیش‌نیاز رنک دستی ناقص</span>' : '<span class="chip dim">خودکار</span>'}</td>
            <td><select class="sel" data-hset="${esc(u.user)}" aria-label="رنک ${esc(u.name || u.user)}" style="min-width:150px">
              <option value="">خودکار (همهٔ پیش‌نیازها)</option>
              ${rs.map(x => {
                const met = AV.requirementsMet(x, stats);
                const selected = ov[String(u.user||'').toLowerCase()] && +ov[String(u.user||'').toLowerCase()].lv === x.lv;
                return `<option value="${x.lv}" ${selected ? 'selected' : ''} ${met ? '' : 'disabled'}>Lv ${x.lv} — ${esc(x.en)}${met ? '' : ' — پیش‌نیاز ناقص'}</option>`;
              }).join('')}
            </select></td>
          </tr>`;
        }).join('')}
      </tbody></table></div>
    </div>`;

    $('#hr-pdf',body).onclick = function(){ RANK_GUIDE.exportPDF(this).catch(() => {}); };
    $('#hr-guide',body).onclick = function(){ RANK_GUIDE.open(null,this); };
    $('#hr-rules-open',body).onclick = () => { const box=$('#hr-rule-editor',body); box.open=true; box.scrollIntoView({behavior:'smooth',block:'start'}); };
    bindRankRulesEditor(body);
    $$('[data-hlv]', body).forEach(el => el.addEventListener('click', () => { honorLv = +el.dataset.hlv; renderMgmtTab(); }));
    function collect(showErrors){
      const o = {};
      let invalid = null;
      $$('[data-hf]', body).forEach(el => {
        const k = el.dataset.hf;
        if (AV.PREREQUISITES.some(f => f.key === k)){
          const valid = AV.validRequirement(el.value, k);
          const msg = k === 'pts' ? 'امتیاز باید عددی غیرمنفی باشد.' : 'تعداد افتخار باید عدد صحیح و غیرمنفی باشد.';
          el.setCustomValidity(valid ? '' : msg);
          el.setAttribute('aria-invalid', valid ? 'false' : 'true');
          if (!valid && !invalid) invalid = el;
        }
        o[k] = (el.type === 'number' || el.type === 'range') ? +el.value : el.value;
      });
      const err = $('#hr-req-error', body);
      if (err){ err.hidden = !invalid; err.textContent = invalid ? invalid.validationMessage + ' این تغییر هنوز ذخیره نشده است.' : ''; }
      if (invalid){ if (showErrors) invalid.reportValidity(); return null; }
      if (!o.badge){ const cur = AV.rankOf(honorLv); o.badge = /^(data:|https?:)/.test(cur.badge) ? cur.badge : (AV.RANK_BASE[honorLv-1].badge); }
      return o;
    }
    function refreshPreview(showErrors){
      const o = collect(showErrors);
      if (!o) return false;
      if (!AV.saveRank(honorLv, o)){
        if (showErrors) APP.toast('ذخیرهٔ رنک انجام نشد؛ فضای حافظهٔ مرورگر را بررسی کنید.', 'red');
        return false;
      }
      const rr = AV.rankOf(honorLv);
      const wrap = $('#hr-prevwrap', body);
      if (wrap) wrap.innerHTML = AV.rankCard({ user:'preview', name:'Babak', sel: AV.DEFAULT_SEL('m'), gender:'m',
        honor: { lv: rr.lv, rank: rr, pts: rr.pts, next: AV.ranks()[rr.lv] || null, prog: 60 }, size:'md', id:'hr-prev' });
      const bs = $('#hr-bs-v', body), bx = $('#hr-bx-v', body), by = $('#hr-by-v', body);
      if (bs) bs.textContent = D.fa(rr.badgeSize);
      if (bx) bx.textContent = D.fa(rr.badgeX);
      if (by) by.textContent = D.fa(rr.badgeY);
      return true;
    }
    $$('[data-hf]', body).forEach(el => {
      el.addEventListener('input', () => refreshPreview(false));
      el.addEventListener('change', () => refreshPreview(false));
    });
    const img = $('#hr-img', body);
    if (img) img.addEventListener('change', () => {
      const f = img.files && img.files[0];
      if (!f) return;
      if (f.size > 25*1024*1024){ APP.toast('حجم تصویر نشان زیاد است (حداکثر ۲۵ مگابایت)', 'red'); return; }
      const fit = (window.PC_IMG_FIT && PC_IMG_FIT.fit);
      if (fit){
        /* IMG_FIT_V1: هر قالبی؛ زیر سقف حجم (۹۰۰KB) فشرده می‌شود، رد نمی‌شود */
        fit(f, { max: 512, quality: .9, maxBytes: 700000 }).then(res => {
          if (!res || !res.url){ APP.toast('تصویر نشان خوانده نشد', 'red'); return; }
          AV.saveRank(honorLv, { badge: res.url });
          APP.toast('تصویر نشان ذخیره شد ✓', 'green'); renderMgmtTab();
        }, () => APP.toast('تصویر نشان خوانده نشد', 'red'));
        return;
      }
      const rd = new FileReader();
      rd.onload = () => { AV.saveRank(honorLv, { badge: rd.result }); APP.toast('تصویر نشان ذخیره شد ✓', 'green'); renderMgmtTab(); };
      rd.readAsDataURL(f);
    });
    const sv = $('#hr-save', body);
    if (sv) sv.addEventListener('click', () => { if (!refreshPreview(true)) return; APP.toast('پیش‌نیازها و ظاهر رنک «' + AV.rankOf(honorLv).en + '» ذخیره شد ✓', 'green'); renderMgmtTab(); });
    const cle = $('#hr-clear', body);
    if (cle) cle.addEventListener('click', () => {
      const doReset = () => { const st = JSON.parse(localStorage.getItem('ga_rank_skin') || '{}');
        delete st[String(honorLv)];
        localStorage.setItem('ga_rank_skin', JSON.stringify(st));
        APP.toast('پیش‌نیازها و ظاهر این رنک به حالت پیش‌فرض برگشت', 'orange');
        renderMgmtTab(); };
      confirmPop({ title:'بازنشانی این رنک', itemName:'ظاهر و پیش‌نیاز', body:'پیش‌نیازها (شامل امتیاز) و ظاهر این رنک به پیش‌فرض برمی‌گردد.', danger:false, confirmLabel:'بله، بازنشانی شود', onYes: doReset });
    });
    const rst = $('#hr-reset', body);
    if (rst) rst.addEventListener('click', () => {
      const doReset = () => { AV.resetRanks(); APP.toast('همهٔ رنک‌ها بازنشانی شدند', 'orange'); renderMgmtTab(); };
      confirmPop({ title:'بازنشانی همهٔ رنک‌ها', itemName:'ظاهر و پیش‌نیاز همهٔ ۱۵ رنک', body:'پیش‌نیازها و ظاهر همهٔ رنک‌ها به پیش‌فرض برمی‌گردد.', danger:false, confirmLabel:'بله، بازنشانی شود', onYes: doReset });
    });
    const tu = $('#hr-testup', body);
    if (tu) tu.addEventListener('click', () => AV.playRankUp($('#hr-prev', body), Math.max(1, honorLv - 1), honorLv));
    $$('[data-hset]', body).forEach(sel => sel.addEventListener('change', () => {
      const member = mem.find(u => u.user === sel.dataset.hset);
      const stats = careerOfPid(member && member.pid);
      if (sel.value !== '' && !AV.requirementsMet(AV.rankOf(+sel.value), stats)){
        APP.toast('همهٔ پیش‌نیازهای این رنک باید تکمیل باشد.', 'orange'); renderMgmtTab(); return;
      }
      if (!AV.setHonorOverride(sel.dataset.hset, sel.value === '' ? null : +sel.value)){
        APP.toast('ذخیرهٔ رنک انجام نشد.', 'red'); return;
      }
      APP.toast('رنک عضو به‌روز شد ✓', 'green');
      renderMgmtTab();
    }));
  }
  function rankRulesEditorHTML(){
    const r=AV.rankRules();
    return `<details class="rg-rule-editor" id="hr-rule-editor">
      <summary style="cursor:pointer;font-weight:850;color:var(--gold-l);font-size:15px">⚙️ منطق ارتقاء و معادل‌سازی — قابل ویرایش</summary>
      <p>این ضرایب برای همهٔ رنک‌ها مشترک‌اند و با «حداقل پیش‌نیازهای هر رنک» فرق دارند. صفر یعنی آن تبدیل غیرفعال است. ابتدا نیازهای خودِ سطح تأمین می‌شود؛ فقط مازاد می‌تواند به سطح پایین‌تر برود.</p>
      <div class="rg-rule-fields">
        ${AV.NATIONAL_FIELDS.map(f => `<div><label for="rr-n${f.place}">هر ${f.label.replace(' (کشوری)','').replace('سطح ۱','کشوری')} ← چند قهرمانی سطح ۲؟</label><input id="rr-n${f.place}" class="input" type="number" min="0" max="10000" step="1" inputmode="numeric" data-rr="${f.place}" value="${r.nationalTo2[f.place]}"></div>`).join('')}
        <div><label for="rr-tier2">هر قهرمانی سطح ۲ ← چند قهرمانی سطح ۳؟</label><input id="rr-tier2" class="input" type="number" min="0" max="10000" step="1" inputmode="numeric" value="${r.tier2To3}"></div>
      </div>
      <label class="rg-rule-check"><input id="rr-better" type="checkbox" ${r.betterNational ? 'checked' : ''}><span>مقام بهترِ کشوری بتواند شرط مقام پایین‌تر را پوشش دهد (مثلاً «پنجم یا بهتر»). یک مقام برای دو پیش‌نیاز رزرو نمی‌شود.</span></label>
      <label for="rr-note" style="font-size:11px;color:var(--muted)">توضیح تکمیلی اختیاری — همراه ضوابط در پاپ‌آپ و PDF نمایش داده می‌شود</label>
      <textarea id="rr-note" class="input rg-rule-note" maxlength="600">${esc(r.note)}</textarea>
      <p id="rr-error" class="honor-req-error" role="alert" hidden></p>
      <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn sm" id="rr-save">💾 ذخیرهٔ منطق</button><button type="button" class="btn sm ghost" id="rr-reset">پیش‌فرض منطق</button></div>
      ${RANK_GUIDE.rulesHTML(r)}
    </details>`;
  }
  function bindRankRulesEditor(body){
    const reopen=() => {renderMgmtTab();const box=$('#hr-rule-editor');if(box){box.open=true;box.scrollIntoView({block:'nearest'});}};
    $('#rr-save',body).onclick=() => {
      const value={ nationalTo2:{},tier2To3:+$('#rr-tier2',body).value,betterNational:$('#rr-better',body).checked,note:$('#rr-note',body).value.trim() };
      let invalid=null;
      $$('[data-rr],#rr-tier2',body).forEach(el => {
        const valid=AV.validRequirement(el.value,'wins1') && +el.value<=10000;
        el.setCustomValidity(valid ? '' : 'ضریب باید عدد صحیح از صفر تا ۱۰۰۰۰ باشد.');el.setAttribute('aria-invalid',String(!valid));
        if(!valid && !invalid) invalid=el;
        if(el.dataset.rr) value.nationalTo2[el.dataset.rr]=+el.value;
      });
      const err=$('#rr-error',body);err.hidden=!invalid;err.textContent=invalid ? 'مقدار نامعتبر ذخیره نشده است؛ ضرایب صحیح و غیرمنفی وارد کنید.' : '';
      if(invalid){invalid.reportValidity();return;}
      if(!AV.saveRankRules(value)){APP.toast('ذخیرهٔ منطق انجام نشد.','red');return;}
      APP.toast('منطق ارتقاء ذخیره شد؛ رنک‌ها با قواعد جدید محاسبه می‌شوند ✓','green');reopen();
    };
    $('#rr-reset',body).onclick=() => {
      confirmPop({ title:'بازنشانی توضیح منطق رنک', itemName:'ضرایب و توضیح منطق', body:'فقط ضرایب و توضیح منطق به پیش‌فرض برمی‌گردد؛ امتیازها و پیش‌نیازهای رنک‌ها تغییر نمی‌کنند.', danger:false, confirmLabel:'بله، بازنشانی شود', onYes: () => { doReset(); } }); return;
      if(AV.saveRankRules(AV.DEFAULT_RANK_RULES)) reopen();
    };
  }
  function careerOfPid(pid){
    const { A } = gstate();
    return AV.progressStats(pid && A && A.CAREER ? A.CAREER[+pid] : null);
  }

  /* ═══════════════ تب: فروشگاه آواتار (افزودن/ویرایش/حذف آیتم) ═══════════════ */
  let shopEditCat = 'shirt';
  function mgmtShop(body){
    const items = AV.shopAll().filter(i => i.cat === shopEditCat);
    const brands = Object.keys(AV.BRANDS);
    body.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">🛍️</span><h3>${esc(L('shop.title','فروشگاه آواتار'))} — قیمت‌ها و آیتم‌ها</h3><span class="tag">${D.fa(AV.shopAll().length)} آیتم</span>
        <button class="btn sm ghost" id="sp-reset" style="margin-right:auto">↺ بازگشت به کاتالوگ پیش‌فرض</button>
      </div>
      <div class="sub-note" style="font-size:11.5px;color:var(--muted);margin-top:6px;line-height:1.9">
        قیمت‌ها بر اساس ردهٔ برند تنظیم شده‌اند (اقتصادی → میان‌رده → بالا → لاکچری → افسانه‌ای). می‌توانید هر آیتم را ویرایش، غیرفعال یا حذف کنید و آیتم تازه بسازید.
      </div>
      <div class="shop-cats" style="margin-top:12px">
        ${AV.CATS.map(([id, lbl]) => `<div class="sc ${shopEditCat === id ? 'on' : ''}" data-scat="${id}">${lbl}</div>`).join('')}
      </div>
    </div>

    <div class="glass" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">📋</span><h3>آیتم‌های این دسته</h3><span class="tag">${D.fa(items.length)} آیتم</span></div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr>
        <th>پیش‌نمایش</th><th>نام</th><th>برند</th><th>جنسیت</th><th>قیمت (سکه)</th><th>وضعیت</th><th>عملیات</th>
      </tr></thead><tbody>
        ${items.map(it => {
          const br = AV.BRANDS[it.b] || { name:'—', tier:'—', c:'#8A93A6' };
          return `<tr>
            <td style="width:70px">${AV.itemPreviewSVG(it, 56)}</td>
            <td><input class="input" data-in="${it.id}" value="${esc(it.n)}" style="min-width:150px;font-size:12px"></td>
            <td><span class="bnd" style="color:${br.c};background:${br.c}1f;border:1px solid ${br.c}44;padding:2px 7px;border-radius:20px;font-size:10px">${esc(br.name)}</span>
              <div style="font-size:10px;color:var(--muted)">${esc(br.tier)}</div></td>
            <td>${it.g === 'a' ? 'همه' : it.g === 'f' ? 'خانم/دختر' : 'آقا/پسر'}</td>
            <td><input class="input" type="number" data-ip="${it.id}" value="${+it.price || 0}" style="width:82px;text-align:center;direction:ltr"></td>
            <td>${it.off ? '<span class="chip red">غیرفعال</span>' : '<span class="chip green">فعال</span>'}</td>
            <td style="white-space:nowrap">
              <button class="btn sm" data-isave="${it.id}" style="font-size:11px">💾</button>
              <button class="btn sm ghost" data-itog="${it.id}" style="font-size:11px">${it.off ? 'فعال' : 'غیرفعال'}</button>
              <button class="btn sm ghost" data-idel="${it.id}" style="font-size:11px">🗑</button>
            </td>
          </tr>`;
        }).join('')}
      </tbody></table></div>
    </div>

    <div class="glass">
      <div class="card-head"><span class="ic">➕</span><h3>افزودن آیتم جدید به فروشگاه</h3><span class="tag">${esc((AV.CATS.find(c => c[0] === shopEditCat) || ['',''])[1])}</span></div>
      <div class="field-grid" style="margin-top:10px">
        <div><label>نام آیتم</label><input class="input" id="sp-n" placeholder="مثلاً پولوشرت تابستانی" style="width:100%"></div>
        <div><label>برند</label><select class="sel" id="sp-b" style="width:100%">${brands.map(b => `<option value="${b}">${esc(AV.BRANDS[b].name)} — ${esc(AV.BRANDS[b].tier)}</option>`).join('')}</select></div>
        <div><label>قیمت (سکه)</label><input class="input" id="sp-p" type="number" value="30" style="width:100%;direction:ltr"></div>
        <div><label>جنسیت</label><select class="sel" id="sp-g" style="width:100%"><option value="a">همه (بزرگ و کوچک)</option><option value="m">آقا/پسر</option><option value="f">خانم/دختر</option></select></div>
        <div><label>رنگ اصلی</label><input class="input" type="color" id="sp-c1" value="#2E86DE" style="width:100%;height:38px;padding:3px"></div>
        <div><label>رنگ دوم</label><input class="input" type="color" id="sp-c2" value="#D4AF37" style="width:100%;height:38px;padding:3px"></div>
      </div>
      <button class="btn sm" id="sp-add" style="margin-top:14px">＋ افزودن به فروشگاه</button>
    </div>`;

    $$('[data-scat]', body).forEach(t => t.addEventListener('click', () => { shopEditCat = t.dataset.scat; renderMgmtTab(); }));
    $$('[data-isave]', body).forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.isave;
      const n = body.querySelector(`[data-in="${id}"]`).value.trim();
      const p = +body.querySelector(`[data-ip="${id}"]`).value || 0;
      AV.setShopItem(id, { n, price: p });
      APP.toast('آیتم ذخیره شد ✓', 'green');
      renderMgmtTab();
    }));
    $$('[data-itog]', body).forEach(b => b.addEventListener('click', () => {
      const it = AV.shopAll().find(x => x.id === b.dataset.itog);
      AV.setShopItem(b.dataset.itog, { off: !it.off });
      renderMgmtTab();
    }));
    $$('[data-idel]', body).forEach(b => b.addEventListener('click', () => {
      const doDelete = () => { AV.removeShopItem(b.dataset.idel);
        APP.toast('آیتم حذف شد', 'orange');
        renderMgmtTab(); };
      confirmPop({ title:'حذف آیتم فروشگاه', itemName: it ? (it.n || 'آیتم') : 'این آیتم', body:'از فهرست خرید قابل‌دسترس حذف می‌شود.', confirmLabel:'بله، حذف شود', onYes: doDelete });
    }));
    const rs = $('#sp-reset', body);
    if (rs) rs.addEventListener('click', () => {
      const doReset = () => { AV.resetShop(); APP.toast('فروشگاه بازنشانی شد', 'orange'); renderMgmtTab(); };
      confirmPop({ title:'بازنشانی فروشگاه', itemName:'همهٔ آیتم‌های سفارشی', body:'همهٔ ویرایش‌ها و آیتم‌های سفارشی فروشگاه پاک می‌شود.', confirmLabel:'بله، بازنشانی شود', onYes: doReset });
    });
    const add = $('#sp-add', body);
    if (add) add.addEventListener('click', () => {
      const n = $('#sp-n', body).value.trim();
      if (!n){ APP.toast('نام آیتم را وارد کنید', 'red'); return; }
      const item = {
        id: 'cu_' + Date.now().toString(36), cat: shopEditCat, b: $('#sp-b', body).value,
        n, price: +$('#sp-p', body).value || 0, g: $('#sp-g', body).value,
        c1: $('#sp-c1', body).value, c2: $('#sp-c2', body).value,
      };
      if (shopEditCat === 'hat') item.type = 'cap';
      if (shopEditCat === 'glove') item.type = 'glove';
      if (shopEditCat === 'glass') item.type = 'sport';
      if (shopEditCat === 'club') item.type = 'driver';
      if (shopEditCat === 'hair') item.style = 'short';
      if (shopEditCat === 'shirt') item.pat = 'solid';
      AV.addShopItem(item);
      APP.toast('آیتم «' + n + '» به فروشگاه اضافه شد ✓', 'green');
      renderMgmtTab();
    });
  }

  /* ── ابزارهای مشترک ── */
  function extraCourses(){
    try {
      if (D.courseRecords) return D.courseRecords({ includeArchived:true });
      const rows = JSON.parse(localStorage.getItem('ga_courses') || '[]');
      return Array.isArray(rows) ? rows : [];
    } catch(e){ return []; }
  }
  /* بازگشایی رکوردهای «رپشده» (اثر باگ قدیمی push روی آرایهٔ نمایشی) */
  function unwrapTour(x){
    if (x && typeof x === 'object' && Array.isArray(x.t) && x.name === undefined)
      return { name: x.t[1] || '', lvl: +x.t[2] || 2, course: +x.t[3] || 0, holes: +x.t[4] || 18, date: x.t[5] || '', end: x.end || '', time: x.time || '', rule: x.rule || 'normal', p1: x.p1, p2: x.p2, p3: x.p3, entry: x.entry, schedule: Array.isArray(x.schedule) ? x.schedule : [], holeIds: x.holeIds, days: Array.isArray(x.days) ? x.days : undefined };
    return x;
  }
  function holeName(n){ return (D.holeName ? D.holeName(n) : ('میدان ' + D.fa(n))); }
  function selectedHoleIds(root){
    return [...(root || document).querySelectorAll('.hp-chip.on')].map(b => +b.dataset.h).filter(n => n >= 1).sort((a,b)=>a-b);
  }
  function holePickerHtml(courseId, selected){
    const pars = (D.parsOf(courseId) || []);
    const idxs = (D.indexOf && D.indexOf(courseId)) || [];
    const all = pars.map((_, i) => i + 1);
    const sel = new Set((selected && selected.length) ? selected.map(Number) : all);
    return `<div class="hp-box">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <label style="margin:0">میدان‌های مسابقه</label>
        <span class="chip gold hp-count">${D.fa(sel.size)} از ${D.fa(pars.length)}</span>
        <button type="button" class="btn sm ghost hp-q" data-q="all">همه</button>
        <button type="button" class="btn sm ghost hp-q" data-q="none">هیچ</button>
        ${pars.length >= 3 ? '<button type="button" class="btn sm ghost hp-q" data-q="3">۳ اول</button>' : ''}
        ${pars.length >= 9 ? '<button type="button" class="btn sm ghost hp-q" data-q="f9">جلو ۹</button>' : ''}
        ${pars.length >= 18 ? '<button type="button" class="btn sm ghost hp-q" data-q="b9">عقب ۹</button>' : ''}
      </div>
      <div class="hp-grid">${pars.map((p,i) => {
        const h = i + 1;
        return `<button type="button" class="hp-chip${sel.has(h) ? ' on' : ''}" data-h="${h}"><b>${esc(holeName(h))}</b><span>پار ${D.fa(p)}${idxs[i] ? ' · Index ' + idxs[i] : ''}</span></button>`;
      }).join('')}</div>
      <div style="font-size:10.5px;color:var(--muted);margin-top:6px">با یک کلیک انتخاب یا لغو کنید. در نتایج همان نام اصلی میدان می‌آید (مثلاً میدان ۳)، نه شمارهٔ ترتیبی.</div>
    </div>`;
  }
  function bindHolePicker(root){
    const box = root.querySelector('.hp-box') || root;
    function paint(){
      const n = box.querySelectorAll('.hp-chip').length;
      const c = box.querySelector('.hp-count');
      if (c) c.textContent = D.fa(selectedHoleIds(box).length) + ' از ' + D.fa(n);
    }
    box.querySelectorAll('.hp-chip').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); paint(); }));
    box.querySelectorAll('.hp-q').forEach(b => b.addEventListener('click', () => {
      const q = b.dataset.q;
      [...box.querySelectorAll('.hp-chip')].forEach((ch, i) => {
        let on = false;
        if (q === 'all') on = true;
        else if (q === 'none') on = false;
        else if (q === '3') on = i < 3;
        else if (q === 'f9') on = i < 9;
        else if (q === 'b9') on = i >= 9 && i < 18;
        ch.classList.toggle('on', on);
      });
      paint();
    }));
    return () => selectedHoleIds(box);
  }
  function normalizeHoleDistances(values, count){
    return Array.from({length:count}, (_,i) => {
      const raw = values && values[i];
      if (raw == null || String(raw).trim() === '') return null;
      const value = Number(raw);
      return Number.isFinite(value) && value >= 0 ? value : null;
    });
  }
  function parEditorHtml(pars, idxs, distancesF, distancesM){
    const n = (pars || []).length;
    const mid = n > 9 ? 9 : n;
    const femaleDistances = Array.isArray(distancesF) ? distancesF : [];
    const maleDistances = Array.isArray(distancesM) ? distancesM : [];
    function nine(from, to, title){
      let rows = '';
      for (let i = from; i < to; i++){
        const p = pars[i] != null ? pars[i] : 4;
        const ix = (idxs && idxs[i]) || (i + 1);
        const distanceF = femaleDistances[i] != null ? String(femaleDistances[i]) : '';
        const distanceM = maleDistances[i] != null ? String(maleDistances[i]) : '';
        rows += `<div class="hp-par" data-i="${i}">
          <span class="hp-par-n">${esc(holeName(i + 1))}</span>
          <input class="input pe-par" type="number" min="3" max="6" value="${p}" data-i="${i}" inputmode="numeric" aria-label="پار ${i+1}">
          <input class="input pe-idx" type="number" min="1" max="${n}" value="${ix}" data-i="${i}" inputmode="numeric" aria-label="Index ${i+1}" title="۱ سخت‌ترین — ${n} آسان‌ترین">
          <input class="input pe-distance pe-distance-f" type="number" min="0" step="any" value="${esc(distanceF)}" placeholder="—" data-i="${i}" inputmode="decimal" aria-label="Distance خانم‌ها میدان ${i+1}" title="Distance خانم‌ها">
          <input class="input pe-distance pe-distance-m" type="number" min="0" step="any" value="${esc(distanceM)}" placeholder="—" data-i="${i}" inputmode="decimal" aria-label="Distance آقایان میدان ${i+1}" title="Distance آقایان">
          <button type="button" class="btn sm ghost pe-del" data-i="${i}" title="حذف این میدان" aria-label="حذف">×</button>
        </div>`;
      }
      return `<section class="hp-par-nine">
        <div class="hp-par-nine-h">${title}</div>
        <div class="hp-par-head"><span>میدان</span><span>پار</span><span>Index</span><span class="hp-distance-head hp-distance-f-head" title="Distance خانم‌ها">Distance<br><small>خانم‌ها</small></span><span class="hp-distance-head hp-distance-m-head" title="Distance آقایان">Distance<br><small>آقایان</small></span><span></span></div>
        ${rows}
      </section>`;
    }
    const left = nine(0, mid, n > 9 ? 'میدان ۱ تا ۹' : 'میدان‌ها');
    const right = n > 9 ? nine(mid, n, 'میدان ۱۰ تا ' + D.fa(n)) : '';
    return `<div class="hp-par-board">${left}${right}</div>
      <div class="hp-par-foot">
        <button type="button" class="btn sm ghost" id="pe-add">+ افزودن میدان</button>
              </div>`;
  }
  function bindParEditor(box, parVals, idxVals, distanceFVals, distanceMVals, onDraw){
    if (typeof idxVals === 'function'){ onDraw = idxVals; idxVals = null; distanceFVals = null; distanceMVals = null; }
    if (typeof distanceFVals === 'function'){ onDraw = distanceFVals; distanceFVals = null; distanceMVals = null; }
    if (typeof distanceMVals === 'function'){ onDraw = distanceMVals; distanceMVals = null; }
    if (!idxVals) idxVals = [];
    if (!distanceFVals) distanceFVals = [];
    if (!distanceMVals) distanceMVals = [];
    function ensureIdx(){
      while (idxVals.length < parVals.length) idxVals.push(idxVals.length + 1);
      idxVals.length = parVals.length;
    }
    function ensureDistances(values){
      while (values.length < parVals.length) values.push('');
      values.length = parVals.length;
    }
    function readDistance(inp){
      const raw = String(inp.value == null ? '' : inp.value).trim();
      if (raw === '') return '';
      const value = Number(raw);
      return Number.isFinite(value) && value >= 0 ? value : '';
    }
    function sync(){
      $$('.pe-par', box).forEach(inp => { parVals[+inp.dataset.i] = Math.max(3, Math.min(6, +inp.value || 4)); });
      ensureIdx();
      $$('.pe-idx', box).forEach(inp => {
        const n = parVals.length;
        idxVals[+inp.dataset.i] = Math.max(1, Math.min(n, +inp.value || ( +inp.dataset.i + 1)));
      });
      ensureDistances(distanceFVals);
      ensureDistances(distanceMVals);
      $$('.pe-distance-f', box).forEach(inp => { distanceFVals[+inp.dataset.i] = readDistance(inp); });
      $$('.pe-distance-m', box).forEach(inp => { distanceMVals[+inp.dataset.i] = readDistance(inp); });
    }
    function draw(){
      ensureIdx();
      ensureDistances(distanceFVals);
      ensureDistances(distanceMVals);
      box.innerHTML = parEditorHtml(parVals, idxVals, distanceFVals, distanceMVals);
      $$('.pe-par', box).forEach(inp => inp.addEventListener('input', () => { parVals[+inp.dataset.i] = Math.max(3, Math.min(6, +inp.value || 4)); }));
      $$('.pe-idx', box).forEach(inp => inp.addEventListener('input', () => {
        const n = parVals.length;
        idxVals[+inp.dataset.i] = Math.max(1, Math.min(n, +inp.value || 1));
      }));
      $$('.pe-distance-f', box).forEach(inp => inp.addEventListener('input', () => { distanceFVals[+inp.dataset.i] = readDistance(inp); }));
      $$('.pe-distance-m', box).forEach(inp => inp.addEventListener('input', () => { distanceMVals[+inp.dataset.i] = readDistance(inp); }));
      $$('.pe-del', box).forEach(b => b.addEventListener('click', () => {
        sync();
        if (parVals.length <= 1){ APP.toast('حداقل یک میدان لازم است', 'red'); return; }
        const i = +b.dataset.i;
        parVals.splice(i, 1); idxVals.splice(i, 1); distanceFVals.splice(i, 1); distanceMVals.splice(i, 1); draw();
      }));
      const add = box.querySelector('#pe-add');
      if (add) add.addEventListener('click', () => { sync(); parVals.push(4); idxVals.push(parVals.length); distanceFVals.push(''); distanceMVals.push(''); draw(); });
      if (onDraw) onDraw();
    }
    draw();
    return draw;
  }
  function extraTours(){ try{ const a = JSON.parse(localStorage.getItem('ga_tournaments')||'[]'); return Array.isArray(a) ? a.map(unwrapTour) : []; }catch(e){ return []; } }
  function extraCards(){ try{ return JSON.parse(localStorage.getItem('ga_scorecards')||'[]'); }catch(e){ return []; } }
  /* ═══ DRAFT_BRIDGE_V1 — پلِ «پیش‌نویس» به «گزارش» ═══════════════════════════
     ریشهٔ باگ ۱۴۰۵/۰۹/۱۱: هر ضربه‌ای که در ویزارد وارد می‌شد به ga_score_draft می‌رفت،
     ولی گزارش روز / گزارش پایانی / استوری فقط از ga_scorecards (کارت‌های ثبت‌نهایی‌شده)
     می‌خواندند. تا وقتی «✅ ثبت نهایی» زده نمی‌شد، خروجی روز کاملاً خالی می‌آمد
     (dayTables[0].rows = 0) و کاربر «اطلاعات نیامده» می‌دید.
     این تابع پیش‌نویس‌های همان مسابقه را به‌صورت «کارت موقت» کنار کارت‌های ثبت‌شده
     می‌گذارد تا هر ورودی — حتی یک نفر در یک میدان — در خروجی دیده شود.
     قواعد:
       • کارت ثبت‌شده برای همان (بازیکن، روز) همیشه برندهٔ پیش‌نویس است (دادهٔ رسمی).
       • فقط میدان‌هایی که ضربهٔ معتبر (>۰) دارند منتقل می‌شوند.
       • پیش‌نویس هیچ‌وقت روی دیسک نوشته نمی‌شود؛ فقط برای خواندن است. */
  function cardsWithDrafts(t){
    const out = extraCards().slice();
    let draft = {};
    try { draft = (scDraftLoad()[t[0]] || {}); } catch(e){ draft = {}; }
    const multi = isMulti(t);
    const dayList = multi ? (D.tourDaysOf(t) || []).map((_x, i) => i) : [0];
    Object.keys(draft).forEach(k => {
      if (k === '__meta') return;
      const d = draft[k];
      if (!d) return;
      const pid = k.startsWith('free:') ? k : +k;
      dayList.forEach(di => {
        const hmap = dayHolesOf(t, d, di);
        const keys = Object.keys(hmap || {}).filter(h => Number.isFinite(+(hmap[h] || {}).s) && +(hmap[h] || {}).s > 0);
        if (!keys.length) return;
        /* اگر کارت رسمی همان روز هست، پیش‌نویس نادیده گرفته می‌شود */
        const has = out.some(c => c && +c.tour === +t[0] && String(c.pid) === String(pid) &&
                                  (multi ? (+c.day || 0) === di : true));
        if (has) return;
        const strokes = {};
        keys.forEach(h => { const e2 = hmap[h] || {}; strokes[h] = (+e2.s || 0) + (+e2.pen || 0); });
        out.push(multi ? { tour: t[0], pid, day: di, strokes, live: true }
                       : { tour: t[0], pid, strokes, live: true });
      });
    });
    return out;
  }
  /* فهرست کارت‌های «در جریان» برای شفافیت در UI:
     [{pid, day, holes, need, name}] — تا کاربر بداند چند نفر و چند میدان ثبت شده. */
  function liveDraftRows(t){
    const rows = [];
    let draft = {};
    try { draft = (scDraftLoad()[t[0]] || {}); } catch(e){ draft = {}; }
    const multi = isMulti(t);
    const dayList = multi ? (D.tourDaysOf(t) || []).map((_x, i) => i) : [0];
    Object.keys(draft).forEach(k => {
      if (k === '__meta') return;
      const d = draft[k];
      if (!d) return;
      const pid = k.startsWith('free:') ? k : +k;
      dayList.forEach(di => {
        const hmap = dayHolesOf(t, d, di);
        const n = Object.keys(hmap || {}).filter(h => Number.isFinite(+(hmap[h] || {}).s) && +(hmap[h] || {}).s > 0).length;
        if (!n) return;
        const need = dayHoleIds(t, di).length;
        const isFinal = dayFinal(t, d, di);
        rows.push({ pid, day: di, holes: n, need, final: isFinal, done: n >= need });
      });
    });
    return rows;
  }
  function saveCourses(a){ try{ localStorage.setItem('ga_courses', JSON.stringify(a)); }catch(e){} }
  /* uid پایدار برای هر مسابقه (کلید ادغام ابری). رکوردهای قدیمی بدون uid، هش قطعی می‌گیرند
     تا روی همهٔ دستگاه‌ها یکسان باشد و ویرایش نام، هویت مسابقه را عوض نکند. */
  function ensureTourUids(a){
    const out = Array.isArray(a) ? a : [];
    out.forEach(t => {
      if (!t || typeof t !== 'object' || t.uid) return;
      const n = String(t.name || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!n) return;
      let h = 5381;
      const s = n + '|' + String(t.date || '');
      for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
      t.uid = 'L' + h.toString(36);
    });
    return out;
  }
  function tourKeyOfLocal(t){
    if (!t || typeof t !== 'object') return '';
    const n = String(t.name || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!n) return '';
    let h = 5381;
    const s = n + '|' + String(t.date || '');
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    const hashKey = 'L' + h.toString(36);
    /* TOUR_KEY_TRAP_V1 — uidِ هش‌محور نباید کلید جدا بسازد (ریشهٔ تکرار مسابقات) */
    if (!t.uid) return hashKey;
    const u = String(t.uid);
    if (u.charAt(0) === 'L' && u.slice(1) === h.toString(36)) return hashKey;
    return 'U' + u;
  }
  function newTourUid(){ return 'T' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function tourDelList(){
    try { const a = JSON.parse(localStorage.getItem('ga_tour_del') || '[]'); return Array.isArray(a) ? a : []; } catch(e){ return []; }
  }
  /* حذفِ مسابقه باید در ga_tour_del ثبت شود؛ وگرنه ادغام ابری آن را برمی‌گرداند. */
  function saveTours(a){
    try{
      a = ensureTourUids(a);
      let prev = [];
      try { prev = JSON.parse(localStorage.getItem('ga_tournaments') || '[]'); } catch(e){}
      const next = {}; (a || []).forEach(t => { const k = tourKeyOfLocal(t); if (k) next[k] = 1; });
      const del = tourDelList().filter(d => d && d.k && !next[d.k]);
      (prev || []).forEach(t => {
        const k = tourKeyOfLocal(t);
        if (k && !next[k] && !del.some(d => d.k === k)) del.push({ k: k, at: new Date().toISOString() });
      });
      localStorage.setItem('ga_tour_del', JSON.stringify(del.slice(-600)));
      localStorage.setItem('ga_tournaments', JSON.stringify(a));
    }catch(e){}
  }
  /* با حذف یک مسابقه، شناسه‌های بعدی (1000+اندیس) جابه‌جا می‌شوند و نتایج/کارت‌ها/پیش‌نویس‌ها
     به مسابقهٔ اشتباه می‌چسبند. این تابع تاریخچه را همراه جابه‌جایی، بازشماره می‌کند. */
  function reindexTourHistory(idx){
    const from = 1000 + (+idx) + 1;
    const shiftObj = (raw) => {
      let o; try { o = JSON.parse(raw || '{}'); } catch(e){ return null; }
      if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
      let changed = false; const out = {};
      Object.keys(o).forEach(k => {
        const n = +k;
        if (Number.isFinite(n) && n >= from) { out[n - 1] = o[k]; changed = true; }
        else out[k] = o[k];
      });
      return changed ? JSON.stringify(out) : null;
    };
    ['ga_results', 'ga_score_draft'].forEach(k => {
      const v = shiftObj(localStorage.getItem(k));
      if (v) localStorage.setItem(k, v);
    });
    try {
      const cards = JSON.parse(localStorage.getItem('ga_scorecards') || '[]');
      if (Array.isArray(cards)){
        let changed = false;
        const next = cards.map(c => {
          if (c && Number.isFinite(+c.tour) && +c.tour >= from) { changed = true; return Object.assign({}, c, { tour: +c.tour - 1 }); }
          return c;
        });
        if (changed) localStorage.setItem('ga_scorecards', JSON.stringify(next));
      }
    }catch(e){}
  }
  /* نام حساب کاربری هم باید با نام بازیکن هم‌گام شود؛ پنل، نام سربرگ را از ga_accounts می‌خواند. */
  function syncAccountName(pid, name){
    try {
      const A = window.GA_AUTH;
      if (!A || !A.accounts || typeof A.accounts.list !== 'function') return;
      try { var pr = A.profile && A.profile(); if (!pr || pr.role !== 'admin') return; } catch (e) { return; }
      if (A.accounts.loaded && !A.accounts.loaded()) return;
      const full = String(name || '').trim();
      if (!full) return;
      const list = A.accounts.list();
      const rec = list.find(x => x && +x.pid === +pid);
      if (!rec || !rec.id || rec.name === full) return;
      A.accounts.save(list.map(x => x.id === rec.id ? Object.assign({}, x, { name: full }) : x));
    } catch(e){}
  }
  /* SCORE_STAMP_V1 — مهر زمانی «ضربه» با ساعت سرور (اگر ابر در دسترس باشد).
     برای ادغام چنددستگاهی لازم است: نسخهٔ تازه‌تر همان کارت برنده می‌شود. */
  function scoreStamp(){
    try {
      if (window.GA_CLOUD && typeof GA_CLOUD.nowIso === 'function') return GA_CLOUD.nowIso();
      var off = 0;
      try { off = Number(JSON.parse(localStorage.getItem('ga_clock_offset') || '0')) || 0; } catch(e){}
      return new Date(Date.now() + off).toISOString();
    } catch(e){ return new Date().toISOString(); }
  }
  /* CARD_DEDUPE_WRITE_V1 — نوشتن کارت‌ها همیشه یکتا (مسابقه،بازیکن،روز) است.
     این یک تور ایمنی است: حتی اگر جایی کارت تکراری ساخته شود، ذخیره‌سازی آن را
     جمع می‌کند تا گزارش/ادغام ابری دو بار نشمارد. */
  function cardsUniq(list){
    var out = [], pos = {};
    (Array.isArray(list) ? list : []).forEach(function(c){
      if (!c || c.tour == null || c.pid == null) return;
      var day = (c.day == null || !isFinite(+c.day)) ? 0 : +c.day;
      var k = String(c.tour) + '|' + String(c.pid) + '|' + day;
      var row = (c.day == null) ? c : Object.assign({}, c, { day: day });
      if (pos[k] === undefined){ pos[k] = out.length; out.push(row); }
      else out[pos[k]] = row;
    });
    return out;
  }
  function saveCards(a){
    var list = cardsUniq(a);
    /* کارت‌های حذف‌شده صریحاً (نتایج پاک‌شده) دوباره نوشته نمی‌شوند */
    try {
      var dead = {}, dels = D.loadResultsDel ? D.loadResultsDel() : [];
      dels.forEach(function(x){ if (x && x.k != null) dead[String(x.k)] = 1; });
      if (Object.keys(dead).length) list = list.filter(function(c){ return !dead[String(c.tour)]; });
    } catch(e){}
    try{ localStorage.setItem('ga_scorecards', JSON.stringify(list)); }catch(e){}
  }

  /* ═══════════════ API ═══════════════ */
  window.MGMT = {
    pageMgmt, pageUsers, pageSubs, pageMessages, renderMgmtTab, customEvents, saveEvents,
    customPlayers, saveCustomPlayers, playerEdits, savePlayerEdits,
    reindexTourHistory, saveTours, newTourUid,
    playerUsers, savePlayerUsers, playerFull,
    getSettings, saveSettings, DEFAULTS,
    getSiteInfo, saveSiteInfo, SITE_DEFAULTS,
    drawSatellite, openMapPicker, mgmtCoins, mgmtHonor, mgmtShop,
    /* MULTIDAY_V1 — سطح تست‌پذیر موتور مسابقه (پیش‌نویس/ثبت نهایی/انصراف) */
    _test: { scFinalize, scDraftLoad, scDraftSave, scDraftTour, syncResultsFromCards, scAutoFinalize,
             /* STORY_TEST_HOOK — برای تست زندهٔ استوری نتایج بدون لاگین/کلیک */
             storyReportPng,
             finalizeTournament, scWithdraw, scPenalty, scRemovePlayer, isMulti, dayHolesOf, dayFinal,
             mgmtTournaments, mgmtResults, pageMgmt, renderMgmtTab, tourReport, openScoreWizard, openScorecardModal, get mgmtTab(){ return mgmtTab; }, set mgmtTab(v){ mgmtTab = v; },
             defaultDays, playDaysCount, multiDayBoxHtml, mgmtCalendar,
             /* DAY_BUG_TEST_HOOKS — برای تست خودکار باگ گزارش روز/بستن مسابقه */
             dayOutput, dayStoryPng, reopenTournament, tourClosed, cardsWithDrafts, liveDraftRows, scFinalize },
  };
})();
