/* ═══════════════ پات کلاب • Putt Club Golf Academy — App ═══════════════ */
(function(){
  const D = window.Data;
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

  /* مودال تأیید مشترک — به جای confirm() برای همهٔ حذف‌های مهم
     نام آیتم به رنگ قرمز، بولد، بزرگ نمایش داده می‌شود.
     options: { title, itemName (نام آیتم), body (توضیح اختیاری), danger (پیش‌فرض true), confirmLabel, cancelLabel, onYes } */
  let __confirmPopEl = null;
  function confirmPop(options){
    const o = Object.assign({ title:'تأیید', itemName:'', body:'', danger:true, confirmLabel:'بله، حذف شود', cancelLabel:'انصراف' }, options || {});
    if (!__confirmPopEl){
      __confirmPopEl = document.createElement('div');
      __confirmPopEl.id = 'ga-confirm-pop';
      __confirmPopEl.setAttribute('dir','rtl');
      __confirmPopEl.style.cssText = 'position:fixed;inset:0;z-index:9990;display:none;align-items:center;justify-content:center;background:rgba(4,8,14,.78);backdrop-filter:blur(6px);padding:14px;box-sizing:border-box';
      document.body.appendChild(__confirmPopEl);
    }
    const m = __confirmPopEl;
    const nameHtml = o.itemName
      ? `<div style="margin:8px 0 14px;padding:12px 14px;background:rgba(229,80,80,.08);border:1px solid rgba(229,80,80,.35);border-radius:12px;font-size:18px;font-weight:900;color:#e74c3c;line-height:1.6;text-align:center;letter-spacing:.2px;word-break:break-word">${esc(o.itemName)}</div>`
      : '';
    const bodyHtml = o.body ? `<p style="margin:0 0 8px;color:#cfd6dd;font-size:13.5px;line-height:1.9">${esc(o.body)}</p>` : '';
    m.innerHTML = `
      <div role="alertdialog" aria-modal="true" aria-labelledby="ga-cp-title" style="background:linear-gradient(180deg,#0d1b2a 0%,#0a1421 100%);border:1px solid rgba(229,80,80,.45);border-radius:18px;padding:22px 22px 18px;max-width:min(460px,92vw);width:100%;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#e6edf3;font-family:inherit">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
          <span aria-hidden="true" style="display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;background:rgba(229,80,80,.18);color:#e74c3c;font-size:20px">⚠</span>
          <h3 id="ga-cp-title" style="margin:0;font-size:16px;font-weight:900">${esc(o.title)}</h3>
        </div>
        ${bodyHtml}${nameHtml}
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:6px;flex-wrap:wrap">
          <button type="button" id="ga-cp-no" style="flex:1;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid #b5994a55;background:transparent;color:#e6edf3;font:inherit;font-weight:700;cursor:pointer">${esc(o.cancelLabel)}</button>
          <button type="button" id="ga-cp-yes" style="flex:1;min-height:44px;padding:8px 14px;border-radius:10px;border:0;background:linear-gradient(180deg,#e85d4c 0%,#c0392b 100%);color:#fff;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(192,57,43,.35)">${esc(o.confirmLabel)}</button>
        </div>
      </div>`;
    return new Promise(resolve => {
      const yes = () => { teardown(); try { if (typeof o.onYes === 'function') o.onYes(); } catch(e){ console.error('confirmPop onYes:',e); } resolve(true); };
      const no  = () => { teardown(); resolve(false); };
      function teardown(){
        m.style.display = 'none';
        m.querySelector('#ga-cp-yes').removeEventListener('click', yes);
        m.querySelector('#ga-cp-no').removeEventListener('click', no);
        document.removeEventListener('keydown', onKey, true);
      }
      function onKey(e){ if (m.style.display === 'none') return; if (e.key === 'Escape'){ e.preventDefault(); no(); } else if (e.key === 'Enter'){ e.preventDefault(); yes(); } }
      m.style.display = 'flex';
      m.querySelector('#ga-cp-yes').addEventListener('click', yes);
      m.querySelector('#ga-cp-no').addEventListener('click', no);
      document.addEventListener('keydown', onKey, true);
      /* دکمهٔ پیش‌فرض فوکوس: انصراف — برای جلوگیری از حذف تصادفی با Enter */
      const noBtn = m.querySelector('#ga-cp-no'); if (noBtn) try { noBtn.focus(); } catch(e){}
    });
  }
  const L = (id, fallback) => window.UI_LABELS ? UI_LABELS.t(id, fallback) : fallback;
  const Bnd = () => {
    try { if (window.GA_BRAND) return GA_BRAND.get(); } catch(e){}
    return { nameFa:'آکادمی گلف پات کلاب', nameShortFa:'پات کلاب', nameEn:'Putt Club Golf Academy', nameShortEn:'Putt Club', instagram:'puttclub' };
  };

  /* ذخیره‌سازی امن — در پیش‌نمایش sandbox شده، localStorage در دسترس نیست */
  const store = (() => {
    try {
      localStorage.setItem('__ga_t', '1'); localStorage.removeItem('__ga_t');
      return { get: k => localStorage.getItem(k), set: (k,v) => localStorage.setItem(k, String(v)), remove: k => localStorage.removeItem(k), persistent: true };
    } catch(e) {
      const m = {};
      return { get: k => (k in m ? m[k] : null), set: (k,v) => { m[k] = String(v); }, remove: k => { delete m[k]; }, persistent: false };
    }
  })();

  /* ── احراز هویت: یوزرهای سیستم (دو سطح: مدیر / عضو) ── */
  function cyrb53(str, seed=0){
    let h1 = 0xdeadbeef^seed, h2 = 0x41c6ce57^seed;
    for (let i=0, ch; i<str.length; i++){
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1^ch, 2654435761);
      h2 = Math.imul(h2^ch, 1597334677);
    }
    h1 = Math.imul(h1^(h1>>>16), 2246822507) ^ Math.imul(h2^(h2>>>13), 3266489909);
    h2 = Math.imul(h2^(h2>>>16), 2246822507) ^ Math.imul(h1^(h1>>>13), 3266489909);
    return (4294967296*(2097151&h2)+(h1>>>0)).toString(36);
  }
  /* ── حساب‌ها (ابری — 2026-10-07) ──
     یوزر/نقش در جدول ga_accounts و رمز فقط در Supabase Auth است (GA_AUTH در js/auth.js).
     • پنل اعضا: فقط حساب واردشدهٔ خودِ کاربر در دسترس است.
     • adminpanel: فهرست کامل از تابع ga-accounts (فقط مدیر)؛ save تفاوت‌ها را به سرور می‌فرستد.
     دیگر هیچ یوزر/رمز پیش‌فرضی (golf1405) روی دستگاه ساخته نمی‌شود و ورود محلی وجود ندارد. */
  const AUTH = () => window.GA_AUTH || null;
  function loadUsers(){
    const A = AUTH();
    if (!A) return [];
    if (A.mode() === 'adminpanel') return A.accounts.list();
    const me = A.profile();
    return me && !me.console ? [me] : [];
  }
  function saveUsers(a){
    const A = AUTH();
    if (A && A.mode() === 'adminpanel') A.accounts.save(a);
  }
  function seedUsers(){ return loadUsers(); }
  function userRec(u){
    const key = String(u || '').trim().toLowerCase();
    if (!key) return null;
    const A = AUTH(), me = A ? A.profile() : null;
    if (me && String(me.user || '').toLowerCase() === key) return me;
    return loadUsers().find(x => String(x.user || '').trim().toLowerCase() === key) || null;
  }
  /* سربرگ کنار صفحه («عضو آکادمی — …») باید همان لحظه‌ای که نامِ بازیکن عوض می‌شود تازه شود.
     قبلاً فقط هنگام ورود/تغییر نقش نوشته می‌شد و تا رفرش، نامِ قدیمی می‌ماند. */
  function refreshUserLabel(){
    const el = $('#user-label');
    if (!el || !currentUser) return;
    const next = userLabelFor(currentUser);
    if (el.textContent !== next) el.textContent = next;
  }
  function isMain(u){ const r = userRec(u); return !!(r && r.main && r.active); }
  function isAdmin(u){ const r = userRec(u); return !!(r && r.role === 'admin' && r.active); }
  /* ── نامِ نمایشیِ عضو: یک منبع، همهٔ صفحه‌ها ─────────────────────────────────
     منبعِ حقیقت پروندهٔ بازیکن (ga_players.pid) است که مدیر در پنل مدیریت ویرایش می‌کند؛
     نامِ حساب (ga_accounts.name) فقط پشتیبان است. قبلاً فقط «سربرگ کنار» از این قاعده
     پیروی می‌کرد و «بخش اعضا»، کارت رنک، سربرگ خوش‌آمد و «دسترسی سریع» هنوز نامِ قدیمیِ
     حساب را می‌خواندند — همان چیزی که کاربر دید: تغییر نام در ادمین‌پنل، بی‌اثر در پنل. */
  function displayNameOf(u){
    const r = userRec(u);
    if (!r) return String(u || '');
    if (window.Data && typeof Data.accountDisplayName === 'function') return Data.accountDisplayName(r, u);
    let pname = '';
    try { if (r.pid && window.Data && Data.playerFullName) pname = Data.playerFullName(r.pid); } catch(e){}
    return pname || String(r.name || '').trim() || String(u || '');
  }
  function userLabelFor(u){
    const r = userRec(u);
    if (r){
      if (r.role === 'admin') return (r.main ? 'مدیر اصلی آکادمی' : (displayNameOf(u) || 'مدیر'));
      return 'عضو آکادمی — ' + displayNameOf(u);
    }
    return 'کاربر';
  }
  /* نقشهٔ «بازیکن ← یوزر» روی این دستگاه محلی است (ga_player_users در فهرست SKIP است)؛ پس از تفکیک
     پنل/ادمین‌پنل، ادمین‌پنل این نقشه را نداشت و مشخصات شخصی «منتقل نشده» دیده می‌شد.
     منبعِ ابریِ همین نقشه، ستون pid در ga_accounts است: از آن بازسازی می‌شود. */
  function hydratePlayerUsers(){
    try {
      const A = AUTH();
      if (!A || A.mode() !== 'adminpanel' || !A.accounts || !A.accounts.loaded || !A.accounts.loaded()) return;
      const list = A.accounts.list() || [];
      if (!list.length || !window.MGMT || !MGMT.playerUsers || !MGMT.savePlayerUsers) return;
      const pu = MGMT.playerUsers();
      let changed = false;
      list.forEach(a => {
        if (!a || !a.pid || !a.user) return;
        if (!pu[a.pid]) { pu[a.pid] = { user: a.user, name: a.name || '', active: a.active !== false }; changed = true; }
      });
      if (changed) MGMT.savePlayerUsers(pu);
    } catch(e){}
  }

  /* ── State ── */
  let S = null;      // raw state (courses/tournaments/scorecards/activities)
  let A = null;      // analytics
  let currentUser = '';   /* تا ورود ابری هیچ هویتی فرض نمی‌شود */

  function recompute(){
    try {
      A = D.compute(S);
      applyStateToForms();
    } catch (e) {
      console.error('recompute', e);
    }
  }

  /* ── ابزارهای کمکی UI ── */
  const avatar = pid => (window.Data && Data.photoOf) ? Data.photoOf(pid) : (pid % 2 ? 'assets/avatar_m.webp' : 'assets/avatar_f.webp');
  /* انتشار عمومی در سایت: مسیرهای نسبی باید مطلق شوند تا روی صفحهٔ سایت کار کنند */
  const siteAsset = u => /^(https?:|data:)/.test(u || '') ? u : '/' + String(u || '').replace(/^\/+/, '');
  /* آواتار کوچک برای انتشار در سایت: عکس‌های سنگین پایه۶۴ به تصویر کوچک تبدیل می‌شوند.
     ⚠️ نکتهٔ iOS: سفاری نمی‌تواند WebP بسازد و بی‌صدا PNG می‌دهد (~۲۳KB برای ۹۶px)؛
     سه تا از آن‌ها سقف حجم تابع ga-sync را رد می‌کند و انتشار با «no valid rows»
     می‌شکند. پس هم اندازه کوچک‌تر شد و هم fallback به JPEG اضافه شد. */
  const siteAvatar = pid => Promise.resolve().then(() => {
    let a = siteAsset(avatar(pid));
    if (!a || !/^data:/.test(a) || a.length < 20000) return a;
    return new Promise(res => {
      let settled = false;
      const done = v => { if (!settled) { settled = true; res(v); } };
      /* مهلت ۴ ثانیه‌ای: اگر onload به هر دلیلی شلیک نشد (رفتار شناخته‌شدهٔ iOS)،
         انتشار هرگز معلق نمی‌ماند — آواتار خالی می‌رود و بقیهٔ سکو منتشر می‌شود. */
      const timer = setTimeout(() => done(''), 4000);
      const img = new Image();
      img.onload = () => {
        try {
          const px = 80;                       /* ۹۶ → ۸۰ (سبک‌تر) */
          const c = document.createElement('canvas'); c.width = px; c.height = px;
          const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
          const m = Math.min(img.width || px, img.height || px);
          ctx.drawImage(img, ((img.width || px) - m) / 2, ((img.height || px) - m) / 2, m, m, 0, 0, px, px);
          let out = c.toDataURL('image/webp', 0.75);
          /* تشخیص واقعی WebP: سفاری نمی‌تواند WebP بسازد و بی‌صدا PNG می‌دهد. */
          if (!out || out.indexOf('data:image/webp') !== 0) out = c.toDataURL('image/jpeg', 0.75);
          clearTimeout(timer);
          done(out && out.length < a.length ? out : '');
        } catch (e) { clearTimeout(timer); done(''); }
      };
      img.onerror = () => { clearTimeout(timer); done(''); };
      img.src = a;
    });
  });
  async function publishToSite(rows, options={}){
    if (!window.GA_SYNC || !GA_SYNC.public) {
      const e=new Error('لایهٔ ابر بارگذاری نشده است.');
      if (typeof options.onError==='function') options.onError(e);
      if (!options.quiet) APP.toast(e.message, 'orange');
      return false;
    }
    try { await GA_SYNC.public(rows); return true; }
    catch (e) {
      if (typeof options.onError==='function') options.onError(e);
      if (!options.quiet) APP.toast('انتشار در سایت انجام نشد: ' + (e && e.message || e), 'red');
      return false;
    }
  }
  const ringColor = rk => rk === 'Gold Elite' ? 'gold' : rk === 'Red' ? 'red' : rk === 'Blue' ? 'blue' : rk === 'Green' ? 'green' : 'dim';
  function rankPill(rk){
    const def = D.RANK_DEF.find(r => r[0] === rk) || D.RANK_DEF[0];
    return `<span class="rank-pill" style="background:${def[3]}22;color:${def[3]};border:1px solid ${def[3]}55">${D.RANK_TEXT[rk] || def[1]}</span>`;
  }
  /* Honor Rank — چیپ رنک برای کل سایت */
  function careerOfPid(pid){
    return AV.progressStats(pid && A && A.CAREER ? A.CAREER[+pid] : null);
  }
  function honorOfPid(pid){
    let u = null;
    try { u = loadUsers().find(x => +x.pid === +pid); } catch(e){}
    // بازیکن الزاماً یوزر ندارد؛ هویت بازیکن از pid می‌آید، نه نام کاربری.
    return AV.honorOf(u ? u.user : '', careerOfPid(pid));
  }
  function honorChip(pid, mini){
    const hn = honorOfPid(pid); const r = hn.rank;
    return `<span class="rank-pill" style="display:inline-flex;align-items:center;gap:5px;background:${r.bg2}33;color:${r.title};border:1px solid ${r.border}66" title="${esc(r.fa)} — Level ${r.lv}">
      ${AV.badgeSVG(r, mini ? 15 : 18)}<span style="direction:ltr;font-size:${mini ? 10 : 11}px;font-weight:800">${esc(r.en)}</span></span>`;
  }
  function formChips(form){
    return `<div class="form-chips">${(form||[]).map(f => {
      const m = D.FORM_META[f];
      return m ? `<span class="${m.c}" title="${f}">${m.t}</span>` : `<span>—</span>`;
    }).join('')}</div>`;
  }
  function changeBadge(ch){
    if (ch > 0) return `<span class="chip green">▲ ${D.fa(ch)}</span>`;
    if (ch < 0) return `<span class="chip red">▼ ${D.fa(Math.abs(ch))}</span>`;
    return `<span class="chip dim">—</span>`;
  }
  /* STARS_V1 — تصویر ستارهٔ برند جای کاراکتر ★ (قبلاً دایرهٔ گرادیانی با متن) */
  const medal = r => {
    if (r === 1) return '<span class="tv-medal gold" role="img" aria-label="ستارهٔ طلا" title="طلا"></span>';
    if (r === 2) return '<span class="tv-medal silver" role="img" aria-label="ستارهٔ نقره" title="نقره"></span>';
    if (r === 3) return '<span class="tv-medal bronze" role="img" aria-label="ستارهٔ برنز" title="برنز"></span>';
    return '';
  };
  function rankCell(r){
    if (r === 1 || r === 2 || r === 3) return medal(r);
    return `<span class="tv-rk">${D.fa(r)}</span>`;
  }
  function storyBtn(id){
    return `<button type="button" class="btn sm" id="${id}" style="background:linear-gradient(135deg,#d62976,#fa7e1e);color:#fff;font-weight:800;padding:6px 12px" title="خروجی عکس ۱۰۸۰×۱۹۲۰ آمادهٔ استوری اینستاگرام">📱 استوری</button>`;
  }
  function showStoryPreview(blob, fname, shareTitle){
    const url = URL.createObjectURL(blob);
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
      const f = new File([blob], fname, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: shareTitle || fname }).catch(() => {});
      else toast('اشتراک مستقیم روی این مرورگر نیست — همان «⬇ دانلود عکس» را بزن', 'orange');
    };
    const fx = new File([blob], fname, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [fx] })){
      navigator.share({ files: [fx], title: shareTitle || fname }).catch(() => {});
    } else {
      const a = document.createElement('a'); a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
    }
    toast('📱 عکس استوری آماده شد ✓', 'green');
  }
  /* ═══════════ STORY_SAFE_CTX_V2 — لایهٔ مقاوم‌سازی مشترک همهٔ استوری‌ها ═══════════
     درس گرفته از باگ‌های واقعی این پروژه:
       • «فقط پس‌زمینه» ← خطا در img.onload / afterLogo که بیرون از زنجیرهٔ promise بود
       • «Can't find variable: F» ← destructuring ناقص helpers
       • گرادیانِ پشتیبانی‌نشده ← استثنا در وسط paint
     این لایه تضمین می‌کند هیچ‌کدام از این‌ها کل تصویر را نکشد. */
  const STORY_NOOP = () => {};
  function storySafeCtx(c){
    try {
      ['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern'].forEach(k => {
        const orig = c[k];
        if (typeof orig !== 'function'){ c[k] = () => ({ addColorStop: STORY_NOOP }); return; }
        c[k] = function(){
          try { return orig.apply(c, arguments); }
          catch (e){ return { addColorStop: STORY_NOOP }; }
        };
      });
    } catch (e) {}
    return c;
  }
  /* اجرای امن یک تابع نقاشی: خطا را می‌بلعد و گزارش می‌دهد، ولی تصویر را نیمه‌کاره رها نمی‌کند */
  /* برای استفادهٔ mgmt.js هم روی window منتشر می‌شود (استوری نتایج مسابقه) */
  try { window.storySafeCtx = storySafeCtx; window.storyTry = storyTry; } catch (e) {}
  /* ═══════════ STORY_V13_SHARED_V1 — کتابخانهٔ یکتای پس‌زمینه/نوار/فوتر استوری ═══════════
     استوری‌های پنل (app.js)، سایت (site-season.js) و نتایج مسابقات (mgmt.js) هر سه
     از همین یک منبع تغذیه می‌کنند تا سه استوری کنار هم یک برند دیده شوند.
     سکوی قهرمانی و تقویم از قبل V13 بودند؛ نتایج مسابقات تنها استوری جامانده بود. */
  const STORY_V13 = {
    LINE: '#fff596', LINE2: '#facd52', GLOW: '#e4a81e', OUT: '#ffc63e',
    RULE: '#e2b834', RULE_TH: '#ba9422', TXT_TOP: '#fce89e', TXT_BOT: '#ccac52',
    FOOT_TOP: '#ecc66c', FOOT_BOT: '#aa842e', MON_TOP: '#f4da82', MON_BOT: '#c4a040',
    CREAM: '#f0e8d6', EMER: '#28cd96', INK: 'rgba(3,15,9,.92)',
    /* پس‌زمینه: تصویر اثر کامل اگر موجود است، وگرنه گرادیان سبز + هالهٔ کهربایی */
    bg(c, W, H, img){
      if (img){ try { c.drawImage(img, 0, 0, W, H); return true; } catch (e) {} }
      try {
        const g = c.createLinearGradient(0, 0, W * .35, H);
        g.addColorStop(0, '#04140c'); g.addColorStop(.5, '#07200f'); g.addColorStop(1, '#020a06');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      } catch (e) { c.fillStyle = '#05170e'; c.fillRect(0, 0, W, H); }
      const rg = (x, y, r, a) => {
        try {
          const rr = c.createRadialGradient(x, y, 0, x, y, r);
          rr.addColorStop(0, 'rgba(228,168,30,' + a + ')'); rr.addColorStop(1, 'rgba(228,168,30,0)');
          c.fillStyle = rr; c.fillRect(x - r, y - r, r * 2, r * 2);
        } catch (e) {
          c.fillStyle = 'rgba(228,168,30,' + (a * .35) + ')';
          c.beginPath(); c.arc(x, y, r * .6, 0, 7); c.fill();
        }
      };
      rg(930, 160, 460, .20); rg(120, 1760, 500, .16); rg(540, 980, 760, .07);
      return true;
    },
    topBar(c, W){
      try {
        const tg = c.createLinearGradient(0, 0, W, 0);
        tg.addColorStop(0, '#7a5f17'); tg.addColorStop(.25, '#d4af37');
        tg.addColorStop(.5, '#f7e7ac'); tg.addColorStop(.75, '#d4af37'); tg.addColorStop(1, '#7a5f17');
        c.fillStyle = tg; c.fillRect(0, 0, W, 14);
      } catch (e) { c.fillStyle = '#c9a227'; c.fillRect(0, 0, W, 14); }
    },
    /* خط طلایی درخشان (سه‌پاس) */
    rule(c, x0, x1, y, th, core, glow){
      core = core || '226,184,52'; glow = glow || '180,130,26';
      try {
        c.save();
        const g1 = c.createLinearGradient(x0, 0, x1, 0);
        g1.addColorStop(0, 'rgba(228,168,30,0)'); g1.addColorStop(.5, 'rgba(228,168,30,.55)');
        g1.addColorStop(1, 'rgba(228,168,30,0)');
        c.fillStyle = g1; c.fillRect(x0, y - th, x1 - x0, th * 2);
        c.shadowColor = 'rgba(228,168,30,.55)'; c.shadowBlur = 14;
        const gg = c.createLinearGradient(x0, 0, x1, 0);
        gg.addColorStop(0, 'rgba(' + glow + ',0)'); gg.addColorStop(.5, 'rgba(' + glow + ',1)');
        gg.addColorStop(1, 'rgba(' + glow + ',0)');
        c.fillStyle = gg; c.fillRect(x0, y, x1 - x0, th);
        c.restore();
        const gc = c.createLinearGradient(x0, 0, x1, 0);
        gc.addColorStop(0, 'rgba(' + core + ',0)'); gc.addColorStop(.28, 'rgba(' + core + ',1)');
        gc.addColorStop(.72, 'rgba(' + core + ',1)'); gc.addColorStop(1, 'rgba(' + core + ',0)');
        c.fillStyle = gc; c.fillRect(x0, y, x1 - x0, th);
      } catch (e) {
        try { c.restore(); } catch (e2) {}
        c.fillStyle = 'rgba(' + core + ',1)'; c.fillRect(x0, y, x1 - x0, th);
      }
    },
    /* کادر شیشه‌ای با پخش نور بیرونی — «افکت کل کادر» */
    glass(c, rrect, x0, y0, x1, y1, r){
      const w = x1 - x0, h = y1 - y0;
      try {
        c.save();
        c.shadowColor = 'rgba(255,198,62,.55)'; c.shadowBlur = 46;
        c.strokeStyle = 'rgba(255,198,62,.30)'; c.lineWidth = 10;
        rrect(x0, y0, w, h, r); c.stroke();
        c.shadowBlur = 22; c.strokeStyle = 'rgba(255,198,62,.42)'; c.lineWidth = 4;
        rrect(x0, y0, w, h, r); c.stroke();
        c.restore();
      } catch (e) { try { c.restore(); } catch (e2) {} }
      try {
        const bgd = c.createLinearGradient(0, y0, 0, y1);
        bgd.addColorStop(0, 'rgba(6,26,17,.94)'); bgd.addColorStop(.5, 'rgba(3,15,9,.95)');
        bgd.addColorStop(1, 'rgba(4,18,11,.94)');
        rrect(x0, y0, w, h, r); c.fillStyle = bgd; c.fill();
      } catch (e) { rrect(x0, y0, w, h, r); c.fillStyle = STORY_V13.INK; c.fill(); }
      try {
        c.save(); rrect(x0, y0, w, h, r); c.clip();
        const hi = c.createLinearGradient(0, y0, 0, y0 + h * .62);
        hi.addColorStop(0, 'rgba(240,255,246,.055)'); hi.addColorStop(1, 'rgba(240,255,246,0)');
        c.fillStyle = hi; c.fillRect(x0, y0, w, h * .62);
        c.beginPath(); c.moveTo(x1, y0); c.lineTo(x1, y0 + h * .46); c.lineTo(x0 + w * .20, y0);
        c.closePath(); c.fillStyle = 'rgba(255,255,250,.022)'; c.fill();
        const lo = c.createLinearGradient(0, y1 - 26, 0, y1);
        lo.addColorStop(0, 'rgba(232,205,132,0)'); lo.addColorStop(1, 'rgba(232,205,132,.10)');
        c.fillStyle = lo; c.fillRect(x0, y1 - 26, w, 26);
        c.restore();
      } catch (e) { try { c.restore(); } catch (e2) {} }
      try {
        c.save();
        c.shadowColor = 'rgba(228,168,30,.9)'; c.shadowBlur = 16;
        rrect(x0, y0, w, h, r); c.strokeStyle = STORY_V13.LINE2; c.lineWidth = 3; c.stroke();
        c.restore();
      } catch (e) { try { c.restore(); } catch (e2) {} }
      rrect(x0, y0, w, h, r); c.strokeStyle = STORY_V13.LINE; c.lineWidth = 2; c.stroke();
    },
    /* لوگو با هالهٔ طلایی + حلقهٔ درخشان — عیناً مثل تقویم و سکو */
    logo(c, W, pic, cx, cy, r){
      try {
        const halo = c.createRadialGradient(cx, cy, 0, cx, cy, r * 1.9);
        halo.addColorStop(0, 'rgba(198,163,74,.42)'); halo.addColorStop(1, 'rgba(198,163,74,0)');
        c.fillStyle = halo; c.fillRect(cx - r * 1.9, cy - r * 1.9, r * 3.8, r * 3.8);
      } catch (e) {
        c.fillStyle = 'rgba(198,163,74,.16)'; c.beginPath(); c.arc(cx, cy, r * 1.9, 0, 7); c.fill();
      }
      if (pic){
        try {
          c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
          const sc = Math.max((r * 2) / pic.width, (r * 2) / pic.height);
          const dw = pic.width * sc, dh = pic.height * sc;
          c.drawImage(pic, cx - dw / 2, cy - dh / 2, dw, dh);
          c.restore();
        } catch (e) { try { c.restore(); } catch (e2) {} }
      }
      try {
        c.save();
        c.shadowColor = 'rgba(228,168,30,.75)'; c.shadowBlur = 18;
        c.beginPath(); c.arc(cx, cy, r + 7, 0, 7);
        c.strokeStyle = STORY_V13.LINE2; c.lineWidth = 2; c.stroke();
        c.restore();
      } catch (e) { try { c.restore(); } catch (e2) {} }
      try {
        c.beginPath(); c.arc(cx, cy, r + 15, 0, 7);
        c.strokeStyle = 'rgba(228,168,30,.22)'; c.lineWidth = 1; c.stroke();
        c.beginPath(); c.arc(cx, cy, r + 7, Math.PI * 1.14, Math.PI * 1.86);
        c.strokeStyle = STORY_V13.LINE; c.lineWidth = 3; c.stroke();
      } catch (e) {}
    }
  };
  try { window.STORY_V13 = STORY_V13; } catch (e) {}
  function storyTry(label, fn, onErr){
    try { return fn(); }
    catch (e){
      try { console.error('[story:' + label + ']', e); } catch (e2) {}
      if (typeof onErr === 'function'){ try { onErr(e); } catch (e3) {} }
      return null;
    }
  }
  function igStory(btn, fname, paint){
    const old = btn ? btn.textContent : '';
    const finish = () => { if (btn){ btn.disabled = false; btn.textContent = old; } };
    if (btn){ btn.disabled = true; btn.textContent = '⏳ در حال ساخت استوری…'; }
    const W = 1080, H = 1920, cvs = document.createElement('canvas');
    cvs.width = W; cvs.height = H;
    const c = storySafeCtx(cvs.getContext('2d'));   /* STORY_SAFE_CTX_V2 */
    const GOLD = '#d4af37', GL = '#f3d779', FG = '#e9eff6', MUT = '#9aa7b5';
    const F = (w2, px) => { c.font = w2 + ' ' + px + 'px Vazirmatn, Tahoma, sans-serif'; };
    const rrect = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    const txt = (t2, x, y, w2, px, col, align, maxW) => {
      t2 = String(t2 == null ? '' : t2);
      let s2 = px; F(w2, s2);
      if (maxW){
        try { while (s2 > 13 && c.measureText(t2).width > maxW){ s2 -= 2; F(w2, s2); } } catch (e) {}
      }
      try { c.fillStyle = col; c.textAlign = align || 'center'; c.textBaseline = 'alphabetic';
            c.direction = 'rtl'; c.fillText(t2, x, y); }
      catch (e) { try { c.fillStyle = col; c.fillText(t2, x, y); } catch (e2) {} }
    };
    /* ═══ STORY_BG_UNIFIED — پس‌زمینهٔ مشترک همهٔ استوری‌ها ═══
       قبلاً هر استوری پس‌زمینهٔ آبی تیرهٔ خودش را داشت (#0a0f16/#0d1420) و
       کنار استوری تقویم (سبز زمردی V13) مثل دو برند جدا دیده می‌شد.
       حالا: گرادیان سبز زمردی + هالهٔ کهربایی + لبهٔ طلایی بالا. */
    /* ═══ STORY_V13_SHARED_V1 — از کتابخانهٔ مشترک (یک منبع حقیقت برای هر سه استوری) ═══ */
    const paintUnifiedBg = (img) => STORY_V13.bg(c, W, H, img);
    const paintTopBar = () => STORY_V13.topBar(c, W);
    /* نوار طلایی بالای کادر */
    paintTopBar();
    /* STORY_HELPERS_V2 — هر متغیری که paint لازم دارد اینجاست.
       اگر تابعی با destructuring ناقص نوشته شود، fallback زیر جلوی خطای
       «Can't find variable» را می‌گیرد (تجربهٔ باگ F در استوری تقویم). */
    /* BIDI_HANDLE — «@» باید چسبیده به سمت چپِ نام لاتین بماند؛
       بدون ایزوله‌سازی، الگوریتم دوجهته آن را به انتهای راست می‌برد. */
    const bidiHandle = s2 => String(s2 == null ? '' : s2).replace(/(@[A-Za-z0-9._-]+)/g, '\u2066$1\u2069');
    const helpers = { W, H, GOLD, GL, FG, MUT, F, rrect, txt, c, bidiHandle };
    helpers.__all = ['W','H','GOLD','GL','FG','MUT','F','rrect','txt','c'];
    const done = () => {
      const fy = H - 118;
      /* STORY_FOOTER — در استوری تقویم فصل (V13) فوتر با طلاییِ گرم و خط درخشان،
         بقیهٔ استوری‌ها همان فوتر استاندارد را می‌گیرند. */
      const isCalStory = /استوری-تقویم-فصل\.png$/.test(fname || '');
      if (isCalStory){
        try {
          const gr = c.createLinearGradient(292, 0, 788, 0);
          gr.addColorStop(0, 'rgba(226,184,52,0)'); gr.addColorStop(.3, 'rgba(226,184,52,1)');
          gr.addColorStop(.7, 'rgba(226,184,52,1)'); gr.addColorStop(1, 'rgba(226,184,52,0)');
          c.save(); c.shadowColor = 'rgba(228,168,30,.55)'; c.shadowBlur = 12;
          c.fillStyle = gr; c.fillRect(292, fy - 44, 496, 2); c.restore();
        } catch (e) { c.fillStyle = 'rgba(226,184,52,.8)'; c.fillRect(292, fy - 44, 496, 2); }
        const url = ((window.GA_BRAND && GA_BRAND.host()) || 'puttclub.ir');
        try {
          F('900', 44);
          const lg = c.createLinearGradient(0, fy - 30, 0, fy + 14);
          lg.addColorStop(0, '#ecc66c'); lg.addColorStop(1, '#aa842e');
          c.save(); c.shadowColor = 'rgba(228,168,30,.6)'; c.shadowBlur = 14;
          c.textAlign = 'center'; c.textBaseline = 'alphabetic';
          c.fillStyle = lg; c.fillText(url, W / 2, fy + 12); c.restore();
        } catch (e) { txt(url, W / 2, fy + 12, '900', 44, '#ecc66c'); }
        const ig = ((window.GA_BRAND && GA_BRAND.get && GA_BRAND.get().instagram) || 'puttclub').replace(/^@/, '');
        txt(bidiHandle('اینستاگرام  @' + ig), W / 2, fy + 62, '500', 26, '#e9eef0', 'center', 960);
      } else {
        c.strokeStyle = 'rgba(212,175,55,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(120, fy - 42); c.lineTo(W - 120, fy - 42); c.stroke();
        txt(((window.GA_BRAND && GA_BRAND.host()) || 'puttclub.ir'), W / 2, fy + 8, '800', 34, GL);
        const ig = ((window.GA_BRAND && GA_BRAND.get && GA_BRAND.get().instagram) || 'puttclub').replace(/^@/, '');
        txt(bidiHandle('📷 اینستاگرام  @' + ig), W / 2, fy + 58, '500', 24, MUT, 'center', 960);
      }
      cvs.toBlob(b => { showStoryPreview(b, fname, fname); finish(); }, 'image/png');
    };
    const run = () => {
      /* STORY_ERROR_GUARD — اگر paint شکست خورد، به کاربر بگو نه عکس نیمه‌کاره */
      Promise.resolve().then(() => paint(helpers))
        .then(() => done())
        .catch(err => {
          try { console.error('[story] paint failed:', err); } catch (e) {}
          const msg = (err && err.message) ? err.message : 'خطای نامشخص';
          toast('⚠️ ساخت استوری ناقص ماند: ' + msg, 'orange');
          finish();
        });
    };
    const img = new Image();
    /* STORY_BG_UNIFIED — پس‌زمینهٔ V13 برای استوری‌هایی که هدر خودکار دارند.
       BUGFIX (سایت): قبلاً bg فقط وقتی کشیده می‌شد که bgReady از قبل true بود؛
       لوگو معمولاً زودتر از bg می‌رسد ⇒ canvas کاملاً شفاف می‌ماند («سکو بکگراند ندارد»).
       حالا bgReady یک flag است و img.onload همیشه bg می‌کشد یا تأخیر کوتاهی می‌دهد. */
    let bgImg = null, bgReady = false, bgFailed = false;
    if (!/استوری-تقویم-فصل\.png$/.test(fname || '')){
      const bgi = new Image();
      bgi.onload = () => { bgImg = bgi; bgReady = true; };
      bgi.onerror = () => {
        /* اگر بک اختصاصی سکو موجود نبود، به بک عمومی برگرد تا خروجی خالی نماند */
        if (bgi.dataset.fallback === '1'){ bgFailed = true; return; }
        bgi.dataset.fallback = '1';
        bgi.src = 'assets/story_bg.webp';
      };
      /* PODIUM_BG_V7 — استوری سکو بک اختصاصی «شب فینال فصل» می‌گیرد */
      bgi.src = /استوری-سکوی-قهرمانی\.png$/.test(fname || '')
        ? 'assets/podium_bg_v7.webp'
        : 'assets/story_bg.webp';
    }
    /* ═══ STORY_DRAW_COORD_V1 ═══
       BUGFIX ریشه‌ای «سکوی قهرمانی بکگراند ندارد»:
       قبلاً logo و bg مستقل لود می‌شدند و bg فقط اگر *قبل از* لوگو آماده بود
       کشیده می‌شد. روی سایت (شبکهٔ کندتر / کش سرد) لوگو اول می‌رسید ⇒ canvas
       کاملاً شفاف می‌ماند. حالا هر دو باید settle شوند (یا timeout) و سپس
       به ترتیب قطعی bg → لوگو → هدر → paint اجرا می‌شود. */
    const afterLogo = () => {
      /* استوری تقویم فصل (STORY_DESIGN_V13) هدر کامل خودش را می‌کشد؛
         بقیهٔ استوری‌ها هدر استاندارد را همین‌جا می‌گیرند.
         STORY_HEADER_SAFE — هر خطای هدر نباید paint را بکشد. */
      const selfHeader = /استوری-تقویم-فصل\.png$/.test(fname || '');
      if (!selfHeader){
        storyTry('header-ring', () => {
          c.save(); c.beginPath(); c.arc(W / 2, 172, 82, 0, 7); c.lineWidth = 6; c.strokeStyle = GOLD; c.stroke(); c.restore();
        }, () => { try { c.restore(); } catch (e) {} });
        storyTry('header-fa', () => txt(((window.GA_BRAND && GA_BRAND.get().nameFa) || 'آکادمی گلف پات کلاب'), W / 2, 308, '900', 46, GL));
        storyTry('header-en', () => txt(((window.GA_BRAND && GA_BRAND.get().nameEn) || 'PUTT CLUB').toUpperCase().split('').join(' '), W / 2, 352, '400', 21, 'rgba(212,175,55,.75)'));
        storyTry('header-rule', () => {
          c.strokeStyle = 'rgba(212,175,55,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(240, 386); c.lineTo(W - 240, 386); c.stroke();
        });
      }
      run();
    };
    let logoSettled = false, bgSettled = /استوری-تقویم-فصل\.png$/.test(fname || '');
    let started = false;
    const tryStart = () => {
      if (started || !logoSettled || !bgSettled) return;
      started = true;
      const selfHeader = /استوری-تقویم-فصل\.png$/.test(fname || '');
      /* ۱) پس‌زمینه — همیشه، حتی اگر تصویر نرسیده باشد (گرادیان V13 پشتیبان) */
      if (!selfHeader) storyTry('bg', () => { paintUnifiedBg(bgReady ? bgImg : null); });
      /* ۲) حلقه + لوگو */
      const lr = selfHeader ? 84 : 76, ly = selfHeader ? 168 : 172;
      storyTry('logo', () => {
        c.save(); c.beginPath(); c.arc(W / 2, ly, lr, 0, 7); c.clip();
        c.drawImage(img, W / 2 - lr, ly - lr, lr * 2, lr * 2);
        c.restore();
      }, () => { try { c.restore(); } catch (e) {} });
      /* ۳) هدر + محتوا — هر خطا فقط همان بخش را از دست می‌دهد */
      storyTry('header', () => afterLogo(), () => { try { run(); } catch (e) {} });
    };
    /* STORY_ONLOAD_GUARD — هر callback اینجا محافظت‌شده است تا کل استوری
       در حالت «فقط پس‌زمینه» رها نشود. */
    img.onload = () => { logoSettled = true; tryStart(); };
    img.onerror = () => { logoSettled = true; tryStart(); };
    img.src = (window.GA_BRAND && GA_BRAND.logoUrl()) || 'assets/puttclub_logo.webp';
    /* بکگراند اگر تا ۱.۲ ثانیه نرسید، با گرادیان V13 ادامه می‌دهیم (بدون انتظار بی‌پایان) */
    if (!bgSettled){
      const t0 = Date.now();
      const tickBg = setInterval(() => {
        if (bgReady || bgFailed || Date.now() - t0 > 1200){ clearInterval(tickBg); bgSettled = true; tryStart(); }
      }, 30);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {});
  }
  function pbar(pct, cls='', w=0){
    return `<div class="pbar ${cls}"><i data-w="${Math.min(100, Math.round(w || pct))}"></i></div>`;
  }

  /* ═══════════ تیلت سه‌بعدی ═══════════ */
  function initTilt(){
    $$('.tilt').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = `perspective(900px) rotateY(${x*9}deg) rotateX(${-y*9}deg) translateZ(0)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  /* ═══════════ ذرات شناور ═══════════ */
  function initParticles(){
    const cv = $('#particles'); if (!cv) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = cv.getContext('2d');
    let W, H, parts = [];
    function resize(){ W = cv.width = innerWidth; H = cv.height = innerHeight; }
    resize(); window.addEventListener('resize', resize);
    const colors = ['212,175,55', '30,187,138', '248,250,252'];
    for (let i = 0; i < 42; i++){
      parts.push({ x: Math.random()*W, y: Math.random()*H, r: Math.random()*2.4+0.6,
        vy: -(Math.random()*0.35+0.08), vx: (Math.random()-0.5)*0.15,
        c: colors[i%3], a: Math.random()*0.5+0.2, tw: Math.random()*0.02+0.005 });
    }
    (function loop(){
      ctx.clearRect(0,0,W,H);
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        p.a += (Math.random()-0.5) * 0.02;
        if (p.a < 0.08) p.a = 0.08; if (p.a > 0.75) p.a = 0.75;
        if (p.y < -10){ p.y = H+10; p.x = Math.random()*W; }
        if (p.x < -10) p.x = W+10; if (p.x > W+10) p.x = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 7);
        ctx.fillStyle = `rgba(${p.c},${p.a})`;
        ctx.shadowColor = `rgba(${p.c},.9)`; ctx.shadowBlur = 10;
        ctx.fill(); ctx.shadowBlur = 0;
      });
      requestAnimationFrame(loop);
    })();
  }

  /* ═══════════ ساعت و تاریخ ═══════════ */
  function tickClock(){
    const now = D.now ? D.now() : new Date();
    const src = (now && !isNaN(+now)) ? now : new Date();
    const j = D.jalaliInfo(src);
    const tp = D.tehranParts ? D.tehranParts(src) : null;
    const hh = String(tp && tp.h != null ? tp.h : src.getHours()).padStart(2,'0');
    const mm = String(tp && tp.min != null ? tp.min : src.getMinutes()).padStart(2,'0');
    const ss = String(tp && tp.s != null ? tp.s : src.getSeconds()).padStart(2,'0');
    const el = $('#hud-clock');
    if (el) el.textContent = `${D.fa(hh)}:${D.fa(mm)}:${D.fa(ss)}`;
    const dt = $('#hud-date');
    if (dt && j) dt.textContent = `${D.fa(j.dd)} ${j.monthFa} ${D.fa(j.yy)}`;
  }

  /* ═══════════ روتر ═══════════ */
  const PAGE_LABELS = {
    memberzone:['nav.memberzone','بخش اعضا'], cmd:['nav.cmd','فرماندهی'], race:['nav.race','رقابت فصل'],
    player:['nav.player','مرکز بازیکن'], match:['nav.match','فرماندهی مسابقه'], course:['nav.course','هوش زمین'],
    records:['nav.records','رکوردها'], cal:['nav.cal','تقویم فصل'], tv:['nav.tv','نمایش تلویزیونی'],
    battle:['nav.battle','میدان نبرد'], training:['nav.training','آموزش'], academy:['nav.academy','پنل آکادمی'], acourses:['nav.acourses','طراح زمین'],
    atournaments:['nav.atournaments','طراح مسابقه'], ascorecards:['nav.ascorecards','ثبت نتایج'],
    mgmt:['nav.mgmt','پنل مدیریت'], users:['nav.users','یوزرها'], subs:['nav.subs','اشتراک‌ها'], settings:['nav.settings','تنظیمات نمایش'],
    backup:['nav.backup','پشتیبان آکادمی'],
    messages:['nav.messages','ارسال پیام'],
    avatarland:['nav.avatarland','سرزمین آواتارها'],
  };
  const PAGE_ICONS = { backup:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', memberzone:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',cmd:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',race:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>',player:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',match:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',course:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M9 3 3 5.5v15L9 18l6 2.5 6-2.5v-15L15 5.5 9 3z"/><path d="M9 3v15"/><path d="M15 5.5v15"/></svg>',records:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',cal:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',tv:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',battle:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/></svg>',training:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M3 7.5 12 3l9 4.5-9 4.5z"/><path d="M6 9v6c3.5 3 8.5 3 12 0V9M21 8v6"/></svg>',academy:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>',acourses:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',atournaments:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>',ascorecards:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',mgmt:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',users:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',subs:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',settings:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',messages:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',avatarland:'<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' };
  const PAGES = {};
  function updatePageLabels(){
    Object.keys(PAGE_LABELS).forEach(pg => { PAGES[pg] = { t:L(PAGE_LABELS[pg][0], PAGE_LABELS[pg][1]), i:PAGE_ICONS[pg] }; });
  }
  updatePageLabels();
  let currentPage = 'cmd';
  let playerSel = 8, matchSel = 1, courseSel = 1, coursePlayerSel = 8;
  let courseTeeGender = 'F';
  let playerTab = 'classic'; /* classic | smart — تب «بازیکن هوشمند» */

  const MEMBER_PAGE_ORDER = ['cmd','race','player','match','course','records','cal','tv','battle','training','academy','avatarland'];
  /* ACCESS_TREE_V1: آنچه عضو می‌بیند فقط از «اشتراک‌ها ← ماتریس دسترسی» می‌آید (سوییچ‌های قدیمی «تنظیمات نمایش» در sub.js مهاجرت شده‌اند) */
  function memberPageOn(rec, pg){
    if (pg === 'memberzone') return true;   /* خانهٔ عضو همیشه باز است؛ بخش‌های داخلش از ماتریس کنترل می‌شوند */
    if (MEMBER_PAGE_ORDER.indexOf(pg) < 0) return false;
    if (pg === 'training') return true;
    return !(window.GA_SUB && rec && rec.user && !GA_SUB.canPage(rec.user, pg));
  }
  /* پنهان‌سازی بخش‌های خاموشِ پلن پس از هر رندر (فقط برای اعضا؛ مدیر همه را می‌بیند) */
  let _accObs = null;
  function applyAccessNow(){
    const rec = userRec(currentUser);
    if (!window.GA_SUB || !GA_SUB.applyAccess || !rec || rec.role !== 'member' || currentPage === 'training') return;
    GA_SUB.applyAccess($('#view'), rec.user, currentPage);
  }
  function watchAccess(){
    const view = $('#view');
    const rec = userRec(currentUser);
    const member = !!(rec && rec.role === 'member');
    if (!view || typeof MutationObserver === 'undefined') return;
    if (member && !_accObs){ _accObs = new MutationObserver(applyAccessNow); _accObs.observe(view, { childList:true, subtree:true }); }
    else if (!member && _accObs){ _accObs.disconnect(); _accObs = null; }
  }

  /* دسترسی سریع اعضا در موبایل — صفحات فعال دیگر داخل منوی کشویی پنهان نمی‌مانند. */
  function renderMemberMobileNav(rec, page){
    const nav = $('#member-mobile-nav');
    if (!nav) return;
    if (!rec || rec.role !== 'member'){
      nav.innerHTML = '';
      nav.classList.remove('ready');
      return;
    }
    const pages = ['memberzone'].concat(MEMBER_PAGE_ORDER.filter(pg => memberPageOn(rec, pg)));
    nav.innerHTML = pages.map(pg => {
      const p = PAGES[pg];
      const active = pg === page;
      const title = p.t;
      return `<button type="button" class="member-mobile-link ${active?'active':''}" data-member-page="${pg}" aria-current="${active?'page':'false'}"><span>${p.i}</span><b>${esc(title)}</b></button>`;
    }).join('');
    nav.classList.add('ready');
    nav.querySelectorAll('[data-member-page]').forEach(b => b.addEventListener('click', () => {
      go(b.dataset.memberPage);
      closeNav();
    }));
    const active = nav.querySelector('.member-mobile-link.active');
    if (active) setTimeout(() => active.scrollIntoView({ behavior:'smooth', block:'nearest', inline:'center' }), 20);
  }

  function go(page, _noPush){
    if (window.EarthMap && EarthMap.destroy) EarthMap.destroy();
    if (!PAGES[page]) page = 'cmd';
    const rec = userRec(currentUser);
    if (!rec || rec.active === false || ['member','admin'].indexOf(rec.role) < 0) { logout(); return; }
    // اعضا: فقط بخش اعضا + آیتم‌هایی که مدیر در تنظیمات نمایش برایشان فعال کرده
    if (page === 'settings') page = 'subs';   /* «تنظیمات نمایش» در «اشتراک‌ها» ادغام شد */
    if (rec && rec.role === 'member'){
      if (page !== 'memberzone' && MEMBER_PAGE_ORDER.indexOf(page) < 0) page = 'memberzone';
      if (page === 'users' || page === 'mgmt' || page === 'settings' || page === 'messages' || page === 'subs') page = 'memberzone';
    }
    if ((page === 'users' || page === 'backup') && !isMain(currentUser)) page = 'cmd';   // پشتیبان: فقط حساب اصلی
    if (page === 'memberzone' && rec && rec.role !== 'member') page = 'cmd';
    if (window.GA_SUB && rec && page !== 'memberzone' && page !== 'training' && !GA_SUB.canPage(rec.user, page)){
      toast('این بخش در پلن شما فعال نیست.', 'orange');
      if (rec.role === 'member') page = 'memberzone';
      else if (GA_SUB.canPage(rec.user, 'cmd')) page = 'cmd';
      else page = 'memberzone';
    }
    currentPage = page;
    const isTrainingPage = page === 'training';
    document.body.classList.toggle('training-page', isTrainingPage);
    document.body.classList.toggle('training-nav-collapsed', isTrainingPage);
    document.body.classList.remove('nav-open');
    const trainingMenu = $('#training-menu-toggle');
    if (trainingMenu) trainingMenu.setAttribute('aria-expanded', 'false');
    $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === page));
    renderMemberMobileNav(rec, page);
    const viewEl = $('#view');
    viewEl.innerHTML = '';
    viewEl.classList.remove('phone-enter');
    const p = PAGES[page];
    $('#top-title').innerHTML = `${p.i} ${esc(p.t)}`;
    $('#top-crumb').textContent = page.startsWith('a') ? 'ابزار طراح / ' + p.t : L('group.dashboard','داشبورد') + ' / ' + p.t;
    watchAccess();
    try {
      RENDERERS[page]();
      applyAccessNow();
    } catch (err) {
      console.error('render', page, err);
      viewEl.innerHTML = `<div class="glass" style="padding:28px;text-align:center;color:var(--muted)">نمایش این صفحه کامل نشد. یک‌بار صفحه را تازه کنید.</div>`;
    }
    if (document.documentElement.classList.contains('phone-mode')){
      requestAnimationFrame(() => { viewEl.classList.add('phone-enter'); });
    }
    // برای اعضا، دکمه‌های مدیریتی صفحات نمایشی مخفی می‌شوند
    if (rec && rec.role === 'member' && page !== 'memberzone'){
      setTimeout(() => {
        $('#view').querySelectorAll('[onclick]').forEach(b => {
          const o = b.getAttribute('onclick') || '';
          if (o.indexOf('mgmt') > -1 || o.indexOf('settings') > -1) b.style.display = 'none';
        });
      }, 60);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => { initTilt(); runCountups(); growBars(); }, 40);
    /* 📍 ناوبری استاندارد مرورگر: URL هر بخش (#) نشان‌پذیر است و تیتر تب اسم بخش را می‌گوید */
    document.title = p.t + ' — ' + Bnd().nameShortFa + ' · ' + Bnd().nameFa;
    try {
      if (!_noPush){
        const h = '#' + page;
        if (location.hash !== h && history.state && history.state.p) history.pushState({ p: page }, '', h);
        else if (location.hash !== h && !history.state) history.pushState({ p: page }, '', h);
        else history.replaceState({ p: page }, '', h);
      }
    } catch (e){}
  }

  function runCountups(){
    $$('.countup').forEach(el => {
      const t = parseFloat(el.dataset.target);
      if (isNaN(t)) return;
      const f = el.dataset.fmt;
      Charts.countUp(el, t, { fmt: v => f === 'fa' ? D.faNum(v, 0) : (f === 'num1' ? Number(v).toFixed(1) : v.toLocaleString('en-US')), dec: f === 'num1' ? 1 : 0 });
    });
  }
  function growBars(){ $$('.pbar > i').forEach(el => { el.style.width = el.dataset.w + '%'; }); }

  /* ═══════════ صفحه: فرماندهی ═══════════ */
  function pageCmd(){
    const v = $('#view');
    cmMonth = D.jalaliInfo(D.now()).monthFa;   /* CMD_MONTH_PHASE_V1 — پیش‌فرض همیشه ماه جاری */
    const g = A.GOLD_COUNT;
    const top = raceLB().LB.slice(0, 3); /* از دیتای جدول رقابت فصل (مسابقات امسال) */
    v.innerHTML = `
    <div data-acc="cmd.hero" class="glass gold-border" style="padding:0;overflow:hidden;margin-bottom:18px">
      <img src="assets/hero_main.webp" class="hero-pano" alt="">
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 30%,rgba(11,15,20,.92));display:flex;flex-direction:column;justify-content:flex-end;padding:26px">
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
          <div>
            <h1 style="font-size:26px;font-weight:900" class="gold-text">${esc(Bnd().nameFa)} — ${esc(L('nav.cmd','فرماندهی'))}</h1>
            <div style="color:var(--muted);font-size:12.5px;margin-top:4px">فصل قهرمانی ${D.fa(D.seasonYear)} • ${D.fa(A.MATCHES_HELD)} مسابقه برگزار شده • ${D.fa(A.LB.length)} بازیکن فعال</div>
          </div>
          <div style="margin-right:auto;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            <button class="btn sm" onclick="APP.go('mgmt')" style="box-shadow:0 0 16px rgba(212,175,55,.25)">⚙️ ${esc(L('nav.mgmt','پنل مدیریت'))}</button>
            <button class="btn sm ghost" onclick="APP.go('subs')">💳 ${esc(L('nav.subs','اشتراک‌ها'))}</button>
            <button class="btn sm ghost" onclick="APP.go('subs')">💳 ${esc(L('nav.subs','اشتراک‌ها'))}</button>
            <span class="chip gold">⏳ مسابقه بعدی: ${esc(A.NEXT_T ? A.NEXT_T[1] : '—')} — ${D.fa(A.COUNTDOWN)} روز</span>
            <span class="chip green">🔴 فصل در جریان است</span>
          </div>
        </div>
      </div>
    </div>
    <div data-acc="cmd.stats" class="grid cols-4" id="cmd-stats"></div>
    <div class="grid cols-3" style="margin-top:18px">
      <div data-acc="cmd.podium" class="glass tilt" style="grid-column:span 2">
        <div class="card-head"><span class="ic" style="display:inline-flex;align-items:center;justify-content:center">${PC_MEDALS.trophyHtml(1, "", 26)}</span><h3>سکوی قهرمانی فصل</h3><span class="tag">FedEx Style</span><span id="pub-state" style="font-size:10.5px;font-weight:700;margin-right:8px">⚪ در انتظار</span>${storyBtn('st-podium')}</div>
        <div class="podium">
          ${[1,0,2].map(k => {
            const r = top[k];
            if (!r) return '';
            const hs = [1,0,2].indexOf(k) === 1 ? 100 : [1,0,2].indexOf(k) === 0 ? 62 : 40;
            return `<div class="step">
              <div class="medal" data-rank="${k + 1}" style="background-image:url(${PC_MEDALS.SRC[PC_MEDALS.key(k + 1)]})"></div>
              <img src="${avatar(r.pid)}" class="avatar" style="border-color:${r.colorHex}" alt="">
              <div class="base ${k===1?'h2':k===2?'h3':''}" style="height:${hs+46}px">
                <div class="pname">${esc(r.name)}</div>
                <div class="ppts">${D.faNum(r.pts,0)} امتیاز</div>
                <div style="margin-top:4px">${rankPill(r.color)}</div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div data-acc="cmd.phases" class="glass tilt">
        <div class="card-head"><span class="ic">⚡</span><h3>قهرمانان فازها</h3><span class="tag">Phase</span></div>
        ${(() => {
          const curPh = D.jalaliInfo(D.now()).season;   /* فاز جاری فصل */
          const maxT = Math.max(...A.PHASE_ORDER.map(p => A.PHASE_TOT[p] || 0), 1);
          const PIC = { 'بهار':'🌸', 'تابستان':'☀️', 'پاییز':'🍂', 'زمستان':'❄️' };
          return A.PHASE_ORDER.map(ph => {
            const tot = A.PHASE_TOT[ph] || 0;
            const c = A.PHASE_CHAMP[ph] || { pid:null, name:'—', pts:0 };
            const isCur = ph === curPh;
            return `<div style="margin-bottom:15px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;margin-bottom:6px">
                <b>${PIC[ph] || '⚡'} فاز ${ph}${isCur ? ' <span class="chip gold" style="font-size:9.5px;padding:2px 8px">فاز جاری</span>' : ''}</b>
                <span style="color:var(--gold-l);font-weight:800">مجموع: ${D.faNum(tot,0)} امتیاز</span>
              </div>
              ${pbar(tot/maxT*100, isCur ? 'gold' : '')}
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--muted);margin-top:6px">
                <span>👑 قهرمان فاز</span>
                <span style="color:var(--white);font-weight:700">${c.pid ? esc(c.name) + ' — ' + D.faNum(c.pts,0) + ' امتیاز' : '—'}</span>
              </div>
            </div>`;
          }).join('');
        })()}
        <div style="margin-top:8px;display:flex;gap:8px;align-items:center;font-size:12px;color:var(--muted)">
          <span>🔥 فرم قهرمان:</span>${formChips((A.CARDS[A.LB[0].pid]||[]).slice(-5).map(c=>c.result))}
        </div>
      </div>
    </div>
    <div class="grid cols-2" style="margin-top:18px">
      <div data-acc="cmd.monthly" class="glass tilt">
        <div class="card-head"><span class="ic">📈</span><h3>امتیاز ماهانه فصل</h3><span class="tag">Monthly</span>
          <span style="margin-right:auto;display:flex;gap:6px;align-items:center">
            <button class="btn sm ghost" id="cm-pick" style="padding:5px 12px" aria-haspopup="dialog" aria-expanded="false">📅 <b id="cm-pick-lbl">${cmMonth}</b> <span style="opacity:.6">▾</span></button>
          </span>
        </div>
        <div class="chart-box short" id="cm-chart">
          <canvas id="ch-cmd-line"></canvas>
          <div class="cm-pop" id="cm-pop" hidden>
            ${D.MONTHS_FA.map((m,i) => `<button class="cm-m" type="button" data-cm="${i}">${m}</button>`).join('')}
            <div class="cm-legend"><i></i> ماه جاری — با یک کلیک انتخاب می‌شود</div>
          </div>
          <div class="cm-void" id="cm-void" hidden></div>
        </div>
        <div class="cm-foot" id="cm-foot"></div>
      </div>
      <div data-acc="cmd.live" class="glass">
        <div class="card-head"><span class="ic">🏁</span><h3>رقابت زنده — ده نفر برتر</h3><span class="tag">Live</span></div>
        <table class="tbl"><thead><tr><th>#</th><th>بازیکن</th><th>رنک</th><th>امتیاز</th><th>تغییر</th><th>فرم</th></tr></thead><tbody>
        ${(() => { const T = tvLB().LB; return (T.length ? T.slice(0,10).map(r => `<tr class="top${r.rank<=3?r.rank:0}">
          <td>${medal(r.rank)} ${D.fa(r.rank)}</td>
          <td><b>${esc(r.name)}</b>${r.streak>=2?' 🔥':''}</td>
          <td>${rankPill(r.color)}</td>
          <td class="num" style="color:var(--gold-l);font-weight:800">${D.faNum(r.pts,0)}</td>
          <td>${changeBadge(r.change)}</td>
          <td>${formChips(r.form)}</td>
        </tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:16px">🏁 هنوز کسی در امسال امتیازی دریافت نکرده است</td></tr>'); })()}
        </tbody></table>
      </div>
    </div>`;
    const statsEl = $('#cmd-stats');
    const cards = [
      { ic:'🏌️', lbl:'بازیکنان فعال', val: A.LB.length, sub:'عضو آکادمی', col:'var(--gold-l)', fmt:'fa' },
      { ic:PC_MEDALS.trophyHtml(1,'',26), lbl:'مجموع امتیاز فصل', val: A.TOT_PTS, sub:'ماهها: ' + A.MONTHLY_TOT.join('، '), col:'var(--green-l)', fmt:'fa' },
      { ic:PC_MEDALS.html(1), lbl:'مسابقات برگزار', val: A.TOTAL_MATCHES, sub:'کل مسابقات ثبت‌شده', col:'var(--blue)', fmt:'fa' },
      { ic:'🎯', lbl:'جلسات تمرین', val: A.PRACTICE_DAYS, sub:'روز تمرین گروهی', col:'var(--purple)', fmt:'fa' },
      { ic:'📚', lbl:'دورههای آموزشی', val: A.COURSE_COUNT, sub:'کل دوره‌های ثبت‌شده', col:'var(--orange)', fmt:'fa' },
      { ic:'💎', lbl:'بازیکنان Gold Elite', val: g, sub:'مجموع اعضا — بالای ' + D.fa(D.GOLD_ELITE) + ' امتیاز', col:'var(--gold)', fmt:'fa' },
      { ic:PC_MEDALS.starHtml(1,'lg'), lbl:'قهرمان ماه', text: A.champM ? `${esc(A.champM)} — ${esc(A.champName)}` : '—', col:'var(--teal)' },
      { ic:'🎖️', lbl:'میانگین هندیکپ', val: A.AVG_HCP, sub:'میانگین کل اعضا', col:'var(--red)', fmt:'num1' },
    ];
    if (!MGMT.getSettings().chCmd){ statsEl.innerHTML = `<div class="glass" style="grid-column:span 4;padding:14px;text-align:center;color:var(--muted)">نمودارهای ${esc(L('nav.cmd','فرماندهی'))} غیرفعال شده‌اند — از «${esc(L('nav.settings','تنظیمات نمایش'))}» فعال کنید</div>`; }
    else statsEl.innerHTML = cards.map((c,i) => `
      <div class="glass tilt stat">
        <span class="accent-bar" style="background:linear-gradient(90deg,${c.col},transparent)"></span>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="ic">${c.ic}</span>
          ${i===1 ? `<canvas id="sp-${i}" style="width:74px;height:30px"></canvas>` : ''}
        </div>
        ${c.text
          ? `<div class="val" style="font-size:16px;font-weight:800;line-height:1.9">${c.text}</div>`
          : `<div class="val"><span class="countup" data-target="${c.val}" data-fmt="${c.fmt}">0</span></div>`}
        <div class="lbl">${c.lbl}${c.sub ? ` — <span style="color:var(--dim)">${c.sub}</span>` : ''}</div>
      </div>`).join('');
    setTimeout(() => {
      if (MGMT.getSettings().chMonthly){
        cmdMonthInit();
      } else {
        const c = $('#cm-chart');
        const pick = $('#cm-pick');
        if (pick) pick.style.display = 'none';
        if (c) c.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--muted);font-size:12.5px">نمودار ماهانه غیرفعال است — از ${esc(L('nav.settings','تنظیمات نمایش'))} فعال کنید</div>`;
      }
      A.MONTHLY_TOT.forEach((v,i) => Charts.spark($(`#sp-1`), A.MONTHLY_TOT.slice(0,i+1), '#1EBB8A'));
            /* انتشار سکو خودکار است — دکمه‌ای وجود ندارد. */
const sp = $('#st-podium');
      if (sp) sp.addEventListener('click', () => {
        const top3 = raceLB().LB.slice(0, 3);
        /* ═══════════ STORY_PODIUM_V13 ═══════════
           سکو با همان سیستم طراحی تقویم: پس‌زمینهٔ اثر، کادر شیشه‌ای با پخش نور،
           طلای سه‌سطحی، متن گرادیان + هاله. سه پلهٔ هم‌کف با ارتفاع ۱ > ۲ > ۳.
           باگ قبلی: پس‌زمینه هرگز کشیده نمی‌شد (شرط bgReady) و سکوها شفاف بودند. */
        const podiumPaint = ({ W, H, GOLD, GL, FG, MUT, F, rrect, txt, c }) => {
          const V13 = window.STORY_V13;
          const C = {
            LINE: '#fff596', LINE2: '#facd52', RULE: '#e2b834',
            TXT_TOP: '#fce89e', TXT_BOT: '#ccac52', CREAM: '#f0e8d6'
          };
          /* متن گرادیان + هاله (همان تقویم) */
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
            rrect(x0, y0, x1 - x0, y1 - y0, r); c.fillStyle = 'rgba(3,15,9,.92)'; c.fill();
            c.strokeStyle = C.LINE2; c.lineWidth = 2; c.stroke();
          };
          const goldRule = (x0, x1, y, th) => {
            if (V13){ try { return V13.rule(c, x0, x1, y, th); } catch (e) {} }
            c.fillStyle = C.RULE; c.fillRect(x0, y, x1 - x0, th);
          };

          /* ── عنوان ── «سکوی قهرمانی فصل ۱۴۰۵» یکجا و راست‌چین.
             خط «FedEx Style • سال» حذف شد؛ سال کنار «فصل» می‌نشیند. */
          const P_YEAR = D.fa(D.seasonYear);
          const P_TITLE = 'سکوی قهرمانی فصل';
          try {
            F('800', 42);
            const twAll = c.measureText(P_TITLE + '\u2009' + P_YEAR).width || 480;
            const gx = (W + twAll) / 2 + 46;
            if (gx < W - 34) PC_MEDALS.paintTrophy(c, 1, gx, 436, 62, { shadow: true });
          } catch (e) {}
          gradText(P_TITLE + '\u2009' + P_YEAR, W / 2, 452, '800', 42, C.TXT_TOP, C.TXT_BOT, 'center', .55, 15);
          goldRule(292, 788, 484, 2);

          /* ═══ نوار اطلاعات فصل — فضای خالی بالای سکو را پر می‌کند ═══ */
          try {
            const SX0 = 108, SY0 = 596, SX1 = W - 108, SY1 = 712;
            glassBox(SX0, SY0, SX1, SY1, 26);
            const AP = (window.APP && APP.state) ? (APP.state().A || {}) : {};
            const held = AP.MATCHES_HELD || 0;
            const act  = (AP.LB && AP.LB.length) || top3.filter(Boolean).length;
            /* نوار بدون آیکن/ایموجی — فقط عدد و برچسب، به ترتیب RTL
               (آیتم اول سمت راست). عدد بزرگ‌تر تا جای خالی آیکن‌ها حس نشود. */
            const itemsF = [
              ['مسابقهٔ فصل', D.faNum(held, 0)],
              ['بازیکن فعال', D.faNum(act, 0)],
              ['سکوی برتر',  D.fa(top3.filter(Boolean).length)]
            ];
            itemsF.forEach((it, k) => {
              const cxk = SX0 + (SX1 - SX0) * (0.83 - k * 0.33);
              gradText(it[1], cxk, SY0 + 72, '900', 40, C.TXT_TOP, C.TXT_BOT, 'center', .35, 9);
              txt(it[0], cxk, SY0 + 102, '500', 19, '#b9a97f', 'center');
            });
          } catch (e) {}

          const visual = [top3[2], top3[0], top3[1]];
          const cw = 300, gap = 26;
          const x0 = (W - (cw * 3 + gap * 2)) / 2;
          const FLOOR = 1600;                                  /* کف مشترک سه سکو */
          const HTS = [440, 700, 580];                          /* ارتفاع پله: ۳،۱،۲ */
          const medalCol = [
            ['#f0c49a', '#c67b3a', '#8a4e1c'],                  /* برنز (چپ = رتبهٔ ۳) */
            ['#ffe38a', '#d4af37', '#8c6e1d'],                  /* طلا  (وسط = رتبهٔ ۱) */
            ['#f4f7fb', '#b8c2cc', '#7d8792']                   /* نقره (راست = رتبهٔ ۲) */
          ];
          const medalIcon = [3, 1, 2];   /* MEDALS_V1 — رتبه؛ paint خودش تصویر را می‌کشد */

          return Promise.all(visual.map((r, i) => new Promise(res => {
            if (!r){ res(null); return; }
            const im = new Image();
            im.onload = () => res({ r, im, i });
            im.onerror = () => res({ r, im: null, i });
            im.src = avatar(r.pid);
            setTimeout(() => res({ r, im: null, i }), 2500);
          }))).then(rows => {
            /* ۱) پله‌ها (از بلندترین به کوتاه تا هم‌پوشانی درست باشد) */
            const order = [1, 2, 0];
            order.forEach(i => {
              const item = rows[i];
              if (!item || !item.r) return;
              const r = item.r;
              const x = x0 + i * (cw + gap);
              const bh = HTS[i];
              const by = FLOOR - bh;
              /* BLOCK_SOLID_V13 — ابتدا بدنهٔ مات، بعد شیشه رویش (وگرنه
                 منظرهٔ زمین از داخل پله دیده می‌شود و پله «توخالی» می‌نماید). */
              try {
                const solid = c.createLinearGradient(0, by, 0, FLOOR);
                solid.addColorStop(0, '#0b2418'); solid.addColorStop(.55, '#071a11');
                solid.addColorStop(1, '#040f09');
                rrect(x, by, cw, bh, 24); c.fillStyle = solid; c.fill();
              } catch (e) { rrect(x, by, cw, bh, 24); c.fillStyle = '#06170e'; c.fill(); }
              glassBox(x, by, x + cw, FLOOR, 24);
              /* ته‌رنگ رتبه: طلا / نقره / برنز */
              try {
                c.save(); rrect(x, by, cw, bh, 24); c.clip();
                const tg2 = c.createLinearGradient(0, by, 0, FLOOR);
                if (r.rank === 1){ tg2.addColorStop(0, 'rgba(226,184,52,.26)'); tg2.addColorStop(1, 'rgba(226,184,52,.02)'); }
                else if (r.rank === 2){ tg2.addColorStop(0, 'rgba(200,208,218,.20)'); tg2.addColorStop(1, 'rgba(200,208,218,.02)'); }
                else { tg2.addColorStop(0, 'rgba(200,124,60,.22)'); tg2.addColorStop(1, 'rgba(200,124,60,.02)'); }
                c.fillStyle = tg2; c.fillRect(x, by, cw, bh);
                c.restore();
              } catch (e) { try { c.restore(); } catch (e2) {} }
            });

            /* ۲) آواتار + حلقه + مدال + متن */
            rows.forEach(item => {
              if (!item || !item.r) return;
              const r = item.r, i = item.i;
              const x = x0 + i * (cw + gap);
              const bh = HTS[i];
              const by = FLOOR - bh;
              const cx = x + cw / 2;
              const mc = medalCol[i];
              const ring = r.colorHex || mc[1];
              const ar = 64, ay = by;

              /* هالهٔ پشت آواتار */
              try {
                const halo = c.createRadialGradient(cx, ay, 0, cx, ay, ar * 2);
                halo.addColorStop(0, 'rgba(198,163,74,.40)'); halo.addColorStop(1, 'rgba(198,163,74,0)');
                c.fillStyle = halo; c.fillRect(cx - ar * 2, ay - ar * 2, ar * 4, ar * 4);
              } catch (e) {}
              /* صفحهٔ تیرهٔ پشت عکس (جدا از آواتار) */
              c.beginPath(); c.arc(cx, ay, ar + 8, 0, 7); c.fillStyle = '#061009'; c.fill();
              if (item.im){
                c.save(); c.beginPath(); c.arc(cx, ay, ar, 0, 7); c.clip();
                try { c.drawImage(item.im, cx - ar, ay - ar, ar * 2, ar * 2); } catch (e) {}
                c.restore();
              } else {
                /* fallback: حرف اول نام */
                c.save(); c.beginPath(); c.arc(cx, ay, ar, 0, 7); c.clip();
                c.fillStyle = '#0d2418'; c.fillRect(cx - ar, ay - ar, ar * 2, ar * 2);
                gradText(String(r.name || '؟').trim().charAt(0), cx, ay + 22, '900', 58, C.TXT_TOP, C.TXT_BOT, 'center', .4, 10);
                c.restore();
              }
              c.beginPath(); c.arc(cx, ay, ar + 5, 0, 7); c.strokeStyle = ring; c.lineWidth = 5; c.stroke();

              /* MEDALS_V1 — مدال سه‌بعدی واقعی (assets/medal_*.webp) جای دایرهٔ رسم‌شده.
                 اگر تصویر آماده نباشد، paint خودش ایموجی را می‌کشد. */
              /* فاصلهٔ کافی از آواتار تا مدال به عکس نچسبد */
              const my = ay - ar - 64;
              try { PC_MEDALS.paint(c, r.rank, cx, my, 84, { shadow: true }); }
              catch (e) { gradText(medalIcon[i], cx, my + 12, '900', 30, C.TXT_TOP, C.TXT_BOT, 'center', 0, 0); }

              /* ═══ کارت پرشده — چیدمان نسبی به ارتفاع پله ═══
                 قبلاً yهای ثابت بودند: در پلهٔ کوتاه آمار روی پیل می‌افتاد و در
                 پلهٔ بلند فضای خالی می‌ماند. حالا هر بخش نسبتی از فضای موجود است. */
              const tTop = ay + ar + 26;
              const avail = Math.max(180, FLOOR - tTop);
              const at = f => tTop + avail * f;

              /* نام */
              gradText(r.name, cx, at(0.11), '800', 34, C.CREAM, '#cfc4a8', 'center', .35, 9);
              /* امتیاز فصل — عدد بزرگ */
              gradText(D.faNum(r.pts, 0), cx, at(0.32), '900', 76, C.TXT_TOP, C.TXT_BOT, 'center', .55, 18);
              gradText('امتیاز فصل', cx, at(0.38), '500', 23, '#d9c9a4', 'center', 0, 0);
              /* پیل رتبه */
              const pillC = (D.RANK_DEF.find(d => d[0] === r.color) || [])[3] || mc[1];
              const pillTxt = D.RANK_TEXT[r.color] || ('رتبهٔ ' + D.fa(r.rank));
              try {
                const pw = Math.min(cw - 44, 172), ph = 40, pcy = at(0.50);
                c.fillStyle = pillC + '33'; c.strokeStyle = pillC + 'aa'; c.lineWidth = 2;
                rrect(cx - pw / 2, pcy - ph / 2, pw, ph, 20); c.fill(); c.stroke();
                txt(pillTxt, cx, pcy + 8, '800', 20, pillC, 'center', pw - 16);
              } catch (e) {}
              /* آمار — سه ستون، همه داخل فضای باقی‌مانده */
              const syTop = at(0.62);
              try {
                c.strokeStyle = 'rgba(226,184,52,.28)'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(x + 26, syTop); c.lineTo(x + cw - 26, syTop); c.stroke();
              } catch (e) {}
              const nOr = (v, d) => (v === undefined || v === null) ? '—' : D.faNum(v, d);
              [['مسابقه', nOr(r.matches, 0)],
               ['برد', nOr(r.win, 0)],
               ['میانگین', nOr(r.avg === undefined || r.avg === null ? null : Math.round(r.avg), 0)]]
              .forEach((st, k) => {
                const sx2 = x + cw * (0.17 + k * 0.33);
                gradText(st[1], sx2, at(0.78), '800', 30, C.TXT_TOP, C.TXT_BOT, 'center', .22, 0);
                txt(st[0], sx2, at(0.87), '500', 18, '#b9a97f', 'center');
              });
              /* شمارهٔ بزرگ پله در گوشه — فقط به‌عنوان نشانه */
              try {
                c.save(); c.globalAlpha = .13;
                txt(D.fa(r.rank), x + cw - 44, FLOOR - 30, '900', 96, mc[1], 'center');
                c.restore();
              } catch (e) { try { c.restore(); } catch (e2) {} }
            });
          });
        };
        try { window.__STORY_PODIUM_PAINT = podiumPaint; } catch (e) {}
        igStory(sp, 'استوری-سکوی-قهرمانی.png', podiumPaint);
      });
    }, 60);
  }

  /* ═══ CMD_MONTH_PHASE_V1 — انتخاب ماه با پاپ‌آپ تک‌کلیکی + مجموع امتیاز هر بازیکن در آن ماه ═══ */
  let cmMonth = '';
  let cmOutside = null, cmKeysBound = false;
  function cmNowMonth(){ return D.jalaliInfo(D.now()).monthFa; }
  function cmClosePop(){
    const p = $('#cm-pop'); if (p) p.hidden = true;
    const b = $('#cm-pick'); if (b) b.setAttribute('aria-expanded', 'false');
    if (cmOutside){ document.removeEventListener('pointerdown', cmOutside, true); cmOutside = null; }
  }
  function cmSyncPop(){
    const pop = $('#cm-pop'); if (!pop) return;
    const cur = cmNowMonth();
    $$('.cm-m', pop).forEach((b, i) => {
      const m = D.MONTHS_FA[i];
      b.classList.toggle('on', m === cmMonth);
      b.classList.toggle('now', m === cur);
      b.title = (m === cur ? 'ماه جاری' : ('انتخاب ' + m)) + ' — با یک کلیک';
    });
  }
  function cmOpenPop(){
    const pop = $('#cm-pop'); if (!pop) return;
    cmSyncPop(); pop.hidden = false;
    const b = $('#cm-pick'); if (b) b.setAttribute('aria-expanded', 'true');
    if (!cmOutside){
      cmOutside = e => {
        const t = e.target;
        if (t && t.closest && (t.closest('#cm-pop') || t.closest('#cm-pick'))) return;
        cmClosePop();
      };
      document.addEventListener('pointerdown', cmOutside, true);
    }
    if (!cmKeysBound){
      cmKeysBound = true;
      document.addEventListener('keydown', e => { if (e.key === 'Escape') cmClosePop(); });
    }
  }
  /* کارت «امتیاز ماهانه فصل»: مجموع امتیاز هر بازیکن در ماه انتخاب‌شده */
  function renderCmdMonth(){
    const box = $('#cm-chart'); if (!box) return;
    if (!cmMonth) cmMonth = cmNowMonth();
    const lbl = $('#cm-pick-lbl'); if (lbl) lbl.textContent = cmMonth;
    cmSyncPop();
    const mp = A.MONTH_PTS[cmMonth] || {};
    const arr = Object.entries(mp).filter(([, v]) => +v > 0).sort((a, b) => b[1] - a[1]);
    const nameOf = pid => (A.LB.find(r => r.pid === +pid) || {}).name || '—';
    const foot = $('#cm-foot'), vd = $('#cm-void'), old = $('#ch-cmd-line');
    if (arr.length){
      /* کانواس تازه ساخته می‌شود تا انیمیشن ماه قبل روی همین بوم ادامه پیدا نکند */
      const cv = document.createElement('canvas'); cv.id = 'ch-cmd-line';
      if (old) old.replaceWith(cv); else box.insertBefore(cv, box.firstChild);
      if (vd) vd.hidden = true;
      const names = arr.map(([pid]) => nameOf(pid));
      Charts.barsV(cv, names, arr.map(([, v]) => v), { color:'#E9C766', showVal:true, fmt:v=>D.faNum(Math.round(v),0), valFmt:v=>D.faNum(Math.round(v),0) });
      const tot = arr.reduce((a, [, v]) => a + v, 0);
      const none = A.LB.map(r => r.name).filter(n => names.indexOf(n) < 0);
      if (foot) foot.innerHTML = `<b style="color:var(--gold-l)">مجموع ${esc(cmMonth)}: ${D.faNum(tot,0)} امتیاز</b> — ${D.fa(names.length)} بازیکن امتیاز گرفتند` +
        (none.length ? ` • بدون امتیاز در این ماه: <span style="color:var(--dim)">${none.map(esc).join('، ')}</span>` : '');
    } else {
      if (old) old.remove();
      if (vd){ vd.hidden = false; vd.innerHTML = `برای ماه <b style="color:var(--white)">${esc(cmMonth)}</b> هنوز امتیازی ثبت نشده است — از پاپ‌آپ بالا ماه دیگری را انتخاب کنید`; }
      if (foot) foot.innerHTML = '';
    }
  }
  function cmdMonthInit(){
    const btn = $('#cm-pick');
    if (btn && !btn.dataset.bound){
      btn.dataset.bound = '1';
      btn.addEventListener('click', e => { e.preventDefault(); const p = $('#cm-pop'); if (!p) return; if (p.hidden) cmOpenPop(); else cmClosePop(); });
    }
    const pop = $('#cm-pop');
    if (pop && !pop.dataset.bound){
      pop.dataset.bound = '1';
      pop.addEventListener('click', e => {
        const b = e.target && e.target.closest ? e.target.closest('[data-cm]') : null;
        if (!b) return;
        const m = D.MONTHS_FA[+b.dataset.cm];
        if (m){ cmMonth = m; cmClosePop(); renderCmdMonth(); }
      });
    }
    renderCmdMonth();
  }

  /* مجموعِ همهٔ امتیازهای سال شمسی جاری (نمایش تلویزیونی): مسابقات + دوره‌ها (کلاس/تمرین/اردو) + بتل + هر آیتم امتیازی — فقط اعضای ثبت‌نام‌شده با حداقل ۱ امتیاز */
  function tvYearPoints(){
    const yr = D.jalaliInfo(new Date()).yy;
    const inYr = iso => { try { return D.jalaliInfo(D.dateFrom(iso)).yy === yr; } catch(e){ return false; } };
    const pts = {};
    const addPts = (pid, p) => { if (typeof pid === 'number' && isFinite(p) && p > 0) pts[pid] = (pts[pid] || 0) + p; };
    /* ⛳ مسابقات */
    const results = D.loadResults();
    S.tournaments.forEach(t => {
      if (D.isTourHidden && D.isTourHidden(t[0])) return;
      if (!inYr(t[5])) return;
      const r = results[t[0]];
      if (!r || !Array.isArray(r.participants)) return;
      const pr = D.prizesOf(t);
      const top = r.top || {};
      r.participants.forEach(pid => addPts(pid, top['1'] === pid ? (pr[0] | 0) : top['2'] === pid ? (pr[1] | 0) : top['3'] === pid ? (pr[2] | 0) : (pr[3] | 0)));
    });
    /* 📅 دوره‌ها: کلاس/تمرین/اردو — هر آیتم امتیازی تعریف‌شده */
    (D.loadPrograms ? D.loadPrograms() : []).forEach(pr => {
      if (!pr || !pr.start || !inYr(pr.start) || !Array.isArray(pr.participants)) return;
      const top = pr.top || {};
      pr.participants.forEach(pid => addPts(pid, top['1'] === pid ? (+pr.p1 || 0) : top['2'] === pid ? (+pr.p2 || 0) : top['3'] === pid ? (+pr.p3 || 0) : (+pr.entry || 0)));
    });
    /* 🗓 رویدادهای سفارشی تقویم: هر «شرکت‌کنندهٔ» انتخاب‌شده امتیاز رویداد را می‌گیرد — فقط رویدادهای امسال */
    try {
      const evs = (window.MGMT && MGMT.customEvents) ? MGMT.customEvents() : (JSON.parse(localStorage.getItem('ga_events') || '[]') || []);
      (Array.isArray(evs) ? evs : []).forEach(ev => {
        if (!ev || !ev.start || !inYr(ev.start)) return;
        const p = +ev.pts || 0;
        if (p <= 0 || !Array.isArray(ev.participants)) return;
        ev.participants.forEach(pid => addPts(+pid, p));
      });
    } catch(e){}
    /* ⚔️ نبرد میدانها: امتیاز فصل تیمی */
    try {
      const bt = (window.Battle && window.Battle.computeSeasonBonus) ? window.Battle.computeSeasonBonus() : {};
      Object.keys(bt).forEach(pid => addPts(+pid, +bt[pid] || 0));
    } catch(e){}
    return { pts, yr };
  }
  /* مرجع مشترک «سبک تلویزیونی»: مرتب‌شده — همهٔ امتیازهای امسال، حداقل ۱ */
  function tvLB(){
    const { pts, yr } = tvYearPoints();
    const LB = A.LB.filter(r => (pts[r.pid] || 0) >= 1)
      .map(r => Object.assign({}, r, { pts: pts[r.pid] }))
      .sort((a, b) => b.pts - a.pts || (A.LB.indexOf(a) - A.LB.indexOf(b)))
      .map((r, i) => { r.rank = i + 1; return r; });
    return { LB, yr };
  }

  /* ═══════════ صفحه: رقابت فصل ═══════════ */
  /* جمع امتیاز «مسابقات» سال شمسی جاری — فقط اعضای ثبت‌نام‌شده؛ بازیکنِ بدون حداقل ۱ امتیاز نمی‌آید */
  function raceYearPoints(){
    const yr = D.jalaliInfo(new Date()).yy;
    const results = D.loadResults();
    const pts = {};
    S.tournaments.forEach(t => {
      if (D.isTourHidden && D.isTourHidden(t[0])) return;
      const jt = D.jalaliInfo(D.dateFrom(t[5]));
      if (jt.yy !== yr) return;
      const r = results[t[0]];
      if (!r || !Array.isArray(r.participants)) return;
      const pr = D.prizesOf(t);
      const wd = (r.withdrawn && typeof r.withdrawn === 'object') ? r.withdrawn : {};
      r.participants.forEach(pid => {
        if (typeof pid !== 'number') return; /* بازیکن آزاد در این جدول حساب نمی‌شود */
        if (wd[String(pid)]) return;          /* WITHDRAW_V1 — انصرافی امتیاز فصل نمی‌گیرد */
        const top = r.top || {};
        const p = top['1'] === pid ? (pr[0] | 0) : top['2'] === pid ? (pr[1] | 0) : top['3'] === pid ? (pr[2] | 0) : (pr[3] | 0);
        pts[pid] = (pts[pid] || 0) + p;
      });
    });
    return { pts, yr };
  }
  /* جدول مرتب‌شدهٔ رقابت فصل (مسابقات سال جاری، حداقل ۱ امتیاز) — مرجع سکوها و نبرد صدر */
  function raceLB(){
    const { pts, yr } = raceYearPoints();
    const LB = A.LB.filter(r => (pts[r.pid] || 0) >= 1)
      .map(r => Object.assign({}, r, { pts: pts[r.pid] }))
      .sort((a, b) => b.pts - a.pts || (A.LB.indexOf(a) - A.LB.indexOf(b)))
      .map((r, i) => { r.rank = i + 1; return r; });
    return { LB, yr };
  }

  /* Result saves auto-publish a fresh podium snapshot to the public site's web_store.
     Coalesce result edits and respect ga-sync's 15-second per-key rate limit. */
  const PODIUM_AUTO_DEBOUNCE_MS=900, PODIUM_AUTO_MIN_INTERVAL_MS=16000;
  const PODIUM_AUTO_RETRY_MS=16000, PODIUM_AUTO_MAX_RETRIES=3;
  const PODIUM_AUTO_LAST_KEY='pc_site_podium_last_attempt_at_v1';
  const PODIUM_AUTO_PENDING_KEY='pc_site_podium_auto_pending_v1';
  const PODIUM_AUTO_RESULTS_HASH_KEY='pc_site_podium_published_results_hash_v1';
  let podiumAutoTimer=null, podiumAutoPending=store.get(PODIUM_AUTO_PENDING_KEY)==='1';
  let podiumAutoAttempts=0, podiumPublishFlight=null, podiumBootstrapFlight=null;
  let podiumLastAttemptAt=Number(store.get(PODIUM_AUTO_LAST_KEY)||0)||0;

  function setPodiumAutoPending(value){
    podiumAutoPending=!!value;
    if(podiumAutoPending)store.set(PODIUM_AUTO_PENDING_KEY,'1');
    else store.remove(PODIUM_AUTO_PENDING_KEY);
  }
  function planPodiumAutoPublish(delay){
    if(!podiumAutoPending)return;
    clearTimeout(podiumAutoTimer);
    const cooldown=Math.max(0,PODIUM_AUTO_MIN_INTERVAL_MS-(Date.now()-podiumLastAttemptAt));
    podiumAutoTimer=setTimeout(runPodiumAutoPublish,Math.max(0,Number(delay)||0,cooldown));
  }
  function queuePodiumAutoPublish(){
    setPodiumAutoPending(true);
    podiumAutoAttempts=0;
    planPodiumAutoPublish(PODIUM_AUTO_DEBOUNCE_MS);
  }
  function podiumAutoAllowed(){
    const root=$('#app');
    return !!(root && root.classList.contains('on') && isAdmin(currentUser));
  }
  /* هر خطایی ارزش یک تلاش دوباره دارد؛ «no valid rows» (۴۰۰) هم قبلاً
     بی‌صدا رها می‌شد و سکو تا ابد عقب می‌ماند. */
  function retryablePodiumError(e){return !!e;}
  /* اثرانگشت همهٔ ورودی‌های سکو (نتایج، دوره‌ها، رویدادها، قوانین، مسابقات،
     کارت‌ها، اشتراک و سکه) — تا هم‌گام‌سازی هیچ تغییری را از دست ندهد. */
  function podiumResultsHash(){
    try{
      const ls = k => { try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } };
      /* PODIUM_SCHEMA_V2 — امضای شکل payload هم بخشی از هش است. بدون آن،
         افزودن فیلد تازه (مثل آمار سه‌ستونی استوری سایت) هش را عوض نمی‌کرد
         و سایت تا ابد snapshot قدیمی بدون آمار را نشان می‌داد. */
      return cyrb53(JSON.stringify([
        'podium-schema-v2',
        D.loadResults()||{},
        (D.loadPrograms ? D.loadPrograms() : ls('ga_programs'))||[],
        ls('ga_events'), ls('ga_tournaments'), ls('ga_tour_rules'),
        ls('ga_tour_override'), ls('ga_tour_hidden'), ls('ga_custom_players'),
        ls('ga_scorecards'), ls('ga_subscriptions'), ls('ga_coins')
      ]));
    }catch(e){ return ''; }
  }
  /* یک‌بار پس از ورود مدیر، دادهٔ فعلی را با آخرین نتایج ابری تطبیق بده؛
     اگر snapshot هنوز از این دستگاه منتشر نشده، خودش از مسیر عمومی موجود منتشر شود. */
  /* ── مقایسهٔ امن اثرانگشت ──
     store.get رشته برمی‌گرداند و cyrb53 عدد؛ مقایسهٔ مستقیم «===» همیشه
     نابرابر می‌شد و باعث انتشار تکراری در هر دور تور ایمنی می‌شد. */
  function podiumHashMatched(){
    const saved = store.get(PODIUM_AUTO_RESULTS_HASH_KEY);
    return !!saved && saved === String(podiumResultsHash());
  }
  function calendarHashMatched(){
    const saved = store.get(CAL_HASH_KEY);
    return !!saved && saved === String(calendarHash());
  }

  function reconcilePodiumOnAdminEntry(){
    if(!isAdmin(currentUser))return;
    /* تقویم فصل هم مثل سکو خودش را با سایت هم‌گام می‌کند (بدون دکمه) */
    try{ if(!calendarHashMatched()) planCalendarPublish(1500); }catch(e){}
    if(podiumAutoPending){planPodiumAutoPublish(PODIUM_AUTO_DEBOUNCE_MS);return;}
    /* قبلاً به‌محض وجود هر مقدار ذخیره‌شده برمی‌گشت؛ الان با اثرانگشت *فعلی*
       مقایسه می‌کند تا اگر داده روی سایت از دادهٔ پنل عقب افتاده باشد،
       همان لحظهٔ ورود مدیر خودش را تازه کند. */
    if(podiumBootstrapFlight || podiumHashMatched())return;
    const cloud=window.GA_CLOUD;
    if(!cloud || typeof cloud.pull!=='function')return;
    let flight;
    flight=Promise.resolve().then(()=>cloud.pull()).then(ok=>{
      if(!ok || !podiumAutoAllowed())return;
      if(!podiumHashMatched())queuePodiumAutoPublish();
    }).catch(()=>{}).finally(()=>{if(podiumBootstrapFlight===flight)podiumBootstrapFlight=null;});
    podiumBootstrapFlight=flight;
  }
  async function publishSeasonPodium(source,attempt){
    if(podiumPublishFlight)return podiumPublishFlight;
    const task=(async()=>{
      let failure=null;
      try{
        reloadData();
        const resultsHash=podiumResultsHash();
        const top3=raceLB().LB.slice(0,3);
        const value={
          seasonYear:D.seasonYear,
          matchesHeld:A.MATCHES_HELD,
          playersActive:A.LB.length,
          updatedAt:new Date().toISOString(),
          top:await Promise.all(top3.map(async(r,k)=>({
            rank:k+1,name:r.name,pts:r.pts,
            /* آمار سه‌ستونی استوری سایت — همان ستون‌های استوری پنل */
            matches:(r.matches==null?null:r.matches),
            win:(r.win==null?null:r.win),
            avg:(r.avg==null?null:Math.round(r.avg)),
            rankText:D.RANK_TEXT[r.color]||'',
            rankColor:(D.RANK_DEF.find(x=>x[0]===r.color)||[])[3]||'#8A93A6',
            avatar:await siteAvatar(r.pid)
          })))
        };
        /* تور نجات: سقف سرور برای این کلید محدود است. اگر بار از این بیشتر شد،
           آواتارها کنار گذاشته می‌شوند تا انتشار حتماً موفق شود. */
        if (JSON.stringify(value).length > 55000) {
          value.top.forEach(t => { t.avatar = ''; });
        }
        try{ setPublishState('busy','در حال انتشار در سایت…'); }catch(e){}
        podiumLastAttemptAt=Date.now();
        store.set(PODIUM_AUTO_LAST_KEY,String(podiumLastAttemptAt));
        const ok=await publishToSite([{k:'web_setting_season_podium',v:value}],{
          quiet:source==='auto' && attempt>0,
          onError:e=>{failure=e;}
        });
        if(ok){
          if(resultsHash)store.set(PODIUM_AUTO_RESULTS_HASH_KEY,resultsHash);
          try{ setPublishState('ok','سایت به‌روز شد — ' + clockNow()); }catch(e){}
          APP.toast(source==='auto'?'سکوی سایت با نتایج جدید به‌روز شد ✓':'سکوی قهرمانی در سایت منتشر شد ✓','green');
        }
        return {ok,error:failure};
      }catch(e){
        failure=e;
        if(!(source==='auto' && attempt>0))APP.toast('انتشار سکوی سایت انجام نشد: '+(e&&e.message||e),'red');
        try{ setPublishState('err','انتشار نشد: ' + String(failure && failure.message || failure || 'خطای نامشخص').slice(0,60)); }catch(e){}
        return {ok:false,error:failure};
      }
    })();
    podiumPublishFlight=task;
    try{return await task;}finally{if(podiumPublishFlight===task)podiumPublishFlight=null;}
  }
  async function runPodiumAutoPublish(){
    podiumAutoTimer=null;
    if(!podiumAutoPending || !podiumAutoAllowed())return;
    const cooldown=Math.max(0,PODIUM_AUTO_MIN_INTERVAL_MS-(Date.now()-podiumLastAttemptAt));
    if(cooldown){planPodiumAutoPublish(cooldown);return;}
    if(podiumPublishFlight)return; /* the manual/previous request will reschedule pending work */
    const attempt=podiumAutoAttempts;
    podiumAutoPending=false; /* keep the persisted pending marker until an acknowledged success */
    const result=await publishSeasonPodium('auto',attempt);
    if(result.ok){
      podiumAutoAttempts=0;
      if(!podiumAutoPending)store.remove(PODIUM_AUTO_PENDING_KEY);
      else planPodiumAutoPublish(PODIUM_AUTO_DEBOUNCE_MS);
      return;
    }
    if(!podiumAutoPending)setPodiumAutoPending(true);
    if(retryablePodiumError(result.error) && attempt<PODIUM_AUTO_MAX_RETRIES){
      podiumAutoAttempts=attempt+1;
      planPodiumAutoPublish(PODIUM_AUTO_RETRY_MS*podiumAutoAttempts);
    }else podiumAutoAttempts=0;
  }
  window.addEventListener('ga-results-changed',queuePodiumAutoPublish);
  window.addEventListener('storage',e=>{
    if(e.key==='ga_results')queuePodiumAutoPublish();
    if(e.key===PODIUM_AUTO_LAST_KEY)podiumLastAttemptAt=Number(e.newValue||0)||0;
  });
  window.addEventListener('online',()=>{if(podiumAutoPending)planPodiumAutoPublish(250);});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden && podiumAutoPending)planPodiumAutoPublish(250);});


  /* ══════════════════════════════════════════════════════════════════════════
     ساختار خودکار: سکو و تقویم فصل روی سایت بدون هیچ دکمه‌ای از دیتای پنل می‌آیند.
     هر نوشتن روی دادهٔ مؤثر → هم‌گذاری (debounce) → انتشار → تأیید.
     ══════════════════════════════════════════════════════════════════════════ */

  /* نگهبان عمومی نوشتن: مستقل از این‌که کدام پنل/صفحه داده را عوض کرده باشد */
  (function watchSeasonWrites(){
    const PODIUM_KEYS = ['ga_results','ga_programs','ga_events','ga_tournaments','ga_tour_rules',
                         'ga_tour_override','ga_tour_hidden','ga_custom_players','ga_scorecards',
                         'ga_subscriptions','ga_coins'];
    const CAL_KEYS = ['ga_events','ga_programs','ga_tournaments'];
    const fire = (evName, arr, k) => { if (arr.indexOf(k) >= 0){ try{ window.dispatchEvent(new Event(evName)); }catch(e){} } };
    try{
      const proto = window.Storage && Storage.prototype;
      if (proto && !proto.__gaSeasonWrapped){
        const origSet = proto.setItem, origDel = proto.removeItem;
        proto.setItem = function(k, v){
          const before = this.getItem(k);
          origSet.call(this, k, v);
          if (before !== String(v)){ fire('ga-season-changed', PODIUM_KEYS, k); fire('ga-calendar-changed', CAL_KEYS, k); }
        };
        proto.removeItem = function(k){
          const had = this.getItem(k) !== null;
          origDel.call(this, k);
          if (had){ fire('ga-season-changed', PODIUM_KEYS, k); fire('ga-calendar-changed', CAL_KEYS, k); }
        };
        proto.__gaSeasonWrapped = true;
      }
    }catch(e){}
  })();

  /* ── انتشار خودکار تقویم فصل ── */
  const CAL_HASH_KEY = 'pc_site_calendar_published_hash_v1';
  const CAL_LAST_KEY = 'pc_site_calendar_last_attempt_at_v1';
  let calendarPublishTimer = null, calendarPublishFlight = null;
  let calendarLastAttemptAt = Number(store.get(CAL_LAST_KEY) || 0) || 0;

  function calendarHash(){
    /* SITEFIX: آیکن هم جزو امضاست تا اصلاح دادهٔ آلوده خودش انتشار تازه را
       راه بیندازد (قبلاً تغییر آیکن هرگز هش را عوض نمی‌کرد). */
    try{ return cyrb53(JSON.stringify(seasonCalendarEvents().map(e => ({ d:+e.d, n:e.name, t:e.type, k:e.kind, x:e.extra, i:calIconKey(e) })))); }
    catch(e){ return ''; }
  }
  function calendarPublishAllowed(){
    const root = $('#app');
    return !!(root && root.classList.contains('on') && isAdmin(currentUser));
  }
  async function publishSeasonCalendar(quiet){
    if (calendarPublishFlight) return calendarPublishFlight;
    const task = (async () => {
      try{
        const rows = seasonCalendarEvents().filter(e => e.d && !isNaN(e.d)).map(e => {
          const j = D.jalaliInfo(e.d);
          return {
            date: `${j.yy}/${String(j.mm).padStart(2,'0')}/${String(j.dd).padStart(2,'0')}`,
            jd: j.dd, jm: j.mm,
            /* دادهٔ منتشرشده هرگز نباید مارک‌آپ داشته باشد: نسخهٔ سایت فقط
               نوع نمادین ('trophy') را می‌شناسد و خودش تصویر را می‌سازد. */
            icon: calIconKey(e), name: e.name || 'رویداد', kind: e.kind || e.type || '',
            extra: String(e.extra || '').replace(/<[^>]*>/g, '').slice(0, 80),
            past: e.d < D.TODAY
          };
        });
        const value = { seasonYear: D.seasonYear, updatedAt: new Date().toISOString(), events: rows };
        calendarLastAttemptAt = Date.now();
        store.set(CAL_LAST_KEY, String(calendarLastAttemptAt));
        const ok = await publishToSite([{ k:'web_setting_season_calendar', v: value }], { quiet: !!quiet });
        if (ok) store.set(CAL_HASH_KEY, calendarHash());
        return ok;
      }catch(e){
        if (!quiet) APP.toast('انتشار تقویم فصل در سایت انجام نشد: ' + (e && e.message || e), 'red');
        return false;
      }
    })();
    calendarPublishFlight = task;
    try{ return await task; } finally { if (calendarPublishFlight === task) calendarPublishFlight = null; }
  }
  function planCalendarPublish(delay){
    if (!calendarPublishAllowed()) return;
    clearTimeout(calendarPublishTimer);
    const cooldown = Math.max(0, 16000 - (Date.now() - calendarLastAttemptAt));
    calendarPublishTimer = setTimeout(() => publishSeasonCalendar(true), Math.max(0, Number(delay) || 0, cooldown));
  }
  window.addEventListener('ga-calendar-changed', () => planCalendarPublish(1200));


  /* ══════════════════════════════════════════════════════════════════════════
     تور ایمنی خودترمیم — بیمهٔ نهایی انتشار سکو و تقویم فصل
     ──────────────────────────────────────────────────────────────────────────
     کد رویدادمحور درست است، ولی اگر رویدادی شلیک نشود (کش مرورگر، خطای
     لحظه‌ای، بسته‌شدن ناگهانی تب) هیچ‌چیز منتشر نمی‌شود. این تور هر ۴۵ ثانیه
     وضعیت را با دیتای فعلی مقایسه می‌کند و در صورت عقب‌بودن، خودش منتشر
     می‌کند — بدون نیاز به هیچ رویداد یا کلیکی.
     ══════════════════════════════════════════════════════════════════════════ */
  const PODIUM_BUILD = 'podium-auto-v2';
  try { window.GA_BUILD = PODIUM_BUILD; } catch(e){}

  /* نشانگر وضعیت — روی کارت سکو در صفحهٔ فرماندهی */
  function setPublishState(state, text){
    try{
      const el = $('#pub-state');
      if (!el) return;
      const map = { ok:['#1EBB8A','🟢'], busy:['#D4AF37','🟡'], err:['#E74C3C','🔴'], idle:['#8A93A6','⚪'] };
      const pick = map[state] || map.idle;
      el.textContent = pick[1] + ' ' + text;
      el.style.color = pick[0];
      el.title = text;
      pubStateAt = Date.now();
      pubStateLocked = (state === 'busy');
    }catch(e){}
  }
  function clockNow(){
    try{
      const d = new Date();
      return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
    }catch(e){ return ''; }
  }
  try { window.GA_PUBLISH_STATE = setPublishState; } catch(e){}

  /* ══ تشخیص زنده ══
     هر «نه» در مسیر انتشار باید دلیل داشته باشد؛ قبلاً safetyTick بی‌صدا
     برمی‌گشت و نمی‌فهمیدیم کجا متوقف شده. */
  function publishDiag(){
    const out = { build: (window.GA_BUILD || '?') };
    try{
      const root = $('#app');
      out.appOn = !!(root && root.classList.contains('on'));
      out.user = currentUser;
      let rec = null; try{ rec = userRec(currentUser); }catch(e){}
      out.role = rec ? rec.role : null;
      out.active = rec ? !!rec.active : null;
      out.isAdmin = isAdmin(currentUser);
      out.allowed = podiumAutoAllowed();
      out.hasCloud = !!window.GA_CLOUD;
      out.hasSync = !!(window.GA_SYNC && window.GA_SYNC.public);
      try{ out.livePodiumHash = String(podiumResultsHash()); }catch(e){ out.livePodiumHash = 'err:' + e.message; }
      try{ out.savedPodiumHash = String(store.get(PODIUM_AUTO_RESULTS_HASH_KEY)); }catch(e){}
      try{ out.podiumMatched = podiumHashMatched(); }catch(e){ out.podiumMatched = 'err:' + e.message; }
      try{ out.liveCalHash = String(calendarHash()); }catch(e){}
      try{ out.savedCalHash = String(store.get(CAL_HASH_KEY)); }catch(e){}
      try{ out.calMatched = calendarHashMatched(); }catch(e){}
      out.pending = !!podiumAutoPending;
      out.lastAttemptAt = store.get(PODIUM_AUTO_LAST_KEY);
      try{ out.users = loadUsers().map(u => u.user + ':' + u.role + (u.active ? '' : '/غیرفعال')); }catch(e){ out.users = 'err'; }
    }catch(e){ out.fatal = String(e && e.message || e); }
    return out;
  }
  try { window.GA_PUB_DEBUG = publishDiag; } catch(e){}
  try { window.GA_BUILD = 'podium-diag-v4'; } catch(e){}

  let pubStateAt = 0, pubStateLocked = false;
  function indicatorHeartbeat(){
    try{
      if (pubStateLocked) return;                     /* در حال انتشار — دست نزن */
      if (Date.now() - pubStateAt < 90000) return;    /* نتیجهٔ تازه — دست نزن */
      const d = publishDiag();
      if (!d.appOn){ setPublishState('idle', 'در انتظار ورود به پنل'); return; }
      if (!d.isAdmin){ setPublishState('err', 'دسترسی مدیر نیست — نقش: ' + (d.role || 'نامشخص')); return; }
      if (!d.hasSync){ setPublishState('err', 'لایهٔ ابر بار نشده (GA_SYNC)'); return; }
      if (!d.podiumMatched || !d.calMatched){
        setPublishState('busy', (d.podiumMatched ? '' : 'سکو عقب است') + (!d.podiumMatched && !d.calMatched ? ' • ' : '') + (d.calMatched ? '' : 'تقویم عقب است'));
        return;
      }
      setPublishState('ok', 'همگام با سایت — ' + clockNow());
    }catch(e){}
  }
  setInterval(indicatorHeartbeat, 10000);
  setTimeout(indicatorHeartbeat, 1200);

  let safetyTimer = null;
  function safetyTick(){
    try{
      const d = publishDiag();
      /* هر شرطی که مانع انتشار می‌شود، دلیلش روی نشانگر نوشته می‌شود. */
      if (!d.appOn){ setPublishState('idle', 'در انتظار ورود به پنل'); return; }
      if (!d.isAdmin){ setPublishState('err', 'دسترسی مدیر نیست — نقش: ' + (d.role || 'نامشخص')); return; }
      if (!d.hasSync){ setPublishState('err', 'لایهٔ ابر بار نشده (GA_SYNC)'); return; }
      /* سکو: اگر دادهٔ محلی با آخرین انتشار اعلام‌شده تفاوت دارد → منتشر کن */
      if (!d.podiumMatched) { queuePodiumAutoPublish(); }
      /* تقویم: همین منطق */
      if (!d.calMatched) { planCalendarPublish(500); }
    }catch(e){
      try{ setPublishState('err', 'خطای بررسی: ' + String(e && e.message || e).slice(0, 50)); }catch(_){}
    }
  }
  function startSafetyNet(){
    if (safetyTimer) return;
    safetyTimer = setInterval(safetyTick, 45000);
    setTimeout(safetyTick, 4000);   /* یک بررسی زودهنگام، چند ثانیه پس از ورود */
  }
  startSafetyNet();
  window.addEventListener('ga-season-changed', function(){ setTimeout(safetyTick, 2500); });
  window.addEventListener('ga-calendar-changed', function(){ setTimeout(safetyTick, 2500); });
  document.addEventListener('visibilitychange', function(){
    if (!document.hidden) setTimeout(safetyTick, 1500);
  });

  /* تغییر هر ورودی سکو (نه فقط نتایج) → انتشار خودکار سکو */
  window.addEventListener('ga-season-changed', queuePodiumAutoPublish);

  function pageRace(){
    const v = $('#view');
    if (!MGMT.getSettings().chRace){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">🏁 نمودار ${esc(L('nav.race','رقابت فصل'))} غیرفعال است — از «${esc(L('nav.settings','تنظیمات نمایش'))}» فعال کنید</div>`;
      return;
    }
    const { LB, yr } = raceLB();
    if (!LB.length){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">🏁 هنوز در ${D.fa(yr)} هیچ بازیکنی حداقل ۱ امتیاز از مسابقات امسال را دریافت نکرده است.</div>`;
      return;
    }
    const gold = LB.filter(r => r.rank <= 3).length;
    const play = LB.filter(r => r.rank > 3 && r.rank <= 8).length;
    const dev = LB.length - gold - play;
    v.innerHTML = `
    <div class="toolbar">
      <span class="lbl">🔍 جستجوی بازیکن:</span>
      <input class="input" id="race-q" placeholder="نام بازیکن…" style="min-width:220px">
      <div style="flex:1"></div>
      <span class="chip gold">${PC_MEDALS.html(1)} قهرمانی (۱–۳) — ${D.fa(gold)}</span>
      <span class="chip blue">🎯 پلیآف (۴–۸) — ${D.fa(play)}</span>
      <span class="chip dim">🌱 توسعه (۹+) — ${D.fa(dev)}</span>
    </div>
    <div class="grid cols-3">
      <div data-acc="race.table" class="glass tilt" style="grid-column:span 2">
        <div class="card-head"><span class="ic">🏁</span><h3>جدول ${esc(L('nav.race','رقابت فصل'))} ${D.fa(yr)}</h3><span class="tag">FedEx Cup</span></div>
        <div style="overflow-x:auto"><table class="tbl" id="race-tbl"><thead><tr>
          <th>#</th><th>بازیکن</th><th>رنک</th><th>امتیاز</th><th>پیشرفت طلایی</th><th>تغییر</th><th>برد</th><th>میانگین</th><th>پرنده</th><th>فرم</th>
        </tr></thead><tbody></tbody></table></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:18px">
        <div data-acc="race.zones" class="glass">
          <div class="card-head"><span class="ic">💎</span><h3>مناطق واجد شرایط</h3><span class="tag">Lock / Open</span></div>
          ${[
            {n:'منطقه قهرمانی', c:'gold', v:gold, mx:3},
            {n:'منطقه پلیآف', c:'blue', v:play, mx:5},
            {n:'منطقه توسعه', c:'', v:dev, mx:Math.max(1, LB.length - 8)},
          ].map(z => `<div style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px"><b>${z.n}</b><b>${D.fa(z.v)}</b></div>
            ${pbar(z.v/z.mx*100, z.c)}
          </div>`).join('')}
        </div>
        <div data-acc="race.top" class="glass">
          <div class="card-head"><span class="ic">⚔️</span><h3>نبرد صدر جدول</h3><span class="tag">Top Race</span></div>
          <div style="display:flex;align-items:flex-end;gap:16px;justify-content:center;padding-top:8px">
            ${LB.slice(0,3).map(r => `
              <div style="text-align:center;flex:1">
                <img src="${avatar(r.pid)}" class="floaty" style="width:52px;height:52px;border-radius:50%;border:2px solid ${r.colorHex};box-shadow:0 0 18px ${r.colorHex}66;object-fit:cover">
                <div style="font-size:11.5px;font-weight:800;margin-top:6px">${esc(r.name)}</div>
                <div style="font-size:11px;color:var(--gold-l)">${D.faNum(r.pts,0)} امتیاز</div>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>`;
    const tbody = $('#race-tbl tbody');
    const rows = LB.map(r => {
      const maxPts = LB[0].pts;
      return `<tr class="top${r.rank<=3?r.rank:0}" data-name="${esc(r.name)}">
        <td>${medal(r.rank)} ${D.fa(r.rank)}</td>
        <td><b>${esc(r.name)}</b>${r.streak>=2?' 🔥':''}<div style="margin-top:3px">${honorChip(r.pid, true)}</div></td>
        <td>${rankPill(r.color)}</td>
        <td class="num" style="color:var(--gold-l);font-weight:800">${D.faNum(r.pts,0)}</td>
        <td style="min-width:120px">${pbar(r.pts/maxPts*100, 'gold')}</td>
        <td>${changeBadge(r.change)}</td>
        <td class="num">${D.fa(r.win)}</td>
        <td class="num">${r.avg.toFixed(1)}</td>
        <td class="num" style="color:var(--green-l)">${D.fa(r.bird)}</td>
        <td>${formChips(r.form)}</td>
      </tr>`;
    }).join('');
    tbody.innerHTML = rows;
    $('#race-q').addEventListener('input', e => {
      const q = e.target.value.trim();
      $$('#race-tbl tbody tr').forEach(tr => {
        tr.style.display = !q || tr.dataset.name.includes(q) ? '' : 'none';
      });
    });
  }

  /* ═══════════ نقشه‌ها/ثابت‌های مشترک اسمارت‌پلی (بدون هاردکدِ تکراری) ═══════════ */
  const SP_RES_LABEL = { straight:'صاف', slice:'سمت راست', hook:'سمت چپ', miss:'ضربه خراب' };
  const SP_RES_COLOR = { straight:'#1EBB8A', slice:'#2E86DE', hook:'#E67E22', miss:'#E74C3C' };
  const SP_TYPE_LBL  = { Range:'رنج', Putting:'پاتینگ', Chipping:'چیپینگ', Approach:'۳/۴ رنج', 'On-Course':'هالف رنج' };
  const SP_MAX_BARS  = 20;  /* پنجرهٔ نمایش: تا ۲۰ همه — بیشتر شد ۲۰ تای آخر؛ تحلیل‌ها همیشه روی کل */
  const SP_HIST_PAGE = 10;  /* صفحه‌بندی آرشیو نمودار جلسات */

  /* ═══ یادداشت‌های مربی (۴ کارت زیر نمودارها) — scope = بازیکن × نوع تمرین × کلاب ═══ */
  const SP_NOTE_DEF = [
    ['trend',  'تحلیل نقاط قوت و ضعف',  '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>'],
    ['flag',   'پیشنهاد تمرین هوشمند',   '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>'],
    ['shield', 'مقایسه با رقبا',         '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/>'],
    ['clip',   'گزارش مربی خودکار',      '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>'],
  ];
  let spNoteEditing = null; /* کارت در حال ویرایش */
  function spNotes(){ try { return JSON.parse(localStorage.getItem('ga_sp_notes') || '{}'); } catch(e){ return {}; } }
  function spNotesSave(o){ try { localStorage.setItem('ga_sp_notes', JSON.stringify(o)); } catch(e){} }
  function noteKey(feat, pid, typ, club){ return feat + '｜' + pid + '｜' + typ + '｜' + club; }
  function noteScopeText(typ, club){
    const t = typ !== 'all' ? (SP_TYPE_LBL[typ] || typ) : null;
    const c = club !== 'all' ? club : null;
    return (t || c) ? [t, c].filter(Boolean).join(' • ') : 'عمومی (همهٔ تمرین‌ها/کلاب‌ها)';
  }
  function noteAtFa(iso){
    try {
      const d = new Date(iso);
      return D.isoToShamsi(d.toISOString().slice(0, 10)) + ' • ' + d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    } catch(e){ return ''; }
  }

  /* خواندن دیتای خام اسمارت‌پلی از حافظهٔ محلی */
  function spShots(){ try { return JSON.parse(localStorage.getItem('ga_sp_shots') || '[]'); } catch(e){ return []; } }
  function spSessions(){ try { return JSON.parse(localStorage.getItem('ga_sp_sessions') || '{}'); } catch(e){ return {}; } }
  function spSaveShots(a){ try { localStorage.setItem('ga_sp_shots', JSON.stringify(a)); } catch(e){} }
  function spSaveSessions(o){ try { localStorage.setItem('ga_sp_sessions', JSON.stringify(o)); } catch(e){} }
  function spAfterShotChange(sid){
    const left = spShots().filter(x => String(x.sid) === String(sid));
    const ss = spSessions();
    if (!ss[sid]) return;
    if (!left.length){ delete ss[sid]; }
    else { ss[sid].analysis = null; }
    spSaveSessions(ss);
  }
  function spTombShots(arr){
    try { if (window.GA_CLOUD && GA_CLOUD.tombShots) GA_CLOUD.tombShots(arr); } catch(e){}
  }
  function spTombSession(sid, shots){
    try { if (window.GA_CLOUD && GA_CLOUD.tombSession) GA_CLOUD.tombSession(sid, shots); } catch(e){}
  }
  function spDeleteSession(sid){
    const gone = spShots().filter(x => String(x.sid) === String(sid));
    spTombSession(sid, gone);
    spSaveShots(spShots().filter(x => String(x.sid) !== String(sid)));
    const ss = spSessions(); delete ss[sid]; spSaveSessions(ss);
  }
  function spDeleteWhere(pred){
    const arr = spShots();
    const hit = arr.filter(pred);
    if (!hit.length) return 0;
    const sids = {};
    hit.forEach(x => { sids[x.sid] = 1; });
    spTombShots(hit);
    spSaveShots(arr.filter(x => !pred(x)));
    Object.keys(sids).forEach(spAfterShotChange);
    return hit.length;
  }
  function spDeleteOneShot(sid, pid, club, t){
    let gone = null;
    const left = spShots().filter(x => {
      if (gone) return true;
      if (String(x.sid) === String(sid) && +x.pid === +pid && x.club === club && String(x.t) === String(t)){
        gone = x; return false;
      }
      return true;
    });
    if (!gone) return 0;
    spTombShots([gone]);
    spSaveShots(left);
    spAfterShotChange(sid);
    return 1;
  }
  /* بازگردانی دیتای قدیمی تمرین: اگر کلید ga_sp_restore_v1 از ابر آمده باشد، جلسات/ضربه‌هایش را یک‌بار (union) با محلی مرج می‌کند — هرگز بازنویسی نمی‌کند تا تمرین‌های پوش‌نشدهٔ محلی حفظ شوند */
  function restoreLegacyPractice(){
    try {
      if (localStorage.getItem('sp_restore_done_v1')) return false;
      const raw = localStorage.getItem('ga_sp_restore_v1');
      if (!raw) return false;
      const payload = JSON.parse(raw);
      if (!payload || (!payload.sessions && !payload.shots)) return false;
      const ses = JSON.parse(localStorage.getItem('ga_sp_sessions') || '{}');
      const shots = JSON.parse(localStorage.getItem('ga_sp_shots') || '[]');
      let added = 0;
      Object.keys(payload.sessions || {}).forEach(id => { if (!ses[id]) { ses[id] = payload.sessions[id]; added++; } });
      const key = x => [x.sid, x.t, x.pid, x.club, x.res].join('|');
      const seen = new Set(shots.map(key));
      (payload.shots || []).forEach(x => { if (!seen.has(key(x))) { shots.push(x); added++; } });
      /* فقط اگر واقعاً چیزی اضافه شد بنویس — بازنویسیِ بی‌تغییر هر بار ورود، یک ارسال ابری بی‌مورد می‌ساخت */
      if (added > 0){
        shots.sort((a, b) => (a.t || 0) - (b.t || 0));
        localStorage.setItem('ga_sp_sessions', JSON.stringify(ses));
        localStorage.setItem('ga_sp_shots', JSON.stringify(shots));
        try { if (window.GA_CLOUD && GA_CLOUD.stripSp) GA_CLOUD.stripSp(); } catch(e){}
      }
      localStorage.setItem('sp_restore_done_v1', '1');
      return added > 0;
    } catch(e){ return false; }
  }

  /* بدنهٔ مشترک نمودار ستونیِ یک مجموعه‌ضربه (مرتب‌شده بر زمان) — کارت زنده و آیتم‌های آرشیو هر دو از این */
  function shotChartBody(shotsAll, uid, extraChip){
    const off = Math.max(0, shotsAll.length - SP_MAX_BARS);
    const view = shotsAll.slice(off);
    const vals = view.map(x => x.yds);
    const cols = view.map(x => SP_RES_COLOR[x.res] || '#8490A3');
    const allVals = shotsAll.map(x => x.yds);
    const avg = allVals.reduce((a, b) => a + b, 0) / allVals.length;
    const st = shotsAll.filter(x => x.res === 'straight');
    const stAvg = st.length ? st.reduce((a, b) => a + b.yds, 0) / st.length : null;
    const last = shotsAll[shotsAll.length - 1];
    const tagWd = off > 0 ? `${D.fa(shotsAll.length)} ضربه • نمایش ${D.fa(SP_MAX_BARS)} تای آخر` : `${D.fa(shotsAll.length)} ضربه`;
    const html = `<div class="chart-box short"><canvas id="${uid}"></canvas></div>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:9px;font-size:10.5px;color:var(--muted)">
        ${Object.keys(SP_RES_LABEL).map(k => `<span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${SP_RES_COLOR[k]};margin-left:4px;vertical-align:-1px"></i>${SP_RES_LABEL[k]}</span>`).join('')}
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;justify-content:center;margin-top:10px;font-size:11px;color:var(--muted)">
        <span style="background:rgba(233,199,102,.1);border:1px solid rgba(233,199,102,.3);border-radius:99px;padding:5px 12px">آخرین ضربه: <b style="color:var(--gold-l)">${esc(last.club)}</b> — ${D.faNum(last.yds,0)} یارد (${esc(SP_RES_LABEL[last.res] || last.res)})</span>
        <span style="background:rgba(132,144,163,.08);border:1px solid var(--line-soft);border-radius:99px;padding:5px 12px">میانگین ${esc(last.club)}: <b>${D.faNum(avg,1)}</b> یارد</span>
        <span style="background:rgba(30,187,138,.1);border:1px solid rgba(30,187,138,.35);border-radius:99px;padding:5px 12px">میانگین صاف‌ها (${D.fa(st.length)} ضربه): <b style="color:var(--green-l)">${stAvg != null ? D.faNum(stAvg,1) : '—'}</b> یارد</span>
        <span style="background:rgba(132,144,163,.08);border:1px solid var(--line-soft);border-radius:99px;padding:5px 12px">بیشینه: <b>${D.faNum(Math.max(...allVals),0)}</b> یارد</span>
        ${extraChip || ''}
      </div>`;
    return { html, uid, vals, cols, catOff: off, stAvg, tag: tagWd, nAll: shotsAll.length };
  }
  /* رسم خود نمودار (پس از لایه‌شدن DOM) */
  function drawShotChart(o){
    setTimeout(() => {
      const cv = document.getElementById(o.uid); if (!cv || typeof Charts === 'undefined') return;
      Charts.barsV(cv, o.vals.map((_, i) => D.fa(o.catOff + i + 1)), o.vals,
        { color: o.cols, showVal: true, valFmt: v => D.faNum(v, 0), fmt: v => D.faNum(v, 0),
          gap: Math.max(0.28, 0.62 - o.vals.length * 0.006),
          hline: o.stAvg != null ? { value: o.stAvg, color: '#1EBB8A', label: 'میانگین صاف‌ها: ' + D.faNum(o.stAvg, 0) + ' یارد' } : null });
    }, 70);
  }

  /* ═══════════ صفحه: مرکز بازیکن ═══════════ */
  /* ── حریم دادهٔ اعضا (2026-10-07): در «مرکز بازیکن» و «هوش زمین» هر عضو فقط دادهٔ بازیکنِ متصل به
     حساب خودش (ga_accounts.pid) را می‌بیند؛ نقش مدیر مثل قبل همهٔ بازیکنان را. ── */
  function selfPid(){
    const r = userRec(currentUser);
    if (!r || r.role !== 'member') return null;          // مدیر/کنسول: بدون محدودیت
    const n = +r.pid;
    return Number.isFinite(n) && n > 0 ? n : 0;          // ۰ = عضوِ بدون بازیکنِ متصل
  }
  function lbFor(){
    const me = selfPid(), lb = (A && A.LB) || [];
    return me === null ? lb : lb.filter(r => +r.pid === me);
  }
  /* برای عضو: انتخاب‌ها روی بازیکن خودش قفل می‌شود؛ اگر بازیکنی به حسابش وصل نیست پیام می‌دهد */
  function selfGate(v){
    const me = selfPid();
    if (me === null) return true;
    if (me && lbFor().length){ playerSel = me; coursePlayerSel = me; return true; }
    v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted);line-height:2">🔒 ${me
      ? 'هنوز اطلاعاتی برای بازیکنِ متصل به حساب شما ثبت نشده است.'
      : 'حساب شما هنوز به یک بازیکن متصل نشده است.'}<br>برای اتصال حساب با مدیر آکادمی تماس بگیرید.</div>`;
    return false;
  }
  function pagePlayer(){

  const v = $('#view');
    if (!MGMT.getSettings().chPlayer){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">🏌️ نمودارهای ${esc(L('nav.player','مرکز بازیکن'))} غیرفعال است — از «${esc(L('nav.settings','تنظیمات نمایش'))}» فعال کنید</div>`;
      return;
    }
    if (!selfGate(v)) return;
    if (window.GA_SUB && currentUser){
      const okTab = GA_SUB.pickTab(currentUser, 'player', ['classic','smart'], playerTab);
      if (!okTab){ v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">🔒 بخش‌های «${esc(L('nav.player','مرکز بازیکن'))}» در پلن شما فعال نیست.</div>`; return; }
      playerTab = okTab;
    }
    const _me = selfPid();
    const livePid = (playerTab === 'smart') ? lastOpenShotPid() : null;
    if (livePid && (_me === null || livePid === _me)) playerSel = livePid;
    const p = lbFor().find(r => +r.pid === +playerSel) || lbFor()[0];
    const cards = A.CARDS[playerSel] || [];
    const sk = A.SKILLS[playerSel] || {scoring:0,birdie:0,consistency:0,practice:0,experience:0};
    const pt = A.PAR_TYPE[playerSel] || {};
    const pracSel = pracDefaultPid();
    const dist = { w:0, p:0, b:0, d:0 };
    cards.forEach(c => { dist.w += c.birdies; dist.p += c.pars; dist.b += c.bogeys; dist.d += c.dbog; });
    const tot = Math.max(1, dist.w + dist.p + dist.b + dist.d);
    const goldP = Math.min(100, p.pts / D.GOLD_ELITE * 100);
    /* ── سوییچ «مرکز بازیکن / بازیکن هوشمند» ── */
    const SPARK_SVG = '<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M12 3l1.9 5.2L19.2 10l-5.3 1.8L12 17l-1.9-5.2L4.8 10 12 3z"/><path d="M18.5 14.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4z"/><path d="M6 15.5l.6 1.6 1.6.6-1.6.6L6 19.9l-.6-1.6-1.6-.6 1.6-.6.6-1.6z"/></svg>';
    const BARS_SVG = '<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>';
    const TABS = `
    <div class="seg" role="tablist" aria-label="بخش‌های مرکز بازیکن">
      <button data-acc="player.classic" type="button" class="seg-btn ${playerTab==='classic'?'on':''}" id="pl-tab-classic" role="tab" aria-selected="${playerTab==='classic'}">${BARS_SVG}<span>مرکز بازیکن</span></button>
      <button data-acc="player.smart" type="button" class="seg-btn ${playerTab==='smart'?'on':''}" id="pl-tab-smart" role="tab" aria-selected="${playerTab==='smart'}">${SPARK_SVG}<span>بازیکن هوشمند</span><span class="seg-new">جدید</span></button>
    </div>`;
    if (playerTab === 'smart'){ renderSmartPlayer(v, p, cards, TABS); return; }
    v.innerHTML = TABS + `<style>
      #pl-stats .stat{text-align:center}
      #pl-stats .stat > div:first-child{justify-content:center;gap:6px}
      #pl-stats .stat .val{margin:0 auto}
      .tbl td,.tbl th{text-align:center}
    </style>
    <div class="toolbar">
      <span class="lbl">🏌️ بازیکن:</span>
      <select class="sel" id="pl-sel">${lbFor().map(r => `<option value="${r.pid}" ${r.pid===playerSel?'selected':''}>${esc(r.name)}</option>`).join('')}</select>
      <div style="flex:1"></div>
      ${honorChip(playerSel)}
      ${rankPill(p.color)}
    </div>
    <div data-acc="player.classic.stats" class="grid cols-3" id="pl-stats" style="margin-bottom:18px"></div>
    <div class="grid cols-3">
      <div data-acc="player.classic.radar" class="glass tilt">
        <div class="card-head"><span class="ic">🕸️</span><h3>رادار مهارت</h3><span class="tag">۰–۱۰۰</span></div>
        <div class="chart-box"><canvas id="pl-radar"></canvas></div>
      </div>
      <div data-acc="player.classic.dist" class="glass">
        <div class="card-head"><span class="ic">🍩</span><h3>توزیع اسکور</h3><span class="tag">Per Hole</span></div>
        <div style="display:flex;align-items:center;gap:16px">
          <div class="chart-box short" style="flex:1"><canvas id="pl-donut"></canvas></div>
          <div style="font-size:12px;display:flex;flex-direction:column;gap:7px">
            ${[['پرنده','#1EBB8A',dist.w],['پار','#2E86DE',dist.p],['بوگی','#E67E22',dist.b],['دو بوگی','#E74C3C',dist.d]].map(([n,c,val]) =>
              `<div><span class="chip" style="background:${c}22;color:${c};border:1px solid ${c}55">${n}</span> <b>${D.fa(val)}</b> <small style="color:var(--dim)">${D.fa(Math.round(val/tot*100))}٪</small></div>`).join('')}
          </div>
        </div>
      </div>
      <div data-acc="player.classic.gold" class="glass">
        <div class="card-head"><span class="ic">💎</span><h3>پیشرفت Gold Elite</h3><span class="tag">${D.faNum(p.pts,0)} / ${D.fa(D.GOLD_ELITE)}</span></div>
        <div class="chart-box short"><canvas id="pl-gold"></canvas></div>
        <div style="text-align:center;font-size:12px;color:var(--muted)">${D.faNum(p.pts,0)} امتیاز — فاصله تا طلایی: ${D.fa(Math.max(0, D.GOLD_ELITE - p.pts))} امتیاز</div>
      </div>
      <div data-acc="player.classic.pie" class="glass" style="grid-column:span 3" id="pp-card">
        <div class="card-head"><span class="ic">🍩</span><h3>تحلیل دایره‌ای نتیجهٔ تمرین</h3><span class="tag" id="pp-tag">صاف • سمت راست • سمت چپ • خطا</span></div>
        <div class="fold-body">
        <div class="toolbar" style="margin-bottom:8px">
          <span class="lbl">🏌️ بازیکن:</span>
          <select class="sel" id="pp-player">${lbFor().map(r => `<option value="${r.pid}" ${r.pid===pracSel?'selected':''}>${esc(r.name)}</option>`).join('')}</select>
          <span class="lbl">🎯 نوع تمرین:</span>
          <select class="sel" id="pp-type"><option value="all">همهٔ تمرین‌ها</option>${Object.keys(SP_TYPE_LBL).map(t => `<option value="${t}">${SP_TYPE_LBL[t]}</option>`).join('')}</select>
          <span class="lbl">⛳ کلاب:</span>
          <select class="sel" id="pp-club"><option value="all">همهٔ کلاب‌ها</option></select>
          <span class="lbl">🔢 تعداد تمرین:</span>
          <select class="sel" id="pp-n">
            <option value="1">فقط تمرین آخر</option>
            <option value="3">۳ تمرین آخر</option>
            <option value="5">۵ تمرین آخر</option>
            <option value="10">۱۰ تمرین آخر</option>
            <option value="all" selected>کل تمرین‌ها</option>
          </select>
        </div>
        <div id="pp-body" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
          <div style="position:relative;width:230px;flex:0 0 auto;margin:auto">
            <div class="chart-box short" style="height:230px"><canvas id="pp-pie"></canvas></div>
            <div id="pp-center" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none"></div>
          </div>
          <div id="pp-legend" style="flex:1;min-width:240px;display:flex;flex-direction:column;gap:7px;max-height:230px;overflow:auto"></div>
        </div>
        </div>
      </div>
      <div data-acc="player.classic.clubs" class="glass" style="grid-column:span 3" id="pa-card">
        <div class="card-head"><span class="ic">🧪</span><h3>آنالیز بزرگ تمرین — نمودار دایره‌ای هر کلاب</h3><span class="tag" id="pa-tag">همهٔ گروه‌های تمرین</span></div>
        <div class="fold-body">
        <div class="toolbar" style="margin-bottom:8px;align-items:center">
          <span class="lbl">🏌️ بازیکن:</span>
          <select class="sel" id="pa-player">${lbFor().map(r => `<option value="${r.pid}" ${r.pid===pracSel?'selected':''}>${esc(r.name)}</option>`).join('')}</select>
          <span class="lbl">🔢 تعداد تمرین:</span>
          <select class="sel" id="pa-n">
            <option value="1">فقط تمرین آخر</option>
            <option value="3">۳ تمرین آخر</option>
            <option value="5">۵ تمرین آخر</option>
            <option value="10">۱۰ تمرین آخر</option>
            <option value="all" selected>تمامی تمرین‌ها</option>
          </select>
          <div style="flex:1"></div>
          <button type="button" class="btn sm" id="pa-pdf" title="خروجی PDF برنددار — دقیقاً یک برگهٔ A4 با سربرگ و اطلاعات سایت" style="background:linear-gradient(135deg,var(--gold),#b08a28);color:#1a1407;font-weight:900">⬇ خروجی PDF (A4)</button>
        </div>
        <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;font-size:10.5px;color:var(--muted);margin-bottom:8px">
          ${Object.keys(SP_RES_LABEL).map(k => `<span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${SP_RES_COLOR[k]};margin-left:4px;vertical-align:-1px"></i>${SP_RES_LABEL[k]}</span>`).join('')}
        </div>
        <div id="pa-body" class="pa-body"></div>
        </div>
      </div>
      <div data-acc="player.classic.monthly" class="glass" style="grid-column:span 2">
        <div class="card-head"><span class="ic">📊</span><h3>امتیاز ماهانه</h3><span class="tag">Monthly</span></div>
        <div class="chart-box short"><canvas id="pl-month"></canvas></div>
      </div>
      <div data-acc="player.classic.cumul" class="glass">
        <div class="card-head"><span class="ic">📈</span><h3>تجمعی فصل</h3><span class="tag">Cumulative</span></div>
        <div class="chart-box short"><canvas id="pl-cum"></canvas></div>
      </div>
      <div data-acc="player.classic.holes" class="glass" style="grid-column:span 3" id="pl-holes-card">
        <div class="card-head"><span class="ic">⛳</span><h3>ضربات حفره‌به‌حفره — آخرین مسابقه</h3><span class="tag">Hole by Hole</span></div>
        <div class="fold-body">
        <div class="chart-box"><canvas id="pl-holes"></canvas></div>
        <div id="pl-holes-tbl" style="margin-top:10px"></div>
        </div>
      </div>
    </div>`;
    /* تجمیع همهٔ منابع: دوره‌های ثبت‌شدهٔ دستی (activities) + مسابقات + تمرین‌های بازیکن هوشمند */
    let spClosedN = 0;
    try {
      const _sh = spShots().filter(x => x.pid === p.pid);
      const _mine = new Set(_sh.map(x => x.sid));
      spClosedN = Object.keys(spSessions()).filter(id => { const sn = spSessions()[id]; return sn && sn.status === 'closed' && sn.closedAt && _mine.has(sn.id); }).length;
    } catch(e){}
    /* WITHDRAW_V1 — شمارش انصراف‌های این بازیکن برای نمایش در کارنامه */
    let myWd = 0;
    try {
      const _w = (A && A.WITHDRAWN) || {};
      Object.keys(_w).forEach(tid => { if (_w[tid] && _w[tid][String(p.pid)]) myWd++; });
    } catch(e){}
    const stats = [
      [PC_MEDALS.html(1),'امتیاز', p.pts, 'col:var(--gold-l)'], ['👑','برد', p.win, 'col:var(--gold)'],
      [PC_MEDALS.html(2),'سکو', p.top3, 'col:var(--silver,var(--muted))'], ['⛳','مسابقات', p.matches, 'col:var(--blue)'],
      ['🎯','تمرین', p.prac + spClosedN, 'col:var(--purple)'], ['📚','آموزش', p.course, 'col:var(--orange)'],
    ];
    if (myWd) stats.push(['✋','انصراف', myWd, 'col:#ffb0b0']);
    $('#pl-stats').innerHTML = stats.map(([ic,lbl,val,col]) => `
      <div class="glass stat" style="min-height:92px">
        <div style="display:flex;align-items:center;gap:8px"><span class="ic" style="font-size:18px">${ic}</span><span class="lbl">${lbl}</span></div>
        <div class="val" style="font-size:22px"><span class="countup" data-target="${val}" data-fmt="fa">0</span></div>
      </div>`).join('');
    /* حفره‌به‌حفره: همیشه آخرین مسابقهٔ برگزارشده (نه انتخاب دستی) */
    try {
      const past = S.tournaments.filter(t => D.dateFrom(t[5]) < D.TODAY).sort((a,b) => String(b[5]).localeCompare(String(a[5])));
      if (past.length) matchSel = past[0][0];
    } catch(e){}
    setTimeout(() => {
      Charts.radar($('#pl-radar'), ['اسکورینگ','پرندهسازی','ثبات','تمرین','تجربه'],
        [sk.scoring, sk.birdie, sk.consistency, sk.practice, sk.experience], { color:'#D4AF37' });
      Charts.donut($('#pl-donut'), [
        { value: dist.w, color:'#1EBB8A' }, { value: dist.p, color:'#2E86DE' },
        { value: dist.b, color:'#E67E22' }, { value: dist.d, color:'#E74C3C' },
      ], { glow:true });
      Charts.donut($('#pl-gold'), [{ value: goldP, color:'#D4AF37', glow:true }, { value: 100-goldP, color:'#18202D' }], { inner:0.7 });
      const mp = A.MONTHS_SEASON.map(m => (A.MONTH_PTS[m]||{})[p.pid] || 0);
      Charts.barsV($('#pl-month'), A.MONTHS_SEASON, mp, { color:'#1EBB8A', showVal:true, fmt:v=>D.faNum(v,0) });
      let acc = 0; const cum = mp.map(v => acc += v);
      Charts.line($('#pl-cum'), [cum], A.MONTHS_SEASON, { colors:['#E9C766'], fill:true, points:true, fmt:v=>D.faNum(v,0) });
      /* سه کارت تحلیلی: تاشو — رندر فقط هنگام اولین بازشدن (canvas به ابعاد واقعی نیاز دارد) */
      foldCard($('#pp-card'), renderPracticePie);
      foldCard($('#pa-card'), () => { renderPracticeAnalysis(); bindPracticeAnalysisPdf(); });
      foldCard($('#pl-holes-card'), () => renderHoles(p));
      ['pp-player','pp-type','pp-club','pp-n'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', renderPracticePie); });
      ['pa-player','pa-n'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', renderPracticeAnalysis); });
    }, 80);
    $('#pl-sel').addEventListener('change', e => { playerSel = +e.target.value; go('player'); });
    bindPlayerTabs();
  }
  /* بازیکنی که آخرین/فعلی دیتای تمرین تمام‌شده را دارد — برای پیش‌انتخاب هوشمند سلکت‌های تمرینی */
  function pracDefaultPid(){
    if (selfPid() !== null) return playerSel;   // عضو: همیشه خودش
    try {
      const ssn = spSessions();
      const closedIds = {};
      Object.keys(ssn).forEach(id => { const x = ssn[id]; if (x && x.status === 'closed' && x.closedAt) closedIds[id] = 1; });
      const has = pid => spShots().some(x => +x.pid === +pid && closedIds[x.sid]);
      if (has(playerSel)) return playerSel;
      const row = A.LB.find(r => has(r.pid));
      return row ? row.pid : playerSel;
    } catch(e){ return playerSel; }
  }
  /* آخرین بازیکنی که در جلسهٔ باز ضربه ثبت کرده — تحلیل لحظه‌ای باید همین را نشان بدهد نه سلکت بالای صفحه */
  function lastOpenShotPid(){
    try {
      const ssn = spSessions();
      const open = Object.keys(ssn).map(k => ssn[k]).find(x => x && x.status === 'open');
      if (!open) return null;
      const shots = spShots().filter(x => String(x.sid) === String(open.id)).sort((a,b) => (+a.t||0) - (+b.t||0));
      if (!shots.length) return null;
      const pid = +shots[shots.length - 1].pid;
      return (A.LB || []).some(r => +r.pid === pid) ? pid : null;
    } catch(e){ return null; }
  }
  /* ── 🍩 نمودار دایره‌ای نتیجهٔ تمرین: درصد آیتم‌های طراحی‌شدهٔ تمرین (صاف/سمت راست/سمت چپ/خطا)
     روی ضربه‌های بازیکن — فیلتر: بازیکن • نوع تمرین • کلاب • بازهٔ «فقط تمرین آخر / ۳ / ۵ / ۱۰ / کل» (جلسات تمام‌شده) ── */
  function renderPracticePie(){
    const body = $('#pp-body'); if (!body) return;
    const plS = $('#pp-player'), tyS = $('#pp-type'), clS = $('#pp-club'), nS = $('#pp-n');
    const pid  = plS ? +plS.value : playerSel;
    const typ  = tyS ? tyS.value : 'all';
    const nSel = nS ? nS.value : 'all';
    const mine = spShots().filter(x => x.pid === pid);
    const ssn  = spSessions();
    const bySid = {}; mine.forEach(x => { (bySid[x.sid] = bySid[x.sid] || []).push(x); });
    const isClosed = x => x && x.status === 'closed' && x.closedAt;
    let ses = Object.keys(bySid).map(id => ssn[id]).filter(isClosed)
      .sort((a,b) => String(b.closedAt).localeCompare(String(a.closedAt)));  /* جدیدترین اول */
    if (typ !== 'all') ses = ses.filter(sn => sn.type === typ);
    /* آپشن‌های کلاب از دیتای واقعی همین بازیکن+نوع (انتخاب فعلی در صورت اعتبار حفظ می‌شود) */
    const clubSeen = {}, clubList = [];
    ses.forEach(sn => bySid[sn.id].forEach(x => { if (!clubSeen[x.club]){ clubSeen[x.club] = 1; clubList.push(x.club); } }));
    if (clS){
      const cur = clS.value;
      clS.innerHTML = `<option value="all">همهٔ کلاب‌ها</option>` + clubList.map(c => `<option value="${esc(c)}" ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
    }
    const clb = clS ? clS.value : 'all';
    if (clb !== 'all') ses = ses.filter(sn => bySid[sn.id].some(x => x.club === clb));
    const sesTotal = ses.length;
    if (nSel !== 'all') ses = ses.slice(0, +nSel);
    /* ضربه‌های بازهٔ انتخاب‌شده → شمارش بر اساس آیتم طراحی‌شدهٔ تمرین (res) */
    const counts = { straight:0, slice:0, hook:0, miss:0 };
    let totShots = 0;
    ses.forEach(sn => bySid[sn.id].forEach(x => {
      if (clb !== 'all' && x.club !== clb) return;
      totShots++;
      if (counts[x.res] != null) counts[x.res]++;
    }));
    const ORDER = ['straight','slice','hook','miss'];  /* ترتیب طراحی: صاف، راست، چپ، خطا */
    const segs = ORDER.map(k => ({ k, label: SP_RES_LABEL[k], color: SP_RES_COLOR[k], count: counts[k] }));
    const tag = $('#pp-tag'); if (tag) tag.textContent = totShots
      ? `${nSel === 'all' ? 'کل' : 'آخرین ' + D.fa(+nSel)} — ${D.fa(ses.length)} تمرین (از ${D.fa(sesTotal)}) • ${D.fa(totShots)} ضربه`
      : 'بدون داده';
    const center = $('#pp-center'), lg = $('#pp-legend'), cv = $('#pp-pie');
    if (center) center.innerHTML = totShots
      ? `<div style="font-size:27px;font-weight:900;color:var(--gold-l)">${D.fa(totShots)}</div><div style="font-size:10px;color:var(--muted)">ضربه${nSel === 'all' ? ' • کل تمرین‌ها' : ' • آخرین ' + D.fa(+nSel) + ' تمرین'}</div>`
      : `<div style="font-size:15px;font-weight:800;color:var(--muted)">بدون تمرین</div><div style="font-size:10px;color:var(--muted)">—</div>`;
    if (lg) lg.innerHTML = totShots ? segs.map(g => {
      const pct = Math.round(g.count / totShots * 100);
      return `<div style="display:flex;align-items:center;gap:9px;font-size:12.5px;padding:7px 10px;border-radius:9px;background:rgba(255,255,255,.02)">
        <i style="width:11px;height:11px;border-radius:3px;background:${g.color};flex:0 0 auto;box-shadow:0 0 7px ${g.color}66"></i>
        <span style="flex:1">${g.label}</span>
        <b style="color:${g.color}">${D.fa(g.count)}</b>
        <small style="color:var(--dim);min-width:38px;text-align:left">${D.fa(pct)}٪</small>
      </div>`;
    }).join('')
      : `<div style="padding:22px 12px;text-align:center;color:var(--muted);font-size:12px;line-height:2.1">تمرینی ثبت نشده است.</div>`;
    if (cv) Charts.donut(cv, totShots
      ? segs.filter(g => g.count > 0).map(g => ({ value: g.count, color: g.color, glow: true }))
      : [{ value: 1, color: 'rgba(60,70,85,.35)' }], { inner: 0.66 });
  }

  /* ── 🧪 آنالیز بزرگ تمرین: به‌ازای هر گروه تمرین (افقی از هم جدا) و هر کلابِ آن گروه، یک دونات صاف/راست/چپ/خطا ── */
  /* دونات SVG به‌صورت data-URI: هم در صفحه و هم داخل HTML خروجی PDF (html2canvas رندرش می‌کند) */
  function paSvgDonut(counts, size, stroke){
    /* PNG روی canvas — html2canvas SVG data-URI را ناقص (حالت C) می‌کشد */
    const px = Math.max(48, size || 92);
    const S = px * 2;
    const cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    const ctx = cv.getContext('2d');
    const cx = S / 2, cy = S / 2, R = S * 0.34, sw = ((stroke || 14) / 100) * S;
    const total = Math.max(1, (counts.straight|0) + (counts.slice|0) + (counts.hook|0) + (counts.miss|0));
    ctx.lineWidth = sw;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();
    const parts = [['straight','#1EBB8A'],['slice','#2E86DE'],['hook','#E67E22'],['miss','#E74C3C']];
    const used = parts.filter(pr => (counts[pr[0]]|0) > 0);
    if (used.length === 1){
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = used[0][1];
      ctx.stroke();
    } else {
      let a = -Math.PI / 2;
      used.forEach(pr => {
        const v = counts[pr[0]] | 0;
        const span = v / total * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, R, a, a + span);
        ctx.strokeStyle = pr[1];
        ctx.stroke();
        a += span;
      });
    }
    const webp = cv.toDataURL('image/webp', 1);
    const image = webp.indexOf('data:image/webp;') === 0 ? webp : cv.toDataURL('image/png');
    return '<img width="' + px + '" height="' + px + '" style="display:block;margin:0 auto" src="' + image + '" alt="">';
  }
  function paTopRes(cl){
    let best = 'straight', bn = -1;
    ['straight','slice','hook','miss'].forEach(k => { if ((cl[k]|0) > bn){ bn = cl[k]|0; best = k; } });
    return { k: best, pct: cl.n ? Math.round((cl[best]|0) / cl.n * 100) : 0 };
  }
  function paStraightPct(cl){
    return cl.n ? Math.round((cl.straight|0) / cl.n * 100) : 0;
  }
  function paCarryYd(cl){
    return cl.maxY ? Math.round(cl.maxY / 5) * 5 : 0;
  }
  function paClubStatsHtml(cl){
    const st = paStraightPct(cl);
    const cy = paCarryYd(cl);
    return '<div class="pa-club-r" style="color:' + SP_RES_COLOR.straight + '">صاف ' + D.fa(st) + '٪</div>'
      + '<div class="pa-club-c">Maximum Carry Distance</div>'
      + '<div class="pa-club-y">' + (cy ? D.fa(cy) : '—') + '</div>';
  }
  function paClubMerged(pid, club){
    const groups = paData(pid, 'all');
    const acc = { straight:0, slice:0, hook:0, miss:0, n:0, maxY:0 };
    groups.forEach(function(g){
      const cl = g.clubs[club]; if (!cl) return;
      acc.straight += cl.straight|0; acc.slice += cl.slice|0; acc.hook += cl.hook|0; acc.miss += cl.miss|0;
      acc.n += cl.n|0;
      if ((cl.maxY||0) > acc.maxY) acc.maxY = cl.maxY;
    });
    return acc.n ? acc : null;
  }
  function paClubCardHtml(cl, cn, shotLabel, px){
    px = px || 56;
    let h = '<div style="text-align:center;background:rgba(255,255,255,.02);border:1px solid rgba(212,175,55,.2);border-radius:10px;padding:6px 4px 7px;margin:0 0 7px;min-width:0">';
    if (shotLabel) h += '<div style="font-size:7.5px;color:#8b96a4;margin-bottom:2px">' + shotLabel + '</div>';
    if (cl && cl.n){
      const st = paStraightPct(cl), cy = paCarryYd(cl);
      h += paSvgDonut(cl, px, 12)
        + '<div style="font-size:9px;font-weight:800;margin-top:3px;color:#e9eef5">' + esc(cn) + '</div>'
        + '<div style="font-size:7.5px;color:#8b96a4">' + D.fa(cl.n) + ' ضربه</div>'
        + '<div style="font-size:8px;font-weight:800;color:' + SP_RES_COLOR.straight + ';margin-top:1px">صاف ' + D.fa(st) + '٪</div>'
        + '<div style="font-size:6.5px;color:#8b96a4;margin-top:3px;direction:ltr">Maximum Carry Distance</div>'
        + '<div style="font-size:11px;font-weight:900;color:#7ee8b8;direction:ltr">' + (cy ? D.fa(cy) : '—') + '</div>';
    } else {
      h += '<div style="font-size:9px;font-weight:800;color:#e9eef5">' + esc(cn||'') + '</div>'
        + '<div style="font-size:7.5px;color:#8b96a4;margin-top:4px">بدون تمرین ثبت‌شده</div>';
    }
    return h + '</div>';
  }
  /* دیتای گروه‌بندی‌شده: هر گروه تمرین ← جلسات تمام‌شدهٔ بازیکن (با برش «N تمرین آخرِ آن گروه») ← شمارش نتیجهٔ ضربه به‌ازای هر کلاب */
  function paData(pid, nSel){
    const mine = spShots().filter(x => x.pid === pid);
    const ssn = spSessions();
    const bySid = {}; mine.forEach(x => { (bySid[x.sid] = bySid[x.sid] || []).push(x); });
    const isClosed = x => x && x.status === 'closed' && x.closedAt;
    const all = Object.keys(bySid).map(id => ssn[id]).filter(isClosed)
      .sort((a,b) => String(b.closedAt).localeCompare(String(a.closedAt)));
    return Object.keys(SP_TYPE_LBL).map(ty => {
      let ses = all.filter(sn => sn.type === ty);
      if (nSel !== 'all') ses = ses.slice(0, +nSel);
      const clubs = {}; let shotsN = 0;
      ses.forEach(sn => bySid[sn.id].forEach(x => {
        shotsN++;
        const g = clubs[x.club] = clubs[x.club] || { straight:0, slice:0, hook:0, miss:0, n:0, maxY:0 };
        if (g[x.res] != null){ g[x.res]++; g.n++; }
        if (x.res === 'straight' && (+x.yds || 0) > g.maxY) g.maxY = +x.yds;  /* Maximum Carry Distance = بیشترین کریِ صاف */
      }));
      return { ty, sesN: ses.length, shotsN, clubs };
    }).filter(g => g.sesN > 0);
  }
  function paSelVals(){
    const plS = $('#pa-player'), nS = $('#pa-n');
    return { pid: plS ? +plS.value : playerSel, nSel: nS ? nS.value : 'all',
      pname: plS && plS.selectedIndex >= 0 ? plS.options[plS.selectedIndex].text : '' };
  }
  function renderPracticeAnalysis(){
    const body = $('#pa-body'); if (!body) return;
    const { pid, nSel } = paSelVals();
    const groups = paData(pid, nSel);
    const totSes = groups.reduce((a,g) => a + g.sesN, 0);
    const totSh = groups.reduce((a,g) => a + g.shotsN, 0);
    const tag = $('#pa-tag'); if (tag) tag.textContent = totSes
      ? `${D.fa(totSes)} تمرین در ${D.fa(groups.length)} گروه • ${D.fa(totSh)} ضربه` : 'بدون داده';
    const pb = $('#pa-pdf');
    if (pb){ pb.disabled = !groups.length;
      pb.title = groups.length ? 'خروجی PDF برنددار — دقیقاً یک برگهٔ A4 با سربرگ و اطلاعات سایت' : '⚠️ این بازیکن تمرین تمام‌شده ندارد — چیزی برای PDF نیست';
      pb.style.opacity = groups.length ? '1' : '.45'; pb.style.cursor = groups.length ? '' : 'not-allowed'; }
    body.innerHTML = groups.length ? groups.map(g => {
      const keys = Object.keys(g.clubs).sort();
      return `<section class="pa-row">
        <div class="pa-row-h"><b>${SP_TYPE_LBL[g.ty]}</b><span>${D.fa(g.sesN)} تمرین • ${D.fa(g.shotsN)} ضربه</span></div>
        <div class="pa-row-grid">${keys.map(cn => {
          const cl = g.clubs[cn];
          return `<article class="pa-club">
            ${paSvgDonut(cl, 76, 14)}
            <div class="pa-club-n">${esc(cn)}</div>
            <div class="pa-club-m">${D.fa(cl.n)} ضربه</div>
            ${paClubStatsHtml(cl)}
          </article>`;
        }).join('')}</div>
      </section>`;
    }).join('')
      : `<div style="padding:26px 14px;text-align:center;color:var(--muted);font-size:12.5px;line-height:2.1;width:100%">تمرینی ثبت نشده است.</div>`;
  }
  /* 📄 خروجی PDF برنددار یک‌برگه‌ای A4 — با همان موتور کارت‌های گزارش (سربرگ لوگو + نام آکادمی + تاریخ + puttclub.ir) */
  function bindPracticeAnalysisPdf(){
    const pb = $('#pa-pdf'); if (!pb || pb._bound) return; pb._bound = 1;
    pb.addEventListener('click', () => {
      if (!window.PDFK || !PDFK.a4){ toast('موتور PDF در دسترس نیست', 'red'); return; }
      const { pid, nSel, pname } = paSelVals();
      const groups = paData(pid, nSel);
      if (!groups.length){ toast('برای این بازیکن تمرین تمام‌شده‌ای نیست که به PDF برود', 'orange'); return; }
      const totSes = groups.reduce((a,g) => a + g.sesN, 0);
      const totSh = groups.reduce((a,g) => a + g.shotsN, 0);
      const allCounts = { straight:0, slice:0, hook:0, miss:0 };
      groups.forEach(g => Object.values(g.clubs).forEach(cl => ['straight','slice','hook','miss'].forEach(k => allCounts[k] += cl[k] | 0)));
      const straightPct = totSh ? Math.round(allCounts.straight / totSh * 100) : 0;
      const rangeFa = nSel === 'all' ? 'تمامی تمرین‌ها' : ({ '1':'فقط تمرین آخر', '3':'۳ تمرین آخر', '5':'۵ تمرین آخر', '10':'۱۰ تمرین آخر' })[nSel] || nSel;
      const legend = '<div style="display:flex;gap:12px;flex-wrap:wrap;font-size:10px;color:#8b96a4;margin:2px 0 4px">'
        + Object.keys(SP_RES_LABEL).map(k => '<span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + SP_RES_COLOR[k] + ';margin-left:4px"></i>' + SP_RES_LABEL[k] + '</span>').join('')
        + '</div>';
      mgSectionsPdfA4(groups, pname, rangeFa, totSes, totSh, straightPct, legend, pb);
    });
  }
  function mgSectionsPdfA4(groups, pname, rangeFa, totSes, totSh, straightPct, legend, pb){
    PDFK.a4({
      kind: 'آنالیز تمرین',
      title: '🧪 آنالیز تمرین‌های «' + esc(pname) + '»',
      sub: 'بازه: ' + rangeFa + ' (بر هر گروه جداگانه) • جلسات تمام‌شده',
      meta: ['🎯 رنج/پاتینگ/چیپینگ/۳/۴ رنج/هالف رنج — به‌ازای هر کلاب یک دونات'],
      kpis: [
        { v: D.fa(totSes), l: 'تمرین (جلسه)' },
        { v: D.fa(totSh), l: 'ضربهٔ ثبت‌شده' },
        { v: D.fa(groups.length), l: 'گروه فعال' },
        { v: D.fa(straightPct) + '٪', l: 'ضربهٔ صاف کل' },
      ],
      sections: [{ h: 'کلید رنگ‌ها', sub: 'صاف • سمت راست • سمت چپ • ضربه خراب', html: legend }].concat(
        groups.map(g => ({
          h: SP_TYPE_LBL[g.ty],
          sub: D.fa(g.sesN) + ' تمرین • ' + D.fa(g.shotsN) + ' ضربه • ' + D.fa(Object.keys(g.clubs).length) + ' کلاب',
          html: '<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">' + Object.keys(g.clubs).sort().map(cn => {
            const cl = g.clubs[cn]; const dom = paTopRes(cl);
            return '<div style="text-align:center;background:rgba(255,255,255,.02);border:1px solid rgba(212,175,55,.18);border-radius:10px;padding:8px 4px 7px;min-width:0">'
              + paSvgDonut(cl, 72, 14)
              + '<div style="font-size:9px;font-weight:800;margin-top:3px;color:#e9eef5">' + esc(cn) + '</div>'
              + '<div style="font-size:8px;color:#8b96a4;margin-top:1px">' + D.fa(cl.n) + ' ضربه</div>'
              + '<div style="font-size:8px;font-weight:800;color:' + SP_RES_COLOR[dom.k] + ';margin-top:1px">' + SP_RES_LABEL[dom.k] + ' ' + D.fa(dom.pct) + '٪</div>'
              + '<div style="font-size:6.5px;color:#8b96a4;margin-top:2px;direction:ltr;letter-spacing:.2px">Maximum Carry Distance</div>'
              + '<div style="font-size:10.5px;font-weight:900;color:#7ee8b8;direction:ltr">' + (cl.maxY ? D.fa(Math.round(cl.maxY / 5) * 5) : '—') + '</div>'
              + '</div>';
          }).join('') + '</div>'
        }))
      ),
      fileName: 'آنالیز-تمرین-' + String(pname).replace(/\s+/g, '-') + '.pdf',
      btn: pb
    }).catch(() => {});
  }

  /* تا/باز شدن کارت‌های تحلیلی: کلیک روی سربرگ → باز/بسته (چِورون می‌چرخد) — رندر دیرهنگام در اولین بازشدن */
  function foldCard(card, init){
    if (!card) return;
    const head = card.querySelector('.card-head'), body = card.querySelector('.fold-body');
    if (!head || !body || head._folded) return;
    head._folded = 1;
    body.style.display = 'none';
    const ch = document.createElement('span');
    ch.textContent = '\u25BE';
    ch.style.cssText = 'margin-inline-start:auto;color:var(--gold-l);font-size:13px;transition:transform .18s;display:inline-block';
    head.appendChild(ch);
    head.style.cursor = 'pointer';
    head.title = '\u06A9\u0644\u06CC\u06A9 \u0628\u0631\u0627\u06CC \u0628\u0627\u0632/\u0628\u0633\u062A\u0647 \u0634\u062F\u0646';
    head.addEventListener('click', () => {
      const open = body.style.display === 'none';
      body.style.display = open ? '' : 'none';
      ch.style.transform = open ? 'rotate(180deg)' : '';
      if (open && !card._inited){ card._inited = 1; if (init) init(); }
    });
  }

  /* هندلر مشترک دو تب مرکز بازیکن */
  function bindPlayerTabs(){
    const bc = $('#pl-tab-classic'), bs = $('#pl-tab-smart');
    if (bc) bc.addEventListener('click', () => { if (playerTab !== 'classic'){ playerTab = 'classic'; go('player'); } });
    if (bs) bs.addEventListener('click', () => { if (playerTab !== 'smart'){ playerTab = 'smart'; go('player'); } });
  }
  /* ── بازیکن هوشمند — اسکلت صفحه (قابلیت‌ها به‌زودی تزریق می‌شوند) ── */
  function renderSmartPlayer(v, p, cards, TABS){
    const pracSel = pracDefaultPid();
    const SPARK = '<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M12 3l1.9 5.2L19.2 10l-5.3 1.8L12 17l-1.9-5.2L4.8 10 12 3z"/><path d="M18.5 14.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4z"/><path d="M6 15.5l.6 1.6 1.6.6-1.6.6L6 19.9l-.6-1.6-1.6-.6 1.6-.6.6-1.6z"/></svg>';
    const CHART_SVG = '<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>';
    const ARCHIVE_SVG = '<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
    const SP_TYPE_FA = { Range:'رنج', Putting:'پاتینگ', Chipping:'چیپینگ', Approach:'۳/۴ رنج', 'On-Course':'هالف رنج' };
    const SP_RES_FA = { straight:'صاف', slice:'سمت راست', hook:'سمت چپ', miss:'ضربه خراب' };
    /* نام بازیکن انتخاب‌شده در تولبار در این حالت هم معنادار است */
    const PLUS_SVG = '<svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    const selBar = `
    <div class="toolbar">
      <span class="lbl">🏌️ بازیکن:</span>
      <select class="sel" id="pl-sel-smart">${lbFor().map(r => `<option value="${r.pid}" ${r.pid===p.pid?'selected':''}>${esc(r.name)}</option>`).join('')}</select>
      ${isAdmin(currentUser) ? `<button type="button" class="btn sm" id="sp-record">${PLUS_SVG} ثبت رکورد</button>` : ''}
      <div style="flex:1"></div>
      ${honorChip(p.pid)}
    </div>`;
    v.innerHTML = TABS + selBar + `
    <div data-acc="player.smart.live" class="glass" id="sp-live">
      <div class="card-head"><span class="ic">${CHART_SVG}</span><h3>آنالیز آخرین ضربه‌ها — ${esc(p.name)}</h3><span class="tag gold">Live</span><button type="button" class="sp-refresh" id="sp-live-refresh" title="تازه‌سازی نمودار" aria-label="تازه‌سازی نمودار"><svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg></button></div>
      <div id="sp-live-body"></div>
    </div>
    <div data-acc="player.smart.archive" class="glass" id="sp-hist">
      <div class="card-head"><span class="ic">${ARCHIVE_SVG}</span><h3>آرشیو نمودار جلسات تمام‌شده</h3><span class="tag"></span></div>
      <div class="toolbar" style="margin-bottom:4px">
        <span class="lbl">🏌️ بازیکن:</span>
        <select class="sel" id="sph-player">${lbFor().map(r => `<option value="${r.pid}" ${r.pid===pracSel?'selected':''}>${esc(r.name)}</option>`).join('')}</select>
        <span class="lbl">🎯 نوع تمرین:</span>
        <select class="sel" id="sph-type"><option value="all">همهٔ تمرین‌ها</option>${Object.keys(SP_TYPE_LBL).map(t => `<option value="${t}">${SP_TYPE_LBL[t]}</option>`).join('')}</select>
        <span class="lbl">⛳ کلاب:</span>
        <select class="sel" id="sph-club"><option value="all">همهٔ کلاب‌ها</option></select>
        <div style="flex:1"></div>
        ${Object.keys(SP_RES_LABEL).map(k => `<span style="font-size:10.5px;color:var(--muted)"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${SP_RES_COLOR[k]};margin-left:4px;vertical-align:-1px"></i>${SP_RES_LABEL[k]}</span>`).join('')}
      </div>
      <div id="sph-body"></div>
    </div>
    <div data-acc="player.smart.notes" class="sp-notes-sec">
      <div class="card-head" style="margin:16px 2px 10px">
        <span class="ic">🗒</span><h3 style="font-size:14px">یادداشت‌های مربی</h3>
        <span class="tag">وابسته به فیلترهای بالا (بازیکن • نوع تمرین • کلاب)</span>
      </div>
      <div class="grid cols-2 sp-grid" id="sp-notes"></div>
    </div>
    <div class="glass" style="padding:18px 20px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:flex-end">
      <button type="button" class="btn sm" id="sp-back">مشاهده تحلیل کلاسیک</button>
    </div>`;
    const sel = $('#pl-sel-smart');
    if (sel) sel.addEventListener('change', e => { playerSel = +e.target.value; go('player'); });
    const rec = $('#sp-record');
    if (rec) rec.addEventListener('click', () => {
      /* صفحهٔ تمام‌صفحهٔ مجزا برای ورود دیتا — ✕ فقط صفحه را می‌بندد، جلسهٔ باز پابرجاست */
      if (window.SMARTPLAY) SMARTPLAY.open({ A: A, S: S, D: D, onExit: function(){
        const lp = lastOpenShotPid();
        if (lp) playerSel = lp;
        playerTab = 'smart';
        go('player');
      } });
    });
    const back = $('#sp-back');
    if (back) back.addEventListener('click', () => { playerTab = 'classic'; go('player'); });
    /* آیتم تازه‌سازی نمودار (کنار تگ تعداد ضربه): آخرین دیتا از ابر پول می‌شود و نمودار بازرسم می‌گردد */
    const rf = $('#sp-live-refresh');
    if (rf) rf.addEventListener('click', () => {
      if (rf.classList.contains('spin')) return;
      rf.classList.add('spin');
      const t0 = Date.now();
      const done = (pulled) => setTimeout(() => {
        renderSmartChart(p);
        renderSmartHist(); /* آرشیو هم با همان دکمه تازه شود */
        renderSmartNotes(); /* یادداشت‌ها هم */
        rf.classList.remove('spin');
        toast(pulled ? 'نمودار با آخرین داده‌های ابر تازه شد ✓' : 'نمودار تازه شد ✓', 'ok');
      }, Math.max(0, 650 - (Date.now() - t0))); /* حداقل چرخش برای فیدبک لمس‌پذیر */
      if (window.GA_CLOUD && GA_CLOUD.pull) GA_CLOUD.pull().then(done, () => done(false));
      else done(false);
    });
    bindPlayerTabs();
    renderSmartChart(p);
    /* فیلترهای آرشیو نمودار جلسات */
    ['sph-player', 'sph-type', 'sph-club'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { const b = $('#sph-body'); if (b) b.dataset.shown = ''; renderSmartHist(); renderSmartNotes(); });
    });
    renderSmartHist();
    renderSmartNotes();
  }

  /* ── آرشیو نمودار جلسات تمام‌شده: از جدیدترین جلسه به قدیمی‌ترین؛ گروه (جلسه × کلاب) مطابق فیلتر بازیکن/نوع/کلاب ── */
  function renderSmartHist(){
    const body = $('#sph-body'); if (!body) return;
    if (!body.dataset.delBound){
      body.dataset.delBound = '1';
      body.addEventListener('click', e => {
        const b = e.target.closest('[data-spdel]'); if (!b) return;
        const kind = b.dataset.spdel, sid = b.dataset.sid, pid = +b.dataset.pid;
        const club = b.dataset.club || '', t = b.dataset.t;
        const pname = (D.nameOf ? D.nameOf(pid) : '') || ('بازیکن ' + pid);
        const doDelete = () => {
          if (kind === 'session'){
            spDeleteSession(sid);
            toast('جلسه حذف شد 🗑', 'ok');
          } else if (kind === 'player'){
            const n = spDeleteWhere(x => String(x.sid) === String(sid) && +x.pid === pid);
            toast(n ? (D.fa(n) + ' ضربهٔ «' + pname + '» حذف شد ✓') : 'چیزی برای حذف نبود', n ? 'ok' : 'orange');
          } else if (kind === 'club'){
            const n = spDeleteWhere(x => String(x.sid) === String(sid) && +x.pid === pid && x.club === club);
            toast(n ? (D.fa(n) + ' ضربهٔ ' + club + ' حذف شد ✓') : 'چیزی برای حذف نبود', n ? 'ok' : 'orange');
          } else if (kind === 'shot'){
            const n = spDeleteOneShot(sid, pid, club, t);
            toast(n ? 'ضربه حذف شد ✓' : 'ضربه پیدا نشد', n ? 'ok' : 'orange');
          } else return;
          renderSmartHist();
          try { renderSmartNotes(); } catch (err){}
        };
        const pop = (kind === 'session')
          ? { title:'حذف جلسهٔ تمرین', itemName:'جلسهٔ شماره ' + sid.slice(-4), body:'همهٔ ضربه‌های همهٔ بازیکن‌ها برای همیشه حذف می‌شود. این کار برگشت‌ناپذیر است.', confirmLabel:'بله، جلسه حذف شود' }
          : (kind === 'player')
            ? { title:'حذف ضربه‌های بازیکن', itemName:pname, body:'همهٔ ضربه‌های این بازیکن در این جلسه حذف می‌شود.', confirmLabel:'بله، حذف شود' }
            : (kind === 'club')
              ? { title:'حذف ضربه‌های کلوپ', itemName:club + ' — ' + pname, body:'همهٔ ضربه‌های این بازیکن با این کلوپ در این جلسه حذف می‌شود.', confirmLabel:'بله، حذف شود' }
              : { title:'حذف ضربه', itemName:'ضربهٔ ' + club + ' — ' + pname, body:'این ضربه از جلسه حذف می‌شود.', confirmLabel:'بله، حذف شود' };
        confirmPop(Object.assign(pop, { onYes: doDelete }));
      });
    }
    const pidS = $('#sph-player'), typS = $('#sph-type'), clbS = $('#sph-club');
    const pid = pidS ? +pidS.value : 0, typ = typS ? typS.value : 'all', clb = clbS ? clbS.value : 'all';
    const shots = spShots(), ssn = spSessions();
    const isClosed = x => x && (x.status === 'closed' || (x.status == null && (x.closedAt || x.analysis)) && !!(x.closedAt || x.analysis));
    const done = Object.keys(ssn).map(k => ssn[k]).filter(isClosed)
      .sort((a, b) => String(b.closedAt || '').localeCompare(String(a.closedAt || '')) || ((b.no || 0) - (a.no || 0)));
    const mine = shots.filter(x => +x.pid === +pid);
    /* آپشن‌های کلاب از دیتای واقعی همان بازیکن+نوع — انتخاب فعلی در صورت معتبر بودن حفظ می‌شود */
    const clubSeen = {}, clubList = [];
    done.forEach(sn => {
      if (typ !== 'all' && sn.type !== typ) return;
      shots.filter(x => String(x.sid) === String(sn.id) && +x.pid === +pid).forEach(x => { if (!clubSeen[x.club]){ clubSeen[x.club] = 1; clubList.push(x.club); } });
    });
    if (clbS){
      clbS.innerHTML = `<option value="all">همهٔ کلاب‌ها</option>` + clubList.map(c => `<option value="${esc(c)}" ${c === clb ? 'selected' : ''}>${esc(c)}</option>`).join('');
    }
    const club = clbS ? clbS.value : 'all';
    /* گروه‌ها: برای هر جلسهٔ سازگار، یک نمودار به‌ازای هر کلاب (آخرین‌ضربهٔ دیرتر، جلوتر) */
    const groups = [];
    done.forEach(sn => {
      if (typ !== 'all' && sn.type !== typ) return;
      const inSes = mine.filter(x => x.sid === sn.id && (club === 'all' || x.club === club)).sort((a, b) => a.t - b.t);
      if (!inSes.length) return;
      const byClub = {};
      inSes.forEach(x => { (byClub[x.club] = byClub[x.club] || []).push(x); });
      Object.keys(byClub).sort((a, b) => byClub[b][byClub[b].length - 1].t - byClub[a][byClub[a].length - 1].t)
        .forEach(cn => groups.push({ sn, cn, shots: byClub[cn] }));
    });
    const tg = $('#sp-hist .tag'); if (tg) tg.textContent = groups.length ? `${D.fa(groups.length)} نمودار` : 'بدون مورد';
    /* جلسهٔ بازِ مطابق فیلتر: دیتاش ذخیره است ولی طبق قانون «فقط تمرین‌های تمام‌شده» هنوز کارت نمی‌گیرد — اطلاع‌رسانی شود */
    const open = Object.keys(ssn).map(k => ssn[k]).find(x => x && x.status === 'open' && (typ === 'all' || x.type === typ));
    const openN = open ? mine.filter(x => x.sid === open.id && (club === 'all' || x.club === club)).length : 0;
    const openHint = '';
    if (!groups.length){
      body.innerHTML = openHint + `<div style="padding:24px 14px;text-align:center;color:var(--muted);font-size:12.5px;line-height:2.1">
        جلسه‌ای پیدا نشد.</div>`;
      return;
    }
    /* صفحه‌بندی: هر بار ۱۰ نمودار از جدیدترین */
    let shown = +body.dataset.shown || SP_HIST_PAGE;
    if (shown < SP_HIST_PAGE) shown = SP_HIST_PAGE;
    const part = groups.slice(0, shown);
    part.forEach(g => { g._o = shotChartBody(g.shots, 'sph-cv-' + part.indexOf(g), ''); });
    body.innerHTML = openHint + part.map((g, i) => `
      <div class="glass sp-hist-item" style="padding:14px 16px;margin-bottom:12px">
        <div class="card-head" style="margin-bottom:6px">
          <span class="ic">⛳</span>
          <h3>جلسه ${D.fa(g.sn.no)} — ${esc(SP_TYPE_LBL[g.sn.type] || g.sn.type)} • ${esc(g.cn)}</h3>
          <span class="tag gold">${esc(g._o.tag)}</span>
          <span class="tag" style="margin-right:0">${esc(g.sn.dateFa || '')}</span>
        </div>
        <div class="sp-hist-acts">
          <button type="button" class="btn sm ghost" data-spdel="session" data-sid="${esc(g.sn.id)}">🗑 جلسه</button>
          <button type="button" class="btn sm ghost" data-spdel="player" data-sid="${esc(g.sn.id)}" data-pid="${pid}">🗑 بازیکن در جلسه</button>
          <button type="button" class="btn sm ghost" data-spdel="club" data-sid="${esc(g.sn.id)}" data-pid="${pid}" data-club="${esc(g.cn)}">🗑 کلاب</button>
        </div>
        ${g._o.html}
        <div class="sp-hist-shots">${g.shots.map(x => `<span class="sp-hist-shot"><i style="background:${SP_RES_COLOR[x.res]||'#8490A3'}"></i>${D.faNum(x.yds,0)} yd · ${esc(SP_RES_LABEL[x.res]||x.res)}<button type="button" class="sp-hist-x" data-spdel="shot" data-sid="${esc(g.sn.id)}" data-pid="${pid}" data-club="${esc(g.cn)}" data-t="${esc(x.t)}" title="حذف این ضربه" aria-label="حذف این ضربه">×</button></span>`).join('')}</div>
      </div>`).join('')
      + (groups.length > shown ? `<button type="button" class="btn ghost" id="sph-more" style="width:100%">نمایش ${D.fa(Math.min(SP_HIST_PAGE, groups.length - shown))} نمودار دیگر — ${D.fa(groups.length - shown)} مانده</button>` : '');
    part.forEach(g => drawShotChart(g._o));
    const more = $('#sph-more');
    if (more) more.addEventListener('click', () => { body.dataset.shown = shown + SP_HIST_PAGE; renderSmartHist(); });
  }
  /* ── ۴ کارت «یادداشت‌های مربی» — Type×Club از فیلترهای آرشیو؛ کلید = کارت｜بازیکن｜نوع｜کلاب ── */
  function renderSmartNotes(){
    const el = $('#sp-notes'); if (!el) return;
    const pidS = $('#sph-player'), typS = $('#sph-type'), clbS = $('#sph-club');
    const pid = pidS ? +pidS.value : playerSel;
    const typ = typS ? typS.value : 'all';
    const club = clbS ? clbS.value : 'all';
    const generalScope = (typ === 'all' && club === 'all');
    const admon = !!(currentUser && isAdmin(currentUser));
    const notes = spNotes();
    const scopeTxt = noteScopeText(typ, club);
    el.innerHTML = SP_NOTE_DEF.map(([fk, title, svg]) => {
      const exact = notes[noteKey(fk, pid, typ, club)];
      const gen = notes[noteKey(fk, pid, 'all', 'all')];
      const shown = exact || (!generalScope && gen ? Object.assign({ __gen: 1 }, gen) : null);
      const editBtn = admon ? `<button type="button" class="sp-note-edit" data-act="edit" data-feat="${fk}" title="ویرایش یادداشت (قلمرو فعلی: ${esc(scopeTxt)})">✎</button>` : '';
      let body;
      if (spNoteEditing === fk && admon){
        body = `<textarea class="sp-note-ta" id="spnote-ta-${fk}" maxlength="800" placeholder="نظر خود را برای «${esc(scopeTxt)}» بنویسید…">${shown ? esc(shown.text) : ''}</textarea>
        <div class="sp-note-acts">
          <button type="button" class="btn sm spk-save" data-act="save" data-feat="${fk}" style="flex:1.4">ثبت یادداشت برای: ${esc(scopeTxt)}</button>
          <button type="button" class="btn sm ghost" data-act="cancel" style="flex:1">انصراف</button>
        </div>`;
      } else if (shown){
        body = `<div class="sp-note-body">${esc(shown.text)}</div>
        <div class="sp-note-meta">${shown.__gen ? '<span class="sp-note-scope gen">یادداشت عمومی</span> ' : ''}✍️ ${esc(shown.by || 'ادمین')} • ${esc(noteAtFa(shown.at))}</div>`;
      } else {
        body = `<div class="sp-note-empty">هنوز نظری برای «${esc(scopeTxt)}» ثبت نشده است.</div>`;
      }
      return `<div class="glass sp-note">
        <div class="sp-note-head">
          <svg class="si" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${svg}</svg>
          <h4>${esc(title)}</h4>
          <span class="sp-note-scope">${esc(scopeTxt)}</span>
          ${editBtn}
        </div>
        ${body}
      </div>`;
    }).join('');
    if (!el.dataset.bound){
      el.dataset.bound = '1';
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const fk = b.dataset.feat;
        if (b.dataset.act === 'edit'){ spNoteEditing = fk; renderSmartNotes(); const ta = $('#spnote-ta-' + fk); if (ta){ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
        else if (b.dataset.act === 'cancel'){ spNoteEditing = null; renderSmartNotes(); }
        else if (b.dataset.act === 'save'){
          const ta = $('#spnote-ta-' + fk);
          const text = (ta ? ta.value : '').trim();
          const notesAll = spNotes();
          const k = noteKey(fk, ($('#sph-player') ? +$('#sph-player').value : playerSel), ($('#sph-type') ? $('#sph-type').value : 'all'), ($('#sph-club') ? $('#sph-club').value : 'all'));
          if (text){
            notesAll[k] = { text, by: (typeof userLabelFor === 'function' ? userLabelFor(currentUser) : currentUser) || 'ادمین', at: new Date().toISOString() };
            toast('یادداشت برای «' + noteScopeText(k.split('｜')[2], k.split('｜')[3]) + '» ثبت شد ✓', 'green');
          } else {
            delete notesAll[k];
            toast('یادداشت این قلمرو حذف شد', 'ok');
          }
          spNotesSave(notesAll);
          spNoteEditing = null;
          renderSmartNotes();
        }
      });
    }
  }

  /* ── نمودار «آنالیز ضربه‌های کلاب» — همهٔ ضربه‌های بازیکن انتخابی با آخرین کلاب او؛ هر ستون رنگِ نتیجهٔ خودش ── */
  function renderSmartChart(p){
    const box = $('#sp-live-body'); if (!box) return;
    const shots = spShots(), ssn = spSessions();
    /* قانون جدید: تحلیل لحظه‌ای فقط وقتی جلسه‌ای باز است و فقط دیتای همان جلسه */
    const open = Object.keys(ssn).map(k => ssn[k]).find(x => x && x.status === 'open');
    const ttl = $('#sp-live h3');
    const tg = $('#sp-live .tag');
    if (!open){
      if (ttl) ttl.textContent = `تحلیل لحظه‌ای جلسهٔ باز — ${p.name}`;
      if (tg){ tg.textContent = 'بدون جلسهٔ باز'; tg.classList.remove('gold'); }
      box.innerHTML = `<div style="padding:28px 16px;text-align:center;color:var(--muted);font-size:12.5px;line-height:2.1">
        جلسه‌ای باز نیست.</div>`;
      return;
    }
    /* بازیکن = آخرین ضربهٔ همین جلسهٔ باز (نه سلکت بالای صفحه) */
    const livePid = lastOpenShotPid();
    const meLive = selfPid();
    if (livePid && (meLive === null || livePid === meLive)){
      const row = A.LB.find(r => +r.pid === +livePid);
      if (row) p = row;
    }
    const mine = shots.filter(x => +x.pid === +p.pid && String(x.sid) === String(open.id)).sort((a, b) => (+a.t||0) - (+b.t||0));
    if (!mine.length){
      if (ttl) ttl.textContent = `تحلیل لحظه‌ای جلسهٔ ${D.fa(open.no)} — ${p.name}`;
      if (tg){ tg.textContent = '۰ ضربه در این جلسه'; tg.classList.remove('gold'); }
      box.innerHTML = `<div style="padding:28px 16px;text-align:center;color:var(--muted);font-size:12.5px;line-height:2.1">
        جلسهٔ ${D.fa(open.no)} (${esc(SP_TYPE_LBL[open.type] || open.type)}) باز است،<br>
        ولی هنوز ضربه‌ای برای <b style="color:var(--gold-l)">${esc(p.name)}</b> در این جلسه ثبت نشده است.</div>`;
      return;
    }
    const last = mine[mine.length - 1];
    const ofClub = mine.filter(x => x.club === last.club);
    if (ttl) ttl.textContent = `آنالیز ضربه‌های ${last.club} — ${p.name}`;
    const sesChip = `<span style="background:rgba(132,144,163,.08);border:1px solid var(--line-soft);border-radius:99px;padding:5px 12px">${esc(SP_TYPE_LBL[open.type] || open.type)} — جلسه ${D.fa(open.no)}</span>`;
    const o = shotChartBody(ofClub, 'sp-live-cv', sesChip);
    if (tg){ tg.textContent = o.tag; tg.classList.add('gold'); }
    box.innerHTML = o.html;
    drawShotChart(o);
  }

  function renderHoles(p){
    const card = (A.CARDS[p.pid]||[]).find(c => c.tour === matchSel);
    const t = S.tournaments.find(t => t[0] === matchSel);
    const cv = $('#pl-holes'); if (!cv) return;
    if (!card || !t){
      cv.parentElement.innerHTML = '<div style="color:var(--muted);padding:20px">برای این بازیکن در این مسابقه کارتی ثبت نشده است.</div>';
      return;
    }
    const pars = D.parsOf(t[3]);
    const hs = (D.tourHoleIds ? D.tourHoleIds(t) : Array.from({length: t[4]}, (_,i)=>i+1));
    const strokes = [], parsArr = [];
    hs.forEach(h => { strokes.push(card.strokes[h]); parsArr.push(pars[h-1]); });
    Charts.line(cv, [strokes, parsArr], hs.map(h => (D.holeName ? D.holeName(h) : ('میدان '+D.fa(h)))), {
      colors:['#E9C766','#2E86DE'], fill:true, points:true, min: Math.min(...parsArr)-2, max: Math.max(...strokes)+2,
    });
    $('#pl-holes-tbl').innerHTML = `
    <table class="tbl"><thead><tr><th>میدان</th>${hs.map(h=>`<th>${D.fa(h)}</th>`).join('')}</tr></thead>
    <tbody><tr><td><b>پار</b></td>${parsArr.map(p2=>`<td class="num" style="color:var(--gold-l)">${D.fa(p2)}</td>`).join('')}</tr>
    <tr><td><b>ضربات</b></td>${strokes.map((s,i)=>{
      const c = 'color:' + (D.scaleVsPar ? D.scaleVsPar(s - parsArr[i]) : '#fff') + ';font-weight:800';
      return `<td class="num" style="${c}">${D.fa(s)}</td>`;
    }).join('')}</tr></tbody></table>
    <div style="margin-top:8px;font-size:11.5px;color:var(--muted)">
      مجموع: <b style="color:var(--white)">${D.fa(card.total)}</b> • در برابر پار: <b style="color:${D.scaleVsPar ? D.scaleVsPar(card.vspar) : 'var(--green-l)'}">${card.vspar>0?'+':''}${D.fa(card.vspar)}</b> • رتبه ${D.fa(card.rank)} • ${esc(card.result)}
    </div>`;
  }

  /* ═══════════ صفحه: فرماندهی مسابقه ═══════════ */
  function pageMatch(){
    const v = $('#view');
    if (!MGMT.getSettings().chMatch){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">${PC_MEDALS.html(1,'disc')} ${esc(L('nav.match','فرماندهی مسابقه'))} غیرفعال است — از «${esc(L('nav.settings','تنظیمات نمایش'))}» فعال کنید</div>`;
      return;
    }
    const t = S.tournaments.find(x => x[0] === matchSel) || S.tournaments[0];
    /* MULTIDAY_V1 + انصراف: جدول مسابقه از موتور مشترک می‌آید تا اعداد پنل عضو و
       پنل مدیریت یکی باشند (مجموع ضربهٔ همهٔ روزها؛ انصرافی‌ها جدا). */
    const _res = D.loadResults()[matchSel] || {};
    const _ana = (D.rankTournament && D.isMultiDay && D.isMultiDay(t)) ? D.rankTournament(t, S.scorecards, {
      free: _res.free || [], withdrawn: (_res.withdrawn && typeof _res.withdrawn === 'object') ? _res.withdrawn : {},
      nameOf: pid => D.nameOf(pid),
    }) : null;
    const _wd = (_res.withdrawn && typeof _res.withdrawn === 'object') ? _res.withdrawn : {};
    const cards = (_ana ? _ana.total.filter(r => r.nH > 0).map(r => ({ pid: r.pid, strokes: r.strokes, total: r.total, par: r.par, vspar: r.diff, bird: r.bird || 0, multi: true, days: r.perDay })) : S.scorecards.filter(c => c.tour === matchSel).map(c => {
      const pars = D.parsOf(t[3]);
      const hs = (D.tourHoleIds ? D.tourHoleIds(t) : Array.from({length: t[4]}, (_,i)=>i+1));
      let bird = 0;
      hs.forEach(h => { if (c.strokes[h] === pars[h-1]-1) bird++; });
      const parTotal = hs.reduce((a,h)=>a+(pars[h-1]||0),0);
      return { ...c, bird, par: parTotal, vspar: c.total - parTotal };
    })).filter(c => !_wd[String(c.pid)]).sort((a,b) => a.total - b.total);
    const info = D.jalaliInfo(D.dateFrom(t[5]));
    const winner = cards[0];
    const totalBird = cards.reduce((a,c)=>a+c.bird,0);
    const avgVspar = cards.length ? Math.round(cards.reduce((a,c)=>a+c.vspar,0)/cards.length*100)/100 : 0;
    let hardest = null;
    const diff = A.HOLE_DIFF[matchSel] || {};
    Object.entries(diff).forEach(([h, d]) => { if (!hardest || d > hardest.d) hardest = { h: +h, d }; });
    v.innerHTML = `
    <div class="toolbar">
      <span class="lbl">${PC_MEDALS.html(1,'disc')} مسابقه:</span>
      <select class="sel" id="mt-sel">${S.tournaments.map(x => `<option value="${x[0]}" ${x[0]===matchSel?'selected':''}>${esc(x[1])}</option>`).join('')}</select>
      ${D.isMiniTour && D.isMiniTour(t) ? '' : `<span class="chip gold">⛳ ${esc(D.COURSE_NAME[t[3]])}</span>`}
      <span class="chip blue">${D.isMultiDay && D.isMultiDay(t) ? D.fa(D.tourPlayCount(t)) + ' روز مسابقه' : D.fa(t[4]) + ' حفره'}</span>
      <span class="chip purple">${D.isMiniTour && D.isMiniTour(t) ? '⛳ مینی گلف' : ('سطح ' + D.fa(t[2]))}</span>
      <span class="chip dim">${D.fa(info.dd)} ${info.monthFa} ${D.fa(info.yy)}</span>
      <div style="flex:1"></div>
      <span class="chip ${D.dateFrom(t[5]) >= D.TODAY ? 'blue' : 'green'}">${D.dateFrom(t[5]) >= D.TODAY ? 'آینده' : 'برگزار شده'}</span>
    </div>
    ${cards.length ? '' : `<div class="glass gold-border" id="mt-empty-note" style="padding:14px 16px;margin-bottom:16px;display:flex;gap:12px;align-items:flex-start">
      <span style="font-size:22px;line-height:1">🏁</span>
      <div style="font-size:12.5px;line-height:2">
        <b style="color:var(--gold-l)">این مسابقه ثبت شده، اما هنوز اسکورکارتی برایش ثبت نهایی نشده.</b><br>
        <span style="color:var(--muted)">📅 ${D.fa(info.dd)} ${info.monthFa} ${D.fa(info.yy)} • ${D.isMultiDay && D.isMultiDay(t) ? D.fa(D.tourPlayCount(t)) + ' روز مسابقه' : D.fa(t[4]) + ' حفره'} • مجموع پار ${D.fa(D.tourParTotal ? D.tourParTotal(t) : '—')}
        ${Object.keys(_wd).length ? ' • ' + D.fa(Object.keys(_wd).length) + ' انصراف ثبت‌شده' : ''}</span><br>
        <span style="color:var(--muted)">جدول رتبه‌بندی، قهرمان و پرنده‌ها به‌محض تکمیل کارت‌ها توسط مدیر، خودکار پر می‌شود.</span>
      </div>
    </div>`}
    <div data-acc="match.stats" class="grid cols-4" id="mt-stats" style="margin-bottom:18px"></div>
    <div class="grid cols-3">
      <div data-acc="match.results" class="glass tilt" style="grid-column:span 2">
        <div class="card-head"><span class="ic">📋</span><h3>نتایج بازیکنان</h3><span class="tag">${esc(t[1])}</span></div>
        <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>رتبه</th><th>بازیکن</th><th>ضربات</th><th>پار</th><th>در برابر پار</th><th>پرنده</th><th>نتیجه</th><th>امتیاز</th></tr></thead><tbody>
        ${cards.map((c, i) => {
          const pl = A.LB.find(r => r.pid === c.pid) || { name: D.nameOf(c.pid), color:'White' };
          const rank = i+1;
          const pts = (D.PTS_RULE[t[2]] || D.PTS_RULE[2] || [15,10,7,3])[Math.min(rank,4)-1];
          return `<tr class="top${rank<=3?rank:0}">
            <td>${medal(rank)} ${D.fa(rank)}</td>
            <td><b>${esc(pl.name)}</b>${c.multi ? `<div style="font-size:9.5px;color:var(--muted);margin-top:3px">${c.days.map(d => d.played ? D.fa(d.total) : '—').join(' · ')} <span style="opacity:.7">(روز ۱…)</span></div>` : ''}</td>
            <td class="num" style="font-weight:800">${D.fa(c.total)}</td>
            <td class="num" style="color:var(--gold-l)">${D.fa(c.par)}</td>
            <td class="num" style="color:${D.scaleVsPar ? D.scaleVsPar(c.vspar) : 'var(--green-l)'};font-weight:800">${c.vspar>0?'+':''}${D.fa(c.vspar)}</td>
            <td class="num" style="color:var(--green-l)">${D.fa(c.bird)}</td>
            <td>${rank===1?'<span class="chip gold">قهرمان</span>':rank===2?'<span class="chip dim">دوم</span>':rank===3?'<span class="chip dim">سوم</span>':'<span class="chip dim">شرکتکننده</span>'}</td>
            <td class="num" style="color:var(--gold-l)">${D.fa(pts)}</td>
          </tr>`;
        }).join('') || '<tr><td colspan="8" style="color:var(--muted)">هنوز نتیجه ثبت نشده است.</td></tr>'}
        ${Object.keys(_wd).length ? Object.keys(_wd).map(k => `<tr style="opacity:.7;background:rgba(229,57,53,.05)">
            <td><span class="chip" style="background:rgba(229,57,53,.14);border:1px solid rgba(229,57,53,.45);color:#ffb0b0;font-weight:800">انصراف</span></td>
            <td><b>${esc(String(k).startsWith('free:') ? String(k).slice(5) : D.nameOf(+k))}</b></td>
            <td colspan="6" style="color:var(--muted);text-align:center">— از رتبه‌بندی و امتیاز فصل خارج شد</td>
          </tr>`).join('') : ''}
        </tbody></table></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:18px">
        <div data-acc="match.birdies" class="glass">
          <div class="card-head"><span class="ic">🐦</span><h3>پرندههای هر بازیکن</h3><span class="tag">Birdies</span></div>
          <div class="chart-box short"><canvas id="mt-bird"></canvas></div>
        </div>
        <div data-acc="match.hardest" class="glass">
          <div class="card-head"><span class="ic">🌋</span><h3>سختترین حفرهها</h3><span class="tag">Avg vs Par</span></div>
          <div class="chart-box short"><canvas id="mt-hard"></canvas></div>
          ${hardest ? `<div style="margin-top:8px;font-size:12px;color:var(--muted)">سختترین: <b style="color:${D.SCALE ? D.SCALE[5] : '#8B1A1A'}">${esc(D.holeName ? D.holeName(hardest.h) : ('میدان '+D.fa(hardest.h)))}</b> — میانگین ${hardest.d>0?'+':''}${D.fa(hardest.d.toFixed(2))} نسبت به پار</div>` : ''}
        </div>
      </div>
    </div>`;
    const st = [
      ['👥','شرکتکنندگان', cards.length, 'var(--purple)'], ['👑','قهرمان', winner ? esc(A.LB.find(r=>r.pid===winner.pid)?.name || D.nameOf(winner.pid)) : '—', 'var(--gold)'],
      [PC_MEDALS.trophyHtml(1,'',20),'اسکور قهرمان', winner ? D.fa(winner.total) + ' ضربه' : '—', 'var(--gold-l)'], ['⛳','پار', D.fa(cards[0] ? cards[0].par : (D.tourParTotal ? D.tourParTotal(t) : '')), 'var(--teal)'],
      ['🐦','کل پرندهها', totalBird, 'var(--green-l)'], ['🌋','سختترین حفره', hardest ? 'ح' + D.fa(hardest.h) : '—', 'var(--red)'],
      ['📉','میانگین vs پار', cards.length ? (avgVspar>0?'+':'') + D.fa(avgVspar.toFixed(2)) : '—', 'var(--blue)'], ['🏌️','میدان', D.isMultiDay && D.isMultiDay(t) ? D.fa(D.tourPlayCount(t)) + ' روز / ' + D.fa(t[4]) + ' حفره' : D.fa(t[4]) + ' حفره', 'var(--orange)'],
    ];
    $('#mt-stats').innerHTML = st.map(([ic,lbl,val,col]) => `
      <div class="glass stat" style="min-height:88px">
        <div style="display:flex;align-items:center;gap:8px"><span class="ic" style="font-size:18px">${ic}</span><span class="lbl">${lbl}</span></div>
        <div class="val" style="font-size:21px;color:${col}">${val}</div>
      </div>`).join('');
    setTimeout(() => {
      const top8 = cards.slice(0, 8);
      Charts.barsH($('#mt-bird'), top8.map(c => D.nameOf(c.pid).slice(0,12)), top8.map(c => c.bird), { color:'#1EBB8A', showVal:true });
      const hs = Object.keys(diff).map(Number).sort((a,b)=>a-b);
      Charts.barsV($('#mt-hard'), hs.map(h => (D.holeName ? D.holeName(h) : ('میدان '+D.fa(h)))), hs.map(h => diff[h]), {
        color: hs.map(h => D.scaleVsPar ? D.scaleVsPar(diff[h]) : '#E74C3C'), showVal:true, fmt:v=>(v>0?'+':'')+v.toFixed(1),
        max: Math.max(...hs.map(h=>diff[h]), 0.5) * 1.3,
      });
    }, 80);
    $('#mt-sel').addEventListener('change', e => { matchSel = +e.target.value; go('match'); });
  }

  /* ═══════════ صفحه: هوش زمین ═══════════ */
  function pageCourse(){
    const v = $('#view');
    if (!MGMT.getSettings().chCourse){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">🗺️ نمودار ${esc(L('nav.course','هوش زمین'))} غیرفعال است — از «${esc(L('nav.settings','تنظیمات نمایش'))}» فعال کنید</div>`;
      return;
    }
    if (!selfGate(v)) return;
    const meC = selfPid();   // عضو: آمار زمین فقط از کارت‌های خودش
    try {
    const list = (S && S.courses) || [];
    const crs = list.find(c => c[0] === courseSel) || list[0];
    if (!crs){
      v.innerHTML = `<div class="glass" style="padding:28px;text-align:center;color:var(--muted)">زمینی ثبت نشده است.</div>`;
      return;
    }
    const A0 = A || {};
    const pars = (D.parsOf && D.parsOf(crs[0])) || [];
    const holes = +crs[3] || pars.length || 18;
    const stats = (A0.COURSE_STATS || {})[crs[0]] || {};
    const pc = (A0.PLAYER_COURSE || {})[coursePlayerSel] || {};
    const cardsAll = (S && S.scorecards) || [];
    const toursAll = (S && S.tournaments) || [];
    const rounds = cardsAll.filter(c => {
      if (meC !== null && +c.pid !== meC) return false;
      const t = toursAll.find(x => x[0] === c.tour);
      return t && t[3] === crs[0];
    }).length;
    const recs = ((A0.CARDS || {})[coursePlayerSel] || []).filter(c => c.course === crs[0]);
    const pl = (A0.LB || []).find(r => r.pid === coursePlayerSel);
    const lbOpts = lbFor().map(r => `<option value="${r.pid}" ${r.pid===coursePlayerSel?'selected':''}>${esc(r.name)}</option>`).join('');
    const crsOpts = list.map(c => `<option value="${c[0]}" ${c[0]===courseSel?'selected':''}>${esc(c[1])}</option>`).join('');
    v.innerHTML = `
    <div class="toolbar">
      <span class="lbl">🗺️ زمین:</span>
      <select class="sel" id="cs-sel">${crsOpts}</select>
      <span class="lbl">جنسیت:</span>
      <div class="em-seg" id="cs-gender">
        <button type="button" class="em-seg-btn${courseTeeGender!=='M'?' on':''}" data-gender="F">زن</button>
        <button type="button" class="em-seg-btn${courseTeeGender==='M'?' on':''}" data-gender="M">مرد</button>
      </div>
      <span class="lbl">🏌️ بازیکن:</span>
      <select class="sel" id="cs-pl">${lbOpts}</select>
      <div style="flex:1"></div>
      <span class="chip gold">${esc(crs[1])} — ${esc(crs[2])}</span>
      <span class="chip blue">${D.fa(holes)} حفره • پار ${D.fa(pars.slice(0,holes).reduce((a,b)=>a+b,0))}</span>
    </div>
    <div class="earth-layout">
      <div data-acc="course.map" class="glass earth-pane">
        <div class="card-head"><span class="ic">🛰</span><h3>نقشهٔ زمین — ${esc(crs[1])}</h3><span class="tag">تصویر ماهواره</span></div>
        <div class="earth-stage" dir="ltr">
          <div id="earth-map" class="earth-map" dir="ltr"></div>
          <div class="em-hud" id="earth-hud" dir="ltr">
            <div class="em-tl">
              <div class="em-col">
                <button type="button" class="em-btn on" id="earth-ly-tee" data-ly="tee" title="تی‌باکس"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.4L13.6 13.2H2.4Z" fill="currentColor"/></svg></button>
                <label class="em-swatch" title="رنگ تی"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.4L13.6 13.2H2.4Z" fill="currentColor"/></svg><input type="color" id="earth-c-tee" value="#f0d989"></label>
                <label class="em-swatch" title="فونت تی"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 12.6L8 3.6l3.8 9M5.5 9.6h5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg><input type="color" id="earth-c-tee-font" value="#ffffff"></label>
              </div>
              <div class="em-col">
                <button type="button" class="em-btn on" id="earth-ly-green" data-ly="green" title="حفره"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2.1" fill="currentColor"/></svg></button>
                <label class="em-swatch" title="رنگ حفره"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2.1" fill="currentColor"/></svg><input type="color" id="earth-c-hole" value="#1e3d2f"></label>
                <label class="em-swatch" title="فونت حفره"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M7.2 3.4v9.2M6 4.6l1.2-1.2h1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><input type="color" id="earth-c-hole-font" value="#f0d989"></label>
              </div>
              <div class="em-col">
                <button type="button" class="em-btn on" id="earth-ly-fw" data-ly="fw" title="فروی"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 12.4C4.2 6.2 11.8 6.2 12.8 12.4Z" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg></button>
                <label class="em-swatch" title="رنگ فروی"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 12.4C4.2 6.2 11.8 6.2 12.8 12.4Z" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg><input type="color" id="earth-c-fw" value="#3d9e6a"></label>
                <div class="em-pair">
                  <button type="button" class="em-btn" id="earth-alpha-btn" title="شفافیت فروی"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 2.6a5.4 5.4 0 0 1 0 10.8Z" fill="currentColor"/></svg></button>
                  <div class="em-pop" id="earth-alpha-pop"><input type="range" id="earth-fw-alpha" min="0" max="70" value="22"></div>
                </div>
              </div>
              <div class="em-col">
                <button type="button" class="em-btn on" id="earth-ly-line" data-ly="line" title="خط‌چین"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 8h3.1M6.5 8h3.1M11.1 8h3.1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button>
                <label class="em-swatch" title="رنگ خط"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 8h3.1M6.5 8h3.1M11.1 8h3.1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg><input type="color" id="earth-c-line" value="#7dcc7a"></label>
              </div>
            </div>
            <div class="em-tr">
              <div class="em-bg">
                <button type="button" class="on" data-earth-bg="sat" title="ماهواره"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 2.2v1.8M8 12v1.8M2.2 8h1.8M12 8h1.8M4.1 4.1l1.3 1.3M10.6 10.6l1.3 1.3M4.1 11.9l1.3-1.3M10.6 5.4l1.3-1.3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>
                <button type="button" data-earth-bg="topo" title="توپوگرافی"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.6 12.6L5.2 6.2l2.6 3.6L11.2 3.8 14.4 12.6Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg></button>
              </div>
            </div>
            <div class="em-bl">
              <div class="em-zoom">
                <button type="button" class="em-btn" id="em-zoom-in" title="بزرگ‌نمایی"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
                <button type="button" class="em-btn" id="em-zoom-out" title="کوچک‌نمایی"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8h9.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
              </div>
              <button type="button" class="em-btn" id="earth-btn-measure" title="خط‌کش"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.6" y="5.2" width="12.8" height="5.6" rx="1.1" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.2 5.2v2.6M7.2 5.2v1.8M10.2 5.2v2.6M13 5.2v1.8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg></button>
              <button type="button" class="em-btn em-unit" id="earth-unit" title="واحد">yd</button>
              <span class="em-dist" id="earth-dist"></span>
            </div>
          </div>
        </div>
        <div id="earth-hist" class="ew-hist"></div>
        <div id="earth-wiz" class="earth-wiz"></div>
        <div class="earth-tools" style="margin-top:10px;align-items:center">
          <select class="sel" id="earth-hole"></select>
          <span id="earth-geo-hint" style="font-size:12px;color:var(--muted);line-height:1.5"></span>
        </div>
      </div>
      <div data-acc="course.practice" class="glass earth-pa">
        <div class="card-head"><span class="ic">🧪</span><h3>آنالیز تمرین — ${pl ? esc(pl.name) : ''}</h3><span class="tag" id="earth-pa-tag">نمودار کلاب</span></div>
        <div class="earth-tools" style="margin-top:8px">
          <label class="lbl">🔢 تعداد تمرین</label>
          <select class="sel" id="earth-pa-n">
            <option value="1">فقط تمرین آخر</option>
            <option value="3">۳ تمرین آخر</option>
            <option value="5">۵ تمرین آخر</option>
            <option value="10">۱۰ تمرین آخر</option>
            <option value="all" selected>تمامی تمرین‌ها</option>
          </select>
        </div>
        <div class="earth-pa-legend">${Object.keys(SP_RES_LABEL).map(k => `<span><i style="background:${SP_RES_COLOR[k]}"></i>${SP_RES_LABEL[k]}</span>`).join('')}</div>
        <div id="earth-pa-body" class="pa-body"></div>
      </div>
    </div>
    <div data-acc="course.stats" class="grid cols-4" id="cs-stats" style="margin-bottom:18px"></div>
    <div class="grid cols-3">
      <div data-acc="course.holes" class="glass" style="grid-column:span 2">
        <div class="card-head"><span class="ic">🌋</span><h3>سختی حفرهها در این زمین</h3><span class="tag">${esc(crs[1])}</span></div>
        <div class="chart-box tall"><canvas id="cs-hard"></canvas></div>
        <div class="scale-legend" style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:11px;color:var(--muted)">
          ${(D.SCALE || []).map((c,i) => `<span style="display:inline-flex;align-items:center;gap:4px"><i style="width:10px;height:10px;border-radius:3px;background:${c}"></i>${i===0?'آسان':i===5?'سخت':''}</span>`).join('')}
          <span style="margin-right:auto">Index ۱ سخت‌ترین — ${D.fa(holes)} آسان‌ترین</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:18px">
        <div data-acc="course.card" class="glass">
          <div class="card-head"><span class="ic">🏌️</span><h3>کارنامه ${pl ? esc(pl.name) : ''}</h3><span class="tag">Course Record</span></div>
          ${recs.length ? `<table class="tbl"><thead><tr><th>مسابقه</th><th>ضربات</th><th>vs پار</th><th>رتبه</th><th>نتیجه</th></tr></thead><tbody>
          ${recs.map(r => `<tr>
            <td>${esc(r.name)}</td><td class="num">${D.fa(r.total)}</td>
            <td class="num" style="color:${D.scaleVsPar ? D.scaleVsPar(r.vspar) : 'var(--green-l)'}">${r.vspar>0?'+':''}${D.fa(r.vspar)}</td>
            <td class="num">${D.fa(r.rank)}</td><td>${r.rank===1?'<span class="chip gold">قهرمان</span>':'<span class="chip dim">'+esc(r.result)+'</span>'}</td>
          </tr>`).join('')}</tbody></table>` : '<div style="color:var(--muted);font-size:12.5px">این بازیکن هنوز در این زمین مسابقهای نداشته است.</div>'}
        </div>
        <div data-acc="course.fit" class="glass">
          <div class="card-head"><span class="ic">🗺️</span><h3>میانگین بازیکن در زمینها</h3><span class="tag">Course Fit</span></div>
          <div class="chart-box short"><canvas id="cs-fit"></canvas></div>
        </div>
      </div>
    </div>`;
    const avgAll = rounds ? (() => {
      let s = 0, n = 0;
      S.scorecards.forEach(c => {
        if (meC !== null && +c.pid !== meC) return;
        const t = S.tournaments.find(x => x[0] === c.tour);
        if (t && t[3] === crs[0]){ const hs = (D.tourHoleIds ? D.tourHoleIds(t) : Array.from({length: t[4]}, (_,i)=>i+1)); s += c.total - hs.reduce((a,h)=>a+(pars[h-1]||0),0); n++; }
      });
      return n ? Math.round(s/n*100)/100 : null;
    })() : null;
    const st = [
      ['⛳','پار کل', D.fa(pars.slice(0,holes).reduce((a,b)=>a+b,0)), 'var(--gold)'], ['🏌️','میدانها', D.fa(holes), 'var(--blue)'],
      ['👥', meC !== null ? 'دورهای من' : 'دورهای برگزار', D.fa(rounds), 'var(--orange)'], ['📉', meC !== null ? 'میانگین من vs پار' : 'میانگین vs پار', avgAll===null?'—':(avgAll>0?'+':'')+D.fa(avgAll.toFixed(2)), 'var(--green-l)'],
    ];
    const csStats = $('#cs-stats'); if (csStats) csStats.innerHTML = st.map(([ic,lbl,val,col]) => `
      <div class="glass stat" style="min-height:88px">
        <div style="display:flex;align-items:center;gap:8px"><span class="ic" style="font-size:18px">${ic}</span><span class="lbl">${lbl}</span></div>
        <div class="val" style="font-size:21px;color:${col}">${val}</div>
      </div>`).join('');
    setTimeout(() => {
      const hs = [];
      for (let h = 1; h <= holes; h++) hs.push(h);
      const idxs = hs.map(h => ((D.indexOf && D.indexOf(crs[0])[h - 1]) || h));
      const nH = hs.length;
      const heights = idxs.map(ix => nH + 1 - ix);
      const cols = idxs.map(ix => (D.scaleIndex ? D.scaleIndex(ix, nH) : '#E74C3C'));
      Charts.barsV($('#cs-hard'), hs.map(h=>D.fa(h)), heights, {
        color: cols, showVal: true, valFmt: (_, i) => String(idxs[i]),
        fmt: v => D.fa(Math.round(v)), max: nH * 1.18,
      });
      const allCrs = S.courses.map(c => c[0]);
      Charts.barsH($('#cs-fit'), allCrs.map(c => esc(D.COURSE_NAME[c])), allCrs.map(c => pc[c] ?? 0), {
        color:'#9B59B6', showVal:true, valFmt:v=>(v>0?'+':'')+v.toFixed(1),
      });
    }, 80);
    const csSel = $('#cs-sel'), csPl = $('#cs-pl');
    if (csSel) csSel.addEventListener('change', e => { courseSel = +e.target.value; go('course'); });
    if (csPl) csPl.addEventListener('change', e => { coursePlayerSel = +e.target.value; go('course'); });
    document.querySelectorAll('#cs-gender [data-gender]').forEach(b => {
      b.addEventListener('click', () => { courseTeeGender = b.getAttribute('data-gender') || 'F'; go('course'); });
    });
    (function bindEarthPA(){
      const nEl = document.getElementById('earth-pa-n');
      function paint(){
        const body = document.getElementById('earth-pa-body'); if (!body) return;
        const nSel = nEl ? nEl.value : 'all';
        const groups = (typeof paData === 'function') ? paData(coursePlayerSel, nSel) : [];
        const totSes = groups.reduce((a,g) => a + g.sesN, 0);
        const totSh = groups.reduce((a,g) => a + g.shotsN, 0);
        const tag = document.getElementById('earth-pa-tag');
        if (tag) tag.textContent = totSes ? (D.fa(totSes)+' تمرین • '+D.fa(totSh)+' ضربه') : 'بدون داده';
        body.innerHTML = groups.length ? groups.map(g => {
          const keys = Object.keys(g.clubs).sort();
          return `<section class="pa-row">
            <div class="pa-row-h"><b>${SP_TYPE_LBL[g.ty]||g.ty}</b><span>${D.fa(g.sesN)} تمرین</span></div>
            <div class="pa-row-grid earth-pa-grid">${keys.map(cn => {
              const cl = g.clubs[cn];
              return `<article class="pa-club">
                ${paSvgDonut(cl, 64, 13)}
                <div class="pa-club-n">${esc(cn)}</div>
                <div class="pa-club-m">${D.fa(cl.n)} ضربه</div>
                ${paClubStatsHtml(cl)}
              </article>`;
            }).join('')}</div>
          </section>`;
        }).join('')
          : `<div style="padding:18px 10px;text-align:center;color:var(--muted);font-size:12px;line-height:2">برای این بازیکن تمرین تمام‌شده نیست.</div>`;
      }
      if (nEl) nEl.addEventListener('change', paint);
      paint();
    })();
    (function mountEarth(){
      if (!window.EarthMap) return;
      EarthMap.destroy();
      const extras = (typeof extraCourses === 'function') ? extraCourses() : [];
      const places = [];
      (S.courses || []).forEach(c => {
        let lat, lng;
        if (c[0] >= 1000){
          const x = (D.courseById && D.courseById(c[0])) || extras[c[0] - 1000];
          if (x && isFinite(+x.lat) && isFinite(+x.lng)) { lat = +x.lat; lng = +x.lng; }
        }
        if (lat == null){
          if (String(c[2]||'').indexOf('مسجدسلیمان') >= 0 || String(c[1]||'').indexOf('مسجدسلیمان') >= 0){
            lat = 31.90494; lng = 49.31398;
          } else { lat = 31.90494; lng = 49.31398; }
        }
        places.push({ name: c[1], lat, lng });
      });
      const cur = places.find(p => p.name === crs[1]) || places[0] || { lat:31.90494, lng:49.31398 };
      EarthMap.mount(document.getElementById('earth-map'), { center: cur, places, zoom: 16, courseId: 'mis', tourCourse: crs[0], holeCount: holes, pid: coursePlayerSel, gender: courseTeeGender || 'F' });
    })();
    } catch (err) {
      console.error('pageCourse', err);
      try {
        if (v && !v.querySelector('#earth-map')){
          v.innerHTML = `<div data-acc="course.map" class="glass earth-pane" style="padding:0">
            <div class="card-head"><span class="ic">🛰</span><h3>نقشهٔ زمین</h3></div>
            <div class="earth-stage" dir="ltr"><div id="earth-map" class="earth-map" dir="ltr"></div></div>
          </div>`;
          if (window.EarthMap){
            EarthMap.mount(document.getElementById('earth-map'), {
              center:{ lat:31.90494, lng:49.31398 }, places:[{ name:'مسجدسلیمان', lat:31.90494, lng:49.31398 }],
              zoom:16, courseId:'mis', tourCourse:1, pid: coursePlayerSel
            });
          }
        }
      } catch (e2) { console.error('pageCourse fallback', e2); }
    }
  }

  /* ═══════════ صفحه: رکوردها ═══════════ */
  function pageRecords(){
    const v = $('#view');
    if (!MGMT.getSettings().chRecords){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">🎖️ ${esc(L('nav.records','رکوردها'))} غیرفعال است — از «${esc(L('nav.settings','تنظیمات نمایش'))}» فعال کنید</div>`;
      return;
    }
    const bestPrac = A.LB.reduce((a,b) => b.prac > a.prac ? b : a);
    const bestCourse = A.LB.reduce((a,b) => b.course > a.course ? b : a);
    const mostWin = A.LB.reduce((a,b) => b.win > a.win ? b : a);
    const champs = [
      ['👑','قهرمان فصل', A.LB[0].name, D.faNum(A.LB[0].pts,0) + ' امتیاز', 'var(--gold)'],
      [PC_MEDALS.starHtml(1),'قهرمان ماه', A.champM ? (() => { const e = Object.entries(A.MONTH_PTS[A.champM]||{}).sort((a,b)=>b[1]-a[1])[0]; return e ? D.nameOf(+e[0]) : '—'; })() : '—', A.champM ? A.champM : '—', 'var(--green-l)'],
      ['🌸','فاز بهار', A.PHASE_CHAMP['بهار'].name, D.faNum(A.PHASE_CHAMP['بهار'].pts,0) + ' امتیاز', 'var(--blue)'],
      ['☀️','فاز تابستان', A.PHASE_CHAMP['تابستان'].name, D.faNum(A.PHASE_CHAMP['تابستان'].pts,0) + ' امتیاز', 'var(--orange)'],
      [PC_MEDALS.html(1),'بیشترین برد', mostWin.name, D.fa(mostWin.win) + ' عنوان', 'var(--purple)'],
      ['🎯','بیشترین تمرین', bestPrac.name, D.fa(bestPrac.prac) + ' جلسه', 'var(--teal)'],
      ['📚','بیشترین آموزش', bestCourse.name, D.fa(bestCourse.course) + ' دوره', 'var(--gold-l)'],
      ['🔒','منطقه واجد شرایط', 'رتبههای ۱ تا ۳', 'جام بزرگ فصل', 'var(--red)'],
    ];
    v.innerHTML = `
    <div style="display:flex;align-items:center;gap:18px;margin-bottom:18px">
      <img src="assets/trophy_gold.webp" class="floaty glow-img" style="width:110px;height:136px;object-fit:contain;filter:drop-shadow(0 10px 24px rgba(0,0,0,.5))" alt="">
      <div>
        <h2 class="gold-text" style="font-size:24px;font-weight:900">تالار افتخارات ${D.fa(D.seasonYear)}</h2>
        <div style="color:var(--muted);font-size:12.5px;margin-top:4px">${esc(L('nav.records','رکوردها'))} و قهرمانان فصل — Hall of Fame</div>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;padding:10px 14px;border-radius:12px;border:1px solid rgba(212,175,55,.4);background:linear-gradient(90deg,rgba(212,175,55,.1),rgba(30,187,138,.06));font-size:12.5px;color:var(--text,#dfe8f2)">
      🏆 <b style="color:#f0d989">رکورد امتیاز گلف:</b> هر مسابقه ۱۸ حفره و پار ۷۲ است؛ <b style="color:#7ee8b8">کمترین مجموع ضربات برنده است</b> — رکورد فصل متعلق به کمترین ضربه در یک دور کامل است.
    </div>
    <div data-acc="records.champs" class="grid cols-4" id="rec-champs" style="margin-bottom:18px"></div>
    <div class="grid cols-3">
      <div data-acc="records.best" class="glass tilt" style="grid-column:span 2">
        <div class="card-head"><span class="ic" style="display:inline-flex;align-items:center;justify-content:center">${PC_MEDALS.html(1,'lg')}</span><h3>بهترین دورهای فصل</h3><span class="tag">Best Rounds</span></div>
        <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>#</th><th>بازیکن</th><th>مسابقه</th><th>مجموع</th><th>در برابر پار</th></tr></thead><tbody>
        ${A.BEST_ROUNDS.slice(0,12).map((r,i) => `<tr class="${i===0?'top1':i===1?'top2':i===2?'top3':''}">
          <td>${medal(i+1)} ${D.fa(i+1)}</td><td><b>${esc(r.name)}</b></td><td style="color:var(--muted)">${esc(r.tour)}</td>
          <td class="num" style="font-weight:800">${D.fa(r.total)}</td>
          <td class="num" style="color:${r.vspar<=0?'var(--green-l)':'#ff8f82'};font-weight:800">${r.vspar>0?'+':''}${D.fa(r.vspar)}</td>
        </tr>`).join('')}</tbody></table></div>
      </div>
      <div data-acc="records.podium" class="glass">
        <div class="card-head"><span class="ic" style="display:inline-flex;align-items:center;justify-content:center">${PC_MEDALS.trophyHtml(1, "", 26)}</span><h3>سکوی فصل</h3><span class="tag">Champions</span></div>
        <div class="podium" style="transform:scale(.85);transform-origin:top center;padding:8px 0 0">
          ${(() => { const RLB = raceLB().LB; return [1,0,2].map(k => {
            const r = RLB[k];
            if (!r) return '';
            const hs = k===0?70:46;
            return `<div class="step">
              <div class="medal" data-rank="${k + 1}" style="background-image:url(${PC_MEDALS.SRC[PC_MEDALS.key(k + 1)]})"></div>
              <img src="${avatar(r.pid)}" class="avatar" style="border-color:${r.colorHex}">
              <div class="base ${k===1?'h2':k===2?'h3':''}" style="height:${hs}px">
                <div class="pname">${esc(r.name)}</div><div class="ppts">${D.faNum(r.pts,0)}</div>
              </div>
            </div>`;
          }).join(''); })()}
        </div>
        <div style="text-align:center;font-size:11.5px;color:var(--dim);margin-top:6px">${PC_MEDALS.html(1)}${PC_MEDALS.html(2)}${PC_MEDALS.html(3)} — مدال‌های فصل</div>
      </div>
    </div>`;
    $('#rec-champs').innerHTML = champs.map(([ic,lbl,val,sub,col]) => `
      <div class="glass tilt" style="text-align:center;padding:18px">
        <div class="ic" style="font-size:26px;animation:float 5s ease-in-out infinite">${ic}</div>
        <div style="font-size:11px;color:var(--muted);margin:8px 0 4px;font-weight:700">${lbl}</div>
        <div style="font-size:15px;font-weight:900;color:${col}">${esc(val)}</div>
        <div style="font-size:10.5px;color:var(--dim)">${esc(sub)}</div>
      </div>`).join('');
  }

  /* ── منبع مشترک رویدادهای فصل: هم صفحهٔ تقویم، هم انتشار خودکار در سایت ──
     قبلاً فقط داخل pageCal ساخته می‌شد و انتشار، دستی و جدا بود. */
  /* SITEFIX — نگاشت آیکن رویداد به نوع نمادین برای انتشار در سایت.
     ورودی ممکن است ایموجی، HTML جام، یا کلید خالی باشد. */
  function calIconKey(e){
    const raw = String((e && e.icon) || '');
    const kind = String((e && (e.kind || e.type)) || '');
    if (kind === 'مسابقه' || kind === 'اهدای جام' || /trophy|🏆|🥇|🥈|🥉|<span/i.test(raw)) return 'trophy';
    if (raw && raw.length <= 4 && !/[<>]/.test(raw)) return raw;
    return '📌';
  }
  function seasonCalendarEvents(){
    /* EVENT_TYPES_V2 — انواع رویداد تقویم (به‌درخواست کاربر: ورود، مسابقه، تمرین، کلاس،
       اهدای جام، تور، جلسه، مراسم، آزاد). «اردو» برای سازگاری با دادهٔ قدیمی مانده. */
    /* CAL_ICON_KEY_V1 — آیکن باید یک «کلید» باشد نه HTML؛ این مقدار در سایت عمومی
       منتشر و با esc() رندر می‌شود، پس هر تگ داخلش به‌صورت متن خام چاپ می‌شد.
       'trophy' = جام برند (پنل آن را به تصویر تبدیل می‌کند). */
    const TYPE_ICON = { 'مسابقه':'trophy', 'کلاس':'📚', 'تمرین':'🏌️', 'اردو':'🏕️',
                        'اهدای جام':'trophy', 'تور':'🗺️', 'جلسه':'👥', 'مراسم':'🎖️',
                        'آزاد':'⛳', 'ورود':'🚪' };
    const TYPES = ['ورود','مسابقه','تمرین','کلاس','اهدای جام','تور','جلسه','مراسم','آزاد','اردو'];
    const events = [];
    let eid = 0;
    const ev = o => events.push(Object.assign({ id: ++eid }, o));

    S.tournaments.forEach(t => {
      const days = (D.tourDaysOf ? D.tourDaysOf(t) : []);
      /* MULTIDAY_V1: مسابقهٔ چندروزه یک رویدادِ کشیدهٔ چندروزه است، نه یک روز */
      const d = D.dateFrom(days.length ? days[0].d : t[5]);
      const end = days.length ? D.dateFrom(days[days.length - 1].d) : d;
      const extra = days.length
        ? `${D.fa(D.tourPlayCount ? D.tourPlayCount(t) : days.length)} روز مسابقه • ${D.fa(days.reduce((a, x) => a + x.holeIds.length, 0))} میدان • ${esc(D.COURSE_NAME[days[0].course] || '—')}`
        : `${esc(D.COURSE_NAME[t[3]]||'—')} • ${D.fa(t[4])} حفره`;
      ev({ d, end, name: t[1], type: 'مسابقه', col: t[2]===4?'purple':t[2]===1?'gold':t[2]===2?'green':'blue',
           kind: 'مسابقه', icon: 'trophy', extra,
           timeFrom: (t.time || ''), timeTo: '', timeText: t.time ? String(t.time) : '' });
    });
    (window.Data.loadPrograms ? Data.loadPrograms() : []).forEach(p => {
      const d = D.dateFrom(p.start || p.date || '');
      if (!d || isNaN(d)) return;
      const end = p.end ? D.dateFrom(p.end) : d;
      const type = TYPES.includes(p.type) ? p.type : 'کلاس';
      ev({ d, end, name: p.name || 'دوره', type, col: type==='تمرین'?'green':type==='اردو'?'orange':'purple', kind: type,
           icon: TYPE_ICON[type] || '📌', extra: p.info ? esc(String(p.info)) : 'دورهٔ فصل' });
    });
    (MGMT.customEvents()||[]).forEach(e => {
      const type = e.type || '';
      if (!TYPES.includes(type)) return;
      const d = D.dateFrom(e.date || e.start || '');
      if (!d || isNaN(d)) return;
      const end = e.end ? D.dateFrom(e.end) : d;
      ev({ d, end, name: e.name, type, col: 'blue', kind: type, icon: TYPE_ICON[type] || '📌',
           extra: 'رویداد سفارشی', schedule: e.schedule || null,
           timeFrom: e.timeFrom || '', timeTo: e.timeTo || '',
           timeText: (e.timeFrom || e.timeTo) ? (e.timeFrom || '—') + (e.timeTo ? ' تا ' + e.timeTo : '') : '' });
    });
    events.sort((a,b) => a.d - b.d);
    return events;
  }

  /* کلید آیکن تقویم → HTML برای پنل.
     سایت عمومی همان کلید را می‌گیرد و ایموجی/تصویر خودش را نشان می‌دهد. */
  function calIconHtml(key){
    if (key === 'trophy') return PC_MEDALS.trophyHtml(1, '', 20);
    return esc(key || '📌');
  }

  /* ═══════════ صفحه: تقویم ═══════════ */
  function pageCal(){
    const v = $('#view');
    const MONTHS = D.MONTHS_FA;
    const DAYS_IN = [31,31,31,31,31,31,30,30,30,30,30,29];
    const WD = (D.CAL_WD_SHORT && D.CAL_WD_SHORT.length === 7) ? D.CAL_WD_SHORT : ['ش','ی','د','س','چ','پ','ج'];
    /* EVENT_TYPES_V2 — انواع رویداد تقویم (به‌درخواست کاربر: ورود، مسابقه، تمرین، کلاس،
       اهدای جام، تور، جلسه، مراسم، آزاد). «اردو» برای سازگاری با دادهٔ قدیمی مانده. */
    const TYPE_ICON = { 'مسابقه':PC_MEDALS.trophyHtml(1,'',20), 'کلاس':'📚', 'تمرین':'🏌️', 'اردو':'🏕️',
                        'اهدای جام':PC_MEDALS.trophyHtml(1,'',20), 'تور':'🗺️', 'جلسه':'👥', 'مراسم':'🎖️',
                        'آزاد':'⛳', 'ورود':'🚪' };
    const TYPES = ['ورود','مسابقه','تمرین','کلاس','اهدای جام','تور','جلسه','مراسم','آزاد','اردو'];

    const events = seasonCalendarEvents();

    /* ── «رویداد امروز یا بعد» و ماهِ آغازینِ تقویم ───────────────────────────────
       قاعده (به‌درخواست کاربر): فقط رویدادِ امروز به بعد نوشته می‌شود. اگر چنین رویدادی نباشد،
       کارت بالای صفحه به‌کلی نمایش داده نمی‌شود — نه «آخرین رویداد»، نه شمارندهٔ روز، نه هیچ
       نوشتهٔ دیگری. گذشته‌ها فقط در فهرست «برگزار شده» و ماه‌های قبلی تقویم می‌مانند.
       (باگ قبلی: Math.max(0, findIndex(...)) وقتی رویداد آینده نبود −۱ را ۰ می‌کرد و صفحه
       به اولین رویداد فصل «فروردین» می‌پرید.) ماهِ آغازین همیشه «ماه جاری» است. */
    const today = D.TODAY;
    const pickUpcoming = (function () {
      try { if (typeof D.calNextIdx === 'function') return D.calNextIdx(events, today); } catch (e) {}
      /* پشتیبان (اگر data.js نسخهٔ کش‌شدهٔ قدیمی باشد): همان قاعده، اینجا هم */
      for (let i = 0; i < events.length; i++) {
        const end = (events[i].end && !isNaN(events[i].end)) ? events[i].end : events[i].d;
        if (end && end >= today) return i;
      }
      return -1;
    })();
    function currentMonth(){
      const tj = D.jalaliInfo();
      if (tj.yy === D.seasonYear) return tj.mm;
      return tj.yy < D.seasonYear ? 1 : 12;
    }
    const hasUpcoming = pickUpcoming >= 0;
    const nextIdx = hasUpcoming ? pickUpcoming : -1;
    const nx0 = hasUpcoming ? events[nextIdx] : null;
    const nxJ = nx0 ? D.jalaliInfo(nx0.d) : null;
    const leftDays = nx0 ? Math.ceil((nx0.d - today) / 86400000) : 0;
    let selIdx = hasUpcoming ? nextIdx : -1;
    let viewMonth = currentMonth();
    let filter = 'all';

    function daysInJMonth(mm){
      if (typeof D.jalaliDaysInMonth === 'function') return D.jalaliDaysInMonth(D.seasonYear, mm);
      if (mm <= 6) return 31;
      if (mm <= 11) return 30;
      const g = D.jalaaliToDateObject(D.seasonYear, 12, 30);
      const j = D.toJalaali(g.gy, g.gm, g.gd);
      return (j[0] === D.seasonYear && j[1] === 12 && j[2] === 30) ? 30 : 29;
    }
    function jalMonthStart(mm){
      const iso = D.shamsiToISO(D.seasonYear, mm, 1);
      return D.dateFrom(iso);
    }
    function dstr(d){ return d.toISOString().slice(0,10); }
    function daysBetween(a, b){
      return Math.round((b - a) / 86400000) + 1;
    }

    const heroHTML = hasUpcoming ? `
    <div data-acc="cal.next" class="glass gold-border" style="margin-bottom:16px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <img src="assets/ball_3d.webp" class="floaty fast glow-img green" style="width:64px;height:64px;border-radius:14px;object-fit:cover" alt="">
      <div>
        <div style="font-size:12px;color:var(--muted)">رویداد بعدی</div>
        <div style="font-size:19px;font-weight:900" class="gold-text">${(TYPE_ICON[nx0.type]||'📌') + ' ' + esc(nx0.name)}</div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:3px">${nx0.type} • ${D.fa(nxJ.dd)} ${MONTHS[nxJ.mm-1]}${nx0.timeText ? ' • 🕒 ' + esc(nx0.timeText) : ''}</div>
      </div>
      <div style="margin-right:auto;text-align:center">
        <div class="big-num gold-text">${D.fa(Math.max(0, leftDays))}</div>
        <div style="font-size:11px;color:var(--muted)">${leftDays === 0 ? 'همین امروز' : 'روز تا شروع'}</div>
      </div>
      <div style="text-align:center;padding:0 16px">
        <div style="font-size:11px;color:var(--muted)">رویدادهای فصل</div>
        <div style="font-size:16px;font-weight:800" class="gold-text">${D.fa(events.length)} رویداد</div>
      </div>
        <button class="btn sm" id="st-cal" style="background:linear-gradient(135deg,#d62976,#fa7e1e);color:#fff;font-weight:800">📱 استوری</button>

        <button class="btn sm ghost" onclick="APP.go('mgmt')">⚙️ مدیریت ${esc(L('nav.cal','تقویم فصل'))}</button>
    </div>` : '';

    v.innerHTML = `
    ${heroHTML}

    <div class="cal-main">
      <!-- لیست رویدادها -->
      <div data-acc="cal.events" class="glass cal-list-pane">
        <div class="card-head"><span class="ic">📋</span><h3>رویدادها</h3>
          <span style="margin-right:auto;display:flex;gap:5px;flex-wrap:wrap">
            ${['all', ...TYPES].map(f => `<button class="btn sm ghost cal-f ${f==='all'?'on':''}" data-f="${f}" style="padding:3px 8px;font-size:10.5px">${f==='all'?'همه':(TYPE_ICON[f]||'') + f}</button>`).join('')}
          </span>
        </div>
        <div id="cal-events-list" class="cal-events-list"></div>
      </div>
      <!-- تقویم ماه -->
      <div data-acc="cal.month" class="glass cal-grid-pane">
        <div class="card-head"><span class="ic">🇮🇷</span>
          <h3>تقویم <span id="cal-month-name"></span></h3>
          <span class="tag">فصل ${D.fa(D.seasonYear)}</span>
          <div style="margin-right:auto;display:flex;gap:6px;align-items:center">
            <button class="btn sm ghost" id="cal-prev">▶</button>
            <button class="btn sm" id="cal-today" style="padding:4px 10px;font-size:11px">امروز</button>
            <button class="btn sm ghost" id="cal-next">◀</button>
          </div>
        </div>
        <div class="cal-legend">
          ${TYPES.map(t => `<span>${TYPE_ICON[t]} ${t}</span>`).join('')}
          <span class="hol-sel" style="border:1.5px dashed #D4AF37;border-radius:6px;padding:0 6px">رویداد انتخابی</span>
        </div>
        <div id="cal-grid" class="cal-grid-big" style="margin-top:10px"></div>
        <div id="cal-month-hols" class="cal-month-hols"></div>
      </div>
    </div>`;

        /* انتشار تقویم خودکار است — دکمه‌ای وجود ندارد. */
const stCal = hasUpcoming ? $('#st-cal') : null;
    if (stCal) stCal.addEventListener('click', () => {
      const nx = events[nextIdx];
      if (!nx) return;                     /* تقویم خالی: استوری معنا ندارد */
      const days = Math.max(0, Math.ceil((nx.d - D.TODAY)/86400000));
      const j = D.jalaliInfo(nx.d);
      igStory(stCal, 'استوری-تقویم-فصل.png', async ({ W, H, GOLD, GL, FG, MUT, F, rrect, txt, c }) => {
        /* ═══════════ STORY_DESIGN_V13 ═══════════
           پس‌زمینهٔ اثر کامل (assets/story_bg.webp) + سیستم طراحی تأییدشده:
           • شیشه: داخل سیاه عمیق، پخش نور طلایی بیرونی («افکت کل کادر»)
           • طلا سه‌سطحی: لبه #FFF596 / بخش #E2B834 / نازک #BA9422
           • متن گرادیان عمودی + هالهٔ کهربایی
           تمام داده‌ها همان‌قبل: رویدادها، تقویم فصل، شمارش معکوس. */
        const loadPic = src => new Promise(res => {
          const im = new Image(); let done = false;
          const fin = pic => { if (!done){ done = true; res(pic); } };
          im.onload = () => fin(im); im.onerror = () => fin(null);
          im.src = src;
          setTimeout(() => fin(null), 3000);
        });
        /* EV_THUMB_V1 — تصویر اختصاصی هر نوع رویداد (به‌جای توپ عمومی در همه) */
        /* مسیرها باید literal باشند تا build_standalone بتواند data-URI جای‌گذاری کند */
        const EV_KEYS = ['training','match','class','trophy','tour','meeting','ceremony','free','arrival'];
        const EV_SRC = {
          training:'assets/ev_training.webp', match:'assets/ev_match.webp',
          class:'assets/ev_class.webp',       trophy:'assets/ev_trophy.webp',
          tour:'assets/ev_tour.webp',         meeting:'assets/ev_meeting.webp',
          ceremony:'assets/ev_ceremony.webp', free:'assets/ev_free.webp',
          arrival:'assets/ev_arrival.webp'
        };
        const evPics = {};
        const [ballPic, panoPic, logoPic, bgPic] = await Promise.all([
          loadPic('assets/ball_3d.webp'), loadPic('assets/hero_cin_1.webp'),
          loadPic('assets/puttclub_logo.webp'), loadPic('assets/story_bg.webp'),
          ...EV_KEYS.map(k => loadPic(EV_SRC[k]).then(p => { evPics[k] = p; }))
        ]);
        /* نگاشت نوع رویداد → کلید تصویر. تا امروز همهٔ رویدادها تصویر توپ می‌گرفتند. */
        const evThumb = e => {
          const t = String((e && (e.kind || e.type || e.name)) || '');
          const has = k => evPics[k] ? k : null;
          if (/مسابق|تورنمنت|match/i.test(t))                 return evPics.match   || ballPic;
          if (/تمرین|practice|drill/i.test(t))                  return evPics.training|| ballPic;
          if (/کلاس|درس|آموزش|course|class|lesson/i.test(t))    return evPics.class   || ballPic;
          if (/اهدای\s*جام|جام|trophy|cup/i.test(t))           return evPics.trophy  || ballPic;
          if (/تور|tour|trip/i.test(t))                         return evPics.tour    || ballPic;
          if (/جلسه|meeting|brief/i.test(t))                    return evPics.meeting || ballPic;
          if (/مراسم|ceremony|افتتاح|اختتام/i.test(t))          return evPics.ceremony|| ballPic;
          if (/آزاد|free|open\s*play/i.test(t))                 return evPics.free    || ballPic;
          if (/ورود|arrival|ثبت\s*نام|check/i.test(t))          return evPics.arrival || ballPic;
          /* نام رویداد ممکن است خودش نوع را بگوید: «تمرین ۱۰ پات کلاب» */
          return ballPic;
        };

        /* ── پالت v13 (استخراج‌شده از عکس مرجع و لوگو) ── */
        const C_LINE   = '#fff596';   // هستهٔ لبه
        const C_LINE2  = '#facd52';   // شانه
        const C_GLOW   = '#e4a81e';   // هالهٔ کهربایی
        const C_OUT    = '#ffc63e';   // پخش نور بیرونی
        const RULE     = '#e2b834';   // خط بخش‌ها
        const RULE_TH  = '#ba9422';   // خط نازک
        const TXT_TOP  = '#fce89e';
        const TXT_BOT  = '#ccac52';
        const FOOT_TOP = '#ecc66c';
        const FOOT_BOT = '#aa842e';
        const MON_TOP  = '#f4da82';
        const MON_BOT  = '#c4a040';
        const CREAM    = '#f0e8d6';
        const EMER     = '#28cd96';
        const INK      = 'rgba(3,15,9,.92)';

        const near = events.filter(e => e.end >= D.TODAY).slice(0, 2);
        const nx2 = near[0] || nx;
        const j2 = D.jalaliInfo(nx2.d);
        const left0 = Math.max(0, Math.ceil((nx2.d - D.TODAY) / 86400000));
        const mm = j2.mm;
        const dim = daysInJMonth(mm);
        const first = jalMonthStart(mm);
        const dow = (typeof D.calMonthCells === 'function')
          ? D.calMonthCells(D.seasonYear, mm).firstCol
          : (first.getUTCDay() + 1) % 7;                                  /* شنبه = ۰ */
        const todayJ = D.jalaliInfo(D.TODAY);
        const byDay = {};
        events.forEach(e => {
          const n = Math.max(1, daysBetween(e.d, e.end));
          for (let k = 0; k < n; k++){
            const di = new Date(e.d.getTime() + k * 86400000);
            const ji = D.jalaliInfo(di);
            if (ji.yy === D.seasonYear && ji.mm === mm) (byDay[ji.dd] = byDay[ji.dd] || []).push(e);
          }
        });
        const dateLine = e => {
          const j = D.jalaliInfo(e.d);
          let t = D.fa(j.dd) + ' ' + MONTHS[j.mm - 1];
          if (e.timeFrom || e.timeTo){
            t += '   ساعت ' + (e.timeFrom ? D.fa(e.timeFrom) : '—');
            if (e.timeTo) t += ' تا ' + D.fa(e.timeTo);
          }
          return t;
        };

        /* ── ابزار: متن با گرادیان عمودی + هاله */
        const gradText = (t2, x, y, w2, px, top, bot, align, glowA, glowR) => {
          /* STORY_SAFE_TEXT — هر ویژگی ممکن است روی موتورهای مختلف نباشد،
             پس هر مرحله جدا محافظت می‌شود و در بدترین حالت متن تخت طلایی می‌نشیند. */
          t2 = String(t2 == null ? '' : t2);
          F(w2, px);
          try { c.textAlign = align || 'center'; } catch (e) {}
          try { c.textBaseline = 'alphabetic'; } catch (e) {}
          try { c.direction = 'rtl'; } catch (e) {}
          /* اعداد فارسی با LRI/PDI ایزوله می‌شوند تا «۱۰» به «۱ ۰» نشکند */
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

        /* ── ابزار: خط طلایی درخشان سه‌پاس */
        const goldRule = (x0, x1, y, th, core, glow) => {
          /* STORY_SAFE_RULE — گرادیان/سایه ممکن است روی موبایل نباشد؛ تخت می‌کشد */
          const n = x1 - x0;
          try {
            c.save();
            const g1 = c.createLinearGradient(x0, 0, x1, 0);
            g1.addColorStop(0, 'rgba(228,168,30,0)'); g1.addColorStop(.5, 'rgba(228,168,30,.55)');
            g1.addColorStop(1, 'rgba(228,168,30,0)');
            c.fillStyle = g1; c.fillRect(x0, y - th, n, th * 2);
            c.shadowColor = 'rgba(228,168,30,.55)'; c.shadowBlur = 14;
            const gg = c.createLinearGradient(x0, 0, x1, 0);
            gg.addColorStop(0, 'rgba(' + glow + ',0)'); gg.addColorStop(.5, 'rgba(' + glow + ',1)');
            gg.addColorStop(1, 'rgba(' + glow + ',0)');
            c.fillStyle = gg; c.fillRect(x0, y, n, th);
            c.restore();
            const gc = c.createLinearGradient(x0, 0, x1, 0);
            gc.addColorStop(0, 'rgba(' + core + ',0)'); gc.addColorStop(.28, 'rgba(' + core + ',1)');
            gc.addColorStop(.72, 'rgba(' + core + ',1)'); gc.addColorStop(1, 'rgba(' + core + ',0)');
            c.fillStyle = gc; c.fillRect(x0, y, n, th);
          } catch (e) {
            try { c.restore(); } catch (e2) {}
            c.fillStyle = 'rgba(' + core + ',1)'; c.fillRect(x0, y, n, th);
          }
        };

        /* ── ابزار: کادر شیشه‌ای با پخش نور بیرونی («افکت کل کادر») */
        const glassBox = (x0, y0, x1, y1, r) => {
          /* STORY_SAFE_GLASS — اگر سایه/گرادیان نبود، شیشهٔ تخت با لبهٔ طلایی */
          const w = x1 - x0, h = y1 - y0;
          try {
            c.save();
            c.shadowColor = 'rgba(255,198,62,.55)'; c.shadowBlur = 46;
            c.strokeStyle = 'rgba(255,198,62,.30)'; c.lineWidth = 10;
            rrect(x0, y0, w, h, r); c.stroke();
            c.shadowBlur = 22; c.strokeStyle = 'rgba(255,198,62,.42)'; c.lineWidth = 4;
            rrect(x0, y0, w, h, r); c.stroke();
            c.restore();
          } catch (e) { try { c.restore(); } catch (e2) {} }

          try {
            const bgd = c.createLinearGradient(0, y0, 0, y1);
            bgd.addColorStop(0, 'rgba(6,26,17,.94)'); bgd.addColorStop(.5, 'rgba(3,15,9,.95)');
            bgd.addColorStop(1, 'rgba(4,18,11,.94)');
            rrect(x0, y0, w, h, r); c.fillStyle = bgd; c.fill();
          } catch (e) { rrect(x0, y0, w, h, r); c.fillStyle = INK; c.fill(); }

          try {
            c.save(); rrect(x0, y0, w, h, r); c.clip();
            const hi = c.createLinearGradient(0, y0, 0, y0 + h * .62);
            hi.addColorStop(0, 'rgba(240,255,246,.055)'); hi.addColorStop(1, 'rgba(240,255,246,0)');
            c.fillStyle = hi; c.fillRect(x0, y0, w, h * .62);
            c.beginPath(); c.moveTo(x1, y0); c.lineTo(x1, y0 + h * .46); c.lineTo(x0 + w * .20, y0);
            c.closePath(); c.fillStyle = 'rgba(255,255,250,.022)'; c.fill();
            const lo = c.createLinearGradient(0, y1 - 26, 0, y1);
            lo.addColorStop(0, 'rgba(232,205,132,0)'); lo.addColorStop(1, 'rgba(232,205,132,.10)');
            c.fillStyle = lo; c.fillRect(x0, y1 - 26, w, 26);
            c.restore();
          } catch (e) { try { c.restore(); } catch (e2) {} }

          try {
            c.save();
            c.shadowColor = 'rgba(228,168,30,.9)'; c.shadowBlur = 16;
            rrect(x0, y0, w, h, r); c.strokeStyle = C_LINE2; c.lineWidth = 3; c.stroke();
            c.restore();
          } catch (e) { try { c.restore(); } catch (e2) {} }
          rrect(x0, y0, w, h, r); c.strokeStyle = C_LINE; c.lineWidth = 2; c.stroke();
        };

        /* ── ابزار: تصویر در دایره با ماسک */
        const circlePic = (pic, cx, cy, r, cover) => {
          if (!pic) return;
          try {
            c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
            const sc = cover
              ? Math.max(r * 2 / pic.width, r * 2 / pic.height)
              : r * 2 / Math.min(pic.width, pic.height);
            const dw = pic.width * sc, dh = pic.height * sc;
            c.drawImage(pic, cx - dw / 2, cy - dh / 2, dw, dh);
            c.restore();
          } catch (e) { try { c.restore(); } catch (e2) {} }
        };

        /* ═══ ۱) پس‌زمینهٔ اثر کامل ═══ */
        if (bgPic){ try { c.drawImage(bgPic, 0, 0, W, H); } catch (e) {} }
        else {
          try {
            const bg = c.createLinearGradient(0, 0, W * .35, H);
            bg.addColorStop(0, '#04140c'); bg.addColorStop(.5, '#07200f'); bg.addColorStop(1, '#020a06');
            c.fillStyle = bg; c.fillRect(0, 0, W, H);
          } catch (e) { c.fillStyle = '#04140c'; c.fillRect(0, 0, W, H); }
        }
        /* اگر نوار گلف پایین در پس‌زمینه نیست، پانوراما را بکش */
        {
          const bandY = H - 300;
          const useBand = !bgPic;
          if (useBand && panoPic){
            try {
              const sc = Math.max(W / panoPic.width, 300 / panoPic.height);
              const dw = panoPic.width * sc, dh = panoPic.height * sc;
              c.save(); c.beginPath(); c.rect(0, bandY, W, H - bandY); c.clip();
              c.drawImage(panoPic, 0, bandY, dw, dh);
              const fd = c.createLinearGradient(0, bandY, 0, bandY + 190);
              fd.addColorStop(0, 'rgba(3,10,6,1)'); fd.addColorStop(.5, 'rgba(3,10,6,.7)');
              fd.addColorStop(1, 'rgba(3,10,6,0)');
              c.fillStyle = fd; c.fillRect(0, bandY, W, 190);
              c.restore();
            } catch (e) {}
          }
        }

        /* ═══ ۲) هالهٔ لوگو + لوگو + حلقهٔ طلایی ═══ */
        const LG_CX = W / 2, LG_CY = 152, LG_R = 70;
        try {
          const halo = c.createRadialGradient(LG_CX, LG_CY, 0, LG_CX, LG_CY, 132);
          halo.addColorStop(0, 'rgba(198,163,74,.42)'); halo.addColorStop(1, 'rgba(198,163,74,0)');
          c.fillStyle = halo; c.fillRect(LG_CX - 132, LG_CY - 132, 264, 264);
        } catch (e) { c.fillStyle = 'rgba(198,163,74,.16)';
                      c.beginPath(); c.arc(LG_CX, LG_CY, 132, 0, 7); c.fill(); }
        circlePic(logoPic, LG_CX, LG_CY, LG_R, false);
        c.save();
        c.shadowColor = 'rgba(228,168,30,.75)'; c.shadowBlur = 18;
        c.beginPath(); c.arc(LG_CX, LG_CY, LG_R + 7, 0, 7);
        c.strokeStyle = C_LINE2; c.lineWidth = 2; c.stroke();
        c.restore();
        c.beginPath(); c.arc(LG_CX, LG_CY, LG_R + 15, 0, 7);
        c.strokeStyle = 'rgba(228,168,30,.22)'; c.lineWidth = 1; c.stroke();
        c.beginPath(); c.arc(LG_CX, LG_CY, LG_R + 7, Math.PI * 1.14, Math.PI * 1.86);
        c.strokeStyle = C_LINE; c.lineWidth = 3; c.stroke();

        /* ═══ ۳) نام برند ═══ */
        gradText(((window.GA_BRAND && GA_BRAND.get().nameFa) || 'آکادمی گلف پات کلاب'),
                 LG_CX, 286, '900', 50, TXT_TOP, TXT_BOT, 'center', .62, 16);
        c.save(); c.direction = 'rtl';
        gradText(((window.GA_BRAND && GA_BRAND.get().nameEn) || 'PUTT CLUB GOLF ACADEMY'),
                 LG_CX, 324, '500', 19, MON_TOP, MON_BOT, 'center', .45, 10);
        c.restore();

        /* ═══ ۴) خط فصل ═══ */
        goldRule(176, 904, 344, 2, '226,184,52', '180,130,26');
        gradText('تقویم فصل  ' + D.fa(D.seasonYear), LG_CX, 386, '500', 24,
                 MON_TOP, MON_BOT, 'center', .40, 9);

        /* ═══ ۵) کارت رویداد بعدی ═══ */
        const HX0 = 60, HY0 = 438, HX1 = 1020, HY1 = 636;
        glassBox(HX0, HY0, HX1, HY1, 30);
        {
          /* تامبنیل دایره‌ای رویداد */
          const TR = 76, TCX = 900, TCY = 537;
          try {
            const tg = c.createRadialGradient(TCX, TCY, TR * .8, TCX, TCY, TR + 18);
            tg.addColorStop(0, 'rgba(198,163,74,.55)'); tg.addColorStop(1, 'rgba(198,163,74,0)');
            c.fillStyle = tg; c.fillRect(TCX - TR - 18, TCY - TR - 18, (TR + 18) * 2, (TR + 18) * 2);
          } catch (e) { c.fillStyle = 'rgba(198,163,74,.20)';
                        c.beginPath(); c.arc(TCX, TCY, TR + 18, 0, 7); c.fill(); }
          circlePic(evThumb(nx2) || panoPic, TCX, TCY, TR, true);
          c.save(); c.shadowColor = 'rgba(228,168,30,.8)'; c.shadowBlur = 14;
          c.beginPath(); c.arc(TCX, TCY, TR, 0, 7);
          c.strokeStyle = C_LINE2; c.lineWidth = 2; c.stroke(); c.restore();
          c.beginPath(); c.arc(TCX, TCY, TR + 6, 0, 7);
          c.strokeStyle = 'rgba(228,168,30,.20)'; c.lineWidth = 1; c.stroke();

          /* متن رویداد — راست‌چین */
          const TX = 800;
          txt('رویداد بعدی', TX, 464, '500', 22, '#e2c884', 'right');
          /* روی canvas کلید 'trophy' معنا ندارد؛ جام را تصویری می‌کشیم و بقیه ایموجی‌اند */
          try {
            if (nx2.icon === 'trophy') PC_MEDALS.paintTrophy(c, 1, TX - 14, 498, 40, { shadow: false });
          } catch (e) {}
          gradText((nx2.icon && nx2.icon !== 'trophy' ? nx2.icon + ' ' : '') + (nx2.name || nx2.title || 'رویداد'), TX, 514, '900', 45, '#fff8c6', '#deb86e', 'right', .55, 15);
          const dline = dateLine(nx2);
          txt(dline, TX, 572, '500', 24, '#e2eae2', 'right');
          /* آیکن ساعت برداری، سمت چپ خط تاریخ */
          F('500', 24);
          const dlw = c.measureText(dline).width;
          const icx = TX - dlw - 24;
          c.beginPath(); c.arc(icx, 564, 8, 0, 7);
          c.strokeStyle = 'rgba(228,168,30,.9)'; c.lineWidth = 2; c.stroke();
          c.beginPath(); c.moveTo(icx, 564); c.lineTo(icx, 558); c.moveTo(icx, 564); c.lineTo(icx + 4, 567);
          c.strokeStyle = 'rgba(228,168,30,.9)'; c.lineWidth = 2; c.stroke();

          /* شمارش معکوس */
          gradText(D.fa(left0), 196, 508, '900', 78, TXT_TOP, TXT_BOT, 'center', .62, 17);
          txt('روز تا شروع', 196, 566, '500', 19, '#c8b470', 'center');
          try {
            const dv = c.createLinearGradient(0, 470, 0, 600);
            dv.addColorStop(0, 'rgba(186,148,34,0)'); dv.addColorStop(.5, 'rgba(186,148,34,.42)');
            dv.addColorStop(1, 'rgba(186,148,34,0)');
            c.fillStyle = dv; c.fillRect(284, 470, 2, 130);
          } catch (e) { c.fillStyle = 'rgba(186,148,34,.28)'; c.fillRect(284, 470, 2, 130); }
        }

        /* ═══ ۶) نوار رویداد دوم ═══ */
        if (near[1]){
          const e2 = near[1], EY0 = 668, EY1 = 754;
          glassBox(60, EY0, 1020, EY1, 26);
          const j3 = D.jalaliInfo(e2.d);
          const d2 = Math.max(0, Math.ceil((e2.d - D.TODAY) / 86400000));
          /* نشانگر سبز داخل کارت */
          c.save();
          c.shadowColor = 'rgba(40,205,150,.75)'; c.shadowBlur = 14;
          rrect(988, EY0 + 24, 6, EY1 - EY0 - 48, 3); c.fillStyle = EMER; c.fill();
          c.restore();
          let line2 = D.fa(j3.dd) + ' ' + MONTHS[j3.mm - 1];
          if (e2.timeFrom || e2.timeTo){
            line2 += '  •  ساعت ' + (e2.timeFrom ? D.fa(e2.timeFrom) : '—');
            if (e2.timeTo) line2 += ' تا ' + D.fa(e2.timeTo);
          }
          txt((e2.icon ? e2.icon + ' ' : '') + (e2.name || e2.title || 'رویداد'), 968, EY0 + 33, '700', 26, CREAM, 'right');
          txt(line2, 968, EY0 + 66, '400', 18, '#dbe3d8', 'right');
          gradText(D.fa(d2), 150, EY0 + 38, '900', 32, TXT_TOP, TXT_BOT, 'center', .5, 12);
          txt('روز', 150, EY0 + 68, '500', 15, '#c8b470', 'center');
        }

        /* ═══ ۷) پنل تقویم ═══ */
        const PT0 = 822, PT1 = 1372;
        glassBox(60, PT0, 1020, PT1, 34);
        const PYC = 866;
        /* تیتر ماه — خطوط درخشان دو طرف */
        goldRule(120, 448, PYC, 2, '226,184,52', '176,128,26');
        goldRule(632, 960, PYC, 2, '226,184,52', '176,128,26');
        [[444, PYC], [636, PYC]].forEach(([dx, dy]) => {
          c.beginPath(); c.moveTo(dx, dy - 6); c.lineTo(dx + 6, dy);
          c.lineTo(dx, dy + 6); c.lineTo(dx - 6, dy); c.closePath();
          c.fillStyle = C_LINE; c.fill();
        });
        gradText(MONTHS[mm - 1] + ' ' + D.fa(D.seasonYear), W / 2, PYC + 11, '700', 33,
                 MON_TOP, MON_BOT, 'center', .62, 14);
        goldRule(108, 972, 884, 1, '186,148,34', '150,110,20');

        /* سرستون روزهای هفته — شنبه راست‌ترین */
        const CW = 118, GAPC = 10, PITCHC = CW + GAPC, GXC = 96;
        const colx = c2 => GXC + (6 - c2) * PITCHC;
        const WK = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
        WK.forEach((wn, wi) => {
          txt(wn, colx(wi) + CW / 2, 902, '500', 18, wi === 6 ? '#e2c884' : CREAM, 'center');
        });

        /* خانه‌ها + اعداد */
        const ROW0 = 920, CH = 78, PITCHY = 88;
        const rowy = r2 => ROW0 + r2 * PITCHY;
        for (let dn = 1; dn <= dim; dn++){
          const idx = dow + dn - 1, r2 = Math.floor(idx / 7), c2 = idx % 7;
          if (r2 > 4) continue;
          const x0 = colx(c2), y0 = rowy(r2), cx = x0 + CW / 2, cy = y0 + CH / 2;
          const isToday = (todayJ.yy === D.seasonYear && todayJ.mm === mm && dn === todayJ.dd);
          const hits = byDay[dn] || [];
          if (isToday){
            c.save();
            c.shadowColor = 'rgba(40,205,150,.55)'; c.shadowBlur = 22;
            rrect(x0 - 10, y0 - 10, CW + 20, CH + 20, 22);
            c.fillStyle = 'rgba(34,197,143,.20)'; c.fill(); c.restore();
            rrect(x0, y0, CW, CH, 17); c.fillStyle = 'rgba(13,84,54,.96)'; c.fill();
            c.save(); c.shadowColor = 'rgba(255,245,150,.85)'; c.shadowBlur = 14;
            rrect(x0, y0, CW, CH, 17); c.strokeStyle = C_LINE; c.lineWidth = 2; c.stroke(); c.restore();
            gradText(D.fa(dn), cx, cy + (hits.length ? 4 : 7), '900', 31, '#fff8c8', '#e2c060', 'center', .6, 12);
            /* CAL_EVENT_MARK — نقطه فقط وقتی روز رویداد دارد (قبلاً همیشه بود و گمراه‌کننده) */
            if (hits.length){
              c.beginPath(); c.arc(cx, cy + 22, 3.6, 0, 7);
              c.fillStyle = '#ffd964'; c.fill();
              c.save(); c.shadowColor = 'rgba(255,217,100,.9)'; c.shadowBlur = 10;
              c.beginPath(); c.arc(cx, cy + 22, 2.2, 0, 7);
              c.fillStyle = '#fff8c8'; c.fill(); c.restore();
            }
            continue;
          }
          rrect(x0, y0, CW, CH, 17);
          c.fillStyle = hits.length ? 'rgba(226,184,52,.085)' : 'rgba(255,250,236,.030)'; c.fill();
          /* CAL_EVENT_LINE — روزِ رویداد همان خط طلایی روشنِ «امروز» را می‌گیرد
             تا با چشم دیده شود؛ روزهای بی‌رویداد همان حاشیهٔ محو قبلی. */
          if (hits.length){
            c.save(); c.shadowColor = 'rgba(255,224,130,.75)'; c.shadowBlur = 12;
            c.strokeStyle = C_LINE2; c.lineWidth = 2; c.stroke(); c.restore();
            c.strokeStyle = 'rgba(255,245,150,.35)'; c.lineWidth = 1; c.stroke();
          } else {
            c.strokeStyle = 'rgba(226,184,52,.11)'; c.lineWidth = 1; c.stroke();
          }
          const isFri = (c2 === 6);
          txt(D.fa(dn), cx, cy + (hits.length ? 4 : 9), isFri ? '700' : '500', 27,
              isFri ? '#e2c884' : CREAM, 'center');
          if (hits.length){
            c.beginPath(); c.arc(cx, cy + 22, 3.6, 0, 7);
            c.fillStyle = '#ffd964'; c.fill();
            c.save(); c.shadowColor = 'rgba(255,217,100,.9)'; c.shadowBlur = 10;
            c.beginPath(); c.arc(cx, cy + 22, 2.2, 0, 7);
            c.fillStyle = '#fff8c8'; c.fill(); c.restore();
          }
        }

        /* ═══ ۸) فوتر ═══
           توجه: فوتر را هلپر عمومی igStory در done() می‌کشد (puttclub.ir + اینستاگرام).
           اینجا دوباره کشیده نمی‌شود تا متن دوبار روی هم نیفتد. */
      });
    });

    // ── لیست رویدادها ──
    function renderList(){
      const wrap = $('#cal-events-list'); if (!wrap) return;
      const list = events.filter(e => filter === 'all' || e.kind === filter);
      const future = list.filter(e => e.end >= D.TODAY);
      const past = list.filter(e => e.end < D.TODAY);
      const rows = [];
      const mk = (e, pastFlag) => {
        const j = D.jalaliInfo(e.d);
        const isSel = !!(events[selIdx] && events[selIdx].id === e.id);
        const days = daysBetween(e.d, e.end);
        const range = days > 1 ? ` (${D.fa(days)} روز)` : '';
        return `<div class="cal-ev-item ${isSel?'sel':''} ${pastFlag?'past':''}" data-id="${e.id}">
          <div class="cal-ev-date">
            <div class="cal-ev-d">${D.fa(j.dd)}</div>
            <div class="cal-ev-m">${MONTHS[j.mm-1]}</div>
          </div>
          <div class="cal-ev-body">
            <b>${calIconHtml(e.icon)} ${esc(e.name)}</b>
            <div class="cal-ev-sub">${e.type}${range}${e.timeText ? ' • 🕒 ' + esc(e.timeText) : ''}${e.extra ? ' — ' + e.extra : ''}</div>
            ${e.schedule ? `<div class="cal-ev-sch">${e.schedule.map(s => `<span>${esc(s.label)}</span>`).join('')}</div>` : ''}
          </div>
          <span class="chip ${e.col}">${calIconHtml(e.icon)} ${e.kind}</span>
        </div>`;
      };
      future.slice(0, 60).forEach(e => rows.push(mk(e, false)));
      if (past.length) rows.push('<div class="cal-ev-group">برگزار شده</div>');
      /* گذشته‌ها از «تازه‌ترین» به «قدیمی‌ترین» — قبلاً صعودی بود و بالای فهرست، قدیمی‌ترین
         رویدادِ فصل می‌نشست؛ حالا بالای فهرست همان نزدیک‌ترین رویداد به امروز است. */
      past.slice(-30).reverse().forEach(e => rows.push(mk(e, true)));
      wrap.innerHTML = rows.join('') || '<div style="color:var(--muted);font-size:12px;padding:10px">رویدادی نیست.</div>';
      /* رویداد انتخاب‌شده (نزدیک‌ترین به امروز) در وسط فهرست دیده شود، نه بیرون از کادر */
      try {
        const selEl = wrap.querySelector('.cal-ev-item.sel');
        if (selEl && wrap.scrollHeight > wrap.clientHeight){
          const r = selEl.getBoundingClientRect(), w = wrap.getBoundingClientRect();
          wrap.scrollTop += Math.round(r.top - w.top - w.height / 2 + r.height / 2);
        }
      } catch (e) {}
      $$('#cal-events-list .cal-ev-item').forEach(it => it.addEventListener('click', () => {
        selIdx = events.findIndex(e => e.id === +it.dataset.id);
        if (selIdx < 0) selIdx = nextIdx;
        const e = events[selIdx];
        viewMonth = D.jalaliInfo(e.d).mm;
        renderList(); renderGrid(); renderMonthStats();
        const gp = document.querySelector('.cal-grid-pane');
        if (gp && gp.scrollIntoView) gp.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }));
    }

    // ── تقویم ماه ──
    function renderGrid(){
      const mm = viewMonth;
      $('#cal-month-name').textContent = MONTHS[mm-1] + ' ' + D.fa(D.seasonYear);
      const grid = $('#cal-grid'); if (!grid) return;
      const sel = events[selIdx];
      const selDays = new Set();
      if (sel){
        const j0 = D.jalaliInfo(sel.d), j1 = D.jalaliInfo(sel.end);
        if (j0.mm === mm && j0.yy === D.seasonYear){
          const n = daysBetween(sel.d, sel.end);
          for (let i=0;i<n;i++) selDays.add(j0.dd + i);
        }
      }
      const first = jalMonthStart(mm);
      const g0 = (typeof D.calMonthCells === 'function') ? D.calMonthCells(D.seasonYear, mm) : null;
      const dow = g0 ? g0.firstCol : (first.getUTCDay() + 1) % 7;      /* شنبه = ۰ */
      const daysInMonth = g0 ? g0.days : daysInJMonth(mm);
      let html = `<div class="cal-grid-big-row">${WD.map((w,wi)=>`<div class="cal-wd${wi===6?' fri':''}">${w}</div>`).join('')}</div>`;  /* CAL_EVERYWHERE_V1 */
      html += '<div class="cal-grid-big-row">';
      for (let i=0;i<dow;i++) html += '<div class="cal-cell empty"></div>';
      for (let d=1; d<=daysInMonth; d++){
        const tj = D.jalaliInfo(); const isToday = (tj.yy === D.seasonYear && mm === tj.mm && d === tj.dd);
        const isSelDay = selDays.has(d);
        const dayEvs = events.filter(e => {
          const j0 = D.jalaliInfo(e.d);
          if (j0.yy !== D.seasonYear || j0.mm !== mm) return false;
          const n = daysBetween(e.d, e.end);
          for (let i=0;i<n;i++){ if (j0.dd + i === d) return true; }
          return false;
        });
        const labels = dayEvs.map(e => `${calIconHtml(e.icon)} ${esc(e.name)}`);
        const isPhone = document.documentElement.classList.contains('phone-mode');
        let mini = '';
        if (dayEvs.length){
          if (isPhone){
            const groups = [];
            const seen = {};
            dayEvs.forEach(e => {
              if (!seen[e.kind]){ seen[e.kind] = { kind:e.kind, icon:e.icon, n:0 }; groups.push(seen[e.kind]); }
              seen[e.kind].n++;
            });
            mini = `<div class="cal-ev-mini">${groups.slice(0,3).map(g =>
              `<span class="cal-mini-ev ${g.kind}"><span class="cal-mini-ic">${calIconHtml(g.icon)}</span>${g.n>1?`<span class="cal-mini-cnt">${D.fa(g.n)}</span>`:''}</span>`
            ).join('')}${groups.length>3?'<span class="cal-mini-more">+'+D.fa(groups.length-3)+'</span>':''}</div>`;
          } else {
            mini = `<div class="cal-ev-mini">${dayEvs.slice(0,3).map(e=>`<span class="cal-mini-ev ${e.kind}"><span class="cal-mini-ic">${calIconHtml(e.icon)}</span><span class="cal-mini-nm">${esc(e.name)}</span></span>`).join('')}${dayEvs.length>3?'<span class="cal-mini-more">+'+D.fa(dayEvs.length-3)+'</span>':''}</div>`;
          }
        }
        html += `<div class="cal-cell ${dayEvs.length?'has-ev':''} ${isSelDay?'sel':''} ${isToday?'today':''} ${((dow+d-1)%7===6)?'fri':''}" title="${esc(labels.join(' • '))}">
          <div class="cal-num">${D.fa(d)}</div>
          ${mini}
        </div>`;
      }
      html += '</div>';
      grid.innerHTML = html;
    }

    // ── آمار ماه ──
    function renderMonthStats(){
      const mm = viewMonth;
      const cnt = events.filter(e => {
        const j0 = D.jalaliInfo(e.d);
        if (j0.yy !== D.seasonYear || j0.mm !== mm) return false;
        const n = daysBetween(e.d, e.end);
        for (let i=0;i<n;i++){ if (j0.dd + i >= 1 && j0.dd + i <= daysInJMonth(mm)) return true; }
        return false;
      }).length;
      const hc = $('#cal-month-hols');
      if (hc) {
        /* ماهِ خالی + وجود رویدادِ آینده ⇒ میان‌بُر به ماهِ همان رویداد.
           اگر از امروز به بعد هیچ رویدادی نباشد، دربارهٔ هیچ رویدادِ گذشته‌ای هم چیزی نوشته نمی‌شود. */
        let extra = '';
        if (!cnt && hasUpcoming && nxJ && nxJ.mm !== mm){
          extra = ` — <a href="#" id="cal-jump-near" style="color:var(--gold);text-decoration:underline">رفتن به ماه رویداد بعدی</a>`;
        }
        hc.innerHTML = `📅 رویدادهای این ماه: <b>${D.fa(cnt)}</b>${extra}`;
        const jl = $('#cal-jump-near');
        if (jl) jl.addEventListener('click', (ev) => {
          ev.preventDefault();
          viewMonth = nxJ.mm;
          renderGrid(); renderMonthStats();
        });
      }
    }

    renderList(); renderGrid(); renderMonthStats();

    $('#cal-prev').addEventListener('click', () => {
      viewMonth = viewMonth === 1 ? 12 : viewMonth - 1;
      renderGrid(); renderMonthStats();
    });
    $('#cal-next').addEventListener('click', () => {
      viewMonth = viewMonth === 12 ? 1 : viewMonth + 1;
      renderGrid(); renderMonthStats();
    });
    $('#cal-today').addEventListener('click', () => {
      viewMonth = currentMonth();
      selIdx = nextIdx;
      renderList(); renderGrid(); renderMonthStats();
    });
    $$('#cal-events-list').forEach(()=>{});
    v.querySelectorAll('.cal-f').forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.f;
      v.querySelectorAll('.cal-f').forEach(x => x.classList.toggle('on', x === b));
      renderList();
    }));
  }

  function pageTv(){
    const v = $('#view');
    if (!MGMT.getSettings().chTv){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">📺 گرافیک ${esc(L('nav.tv','نمایش تلویزیونی'))} غیرفعال است — از «${esc(L('nav.settings','تنظیمات نمایش'))}» فعال کنید</div>`;
      return;
    }
    const next = A.NEXT_T;
    const { LB: TV, yr: tvYr } = tvLB();
    v.innerHTML = `
    <div class="tv-wrap">
      <div class="glass" style="border-color:var(--line)">
        <div class="tv-screen">
          <img src="assets/course_pano.webp" class="bg" alt="">
          <div class="overlay"></div>
          <div class="content">
            <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
              <span class="live-badge">● LIVE</span>
              <span style="font-size:13px;color:var(--muted)">${esc(Bnd().nameShortEn)} ${D.fa(tvYr)} • Season Broadcast</span>
              <div style="margin-right:auto;display:flex;gap:14px;flex-wrap:wrap">
                <span style="color:var(--muted);font-size:12px">🌬️ باد اهواز <b style="color:var(--white)" id="tv-wind">…</b></span>
                <span style="color:var(--muted);font-size:12px">🌡️ دمای اهواز <b style="color:var(--white)" id="tv-temp">…</b></span>
                <span style="color:var(--muted);font-size:12px">⛳ حفره <b style="color:var(--white)">۱۴</b></span>
              </div>
            </div>
            <div style="text-align:center;margin:22px 0 8px">
              <div style="font-size:32px;font-weight:900;line-height:1.5" class="gold-text">برترین‌های ${esc(Bnd().nameFa)}</div>
              <div style="color:var(--muted);font-size:11.5px;margin-top:2px">مجموع امتیازهای فصل ${D.fa(tvYr)}</div>
            </div>
            <table class="tbl tv-tbl" style="font-size:14px">
              <thead><tr><th>رتبه</th><th>بازیکن</th><th>رنگ</th><th>امتیاز</th></tr></thead>
              <tbody>
              ${(TV.length ? TV.slice(0,10).map(r => `<tr class="top${r.rank<=3?r.rank:0}" style="font-size:14px">
                <td class="tv-rank">${rankCell(r.rank)}</td>
                <td class="tv-name"><b>${esc(r.name)}</b>${r.streak>=2?' 🔥':''}</td>
                <td>${rankPill(r.color)}</td>
                <td class="tv-pts">${D.faNum(r.pts,0)}</td>
              </tr>`).join('') : '<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:18px">📺 هنوز در ' + D.fa(tvYr) + ' کسی حداقل ۱ امتیاز دریافت نکرده است</td></tr>')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="ticker" style="margin-top:16px">
        <div class="track">
          ⚡ اخبار آکادمی: &nbsp; ${next ? esc(next[1]) + ' ' + D.fa(A.COUNTDOWN) + ' روز دیگر •' : ''} &nbsp; کلاس پوتینگ چهارشنبه • &nbsp; اردوی آمادهسازی جام بزرگ ۱۶ مهر • &nbsp; پرندهساز هفته: ${TV[0] ? esc(TV[0].name) : '—'} • &nbsp; ${TV[1] ? esc(TV[1].name) + ' با روند صعودی به صدر نزدیک میشود' : ''} • &nbsp; فصل ${D.fa(tvYr)} — امتیاز = مجموع همهٔ آیتم‌های امتیازی امسال
        </div>
      </div>
    </div>`;
    /* 🌤️ دما و بادِ لحظه‌ای اهواز (Open-Meteo، بدون کلید) — اگر آفلاین بود … می‌ماند */
    try {
      fetch('https://api.open-meteo.com/v1/forecast?latitude=31.3183&longitude=48.6706&current=temperature_2m,wind_speed_10m', { signal: (AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined) })
        .then(r => r.json())
        .then(d => {
          const c = d && d.current;
          if (!c) return;
          const t = $('#tv-temp'), w = $('#tv-wind');
          if (t) t.textContent = D.fa(Math.round(c.temperature_2m)) + '°';
          if (w) w.textContent = D.fa(Math.round(c.wind_speed_10m)) + ' km/h';
        })
        .catch(() => {});
    } catch(e){}
  }

  /* ═══════════ صفحه: میدان نبرد ═══════════ */
  function pageBattle(){
    const v = $('#view');
    const BT = window.Battle;
    if (!MGMT.getSettings().chBattle){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">⚔️ ${esc(L('nav.battle','میدان نبرد'))} غیرفعال است — از «${esc(L('nav.settings','تنظیمات نمایش'))}» فعال کنید</div>`;
      return;
    }
    const B = (window.Battle && BT.ensure) ? BT.ensure() : null;
    if (!B || !B.teams.length){
      v.innerHTML = `<div class="glass" style="padding:30px;text-align:center;color:var(--muted)">⚔️ ${esc(L('nav.battle','میدان نبرد'))} — هنوز تیمی ساخته نشده است. از «پنل مدیریت ← نبرد میدانها» تیم و جدال بسازید.</div>`;
      return;
    }
    const teams = BT.standings();
    const PTS = (A && A.PTS) || {};
    teams.forEach(t => { t.seasonPts = t.members.reduce((a,pid)=>a+(PTS[pid]||0),0); });
    const matches = (B.matches || []).slice().sort((a,b) => (b.date||'').localeCompare(a.date||''));
    const maxT = Math.max(...teams.map(t=>t.pts), 1);
    const totalMembers = B.teams.reduce((a,t)=>a+(t.members||[]).length,0);
    v.innerHTML = `
    <div data-acc="battle.header" class="glass gold-border" style="display:flex;align-items:center;gap:16px;margin-bottom:18px;flex-wrap:wrap">
      <img src="assets/flag_3d.webp" class="floaty glow-img" style="width:70px;height:70px;border-radius:14px;object-fit:cover" alt="">
      <div>
        <h2 style="font-size:21px;font-weight:900" class="gold-text">${esc(L('nav.battle','میدان نبرد'))} — جدال تیمها</h2>
        <div style="color:var(--muted);font-size:12px;margin-top:3px">سبک لیگ جهانی LIV • ${D.fa(teams.length)} تیم × ${D.fa(totalMembers)} بازیکن</div>
      </div>
      <div style="margin-right:auto" class="chip ${B.settings.seasonEnabled?'green':'orange'}">${B.settings.seasonEnabled?'🔴 فصل در جریان':'نتیجه روی فصل اثر ندارد'}</div>
    </div>
    <div data-acc="battle.teams" class="grid cols-2" style="margin-bottom:18px">
      ${teams.map(t => `
        <div class="glass tilt" style="border-color:${t.color}44">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
            <span style="font-size:32px;animation:float 5s ease-in-out infinite">${t.icon}</span>
            <div>
              <div style="font-size:16px;font-weight:900;color:${t.color}">${esc(t.name)}</div>
              <div style="font-size:11px;color:var(--muted)">${D.fa(t.win)} برد • ${D.fa(t.draw)} مساوی • ${D.fa(t.loss)} باخت — امتیاز جدال: <b style="color:var(--white)">${D.faNum(t.pts,0)}</b></div>
            </div>
            <div style="margin-right:auto;font-size:12px;color:var(--muted)">رتبه ${D.fa(t.rank)}</div>
          </div>
          ${pbar(t.pts/maxT*100, 'gold')}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
            ${t.members.map(m => {
              /* نام از جدولِ فصل (خروجی playerRows/ga_players) می‌آید — همان منبعِ فرم بازیکن */
              const rec = (A && A.LB && A.LB.find(r=>r.pid===m)) || { name: D.nameOf(m) };
              return `<div style="display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.03);border:1px solid var(--line-soft);border-radius:11px;padding:7px 9px">
                <img src="${avatar(m)}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;border:1px solid ${t.color}" alt="">
                <div style="min-width:0">
                  <div style="font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(rec.name)}</div>
                  <div style="font-size:10px;color:${t.color}">${D.faNum(PTS[m]||0,0)} امتیاز فصل</div>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>`).join('')}
    </div>
    <div class="grid cols-2">
      <div data-acc="battle.score" class="glass">
        <div class="card-head"><span class="ic" style="display:inline-flex;align-items:center;justify-content:center">${PC_MEDALS.trophyHtml(1, "", 26)}</span><h3>امتیاز تیمها</h3><span class="tag">Team Race</span></div>
        <div class="chart-box"><canvas id="bt-chart"></canvas></div>
      </div>
      <div data-acc="battle.duels" class="glass">
        <div class="card-head"><span class="ic">🔥</span><h3>جدالهای نبرد</h3><span class="tag">${D.fa(matches.length)} جدال</span></div>
        ${matches.length ? matches.map(m => {
          if (!m.home || !m.away) return '';
          const hName = BT.teamName(m.home), aName = BT.teamName(m.away);
          const hIcon = BT.teamIcon(m.home), aIcon = BT.teamIcon(m.away);
          let mid, badge = '<span class="chip dim">برنامه</span>';
          if (m.status === 'done' && m.winner){
            mid = `<span style="font-size:13px;font-weight:900;direction:ltr">${D.faNum(m.homeScore,0)} - ${D.faNum(m.awayScore,0)}</span>`;
            badge = m.winner === 'home' ? `<span class="chip green">${esc(hName)} پیروز</span>`
                  : m.winner === 'away' ? `<span class="chip green">${esc(aName)} پیروز</span>`
                  : `<span class="chip gold">مساوی</span>`;
          } else {
            mid = '<span class="chip gold" style="flex:0 0 auto">VS</span>';
          }
          const dateTxt = m.date ? (D.isoToShamsi ? D.isoToShamsi(m.date) : m.date) : '—';
          return `<div style="display:flex;align-items:center;gap:8px;padding:11px 13px;border-radius:13px;margin-bottom:9px;background:rgba(255,255,255,.03);border:1px solid ${m.status==='done'?'var(--line-soft)':'rgba(231,76,60,.3)'}">
            <span style="font-size:18px">${esc(hIcon)}</span>
            <b style="flex:1;font-size:12px;color:${BT.teamColor(m.home)}">${esc(hName)}</b>
            ${mid}
            <b style="flex:1;text-align:right;font-size:12px;color:${BT.teamColor(m.away)}">${esc(aName)}</b>
            <span style="font-size:18px">${esc(aIcon)}</span>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">
              <span style="font-size:10px;color:var(--dim);direction:ltr">${esc(dateTxt)}</span>
              ${badge}
            </div>
          </div>`;
        }).join('') : '<div style="color:var(--muted);font-size:12px;padding:10px">هنوز جدالی ثبت نشده است.</div>'}
      </div>
    </div>`;
    setTimeout(() => {
      if (typeof Charts !== 'undefined') Charts.barsH($('#bt-chart'), teams.map(t=>t.name), teams.map(t=>t.pts), { color:'#E9C766', showVal:true, valFmt:v=>D.faNum(v,0) });
    }, 80);
  }

  /* ═══════════ صفحه: سرزمین آواتارها ═══════════ */
  function avLandCfg(){
    const def = {
      sort:['spent','income','lv','join'],
      dir:{ spent:-1, income:-1, lv:-1, join:1 },
      club:[[1,5,'par'],[6,10,'birdie'],[11,15,'eagle']],
      onlySpenders:true, count:80,
    };
    try { return Object.assign(def, JSON.parse(localStorage.getItem('ga_avatarland_cfg') || '{}')); }
    catch(e){ return def; }
  }
  function avLandSave(cfg){ try { localStorage.setItem('ga_avatarland_cfg', JSON.stringify(cfg)); } catch(e){} }
  function avLandJoin(pid){
    pid = +pid;
    try { const b = D.loadPlayers().find(p => p[0] === pid); if (b) return b[4] || ''; } catch(e){}
    try { const cs = D.loadCustomPlayers(); const offsets = D.customPlayerOffsets(cs); const i = offsets.findIndex(offset => 9000 + offset === pid); if (i >= 0) return cs[i].join || ''; } catch(e){}
    return '';
  }
  function clubOf(lv, cfg){
    cfg = cfg || avLandCfg();
    const cl = cfg.club || [];
    for (let i=0;i<cl.length;i++){
      const a = cl[i][0], b = cl[i][1], id = cl[i][2];
      if (+lv >= +a && +lv <= +b) return id;
    }
    return 'par';
  }
  function avLandStats(){
    const cfg = avLandCfg();
    const users = (APP.users && APP.users.list ? APP.users.list() : []).filter(u => u.role === 'member' && u.active !== false);
    const out = [];
    users.forEach(u => {
      const pid = +u.pid; if (!pid) return;
      const gender = genderOfUser(u.user);
      const av = AV.avatarOf(u.user, gender);
      const c = AV.coinOf(u.user);
      const hn = honorOfUser(u.user);
      const log = c.log || [];
      const income = log.filter(l => (+l.amount||0) > 0 && (String(l.source||'').indexOf('req:') === 0 || String(l.source||'') === 'admin')).reduce((a,l)=>a+(+l.amount||0),0);
      const spent = log.filter(l => (+l.amount||0) < 0).reduce((a,l)=>a+Math.abs(+l.amount||0),0);
      const purchased = (av.owned||[]).filter(id => { const it = AV.shopItem(id); return it && (+it.price||0) > 0; }).length;
      out.push({
        user:u.user, pid, name:(u.name || D.nameOf(pid) || u.user), gender,
        av, lv:hn.lv, rank:hn.rank, club:clubOf(hn.lv, cfg), income, spent, purchased, join:avLandJoin(pid),
      });
    });
    return out;
  }
  function avLandSort(list, cfg){
    const sort = cfg.sort || ['spent','income','lv','join'];
    const dir = cfg.dir || {};
    return list.slice().sort((a,b) => {
      for (let i=0;i<sort.length;i++){
        const k = sort[i];
        const d = (+dir[k] || 0) === 1 ? 1 : -1;
        if (k === 'join'){
          const cmp = String(a.join||'').localeCompare(String(b.join||''));
          if (cmp) return cmp * d;
          continue;
        }
        const av = (a[k] ?? 0), bv = (b[k] ?? 0);
        if (av === bv) continue;
        return (av - bv) * d;
      }
      return 0;
    });
  }
  function avLandHeroHtml(p, kind){
    if (!p) return `<div class="al-hero ${kind}"><div style="flex:1;text-align:center;color:var(--muted);padding:20px">هنوز آواتاری با معیار ${kind==='gold'?'خرج':'درآمد'} ثبت نشده است</div></div>`;
    const tag = kind === 'gold' ? '👑 سلطان استایل گلف' : '🏆 ثروتمندترین آواتار';
    const stat1 = kind === 'gold' ? `کل خرج‌کرده: <b style="color:#f6e27a">${D.faNum(p.spent,0)} 🪙</b>` : `درآمد کل: <b style="color:#5FE3B0">${D.faNum(p.income,0)} 🪙</b>`;
    return `<div class="al-hero ${kind}">
      <span class="${kind==='gold'?'al-hero-crown':'al-hero-trophy'}">${kind==='gold'?'👑':'🏆'}</span>
      <div class="al-hero-avatar">${AV.renderAvatarSVG(p.av.sel, { gender:p.gender, w:120, h:132 })}</div>
      <div style="flex:1;min-width:0">
        <div class="al-hero-name">${esc(p.name)}</div>
        <div class="al-hero-meta">${esc(p.rank.en)} • ${esc(p.rank.fa)} • سطح ${D.fa(p.lv)}</div>
        <div class="al-hero-stat"><span>${stat1}</span><span>${D.fa(p.purchased)} آیتم</span></div>
        <div class="al-hero-stat"><span>باشگاه:</span><span class="al-club ${p.club}">${p.club==='eagle'?'🦅 Eagle':p.club==='birdie'?'🐦 Birdie':'⛳ Par'}</span></div>
        <span class="al-hero-tag">${tag}</span>
      </div>
    </div>`;
  }
  function pageAvatarLand(){
    const v = $('#view');
    let cfg = avLandCfg();
    let list = avLandStats();
    if (cfg.onlySpenders) list = list.filter(m => m.spent > 0);
    list = avLandSort(list, cfg);
    const hero1 = list[0] || null;
    const byIncome = avLandSort(list, Object.assign({}, cfg, { sort:['income','spent','lv','join'], dir:Object.assign({}, cfg.dir, { income:-1 }) }));
    const hero2 = byIncome.find(m => m.user !== (hero1 && hero1.user)) || byIncome[0] || null;
    const heroUsers = new Set([ hero1 && hero1.user, hero2 && hero2.user ].filter(Boolean));
    const grid = list.filter(m => !heroUsers.has(m.user));
    const clubNames = { eagle:'🦅 Eagle Club', birdie:'🐦 Birdie Club', par:'⛳ Par Club' };
    const petals = Array.from({length:10}, (_,i) => `<span class="al-petal" style="left:${(i*9+4)%100}%;animation-duration:${(7+(i%5)).toFixed(1)}s;animation-delay:${(i*0.7).toFixed(1)}s"></span>`).join('');
    const clouds = `<span class="al-cloud" style="animation-duration:38s">☁️</span><span class="al-cloud" style="animation-duration:52s;animation-delay:8s;top:20px;font-size:38px;left:30%">☁️</span>`;
    v.innerHTML = `
    <div class="al-wrap">
      <div class="al-scene">
        <div class="al-sun-rays"></div>
        <div class="al-cloud" style="animation-duration:34s">☁️</div>
        <div class="al-cloud" style="animation-duration:50s;animation-delay:6s;top:22px;left:20%;font-size:38px">☁️</div>
        <div class="al-hills"></div>
        <div class="al-tree t1">🌸</div><div class="al-tree t2">🍃</div><div class="al-tree t3">🌳</div><div class="al-tree t4">🌸</div>
        <span class="al-tee" style="left:16%">🏌️</span>
        <div class="al-flag" style="left:62%"></div>
        <span class="al-tee" style="right:22%">⛳</span>
        <div class="al-lake"></div>
        <div class="al-path"></div>
        <div class="al-petals">${petals}</div>
      </div>
      <div class="al-banner">
        <div class="al-title-deco">🌹 ⛳ 🏌️</div>
        <div class="al-title">🌸 ${esc(L('nav.avatarland','سرزمین آواتارها'))} 🌸</div>
        <div class="al-subtitle">«اینجا خانه افتخارات، شخصیت و سبک زندگی گلف هر عضو آکادمی است.»</div>
      </div>
      <div class="al-hero-row">
        ${avLandHeroHtml(hero1, 'gold')}
        ${avLandHeroHtml(hero2, 'silver')}
      </div>
      <div class="al-toolbar">
        <select class="sel" id="al-sort" title="مرتب‌سازی">
          <option value="spent" ${cfg.sort[0]==='spent'?'selected':''}>بیشترین خرج</option>
          <option value="income" ${cfg.sort[0]==='income'?'selected':''}>بیشترین درآمد</option>
          <option value="lv" ${cfg.sort[0]==='lv'?'selected':''}>سطح بالاتر</option>
          <option value="join" ${cfg.sort[0]==='join'?'selected':''}>عضو قدیمی‌تر</option>
        </select>
        <select class="sel" id="al-clubfilter" title="باشگاه">
          <option value="">همه باشگاه‌ها</option>
          <option value="eagle">Eagle Club</option>
          <option value="birdie">Birdie Club</option>
          <option value="par">Par Club</option>
        </select>
        <span class="chip gold">${D.fa(grid.length + (hero1?1:0) + (hero2?1:0))} آواتار</span>
      </div>
      <div class="al-grid" id="al-grid"></div>
      <div class="al-empty" id="al-empty" style="display:none"></div>
    </div>`;
    const rankBase = (hero1?1:0)+(hero2?1:0)+1;
    function paintGrid(){
      const cf = $('#al-clubfilter').value;
      const g = grid.filter(m => !cf || m.club === cf);
      const box = $('#al-grid');
      const empty = $('#al-empty');
      if (!g.length){
        box.innerHTML = '';
        empty.style.display = 'block';
        empty.textContent = 'آواتاری با این فیلتر پیدا نشد. در «پنل مدیریت ← سرزمین آواتارها» می‌توانید قوانین مرتب‌سازی و باشگاه‌ها را تغییر دهید.';
        return;
      }
      empty.style.display = 'none';
      box.innerHTML = g.map((m,i) => `
        <div class="al-card">
          <span class="al-rank ${i<3?'top3':''}">${D.fa(i+rankBase)}</span>
          <div class="al-avatar">${AV.renderAvatarSVG(m.av.sel, { gender:m.gender, w:96, h:104 })}</div>
          <div class="al-card-name">${esc(m.name)}</div>
          <div class="al-card-lvl">سطح ${D.fa(m.lv)} • ${esc(m.rank.en)}</div>
          <div class="al-card-stat"><span>خرج</span><b>${D.faNum(m.spent,0)} 🪙</b></div>
          <div class="al-card-stat"><span>درآمد</span><b>${D.faNum(m.income,0)} 🪙</b></div>
          <div class="al-card-stat"><span>آیتم</span><b>${D.fa(m.purchased)}</b></div>
          <span class="al-club ${m.club}">${clubNames[m.club]||'Par Club'}</span>
        </div>`).join('');
    }
    paintGrid();
    $('#al-sort').addEventListener('change', e => {
      cfg.sort[0] = e.target.value;
      cfg.sort = [e.target.value].concat(cfg.sort.filter(k => k !== e.target.value));
      avLandSave(cfg); APP.go('avatarland');
    });
    $('#al-clubfilter').addEventListener('change', paintGrid);
  }

  /* ═══════════ صفحه: آکادمی ═══════════ */
  function pageAcademy(){
    const v = $('#view');
    const remain = S.tournaments.filter(t => D.dateFrom(t[5]) >= D.TODAY).length + 6;
    const kpis = [
      ['👥','بازیکنان فعال', A.LB.length, 'var(--gold)'], ['🏌️','مسابقات برگزار', A.MATCHES_HELD, 'var(--green-l)'],
      ['🎯','روزهای تمرین', A.PRACTICE_DAYS, 'var(--blue)'], ['📚','دورههای آموزشی', A.COURSE_COUNT, 'var(--purple)'],
      ['🐦','کل پرندهها', A.TOTAL_BIRD, 'var(--green-l)'], ['📅','رویدادهای باقیمانده', remain, 'var(--orange)'],
      ['💎','بازیکنان Gold Elite', A.GOLD_COUNT, 'var(--gold-l)'], ['📈','میانگین هندیکپ', A.AVG_HCP, 'var(--teal)'],
    ];
    const rc = D.RANK_DEF.slice().reverse();
    v.innerHTML = `
    <div data-acc="academy.kpis" class="grid cols-4" id="ac-kpis" style="margin-bottom:18px"></div>
    <div class="grid cols-3">
      <div data-acc="academy.ranks" class="glass">
        <div class="card-head"><span class="ic">🏅</span><h3>ترکیب رنکهای فصل</h3><span class="tag">Distribution</span></div>
        ${rc.map(rk => `
          <div style="margin-bottom:13px">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px">
              <b style="color:${rk[3]}">${rk[1]} ${rk[0]==='Gold Elite'?'💎':''}</b><b>${D.fa(A.RANK_COUNT[rk[0]])} نفر</b>
            </div>
            ${pbar(A.RANK_COUNT[rk[0]]/A.LB.length*100, rk[0]==='Gold Elite'?'gold':rk[0]==='Red'?'red':rk[0]==='Blue'?'blue':'')}
          </div>`).join('')}
      </div>
      <div data-acc="academy.glance" class="glass" style="grid-column:span 2">
        <div class="card-head"><span class="ic">🚀</span><h3>آکادمی در یک نگاه — پیام سرپرست</h3><span class="tag">Coach Desk</span></div>
        ${[
          `✅ فصل ${D.fa(D.seasonYear)} با ${D.fa(A.MATCHES_HELD)} مسابقه، ${D.fa(A.COURSE_COUNT)} دوره در جریان است.`,
          `🏆 سه بازیکن برتر در منطقه قهرمانی هستند و به جام بزرگ فصل راه دارند.`,
          `🐦 میانگین پرنده در هر دور بازیکنان برتر به عدد قابل توجهی رسیده است — روند صعودی.`,
          `📌 پیشنهاد: دو جلسه تمرین شورت گیم برای بازیکنان سطح ۳ اضافه شود.`,
          `🎯 قهرمان ماه: ${esc(A.champM || '—')} — عملکرد برجسته در ${esc(A.champM || '')} ثبت شد.`,
        ].map((n,i) => `<div style="display:flex;gap:10px;padding:11px 14px;border-radius:13px;margin-bottom:9px;background:rgba(255,255,255,.03);border:1px solid var(--line-soft)">
          <div style="flex:1">${n}</div>${i===0?'<span class="chip green">بهروز</span>':''}
        </div>`).join('')}
      </div>
    </div>`;
    $('#ac-kpis').innerHTML = kpis.map(([ic,lbl,val,col]) => `
      <div class="glass tilt stat" style="min-height:100px">
        <span class="accent-bar" style="background:linear-gradient(90deg,${col},transparent)"></span>
        <span class="ic" style="font-size:22px">${ic}</span>
        <div class="val" style="color:${col};font-size:24px"><span class="countup" data-target="${val}" data-fmt="fa">0</span></div>
        <div class="lbl">${lbl}</div>
      </div>`).join('');
  }

  /* ═══════════ سکه، درخواست‌ها و آواتار اعضا (v6) ═══════════ */
  const coinData = () => AV.coinData();
  const coinOf = u => AV.coinOf(u);
  const addCoins = (u, a, s, n) => AV.addCoins(u, a, s, n);
  const spentCoins = (u, a, s, n) => AV.spendCoins(u, a, s, n);

  const COIN_RULES = [
    { id:'story',    ic:'📱', title:'استوری اینستاگرام با تگ کردن پیج آکادمی', amount:10, desc:'استوری خود را با @' + ((window.GA_BRAND && GA_BRAND.get().instagram) || 'puttclub') + ' تگ کنید و لینک/توضیح را در درخواست بنویسید', every:1 },
    { id:'post1k',   ic:'🎬', title:'پست / ریلز اینستاگرام — ویدیو با ۱۰۰۰+ بازدید', amount:30, desc:'پست ویدیویی با تگ آکادمی (تک یا مشترک با پیج آکادمی)', every:1 },
    { id:'post2k',   ic:'🎥', title:'پست / ریلز اینستاگرام — ویدیو با ۲۰۰۰+ بازدید', amount:50, desc:'ویدیو بالای ۲۰۰۰ بازدید با تگ آکادمی', every:1 },
    { id:'refer',    ic:'🤝', title:'معرفی عضو جدید به آکادمی', amount:50, desc:'نام عضو معرفی‌شده را در توضیح درخواست بنویسید', every:0 },
    { id:'practice', ic:'🏌️', title:'حضور در تمرین هفتگی پنجشنبه', amount:5, desc:'حضور کامل در جلسهٔ تمرین گروهی آکادمی', every:1 },
    { id:'enter',    ic:PC_MEDALS.html(1), title:'شرکت در مسابقهٔ ماهانه', amount:5, desc:'شرکت در هر مسابقهٔ رسمی فصل', every:0 },
  ];
  const COIN_AUTO = [
    { lvl:1, rank:1, amount:20, label:'قهرمان مسابقهٔ سطح ۱' },
    { lvl:2, rank:1, amount:15, label:'قهرمان مسابقهٔ سطح ۲' },
    { lvl:3, rank:1, amount:10, label:'قهرمان مسابقهٔ سطح ۳' },
  ];
  /* ══ سکه‌های خودکار مسابقات (v7) ══
     ذخیره نمی‌شوند؛ همیشه از روی «نتایج فعلی» محاسبه می‌شوند.
     → حذف مسابقه یا تغییر قهرمان = کم/زیاد شدن فوری موجودی سکهٔ همان عضو. */
  function autoCoinsOf(user){
    const out = { total: 0, items: [] };
    try {
      const pid = (userRec(user) || {}).pid;
      if (!pid) return out;
      const results = (D && D.loadResults) ? D.loadResults() : {};
      Object.keys(results || {}).forEach(tid => {
        const t = (S.tournaments || []).find(x => +x[0] === +tid);
        if (!t) return;
        const r = results[tid] || {};
        if (r.active === false) return;
        const top = r.top || {};
        COIN_AUTO.forEach(rule => {
          if (+t[2] !== rule.lvl) return;
          if (+top[rule.rank] !== +pid) return;
          out.total += rule.amount;
          out.items.push({ tid: +tid, title: t[1], lvl: +t[2], amount: rule.amount, label: rule.label });
        });
      });
    } catch(e){}
    return out;
  }
  AV.setAutoProvider(autoCoinsOf);
  /* سکه‌های خودکارِ هر بازیکن (برای پنل مدیریت) */
  window.APP_AUTOCOINS = autoCoinsOf;
  /* وضعیت هر فعالیت برای کاربر: can | pending | done | done-today */
  function ruleState(user, ruleId){
    const rule = COIN_RULES.find(r => r.id === ruleId);
    const today = new Date().toISOString().slice(0,10);
    const rs = AV.reqsOf(user).filter(r => r.ruleId === ruleId);
    const pend = rs.find(r => r.status === 'pending');
    if (pend) return { s:'pending', req: pend };
    const oks = rs.filter(r => r.status === 'ok');
    if (rule && rule.every === 1){
      if (oks.some(r => r.date === today)) return { s:'done-today' };
    } else if (oks.length) return { s:'done' };
    const rej = rs.find(r => r.status === 'no');
    return { s:'can', rej: rej || null };
  }
  function canClaim(user, ruleId){ return ruleState(user, ruleId).s === 'can'; }
  /* پیشرفت کل بازیکنِ متصل به یوزر؛ جدول فصل مبنای رنک آواتار نیست. */
  function careerOfUser(user){
    const rec = userRec(user) || {};
    return careerOfPid(rec.pid);
  }
  function genderOfUser(user){
    const rec = userRec(user) || {};
    try {
      const p = rec.pid ? S.players.find(x => x[0] === rec.pid) : null;
      if (p && p[2] === 'زن') return 'f';
    } catch(e){}
    return 'm';
  }
  function honorOfUser(user){ return AV.honorOf(user, careerOfUser(user)); }
  function updateCoinBadge(){
    const el = $('#mz-coin-n');
    if (el) el.textContent = D.fa(coinOf(currentUser).total);
  }

  /* ═══════════ صفحه: بخش اعضا ═══════════ */
  let memTab = 'home';
  let shopCat = 'shirt';
  function pageMemberZone(){
    const v = $('#view');
    const rec = userRec(currentUser) || {};
    const name = displayNameOf(currentUser) || currentUser;   /* نامِ پروندهٔ بازیکن، نه نامِ قدیمیِ حساب */
    const pid = rec.pid;
    const row = pid && A && A.LB ? A.LB.find(r => r.pid === pid) : null;
    const coin = coinOf(currentUser);
    const c = coin.total;
    const hn = honorOfUser(currentUser);
    const tabs = [
      ['home','🏠',L('member.home','خانهٔ من')], ['earn','🪙',L('member.earn','دریافت سکه')],
      ['guide','📜',L('member.guide','راهنمای سکه')], ['avatar','🎨',L('member.avatar','ساخت آواتار')],
    ].filter(t => !window.GA_SUB || GA_SUB.canSee(currentUser, 'memberzone.' + t[0]));
    if (tabs.length && !tabs.some(t => t[0] === memTab)) memTab = tabs[0][0];
    v.innerHTML = `
    <div data-acc="memberzone.header" class="glass gold-border" style="margin-bottom:16px;padding:20px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <div style="width:74px;height:74px;border-radius:50%;overflow:hidden;border:3px solid ${hn.rank.border};box-shadow:0 0 26px -4px ${hn.rank.glow};display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(120% 80% at 50% 0%, ${hn.rank.bg3}, ${hn.rank.bg1})">
        ${AV.renderAvatarSVG(AV.avatarOf(currentUser, genderOfUser(currentUser)).sel, { gender: AV.avatarOf(currentUser).gender, w:66, h:110 })}
      </div>
      <div style="flex:1;min-width:180px">
        <h2 class="gold-text" style="font-size:21px;font-weight:900">👤 ${esc(L('nav.memberzone','بخش اعضا'))}</h2>
        <div style="color:var(--muted);font-size:12.5px;margin-top:4px">خوش آمدید، <b style="color:var(--white)">${esc(name)}</b> — رنک شما:
          <b style="color:${hn.rank.title}">${esc(hn.rank.en)}</b> <span style="opacity:.8">(${esc(hn.rank.fa)} • Level ${D.fa(hn.lv)})</span></div>
      </div>
      <div class="coin-chip" id="mz-coin" style="display:flex;align-items:center;gap:8px;padding:10px 18px;border-radius:40px;background:linear-gradient(135deg,#f6e27a,#d4af37);color:#0B0F14;font-weight:900;font-size:16px;box-shadow:0 6px 20px rgba(212,175,55,.45)">
        🪙 <span id="mz-coin-n">${D.fa(c)}</span>
      </div>
    </div>
    <div class="mgmt-tabs" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
      ${tabs.map(t => `<div class="mgmt-tab ${memTab===t[0]?'on':''}" data-mtab="${t[0]}">${t[1]} ${esc(t[2])}</div>`).join('')}
    </div>
    <div id="mz-body"></div>`;
    v.querySelectorAll('[data-mtab]').forEach(t => t.addEventListener('click', () => { memTab = t.dataset.mtab; pageMemberZone(); }));
    const body = $('#mz-body');
    if (!tabs.length) body.innerHTML = `<div class="glass" style="padding:28px;text-align:center;color:var(--muted)">🔒 بخشی از «${esc(L('nav.memberzone','بخش اعضا'))}» در پلن شما فعال نیست.</div>`;
    else if (memTab === 'home') memHome(body, { rec, name, pid, row, coin, hn });
    else if (memTab === 'earn') memEarn(body, { coin });
    else if (memTab === 'guide') memGuide(body, { hn });
    else if (memTab === 'avatar') memAvatar(body, { coin, hn, name });
    /* انیمیشن ارتقاء رنک — اگر سطح عضو بالا رفته باشد */
    const oldLv = AV.checkRankUp(currentUser, hn.lv);
    if (oldLv) setTimeout(() => {
      const card = document.getElementById('mz-card');
      if (card){ AV.playRankUp(card, oldLv, hn.lv); toast('🎉 ارتقاء رنک! اکنون ' + hn.rank.en + ' — ' + hn.rank.fa, 'green'); }
    }, 700);
  }

  /* ── کارت رنک عضو ── */
  function honorCardHTML(user, name, size, id){
    const av = AV.avatarOf(user, genderOfUser(user));
    return AV.rankCard({ user, name, sel: av.sel, gender: av.gender, honor: honorOfUser(user), size: size || 'md', id: id || '' });
  }
  function honorProgHTML(hn){
    if (!hn.next) return `<div style="font-size:11.5px;color:var(--muted);margin-top:8px">تمام پیش‌نیازهای بالاترین رنک آکادمی را تکمیل کرده‌اید 👑</div>`;
    const checks = hn.checks.filter(f => f.need > 0);
    return `
      <div class="honor-progress" style="margin-top:12px;text-align:right">
        <div style="font-size:11.5px;color:var(--muted);line-height:1.9">پیش‌نیازهای رنک بعدی: <b style="color:${hn.next.title}">${esc(hn.next.en)}</b></div>
        <div style="font-size:11px;color:var(--gold-l);margin-top:4px">${D.fa(hn.complete)} از ${D.fa(hn.requiredCount)} پیش‌نیاز تکمیل شده — با احتساب معادل مجاز</div>
        <div class="pbar gold" role="progressbar" aria-label="تکمیل پیش‌نیازهای رنک بعدی" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(hn.prog)}" style="margin-top:7px"><i style="width:${Math.round(hn.prog)}%"></i></div>
        <div style="margin-top:8px">
          ${checks.map(f => `<div data-hcheck="${f.key}" data-met="${f.met}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;font-size:11px;line-height:1.8;color:${f.met ? 'var(--green-l)' : 'var(--muted)'}">
            <span>${f.met ? '✓' : '○'} ${f.label}${f.key !== 'pts' && f.have !== f.raw ? ' <small>(با معادل)</small>' : ''}</span>
            <span style="white-space:nowrap;font-variant-numeric:tabular-nums">${D.faNum(f.have, f.key === 'pts' && !Number.isInteger(f.have) ? 2 : 0)} / ${D.fa(f.need)}</span>
          </div>`).join('')}
        </div>
      </div>`;
  }

  function memHome(body, o){
    const enabled = MEMBER_PAGE_ORDER.filter(pg => memberPageOn(userRec(currentUser), pg));
    const names = Object.fromEntries(MEMBER_PAGE_ORDER.map(pg => [pg, PAGES[pg].t]));
    const pend = AV.reqsOf(currentUser).filter(r => r.status === 'pending').length;
    body.innerHTML = `
    <div class="grid cols-3">
      <div data-acc="memberzone.home.rank" class="glass" style="text-align:center">
        <div class="card-head"><span class="ic">🏅</span><h3>کارت رنک من</h3><span class="tag">Honor Rank</span>${RANK_GUIDE.iconButton('توضیحات رنک‌ها و پیش‌نیاز لول بعدی')}</div>
        <div style="margin-top:10px;display:flex;justify-content:center">${honorCardHTML(currentUser, o.name, 'md', 'mz-card')}</div>
        ${honorProgHTML(o.hn)}
      </div>
      <div data-acc="memberzone.home.season" class="glass tilt">
        <div class="card-head"><span class="ic">🏌️</span><h3>وضعیت من در فصل</h3><span class="tag">${D.fa(D.seasonYear)}</span></div>
        ${o.row ? `
          <div style="display:flex;justify-content:space-between;padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px"><span style="color:var(--muted)">رتبه در فصل</span><b class="gold-text">${D.fa(o.row.rank)}</b></div>
          <div style="display:flex;justify-content:space-between;padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px"><span style="color:var(--muted)">امتیاز فصل</span><b class="gold-text">${D.faNum(o.row.pts,0)}</b></div>
          <div style="display:flex;justify-content:space-between;padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px"><span style="color:var(--muted)">مسابقات</span><b>${D.fa(o.row.matches)}</b></div>
          <div style="display:flex;justify-content:space-between;padding:9px 12px;font-size:13px"><span style="color:var(--muted)">برد</span><b>${D.fa(o.row.win)}</b></div>
        ` : `<div style="color:var(--muted);font-size:12.5px;padding:8px">اطلاعات شما در جدول فصل ثبت نشده است.</div>`}
        <div style="margin-top:12px;padding:11px 13px;border-radius:13px;background:linear-gradient(135deg,rgba(212,175,55,.16),rgba(212,175,55,.05));border:1px solid rgba(212,175,55,.35);font-size:12.5px;text-align:center">
          🪙 موجودی سکهٔ شما: <b class="gold-text" style="font-size:16px">${D.fa(o.coin.total)}</b>
        </div>
        ${pend ? `<div style="margin-top:9px;font-size:11.5px;color:#ffcf6b;text-align:center">⏳ ${D.fa(pend)} درخواست سکهٔ شما در انتظار تأیید مدیریت است</div>` : ''}
      </div>
      <div data-acc="memberzone.home.sections" class="glass">
        <div class="card-head"><span class="ic">🗂️</span><h3>بخش‌های فعال‌شده برای شما</h3><span class="tag">دسترسی‌ها</span></div>
        ${enabled.length ? `
          <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:10px">
            ${enabled.map(pg => `<button class="btn sm ghost" data-mgo="${pg}" style="font-size:12px">${esc(names[pg])}</button>`).join('')}
          </div>
          <div style="font-size:11.5px;color:var(--muted);margin-top:10px;line-height:1.9">این بخش‌ها فقط جنبهٔ نمایشی دارند؛ برای ویرایش به مدیر آکادمی مراجعه کنید.</div>
        ` : `<div style="color:var(--muted);font-size:12.5px;padding:10px;line-height:2">هنوز بخشی برای شما فعال نشده است — <b style="color:var(--gold-l)">مدیر آکادمی</b> در «${esc(L('nav.settings','تنظیمات نمایش'))} ← ${esc(L('nav.memberzone','بخش اعضا'))}» تصمیم می‌گیرد کدام بخش‌ها را ببینید.</div>`}
        <div class="card-head" style="margin-top:14px"><span class="ic">🎯</span><h3>راه‌های سریع</h3></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
          <button class="btn sm" data-mtabgo="earn">🪙 ${esc(L('member.earn','دریافت سکه'))}</button>
          <button class="btn sm ghost" data-mtabgo="avatar">🎨 ${esc(L('member.avatar','ساخت آواتار'))}</button>
          <button class="btn sm ghost" data-mtabgo="guide">📜 ${esc(L('member.guide','راهنمای سکه'))}</button>
        </div>
      </div>
    </div>`;
    body.querySelectorAll('[data-mgo]').forEach(b => b.addEventListener('click', () => { APP.go(b.dataset.mgo); }));
    body.querySelectorAll('[data-mtabgo]').forEach(b => b.addEventListener('click', () => { memTab = b.dataset.mtabgo; pageMemberZone(); }));
  }

  /* ── تب دریافت سکه: ارسال درخواست به مدیریت ── */
  function memEarn(body, o){
    const c = coinOf(currentUser);
    const auto = c.autoItems || [];
    let rows = '';
    COIN_RULES.forEach(r => {
      const st = ruleState(currentUser, r.id);
      const btn = st.s === 'can'
        ? `<button class="btn sm" data-req="${r.id}">ارسال درخواست</button>`
        : st.s === 'pending'
          ? `<button class="btn sm ghost" data-req="${r.id}" disabled>در انتظار تأیید ⏳</button>`
          : `<button class="btn sm ghost" data-req="${r.id}" disabled>${st.s === 'done-today' ? 'امروز ثبت شد ✓' : 'ثبت شد ✓'}</button>`;
      rows += `
      <div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);margin-bottom:9px;flex-wrap:wrap">
        <span style="font-size:26px">${r.ic}</span>
        <div style="flex:1;min-width:200px">
          <b style="font-size:13.5px">${esc(r.title)}</b>
          <div style="font-size:11px;color:var(--muted);margin-top:3px">${esc(r.desc)}</div>
          ${st.s === 'can' ? `<input class="input" data-note="${r.id}" placeholder="توضیح یا لینک (اختیاری)" style="width:100%;margin-top:7px;font-size:11.5px">` : ''}
          ${st.rej ? `<div style="font-size:11px;color:#ff8f82;margin-top:5px">درخواست قبلی رد شد${st.rej.adminNote ? ' — ' + esc(st.rej.adminNote) : ''} • می‌توانید دوباره درخواست دهید</div>` : ''}
        </div>
        <span class="chip gold" style="font-size:13px;font-weight:900">+${D.fa(r.amount)} 🪙</span>
        ${btn}
      </div>`;
    });
    const mine = AV.reqsOf(currentUser).slice(0, 12);
    body.innerHTML = `
    ${c.auto ? `<div data-acc="memberzone.earn.auto" class="glass" style="margin-bottom:14px;padding:13px 16px;background:linear-gradient(135deg,rgba(30,187,138,.14),rgba(30,187,138,.04));border:1px solid rgba(30,187,138,.4);font-size:13px">🏆 سکه‌های قهرمانی شما (خودکار): <b>+${D.fa(c.auto)} 🪙</b> از ${D.fa(auto.length)} قهرمانی — با تغییر نتایج مسابقات، این عدد هم به‌روز می‌شود.</div>` : ''}
    <div data-acc="memberzone.earn.request" class="glass" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">🪙</span><h3>دریافت سکه — ارسال درخواست به مدیریت</h3><span class="tag">سکهٔ من: ${D.fa(c.total)}</span></div>
      <div class="golfrule" style="margin:8px 0 12px;line-height:2">📝 با زدن «ارسال درخواست»، درخواست شما به <b>${esc(L('nav.mgmt','پنل مدیریت'))}</b> می‌رود. سکه فقط پس از <b>تأیید مدیر</b> به کیف‌پول شما اضافه می‌شود.</div>
      <div style="margin-top:10px">${rows}</div>
    </div>
    <div data-acc="memberzone.earn.mine" class="glass" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">📨</span><h3>درخواست‌های من</h3><span class="tag">${D.fa(mine.length)} مورد</span></div>
      ${mine.length ? mine.map(r => `
        <div class="req-row">
          <span style="flex:1;min-width:170px;font-size:12.5px">${esc(r.title)}${r.note ? `<div style="font-size:10.5px;color:var(--muted);margin-top:3px">${esc(r.note)}</div>` : ''}</span>
          <span class="chip gold">+${D.fa(r.amount)} 🪙</span>
          <span style="font-size:11.5px" class="${r.status === 'pending' ? 'st-p' : r.status === 'ok' ? 'st-ok' : 'st-no'}">
            ${r.status === 'pending' ? '⏳ در انتظار تأیید' : r.status === 'ok' ? '✅ تأیید شد' : '⛔ رد شد'}</span>
          <span style="font-size:11px;color:var(--muted)">${esc(D.faDate ? D.faDate(r.date) : r.date)}</span>
        </div>`).join('') : `<div style="color:var(--muted);font-size:12.5px;padding:8px">هنوز درخواستی نداده‌اید.</div>`}
    </div>
    <div data-acc="memberzone.earn.auto" class="glass">
      <div class="card-head"><span class="ic" style="display:inline-flex;align-items:center;justify-content:center">${PC_MEDALS.trophyHtml(1, "", 26)}</span><h3>سکه‌های خودکار مسابقات</h3><span class="tag" id="mz-auto-tag">${D.fa(c.auto || 0)} 🪙 از ${D.fa(auto.length)} قهرمانی</span></div>
      <div style="font-size:12px;color:var(--muted);margin-top:8px;line-height:2">
        قهرمانی در مسابقات به‌صورت خودکار و بدون نیاز به تأیید، برای شما سکه می‌سازد:<br>
        🥇 قهرمان مسابقهٔ سطح ۱ = <b class="gold-text">۲۰ سکه</b> &nbsp;•&nbsp; سطح ۲ = <b class="gold-text">۱۵ سکه</b> &nbsp;•&nbsp; سطح ۳ = <b class="gold-text">۱۰ سکه</b>
      </div>
      <div id="mz-autolist" style="margin-top:10px">
        ${auto.length ? auto.map(a => `
          <div class="req-row" data-autotid="${a.tid}">
            <span style="flex:1;min-width:170px;font-size:12.5px">🥇 ${esc(a.title)}<div style="font-size:10.5px;color:var(--muted);margin-top:3px">${esc(a.label)}</div></span>
            <span class="chip gold">+${D.fa(a.amount)} 🪙</span>
          </div>`).join('') : `<div style="color:var(--muted);font-size:12.5px;padding:8px">هنوز قهرمانی ثبت‌شده‌ای ندارید.</div>`}
      </div>
    </div>`;
    body.querySelectorAll('[data-req]').forEach(b => b.addEventListener('click', () => {
      const rule = COIN_RULES.find(r => r.id === b.dataset.req);
      if (!rule || ruleState(currentUser, rule.id).s !== 'can') return;
      const noteEl = body.querySelector(`[data-note="${rule.id}"]`);
      const rec = userRec(currentUser) || {};
      AV.addReq({
        user: currentUser, name: displayNameOf(currentUser) || currentUser, pid: rec.pid || 0,
        ruleId: rule.id, title: rule.title, amount: rule.amount, note: noteEl ? noteEl.value.trim() : '',
      });
      APP.toast('درخواست شما برای مدیریت ارسال شد — پس از تأیید، ' + D.fa(rule.amount) + ' سکه اضافه می‌شود ⏳', 'green');
      pageMemberZone();
    }));
  }

  /* ── تب راهنما ── */
  function memGuide(body, o){
    let rows = '';
    COIN_RULES.concat([{ id:'w1', ic:'🥇', title:'قهرمان مسابقهٔ سطح ۱ (خودکار)', amount:20 },
      { id:'w2', ic:'🥈', title:'قهرمان مسابقهٔ سطح ۲ (خودکار)', amount:15 },
      { id:'w3', ic:'🥉', title:'قهرمان مسابقهٔ سطح ۳ (خودکار)', amount:10 }]).forEach(r => {
      rows += `<div class="row"><span class="pnm"><span style="font-size:20px">${r.ic}</span><span>${esc(r.title)}</span></span><span style="font-weight:900;color:#f6e27a">+${D.fa(r.amount)} 🪙</span></div>`;
    });
    body.innerHTML = `
    <div data-acc="memberzone.guide.table" class="glass" style="margin-bottom:16px">
      <div class="card-head"><span class="ic">📜</span><h3>اطلاعات دریافت سکه — جدول کامل</h3><span class="tag">GolfCoin 🪙</span></div>
      <div style="margin-top:10px">${rows}</div>
      <div class="golfrule" style="margin-top:14px;line-height:2">🪙 <b>سکه چیست؟</b> سکه‌های آکادمی را از فعالیت‌های ورزشی و اجتماعی به دست می‌آورید و در <b>فروشگاه اوتار</b> خرج می‌کنید. هر خرید برای همیشه در کمد شما می‌ماند. خودت طراحی کن، ایده بگیر و استایل مخصوص خودت را بساز!</div>
      <div class="golfrule" style="margin-top:10px;line-height:2">⏳ همهٔ درخواست‌های سکه، پس از بررسی و <b>تأیید مدیریت</b> اعمال می‌شوند.</div>
    </div>
    <div data-acc="memberzone.guide.ranks" class="rg-launch">
      ${RANK_GUIDE.iconButton('نمایش راهنمای رنک‌ها و مسیر شخصی ارتقاء')}
      <div><h3>توضیحات رنک‌ها و مسیر ارتقاء</h3><p>فهرست کامل ۱۵ رنک، نشان‌ها، امتیازها و افتخارات موردنیاز را ببینید. بالای راهنما مشخص است برای لول بعدی چه کمبودهایی دارید و چه مسیرهای معادلی می‌توانید انتخاب کنید.</p></div>
    </div>`;
  }

  /* ── تب ساخت آواتار + فروشگاه برندها ── */
  function memAvatar(body, o){
    /* ویترین حرفه‌ای فروشگاه آواتار (v8) */
    if (window.SHOP && SHOP.renderShop){
      SHOP.renderShop(body, currentUser, {
        gender: genderOfUser(currentUser),
        onChange: () => { updateCoinBadge(); memAvatar(body, o); },
      });
      return;
    }
    const av = AV.avatarOf(currentUser, genderOfUser(currentUser));
    const c = coinOf(currentUser);
    const owned = new Set(av.owned);
    const items = AV.shop().filter(i => i.cat === shopCat && (i.g === 'a' || i.g === av.gender));
    const cats = AV.CATS;
    body.innerHTML = `
    <div class="grid cols-3">
      <div class="glass" style="text-align:center">
        <div class="card-head"><span class="ic">🎨</span><h3>آواتار من</h3><span class="tag">Live 3D Card</span></div>
        <div style="margin-top:10px;display:flex;justify-content:center">${honorCardHTML(currentUser, displayNameOf(currentUser) || currentUser, 'md', 'mz-card')}</div>
        ${honorProgHTML(o.hn)}
        <div style="margin-top:12px;font-size:12.5px;color:var(--muted)">موجودی: <b class="gold-text" style="font-size:16px">${D.fa(c.total)} 🪙</b></div>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap">
          <button class="btn sm ${av.gender === 'm' ? '' : 'ghost'}" data-gender="m">👨 آقا</button>
          <button class="btn sm ${av.gender === 'f' ? '' : 'ghost'}" data-gender="f">👩 خانم</button>
          <button class="btn sm ${av.gender === 'b' ? '' : 'ghost'}" data-gender="b">👦 پسر بچه</button>
          <button class="btn sm ${av.gender === 'c' ? '' : 'ghost'}" data-gender="c">👧 دختر بچه</button>
          <button class="btn sm ghost" id="av-reset">↺ ساده‌سازی</button>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:10px;line-height:1.9">کمد شما: <b class="gold-text">${D.fa(av.owned.length)}</b> آیتم — خریدهای شما همیشه باقی می‌مانند.</div>
      </div>
      <div class="glass" style="grid-column:span 2">
        <div class="card-head"><span class="ic">🛍️</span><h3>فروشگاه استایل گلف — برندهای برتر دنیا</h3><span class="tag">${D.fa(AV.shop().length)} آیتم</span></div>
        <div class="shop-cats" style="margin-top:10px">
          ${cats.map(([id, lbl]) => `<div class="sc ${shopCat === id ? 'on' : ''}" data-acat="${id}">${lbl}</div>`).join('')}
        </div>
        <div class="shop-grid">
          ${items.map(it => {
            const isOwned = owned.has(it.id);
            const isSel = av.sel[it.cat] === it.id;
            const price = +it.price || 0;
            const canBuy = c.total >= price;
            const br = AV.BRANDS[it.b] || { name:'—', tier:'—', c:'#8A93A6' };
            const sw1 = it.c1 || '#8A93A6', sw2 = it.c2 || AV.shade(sw1, -18);
            return `<div class="shop-it ${isSel ? 'on' : ''} ${isOwned && !isSel ? 'owned' : ''}">
              <div class="sw" style="background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(0,0,0,.25));display:flex;align-items:center;justify-content:center;height:58px">${AV.itemPreviewSVG(it, 66)}</div>
              <span class="bnd" style="color:${br.c};background:${br.c}1f;border:1px solid ${br.c}44">${esc(br.name)}</span>
              <div class="nm">${esc(it.n)}</div>
              <div class="pr">${price === 0 ? 'رایگان' : D.fa(price) + ' 🪙'} <span style="font-size:9.5px;color:var(--muted)">• ${esc(br.tier)}</span></div>
              ${isSel ? `<span class="chip gold">پوشیده ✓</span>`
                : isOwned ? `<button class="btn sm" data-sel="${it.id}">پوشیدن</button>`
                : `<button class="btn sm ${canBuy ? '' : 'ghost'}" data-buy="${it.id}" ${canBuy ? '' : 'disabled'}>${canBuy ? 'خرید' : 'سکه کم است'}</button>`}
            </div>`;
          }).join('') || `<div style="color:var(--muted);font-size:12.5px;padding:10px">آیتمی در این دسته موجود نیست.</div>`}
        </div>
      </div>
    </div>`;
    body.querySelectorAll('[data-acat]').forEach(t => t.addEventListener('click', () => { shopCat = t.dataset.acat; memAvatar(body, o); }));
    body.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => {
      const res = AV.buyItem(currentUser, b.dataset.buy);
      APP.toast(res.msg, res.ok ? 'green' : 'red');
      updateCoinBadge();
      pageMemberZone();
    }));
    body.querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => {
      AV.selectItem(currentUser, b.dataset.sel);
      pageMemberZone();
    }));
    body.querySelectorAll('[data-gender]').forEach(b => b.addEventListener('click', () => {
      const g = b.dataset.gender;
      const rec = AV.avatarOf(currentUser);
      const sel = Object.assign({}, rec.sel);
      /* اگر مو/کلاه فعلی برای جنسیت جدید نیست، به گزینهٔ پیش‌فرض برگرد */
      ['hair','hat','shirt','pants'].forEach(cat => {
        const it = AV.shopItem(sel[cat]);
        if (it && !AV.fitsGender(it.g, g)) sel[cat] = AV.DEFAULT_SEL(g)[cat];
      });
      AV.setAvatar(currentUser, { gender: g, sel });
      pageMemberZone();
    }));
    const rs = body.querySelector('#av-reset');
    if (rs) rs.addEventListener('click', () => {
      const rec = AV.avatarOf(currentUser);
      AV.setAvatar(currentUser, { sel: AV.DEFAULT_SEL(rec.gender) });
      APP.toast('آواتار به حالت ساده برگشت (خریدهای شما محفوظ است)', 'green');
      pageMemberZone();
    });
  }

  /* ═══════════ ابزار طراح ═══════════ */
  function extraCourses(){
    try {
      if (D.courseRecords) return D.courseRecords({ includeArchived:true });
      const rows = JSON.parse(store.get('ga_courses') || '[]');
      return Array.isArray(rows) ? rows : [];
    } catch(e){ return []; }
  }
  function extraTours(){ try{ const a = JSON.parse(store.get('ga_tournaments')||'[]'); return Array.isArray(a) ? a.map(x => (x && typeof x === 'object' && Array.isArray(x.t) && x.name === undefined) ? { name:x.t[1]||'', lvl:+x.t[2]||2, course:+x.t[3]||0, holes:+x.t[4]||18, date:x.t[5]||'', end:x.end||'', time:x.time||'', rule:x.rule||'normal', p1:x.p1, p2:x.p2, p3:x.p3, entry:x.entry, schedule:Array.isArray(x.schedule)?x.schedule:[], holeIds:x.holeIds } : x) : []; }catch(e){ return []; } }
  function extraCards(){ try{ return JSON.parse(store.get('ga_scorecards')||'[]'); }catch(e){ return []; } }
  function saveCourses(a){ try{ store.set('ga_courses', JSON.stringify(a)); }catch(e){} }
  function saveTours(a){ try{ store.set('ga_tournaments', JSON.stringify(a)); }catch(e){} }
  /* CARD_UNION_V1 — نوشتن از «ثبت نتایج» هم یکتا و بدون تکرار باشد؛ کارتی که
     فقط روی دستگاه دیگر است حفظ می‌شود (ادغام ابری در cloud.js انجام می‌شود). */
  function saveCards(a){
    var out = [], pos = {};
    (Array.isArray(a) ? a : []).forEach(function(c){
      if (!c || c.tour == null || c.pid == null) return;
      var day = (c.day == null || !isFinite(+c.day)) ? 0 : +c.day;
      var k = String(c.tour) + '|' + String(c.pid) + '|' + day;
      var row = (c.day == null) ? c : Object.assign({}, c, { day: day });
      if (pos[k] === undefined){ pos[k] = out.length; out.push(row); }
      else out[pos[k]] = row;
    });
    try{ store.set('ga_scorecards', JSON.stringify(out)); }catch(e){}
  }

  function pageACourses(){
    const v = $('#view');
    v.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:18px">
      <div class="card-head"><span class="ic">🛠️</span><h3>طراح زمین — ثبت زمین جدید</h3><span class="tag">3 / 9 / 18</span></div>
      <div class="grid cols-4">
        <div><label style="font-size:11px;color:var(--muted)">نام زمین</label><input class="input" id="ac-name" style="width:100%;margin-top:5px" placeholder="زمین جدید"></div>
        <div><label style="font-size:11px;color:var(--muted)">محل</label><input class="input" id="ac-loc" style="width:100%;margin-top:5px" value="ریاض"></div>
        <div><label style="font-size:11px;color:var(--muted)">تعداد میدان</label>
          <select class="sel" id="ac-holes" style="width:100%;margin-top:5px"><option>3</option><option>9</option><option selected>18</option></select></div>
        <div style="display:flex;align-items:flex-end"><button class="btn sm" id="ac-add">+ ثبت زمین</button></div>
      </div>
      <div id="ac-pars" style="margin-top:14px;display:flex;gap:7px;flex-wrap:wrap"></div>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">🗺️</span><h3>زمینهای موجود</h3><span class="tag">${D.fa(S.courses.length)} زمین</span></div>
      <div id="ac-list"></div>
    </div>
    <div id="ac-archived"></div>`;
    let parVals = [];
    let idxVals = [];
    function drawPars(){
      const n = +$('#ac-holes').value;
      if (parVals.length !== n) parVals = Array.from({length:n}, () => 4);
      if (idxVals.length !== n) idxVals = Array.from({length:n}, (_,i) => i + 1);
      $('#ac-pars').innerHTML = parVals.map((p,i) => `
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted)">ح${D.fa(i+1)}</div>
          <div style="font-size:9px;color:var(--dim)">پار</div>
          <input class="input ac-par" type="number" min="3" max="6" value="${p}" data-i="${i}" style="width:58px;text-align:center;direction:ltr">
          <div style="font-size:9px;color:var(--gold-l);margin-top:4px">Index</div>
          <input class="input ac-idx" type="number" min="1" max="${n}" value="${idxVals[i]}" data-i="${i}" style="width:58px;text-align:center;direction:ltr">
        </div>`).join('');
      $$('#ac-pars .ac-par').forEach(inp => inp.addEventListener('change', () => {
        parVals[+inp.dataset.i] = Math.max(3, Math.min(6, +inp.value || 4));
      }));
      $$('#ac-pars .ac-idx').forEach(inp => inp.addEventListener('change', () => {
        idxVals[+inp.dataset.i] = Math.max(1, Math.min(n, +inp.value || 1));
      }));
    }
    drawPars();
    $('#ac-holes').addEventListener('change', drawPars);
    $('#ac-add').addEventListener('click', () => {
      const name = $('#ac-name').value.trim();
      const loc = $('#ac-loc').value.trim();
      if (!name){ toast('نام زمین را وارد کنید', 'red'); return; }
      const holes = +$('#ac-holes').value;
      const pars = parVals.slice(0, holes).map(v => Math.max(3, Math.min(6, v)));
      const index = idxVals.slice(0, holes).map((v,i) => Math.max(1, Math.min(holes, +v || (i+1))));
      try {
        if (D.createCourse) D.createCourse({ name, loc, holes, pars, index });
        else {
          const lst = extraCourses();
          lst.push({ name, loc, holes, pars, index });
          saveCourses(lst);
        }
      } catch(err){
        toast('ذخیرهٔ زمین ناموفق بود؛ فهرست تغییر نکرد. فضای دستگاه را بررسی کنید.', 'red');
        return;
      }
      reloadData(); go('acourses');
      toast('زمین «' + name + '» ثبت شد ✓', 'green');
    });
    renderCourseList();
  }
  function renderCourseList(){
    const wrap = $('#ac-list'); if (!wrap) return;
    const rows = [];
    D.COURSES.forEach((c,i) => rows.push({ type:'پایه', courseId:c[0], name:c[1], loc:c[2], holes:c[3], pars:D.COURSE_PARS[c[0]], del:null }));
    extraCourses().forEach((c,i) => {
      if (!c || (D.isArchivedCourse && D.isArchivedCourse(c))) return;
      const courseId = D.courseIdOf ? D.courseIdOf(c, i) : (1000 + i);
      rows.push({ type:'سفارشی', courseId, name:c.name, loc:c.loc, holes:c.holes, pars:c.pars || [], del:courseId });
    });
    wrap.innerHTML = `
    <table class="tbl"><thead><tr><th>#</th><th>نام</th><th>محل</th><th>میدان</th><th>پار هر میدان</th><th>پار کل</th><th></th></tr></thead><tbody>
    ${rows.map((r,i) => `<tr>
      <td class="num">${D.fa(i+1)}</td><td><b>${esc(r.name)}</b> ${r.type==='سفارشی'?'<span class="chip purple">سفارشی</span>':''}</td>
      <td>${esc(r.loc)}</td><td class="num">${D.fa(r.holes)}</td>
      <td class="ltr" style="color:var(--muted);font-size:11px">${r.pars.join('، ')}</td>
      <td class="num" style="color:var(--gold-l)">${D.fa(r.pars.reduce((a,b)=>a+b,0))}</td>
      <td>${r.del !== null ? `<button class="btn ghost sm" data-del="${r.del}">حذف</button>` : ''}</td>
    </tr>`).join('')}</tbody></table>`;
    $$('#ac-list [data-del]').forEach(b => b.addEventListener('click', () => {
      const courseId = +b.dataset.del;
      const course = D.courseById ? D.courseById(courseId) : null;
      const name = course && course.name ? course.name : 'این زمین';
      if (!course || (D.isArchivedCourse && D.isArchivedCourse(course))){
        toast('این ردیف دیگر فعال نیست؛ فهرست را تازه کنید.', 'orange');
        return;
      }
      const go = () => { try {
        if (D.archiveCourse) D.archiveCourse(courseId);
        else {
          const lst = extraCourses();
          const ix = lst.findIndex((c,i) => c && (D.courseIdOf ? D.courseIdOf(c,i) : 1000+i) === courseId);
          if (ix < 0) throw new Error('زمین پیدا نشد');
          lst[ix].deletedAt = new Date().toISOString();
          saveCourses(lst);
        }
      } catch(err){ toast('بایگانی انجام نشد؛ داده‌ها تغییر نکردند.', 'red'); return; }
        reloadData(); go('acourses'); toast('زمین بایگانی شد؛ می‌توانید آن را بازیابی کنید.', 'orange'); };
      confirmPop({ title:'بایگانی زمین', itemName: name, body:'اطلاعات و تاریخچه پاک نمی‌شود و بعداً قابل‌بازیابی است.', confirmLabel:'بله، بایگانی شود', onYes: go });
    }));
    const archived = extraCourses().filter(c => c && D.isArchivedCourse && D.isArchivedCourse(c));
    const archivedWrap = $('#ac-archived', $('#view'));
    if (archivedWrap){
      archivedWrap.innerHTML = archived.length ? `
        <div class="glass" style="margin-top:14px">
          <div class="card-head"><span class="ic">♻️</span><h3>زمین‌های بایگانی‌شده</h3><span class="tag">قابل‌بازیابی</span></div>
          <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>نام</th><th>محل</th><th>شناسهٔ پایدار</th><th></th></tr></thead><tbody>
            ${archived.map(c => `<tr><td><b>${esc(c.name||'زمین بدون نام')}</b></td><td>${esc(c.loc||'—')}</td><td class="num">${D.fa(c.courseId)}</td><td><button class="btn sm ghost" data-restore-course="${c.courseId}">↩ بازیابی</button></td></tr>`).join('')}
          </tbody></table></div>
        </div>` : '';
      archivedWrap.querySelectorAll('[data-restore-course]').forEach(b => b.addEventListener('click', () => {
        const courseId = +b.dataset.restoreCourse;
        try {
          if (D.restoreCourse) D.restoreCourse(courseId);
          else throw new Error('بازیابی زمین پشتیبانی نمی‌شود');
        } catch(err){ toast('بازیابی زمین ناموفق بود؛ داده‌ها تغییر نکردند.', 'red'); return; }
        reloadData(); go('acourses'); toast('زمین بازیابی شد ✓', 'green');
      }));
    }
  }

  function pageATours(){
    const v = $('#view');
    v.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:18px">
      <div class="card-head"><span class="ic" style="display:inline-flex;align-items:center;justify-content:center">${PC_MEDALS.trophyHtml(1, "", 26)}</span><h3>طراح مسابقه — ثبت مسابقه جدید</h3><span class="tag">زمین + حفره + سطح</span></div>
      <div class="grid cols-6">
        <div style="grid-column:span 2"><label style="font-size:11px;color:var(--muted)">نام مسابقه</label><input class="input" id="at-name" style="width:100%;margin-top:5px" placeholder="جام جدید"></div>
        <div><label style="font-size:11px;color:var(--muted)">سطح</label><select class="sel" id="at-lvl" style="width:100%;margin-top:5px"><option value="1">سطح ۱</option><option value="2" selected>سطح ۲</option><option value="3">سطح ۳</option><option value="4">⛳ مینی گلف</option></select></div>
        <div id="at-crs-wrap"><label style="font-size:11px;color:var(--muted)">زمین</label><select class="sel" id="at-crs" style="width:100%;margin-top:5px">${S.courses.map(c=>`<option value="${c[0]}">${esc(c[1])}</option>`).join('')}</select></div>
        <div id="at-holes-wrap"><label style="font-size:11px;color:var(--muted)">حفره</label><select class="sel" id="at-holes" style="width:100%;margin-top:5px"><option>9</option><option selected>18</option></select></div>
        <div id="at-mini-wrap" style="display:none"><label style="font-size:11px;color:var(--muted)">⛳ تعداد حفره</label><input class="input" id="at-mini" type="number" min="1" max="36" step="1" value="18" inputmode="numeric" style="width:100%;margin-top:5px"></div>
        <div style="grid-column:span 2"><label style="font-size:11px;color:var(--muted)">تاریخ</label><div class="jdate" id="at-date" data-iso="${D.todayISO ? D.todayISO() : ''}" style="margin-top:5px"></div></div>
      </div>
      <button class="btn sm" id="at-add" style="margin-top:14px">+ ثبت مسابقه</button>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">📅</span><h3>مسابقات فصل</h3><span class="tag">${D.fa(S.tournaments.length)} رویداد</span></div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>#</th><th>نام</th><th>سطح</th><th>زمین</th><th>حفره</th><th>تاریخ</th><th>وضعیت</th><th></th></tr></thead><tbody>
      ${S.tournaments.map((t,i) => {
        const past = D.dateFrom(t[5]) < D.TODAY;
        const j = D.jalaliInfo(D.dateFrom(t[5]));
        return `<tr>
          <td class="num">${D.fa(t[0])}</td><td><b>${esc(t[1])}</b></td>
          <td><span class="chip ${t[2]===4?'purple':t[2]===1?'gold':t[2]===2?'green':'blue'}">${D.isMiniTour && D.isMiniTour(t) ? '⛳ مینی گلف' : ('سطح ' + D.fa(t[2]))}</span></td>
          <td style="color:var(--muted)">${D.isMiniTour && D.isMiniTour(t) ? (D.fa(t[4]) + ' حفره') : esc(D.COURSE_NAME[t[3]]||'—')}</td>
          <td class="num">${D.fa(t[4])}</td>
          <td class="ltr" style="color:var(--muted);font-size:11.5px">${D.fa(j.dd)} ${j.monthFa} ${D.fa(j.yy)}</td>
          <td><span class="chip ${past?'dim':'green'}">${past?'برگزار شده':'آینده'}</span></td>
          <td>${i >= 14 ? `<button class="btn ghost sm" data-del="${i-14}">حذف</button>` : ''}</td>
        </tr>`;
      }).join('')}</tbody></table></div>
    </div>`;
    if (window.JDate && $('#at-date')) JDate.render($('#at-date'));
    function syncAtLevel(){
      const mini = D.isMiniLvl ? D.isMiniLvl(+$('#at-lvl').value) : +$('#at-lvl').value === 4;
      const cw = $('#at-crs-wrap'), hw = $('#at-holes-wrap'), mw = $('#at-mini-wrap');
      if (cw) cw.style.display = mini ? 'none' : '';
      if (hw) hw.style.display = mini ? 'none' : '';
      if (mw) mw.style.display = mini ? '' : 'none';
    }
    syncAtLevel();
    $('#at-lvl').addEventListener('change', syncAtLevel);
    $('#at-add').addEventListener('click', () => {
      const name = $('#at-name').value.trim();
      const date = $('#at-date')._value();
      if (!name || !date){ toast('نام و تاریخ را وارد کنید', 'red'); return; }
      const lst = extraTours();
      const lvl = +$('#at-lvl').value;
      const mini = D.isMiniLvl ? D.isMiniLvl(lvl) : lvl === 4;
      if (mini){
        const n = Math.max(1, Math.min(36, Math.round(+($('#at-mini') ? $('#at-mini').value : 18) || 18)));
        lst.push({ name, lvl, course: 0, holes: n, holeIds: Array.from({ length: n }, (_, i) => i + 1), date, rule: 'normal' });
      } else {
        lst.push({ name, lvl, course: +$('#at-crs').value, holes: +$('#at-holes').value, date });
      }
      saveTours(lst); reloadData(); go('atournaments');
      toast('مسابقه «' + name + '» ثبت شد ✓', 'green');
    });
    $$('#at-list [data-del]').forEach(b => b.addEventListener('click', () => {
      const del = +b.dataset.del, lst = extraTours(); lst.splice(del,1);
      if (window.MGMT && MGMT.reindexTourHistory) MGMT.reindexTourHistory(del);
      saveTours(lst); reloadData(); go('atournaments');
    }));
  }

  function pageAScorecards(){
    const v = $('#view');
    const pastTours = S.tournaments.filter(t => D.dateFrom(t[5]) < D.TODAY);
    v.innerHTML = `
    <div class="glass gold-border" style="margin-bottom:18px">
      <div class="card-head"><span class="ic">⛳</span><h3>ثبت نتایج — ضربات هر میدان</h3><span class="tag">امتیاز و رتبه خودکار</span></div>
      <div class="toolbar" style="margin-bottom:12px">
        <span class="lbl">مسابقه:</span>
        <select class="sel" id="as-tour">${pastTours.map(t=>`<option value="${t[0]}">${esc(t[1])}</option>`).join('')}</select>
        <span class="lbl">بازیکن:</span>
        <select class="sel" id="as-pl">${A.LB.map(r=>`<option value="${r.pid}">${esc(r.name)}</option>`).join('')}</select>
      </div>
      <div id="as-holes" style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px"></div>
      <button class="btn sm" id="as-add">+ ثبت کارت امتیاز</button>
    </div>
    <div class="glass">
      <div class="card-head"><span class="ic">📋</span><h3>کارتهای ثبتشده (سفارشی)</h3><span class="tag">${D.fa(extraCards().length)} کارت</span></div>
      <div id="as-list"></div>
    </div>`;
    let holeVals = [];
    function drawHoles(){
      const t = S.tournaments.find(x => x[0] === +$('#as-tour').value);
      const hs = t ? (D.tourHoleIds ? D.tourHoleIds(t) : Array.from({length: t[4]}, (_,i)=>i+1)) : [1,2,3,4,5,6,7,8,9];
      const pars = t ? D.parsOf(t[3]) : [];
      holeVals = hs.map(() => '');
      $('#as-holes').innerHTML = hs.map((h,i) => `
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted)">${esc(D.holeName ? D.holeName(h) : ('میدان '+D.fa(h)))} <small style="color:var(--gold-l)">پ${D.fa(pars[h-1])}</small></div>
          <input class="input" type="number" min="1" max="12" value="" data-i="${i}" data-h="${h}" style="width:52px;text-align:center;direction:ltr" placeholder="—">
        </div>`).join('');
      $$('#as-holes input').forEach(inp => inp.addEventListener('input', () => { holeVals[+inp.dataset.i] = +inp.value || null; }));
    }
    drawHoles();
    $('#as-tour').addEventListener('change', drawHoles);
    $('#as-add').addEventListener('click', () => {
      const tour = +$('#as-tour').value, pid = +$('#as-pl').value;
      const t = S.tournaments.find(x => x[0] === tour);
      const hs = t ? (D.tourHoleIds ? D.tourHoleIds(t) : Array.from({length: t[4]}, (_,i)=>i+1)) : [];
      const strokes = {};
      let ok = 0;
      hs.forEach((h,i) => {
        const val = holeVals[i];
        if (val !== null && val > 0){ strokes[h] = val; ok++; }
      });
      if (ok < hs.length){ toast('همه میدانها را پر کنید', 'red'); return; }
      const lst = extraCards();
      let stamp = null;
      try { if (window.GA_CLOUD && GA_CLOUD.nowIso) stamp = GA_CLOUD.nowIso(); } catch(e){}
      const card = { tour, pid, strokes };
      if (stamp) card.t = stamp;
      const at = lst.findIndex(c => +c.tour === +tour && String(c.pid) === String(pid));
      if (at >= 0) lst[at] = Object.assign({}, lst[at], card); else lst.push(card);
      saveCards(lst); reloadData(); go('ascorecards');
      toast('کارت امتیاز ثبت شد — رتبه و امتیاز خودکار محاسبه شد ✓', 'green');
    });
    const lst = extraCards();
    $('#as-list').innerHTML = lst.length ? `<table class="tbl"><thead><tr><th>مسابقه</th><th>بازیکن</th><th>ضربات</th><th></th></tr></thead><tbody>
      ${lst.map((c,i) => {
        const t = S.tournaments.find(x=>x[0]===c.tour);
        const total = Object.values(c.strokes).reduce((a,b)=>a+b,0);
        return `<tr><td>${esc(t?t[1]:'—')}</td><td><b>${esc(D.nameOf(c.pid))}</b></td><td class="num" style="color:var(--gold-l)">${D.fa(total)}</td>
        <td><button class="btn ghost sm" data-del="${i}">حذف</button></td></tr>`;
      }).join('')}</tbody></table>` : '<div style="color:var(--muted);font-size:12.5px">هنوز کارتی ثبت نشده است.</div>';
    $$('#as-list [data-del]').forEach(b => b.addEventListener('click', () => {
      const a = extraCards(); a.splice(+b.dataset.del,1); saveCards(a); reloadData(); go('ascorecards'); toast('کارت حذف شد', 'orange');
    }));
  }

  /* ═══════════ Toast ═══════════ */
  let toastBox = null;
  function toast(msg, type='gold'){
    if (!toastBox){
      toastBox = document.createElement('div');
      toastBox.id = 'ga-toast-box';
      toastBox.style.cssText = 'position:fixed;bottom:28px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:min(440px,92vw)';
      document.body.appendChild(toastBox);
    }
    const el = document.createElement('div');
    const border = (type === 'green' || type === 'ok') ? 'rgba(30,187,138,.75)'
      : (type === 'red' || type === 'err') ? 'rgba(231,76,60,.75)'
      : (type === 'orange') ? 'rgba(230,126,34,.75)'
      : 'rgba(212,175,55,.75)';
    el.style.cssText = 'pointer-events:auto;background:linear-gradient(135deg,#1a2433,#101722);border:1px solid '+border+';border-radius:13px;padding:12px 22px;font-size:13px;font-weight:700;color:#F8FAFC;box-shadow:0 12px 34px rgba(0,0,0,.65);animation:toastIn .3s cubic-bezier(.2,.9,.3,1.2) both;width:100%;text-align:center';
    el.textContent = msg;
    toastBox.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .4s'; setTimeout(()=>el.remove(), 400); }, 3200);
  }
  const stStyle = document.createElement('style');
  stStyle.textContent = '@keyframes toastIn{from{opacity:0;transform:translateY(14px) scale(.95)}to{opacity:1;transform:none}}';
  document.head.appendChild(stStyle);

  /* ═══════════ RENDERERS ═══════════ */
  const RENDERERS = {
    memberzone: pageMemberZone,
    cmd: pageCmd, race: pageRace, player: pagePlayer, match: pageMatch,
    course: pageCourse, records: pageRecords, cal: pageCal, tv: pageTv,
    battle: pageBattle, training: () => { if (window.GA_RULES_ACADEMY) GA_RULES_ACADEMY.page(); }, academy: pageAcademy, avatarland: pageAvatarLand,
    acourses: pageACourses, atournaments: pageATours, ascorecards: pageAScorecards,
    mgmt: () => MGMT.pageMgmt(), users: () => MGMT.pageUsers(), subs: () => MGMT.pageSubs(), settings: () => MGMT.pageSubs(),
    messages: () => MGMT.pageMessages(),
    backup: () => { if (window.GA_BACKUP) GA_BACKUP.page(); },
  };

  /* ═══════════ بارگذاری مجدد ═══════════ */
  function reloadData(){
    try { S = D.loadState(); } catch (e) { console.error('loadState', e); }
    recompute();
  }
  function applyStateToForms(){}

  /* ═══════════ ورود ═══════════ */
  function initAuth(){
    const form = $('#login-form');
    const user = $('#login-user'), pass = $('#login-pass'), err = $('#login-err');
    $('#toggle-pass').addEventListener('click', () => {
      pass.type = pass.type === 'password' ? 'text' : 'password';
    });
    const peekSub = () => {
      if (!window.GA_SUB) return;
      const u = (user.value || '').trim().toLowerCase();
      if (u && userRec(u)){ store.set('ga_last_user', u); GA_SUB.paintLogin(u); }
      else GA_SUB.paintLogin(null);
    };
    user.addEventListener('blur', peekSub);
    user.addEventListener('change', peekSub);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const sbtn = form.querySelector('button[type="submit"]');
      if (sbtn && sbtn.disabled) return;
      if (sbtn){ sbtn.disabled = true; sbtn.dataset.old = sbtn.textContent; sbtn.textContent = 'در حال بررسی…'; }
      const u = user.value.trim().toLowerCase();
      const fail = (msg) => {
        if (sbtn){ sbtn.disabled = false; sbtn.textContent = sbtn.dataset.old || 'ورود به داشبورد'; }
        err.classList.add('show');
        err.textContent = msg;
        setTimeout(() => err.classList.remove('show'), 3200);
      };
      if (!u || !pass.value){ fail('نام کاربری و رمز عبور را وارد کنید'); return; }
      if (!AUTH()){ fail('ماژول ورود بارگذاری نشده است؛ صفحه را دوباره باز کنید.'); return; }
      AUTH().signIn(u, pass.value).then(prof => {
        pass.value = '';
        store.set('ga_last_user', prof.user);
        /* داده‌های خصوصی آکادمی فقط پس از ورود خوانده می‌شوند */
        return cloudPullAfterLogin().then(() => prof);
      }).then(prof => {
        if (sbtn){ sbtn.disabled = false; sbtn.textContent = sbtn.dataset.old || 'ورود به داشبورد'; }
        if (window.GA_SUB) GA_SUB.paintLogin(prof.user);
        if (window.GA_SUB && !GA_SUB.isAllowed(prof.user)){
          AUTH().signOut();
          fail('ورود ممکن نیست؛ اشتراک فعال ندارید.');
          return;
        }
        store.set('ga_session', prof.user);
        store.set('ga_user_label', userLabelFor(prof.user));
        enterApp(prof.user);
      }).catch(ex => fail(String(ex && ex.message || ex)));
    });
  }
  /* پس از ورود: یک‌بار دریافت از ابر (با توکن کاربر) — حداکثر ۸ ثانیه انتظار، بعد ادامه با دادهٔ محلی */
  function cloudPullAfterLogin(){
    if (!window.GA_CLOUD || !GA_CLOUD.pull) return Promise.resolve(false);
    return Promise.race([
      Promise.resolve().then(() => GA_CLOUD.pull()).catch(() => false),
      new Promise(r => setTimeout(() => r(false), 10000))
    ]);
  }
  /* «در حال دریافت از سرور» — پنل با آخرین دادهٔ سرور باز می‌شود، نه با نسخهٔ قدیمیِ این مرورگر */
  function loadingNote(on){
    let el = document.getElementById('ga-loading-note');
    if (!on){ if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'ga-loading-note';
    el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:99990;pointer-events:none;color:#f3e2b3;font:inherit;font-size:15px;text-shadow:0 2px 10px rgba(0,0,0,.6)';
    el.textContent = '⏳ در حال دریافت آخرین اطلاعات از سرور…';
    document.body.appendChild(el);
  }
  /* کاربر وسط کار است؟ (فیلد فعال یا پنجرهٔ باز) — در این حالت صفحه زیر دستش بازسازی نمی‌شود */
  function userBusy(){
    const a = document.activeElement;
    if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return true;
    return $$('#tour-report, #score-wizard, [id^="modal-"], .spk-modal').some(m => {
      const cs = getComputedStyle(m); return cs.display !== 'none' && cs.visibility !== 'hidden';
    });
  }

  function applyRoleUI(rec){
    const knownRole = !!(rec && rec.active !== false && (rec.role === 'member' || rec.role === 'admin'));
    const member = !!(knownRole && rec.role === 'member');
    const settings = MGMT.getSettings();
    $$('#app .nav-item').forEach(n => {
      const p = n.dataset.page;
      let show = false;
      if (knownRole && member){
        if (p === 'memberzone') show = true;
        else show = memberPageOn(rec, p);
      }
      else if (knownRole && rec.role === 'admin'){
        if (p === 'memberzone') show = false;
        else if (p === 'users' || p === 'backup') show = !!rec.main;
        else show = true;
      }
      if (show && window.GA_SUB && p && p !== 'training' && !GA_SUB.canPage(rec.user, p)) show = false;
      n.style.display = show ? '' : 'none';
    });
    $$('#app .nav-group').forEach(g => { g.style.display = (!knownRole || member) ? 'none' : ''; });
    const mb = $('#side-mgmt-btn'); if (mb) mb.style.display = (!knownRole || member) ? 'none' : '';
    refreshUserLabel();
    $('#user-name').textContent = currentUser;
    if (window.GA_SUB) GA_SUB.paintSide(currentUser);
  }

  function refreshLabels(){
    updatePageLabels();
    if (window.UI_LABELS) UI_LABELS.apply(document);
    if (window.__L3D && __L3D.refreshLabels) __L3D.refreshLabels();
    const app = $('#app');
    if (app && app.classList.contains('on') && PAGES[currentPage]) go(currentPage);
  }

  function enterApp(u){
    currentUser = u;
    const rec = userRec(u);
    $('#login').classList.remove('on');
    $('#app').classList.add('on');
    applyRoleUI(rec);
    reloadData();
    const _hp = (location.hash || '').slice(1);
    const _dp = PAGES[_hp] ? _hp : 'cmd';
    go(rec && rec.role === 'member' ? 'memberzone' : _dp);
    if (isAdmin(currentUser)) reconcilePodiumOnAdminEntry();
    tickClock();
    if (!enterApp._clk) enterApp._clk = setInterval(tickClock, 1000);
    msgGate(); /* پیام خوانده‌نشده؟ → گیت اجباری قبل از ورود به پنل */
  }

  function logout(){
    store.remove('ga_session');
    const done = () => location.reload();
    const out = () => {
      try { if (window.GA_CLOUD && GA_CLOUD.wipeLocal) GA_CLOUD.wipeLocal(); } catch (e){}
      if (AUTH() && AUTH().mode() === 'panel') AUTH().signOut().then(done, done);
      else done();
    };
    /* اول تغییرات ارسال‌نشده (حداکثر ۶ ثانیه)، بعد پاک کردن نسخهٔ محلی؛ صفِ ارسال‌نشده هرگز پاک نمی‌شود */
    const C = window.GA_CLOUD;
    if (C && C.dirty && C.dirty().length && C.push)
      Promise.race([Promise.resolve().then(() => C.push('logout')).catch(() => null), new Promise(r => setTimeout(r, 6000))]).then(out);
    else out();
  }

  /* ═══════════ راهاندازی ═══════════ */
  function closeNav(){
    document.body.classList.remove('nav-open');
  }
  function initNav(){
    $$('.nav-item').forEach(n => n.addEventListener('click', () => { go(n.dataset.page); closeNav(); }));
    const mb = $('#menu-btn');
    if (mb) mb.addEventListener('click', () => document.body.classList.toggle('nav-open'));
    const trainingToggle = $('#training-menu-toggle');
    if (trainingToggle) trainingToggle.addEventListener('click', () => {
      const phone = window.matchMedia('(max-width: 760px)').matches || document.documentElement.classList.contains('phone-mode');
      if (phone) document.body.classList.toggle('nav-open');
      else document.body.classList.toggle('training-nav-collapsed');
      trainingToggle.setAttribute('aria-expanded', String(phone ? document.body.classList.contains('nav-open') : !document.body.classList.contains('training-nav-collapsed')));
    });
    const ov = $('#nav-overlay');
    if (ov) ov.addEventListener('click', closeNav);
    $('#logout-btn').addEventListener('click', logout);
  }

  window.addEventListener('ga:labels-changed', refreshLabels);
  /* وقتی pull ابری دیتا را عوض کرد و کاربر روی تب هوشمند است، نمودارها خودشان تازه شوند (بدون نیاز به رفرش دستی) */
  /* ═══ پیام‌رسانی مدیریت ↔ اعضا (نمایش اجباری تا «خواندم») — ساختار قابل‌توسعه ═══
     ga_messages: پیام‌ها { id, subject, body, sender, senderUser, createdAt, targets:[userKey],
                            channel:'popup', priority:'normal'|'urgent', scheduleAt:null, groupKey:null }
     ga_msg_reads: وضعیت مستقل خواندن { msgId: { userKey: isoReadAt } } — هر دو با پیشوند ga_ ابری سینک می‌شوند */
  function loadMsgs(){ try { const a = JSON.parse(localStorage.getItem('ga_messages') || '[]'); return Array.isArray(a) ? a : []; } catch(e){ return []; } }
  function saveMsgs(a){ try { localStorage.setItem('ga_messages', JSON.stringify(a)); } catch(e){} }
  function loadMsgReads(){ try { const r = JSON.parse(localStorage.getItem('ga_msg_reads') || '{}'); return (r && typeof r === 'object' && !Array.isArray(r)) ? r : {}; } catch(e){ return {} } }
  function saveMsgReads(o){ try { localStorage.setItem('ga_msg_reads', JSON.stringify(o)); } catch(e){} }
  function msgUserKey(u){ const r = userRec(u); return String(r ? r.user : u || '').toLowerCase(); }
  function unreadMsgsFor(u){
    if (!u) return [];
    const key = msgUserKey(u);
    const reads = loadMsgReads();
    const now = Date.now();
    return loadMsgs()
      .filter(m => m && Array.isArray(m.targets) && m.targets.includes(key))
      .filter(m => m.status !== 'draft')                                   /* آینده: پیش‌نویس */
      .filter(m => !m.scheduleAt || new Date(m.scheduleAt).getTime() <= now) /* آینده: ارسال زمان‌بندی‌شده */
      .filter(m => !(reads[m.id] && reads[m.id][key]))
      .sort((a,b) => ((b.priority === 'urgent') - (a.priority === 'urgent')) || String(b.createdAt).localeCompare(String(a.createdAt)));
  }
  /* گیت اجباری: پاپ‌آپ بدون ✕ و بدون بستن با کلیک بیرون/ESC — فقط «خواندم» */
  function msgGate(){
    const list = unreadMsgsFor(currentUser);
    let g = $('#msg-gate');
    if (!list.length){ if (g) g.style.display = 'none'; return; }
    if (!g){
      g = document.createElement('div');
      g.id = 'msg-gate';
      g.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;background:rgba(3,7,12,.9);backdrop-filter:blur(10px);padding:14px;overflow:auto';
      document.body.appendChild(g);
    }
    const msg = list[0];
    const dIso = D.isoToShamsi(String(msg.createdAt).slice(0, 10));
    const tm = new Date(msg.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    const urgent = msg.priority === 'urgent';
    g.innerHTML = `<div class="glass gold-border" style="width:min(560px,94vw);padding:0;overflow:hidden;box-shadow:0 22px 70px rgba(0,0,0,.6)${urgent ? ';border-color:rgba(231,76,60,.65)' : ''}">
      <div style="background:linear-gradient(135deg,${urgent ? 'rgba(231,76,60,.2)' : 'rgba(212,175,55,.16)'},transparent);padding:16px 20px;border-bottom:1px solid rgba(212,175,55,.25)">
        <div style="display:flex;align-items:center;gap:10px">
          <span style="font-size:24px">${urgent ? '🚨' : '📨'}</span>
          <div style="flex:1">
            <div style="font-weight:800;font-size:15.5px;color:var(--gold-l)">${esc(msg.subject)}</div>
            <div style="font-size:10.5px;color:var(--muted);margin-top:3px">از: ${esc(msg.sender || 'مدیریت')} • ${D.fa(dIso)} ساعت ${D.fa(tm)}</div>
          </div>
          ${list.length > 1 ? `<span class="chip gold">پیام ${D.fa(1)} از ${D.fa(list.length)}</span>` : ''}
        </div>
      </div>
      <div style="padding:18px 20px;font-size:13.5px;line-height:2.1;white-space:pre-wrap;word-break:break-word;max-height:46vh;overflow:auto">${esc(msg.body)}</div>
      <div style="padding:13px 20px;border-top:1px solid var(--line);display:flex;align-items:center;gap:10px">
        <button class="btn" id="msg-gate-read" style="flex:1;padding:12px;font-weight:800;font-size:14px">✓ خواندم</button>
        <span style="font-size:10px;color:var(--muted);max-width:150px;line-height:1.7">تا تأیید خواندن، امکان استفاده از پنل وجود ندارد</span>
      </div>
    </div>`;
    g.style.display = 'flex';
    $('#msg-gate-read').addEventListener('click', () => {
      const reads = loadMsgReads();
      if (!reads[msg.id]) reads[msg.id] = {};
      reads[msg.id][msgUserKey(currentUser)] = new Date().toISOString();
      saveMsgReads(reads);
      toast('پیام به‌عنوان خوانده‌شده ثبت شد ✓', 'green');
      msgGate(); /* پیام بعدی در صف — یا بستن گیت */
    });
  }
  window.GA_MSG = { load: loadMsgs, save: saveMsgs, reads: loadMsgReads, saveReads: saveMsgReads, gate: msgGate, unreadFor: unreadMsgsFor };

  const __cloudApplied = () => {
    restoreLegacyPractice();
    /* هر بار دیتای ابر اعمال شد: state آنالیتیکس را از اول بساز تا بازیکنانِ سفارشیِ تازه‌پول‌شده
       (مثل Emt با pid‌های ۹۰۰۰+) همان لحظه در تمام سلکت‌ها/گزارش‌ها دیده شوند */
    S = D.loadState();
    A = D.compute(S);
    refreshUserLabel();          /* نامِ دریافتی از سرور (تغییر مدیر در پنل دیگر) همان لحظه در سربرگ */
    if (currentPage === 'player') go('player');
    else if (currentPage === 'course') go('course'); /* دریافت KML/هندسه پس از رندر اول: نقشه را با geo تازه دوباره بساز */
    else if (currentPage && $('#app') && $('#app').classList.contains('on')){
      /* دادهٔ تازهٔ سرور (تغییر از دستگاه/مرورگر دیگر): صفحهٔ فعلی همان لحظه با دادهٔ جدید ساخته شود */
      if (!userBusy()){ applyRoleUI(userRec(currentUser)); go(currentPage, true); }
      else __cloudApplied.pending = true;
    }
    msgGate();
  };
  let __cloudT = null, __cloudResultsChanged = false;
  document.addEventListener('focusout', () => setTimeout(() => {
    if (__cloudApplied.pending && !userBusy()){ __cloudApplied.pending = false; __cloudApplied(); }
  }, 400));
  /* نامِ اعضا ممکن است از حساب (ga_accounts) هم بیاید؛ وقتی نشست/پروفایل تازه شد،
     برچسبِ کنارِ صفحه را هم همان لحظه بازنویسی کن. */
  window.addEventListener('ga-auth-changed', () => { try { refreshUserLabel(); } catch (e) {} });
  window.addEventListener('ga-cloud-applied', e => {
    if (e.detail && e.detail.resultsChanged) __cloudResultsChanged = true;
    clearTimeout(__cloudT);
    __cloudT = setTimeout(() => {
      __cloudApplied(); /* دبونسِ پول‌های پشت‌سرهم */
      if (__cloudResultsChanged) {
        __cloudResultsChanged = false;
        queuePodiumAutoPublish();
      }
    }, 700);
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (window.UI_LABELS) UI_LABELS.apply(document);
    restoreLegacyPractice();
    initParticles();
    initAuth();
    initNav();
    tickClock();
    if (!enterApp._clk) enterApp._clk = setInterval(tickClock, 1000);
    const showLogin = (msg) => {
      store.remove('ga_session');
      /* خارج از حساب: نسخهٔ محلیِ داده‌های سرور روی این مرورگر نماند (کاربر بعدی از صفر از سرور می‌خواند) */
      try { if (window.GA_CLOUD && GA_CLOUD.wipeLocal) GA_CLOUD.wipeLocal(); } catch (e){}
      $('#login').classList.add('on');
      const last = store.get('ga_last_user');
      if (last && $('#login-user') && !$('#login-user').value) $('#login-user').value = last;
      if (msg){ const err = $('#login-err'); if (err){ err.classList.add('show'); err.textContent = msg; } }
    };
    const A = AUTH();
    if (!A){ showLogin('ماژول ورود بارگذاری نشده است؛ صفحه را دوباره باز کنید.'); return; }
    A.ready().then(ok => {
      const prof = A.profile();
      if (!ok || !prof){ const note = A.takeNotice ? A.takeNotice() : ''; showLogin(note || (store.get('ga_session') ? 'نشست معتبر نیست؛ لطفاً دوباره وارد شوید.' : '')); return; }
      const go2 = () => {
        if (prof.role === 'member' && window.GA_SUB && !GA_SUB.isAllowed(prof.user)){
          A.signOut();
          showLogin('ورود ممکن نیست؛ اشتراک فعال ندارید.');
          return;
        }
        store.set('ga_session', prof.user);
        store.set('ga_user_label', userLabelFor(prof.user));
        enterApp(prof.user);
      };
      /* هر بار باز شدن پنل: اول آخرین دادهٔ سرور (حداکثر ۱۰ ثانیه)، بعد ورود — بدون وابستگی به نسخهٔ این مرورگر */
      loadingNote(true);
      const fresh = cloudPullAfterLogin().then(() => loadingNote(false), () => loadingNote(false));
      if (A.mode() === 'adminpanel'){
        /* فهرست حساب‌ها برای «یوزرها»/«اشتراک‌ها»/«پیام‌ها» — شکست آن ورود را متوقف نمی‌کند */
        Promise.all([fresh, Promise.race([A.accounts.load().catch(() => null), new Promise(r => setTimeout(r, 8000))])])
          .then(() => { try { hydratePlayerUsers(); } catch (e) {} })
          .then(go2);
      } else fresh.then(go2);
    });
  });

  /* ← دکمه‌های Back/Forward مرورگر: بین بخش‌های داخل همین اپ حرکت می‌کنند؛ اگر مودال باز است، Back آن را می‌بندد و جای‌مان عوض نمی‌شود */
  window.addEventListener('popstate', e => {
    if (!$('#app') || !$('#app').classList.contains('on')) return; /* هنوز لاگین نشده */
    const open = $$('#tour-report, #score-wizard, [id^="modal-"], .spk-modal').find(m => {
      const cs = getComputedStyle(m); return cs.display !== 'none' && cs.visibility !== 'hidden';
    });
    if (open){
      if (open.id === 'modal-rank-guide' && window.RANK_GUIDE) RANK_GUIDE.close();
      else open.style.display = 'none';
      try { history.pushState({ p: currentPage }, '', '#' + currentPage); } catch (e2){}
      return;
    }
    let pg = (e.state && e.state.p) || (location.hash || '').slice(1) || 'cmd';
    if (!PAGES[pg]) pg = 'cmd';
    go(pg, true);
  });

  document.addEventListener('click',e => {
    const trigger=e.target.closest && e.target.closest('[data-rank-guide]');
    if(!trigger || !window.RANK_GUIDE) return;
    e.preventDefault();
    RANK_GUIDE.open(() => ({user:currentUser,name:displayNameOf(currentUser) || currentUser,stats:careerOfUser(currentUser)}),trigger);
  });

  window.APP = {
    go, reloadData, recompute, refreshLabels, state: () => ({ S, A }), toast, confirmPop,
    openCourse: (id) => { courseSel = +id; go('course'); },
    currentUser: () => currentUser,
    isMain: () => isMain(currentUser),
    isAdmin: () => isAdmin(currentUser),
    users: { list: loadUsers, save: saveUsers, seed: seedUsers, rec: userRec, isMain, isAdmin, label: userLabelFor },
    paClubMerged, paClubCardHtml, paSvgDonut, paData,
    /* قلاب تست: اجازهٔ اجرای صفحه‌ها بدون پوستهٔ ورود (فقط برای e2e/jsdom) */
    _test: { pageMatch, pagePlayer, pageCmd, pageRace, enterApp, go, setMatchSel: (id) => { matchSel = +id; }, seasonCalendarEvents, pageCal,
             /* STORY_TEST_HOOK — اجرای مستقیم موتور استوری برای تست زنده */
             igStory },
  };
})();
