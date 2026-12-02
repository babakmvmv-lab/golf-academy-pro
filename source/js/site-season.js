/* «سکوی قهرمانی فصل» + «تقویم فصل» popups on the public site.
   Data is published from the academy panel (GA_SYNC.public → web_setting_season_podium / season_calendar).
   Podium mirrors the panel's فرماندهی look — WITHOUT the story option.
   Calendar mirrors the old homepage season calendar (رسپشن panel) look. */
(function(){
 'use strict';
 const api=window.PC_SITE_CLOUD;if(!api)return;
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fa=n=>String(n==null?'':n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
 const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
 /* MEDALS_V1 — جام برند روی سایت. medals.js در همین باندل است؛ اگر نبود، ایموجی.
    نکته: این رشته فقط در HTML تزریق می‌شود، هیچ‌وقت در محتوای منتشرشده ذخیره نمی‌شود. */
 const TR_ICON = (window.PC_MEDALS && PC_MEDALS.trophyHtml) ? PC_MEDALS.trophyHtml(1,'',26) : '<span class="ic">🏆</span>';
 /* داده‌های منتشرشدهٔ قدیمی آیکن را به‌صورت HTML خام داشتند (مثلاً
    '<span class="pc-trophy …">'). هر آیکن باید یا ایموجی کوتاه باشد یا کلید
    'trophy'؛ هر رشتهٔ دیگر → جام برند. این کار هم دادهٔ کهنه را پاک می‌کند و
    هم از چاپ تگ روی صفحه جلوگیری می‌کند. */
 function iconOf(v){
  const s=String(v==null?'':v).trim();
  if(s==='trophy')return TR_ICON;
  if(!s)return '📌';
  if(s.indexOf('<')>=0){
   /* تگ HTML: کلاس جام/مدال را از خودش بخوان */
   if(/pc-trophy|trophy/.test(s))return TR_ICON;
   return '🏆';
  }
  /* حداکثر دو کاراکتر = ایموجی؛ وگرنه زباله است */
  return s.length<=4?s:'📌';
 }
 let styled=false;
 function style(){
  if(styled)return;styled=true;
  const el=document.createElement('style');
  el.textContent=
  '.pc-pop{position:fixed;inset:0;z-index:120;direction:rtl;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(5,13,9,.72);backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px)}'+
  '.pc-pop .panel{width:min(640px,94vw);max-height:88vh;overflow:auto;border-radius:24px;border:1px solid rgba(201,162,75,.32);background:linear-gradient(180deg,#0a1712,#050d09);box-shadow:0 30px 90px -20px rgba(0,0,0,.75);padding:22px 22px 18px;color:#f2ecdd}'+
  '.pc-pop .panel.wide{width:min(760px,94vw)}'+
  '.pc-pop .hd{display:flex;align-items:flex-start;gap:12px;border-bottom:1px solid rgba(201,162,75,.16);padding-bottom:14px;margin-bottom:16px}'+
  '.pc-pop .hd .ic{font-size:26px;line-height:1.2}'+
  '.pc-pop .hd h3{margin:0;font-size:17px;font-weight:900;color:#f2ecdd}'+
  '.pc-pop .hd .sub{margin-top:5px;font-size:11.5px;color:#93aa9c}'+
  '.pc-pop .hd .tag{margin-inline-start:auto;flex-shrink:0;font-size:10px;font-weight:800;color:#e3c98f;border:1px solid rgba(201,162,75,.38);border-radius:999px;padding:4px 11px;background:rgba(201,162,75,.08)}'+
  '.pc-story{margin-inline-start:auto;flex-shrink:0;display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:11.5px;font-weight:900;color:#fff;cursor:pointer;background:linear-gradient(135deg,#d62976,#fa7e1e);border:none;border-radius:999px;padding:7px 15px;box-shadow:0 6px 18px -6px rgba(214,41,118,.75);transition:transform .15s ease,box-shadow .15s ease}'+'.pc-story:hover{transform:translateY(-1px);box-shadow:0 9px 24px -6px rgba(250,126,30,.8)}'+'.pc-story:disabled{opacity:.65;cursor:progress;transform:none}'+'.pc-story svg{width:13px;height:13px;fill:currentColor}'+
  '.pc-pop .close{position:sticky;top:0;float:left;margin:0 0 0 4px;width:34px;height:34px;border-radius:12px;border:1px solid rgba(201,162,75,.3);background:rgba(5,13,9,.7);color:#e3c98f;font-size:17px;cursor:pointer;line-height:1}'+
  /* podium — same composition as the panel: 2nd | 1st | 3rd with medal, avatar, name, points, rank pill */
  '.pc-podium{display:flex;align-items:flex-end;justify-content:center;gap:14px;padding:6px 6px 8px}'+
  '.pc-podium .step{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0;flex:1;max-width:170px}'+
  '.pc-podium .medal .pc-medal{width:40px;height:40px}'+
  /* MEDALS_V1 — .medal خودش <span class="pc-medal"> برند است؛ اندازهٔ ثابت می‌خواهد
     وگرنه ارتفاعش از font-size می‌آید و صفر/بی‌تصویر می‌شود. */
  /* نکته: font-size صفر نگذار — اندازهٔ .pc-medal با em است و صفر می‌شود (مدال نامرئی) */
  '.pc-podium .medal{width:40px;height:40px;font-size:40px;line-height:0;flex:0 0 auto;'+
  'background-size:contain;background-repeat:no-repeat;background-position:center;'+
  'filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}'+
  '.pc-podium .avatar{width:58px;height:58px;border-radius:50%;object-fit:cover;border:3px solid #c9a24b55;background:#12271e}'+
  '.pc-podium .step.first .avatar{width:74px;height:74px;border-color:#d4af37}'+
  '.pc-podium .base{width:100%;border-radius:14px 14px 0 0;background:linear-gradient(180deg,rgba(201,162,75,.22),rgba(201,162,75,.05));border:1px solid rgba(201,162,75,.28);border-bottom:none;text-align:center;padding:10px 6px 12px}'+
  '.pc-podium .step.first .base{background:linear-gradient(180deg,rgba(212,175,55,.34),rgba(201,162,75,.08))}'+
  '.pc-podium .pname{font-size:12.5px;font-weight:900;color:#f2ecdd;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.pc-podium .ppts{font-size:11px;font-weight:800;color:#e3c98f;margin-top:2px}'+
  '.pc-podium .rank-pill{display:inline-block;margin-top:5px;font-size:9.5px;font-weight:800;border-radius:999px;padding:2px 9px;border:1px solid}'+
  '.pc-pop .meta{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 14px}'+
  '.pc-pop .meta span{font-size:11px;color:#93aa9c;border:1px solid rgba(201,162,75,.18);border-radius:999px;padding:4px 11px}'+
  /* calendar — رسپشن look */
  '.pc-cal-months{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}'+
  '.pc-cal-months button{font:inherit;font-size:10.5px;font-weight:700;color:#cfe3dd;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.13);border-radius:9px;padding:5px 10px;cursor:pointer}'+
  '.pc-cal-months button.on{background:rgba(201,162,75,.9);color:#050d09;border-color:#c9a24b}'+
  '.pc-calrow{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.028);border-radius:13px;padding:10px 12px;margin-bottom:8px}'+
  '.pc-calrow.past{opacity:.58}'+
  '.pc-calrow .pnm{display:flex;gap:9px;align-items:flex-start;min-width:0;font-size:12.5px;font-weight:800;color:#f8fafc}'+
  '.pc-calrow .pnm .tx{min-width:0}'+
  '.pc-calrow .ckind{display:inline-block;margin-inline-start:6px;font-size:9.5px;font-weight:700;color:#cfe3dd;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);padding:1px 7px;border-radius:7px;vertical-align:middle}'+
  '.pc-calrow .cex{display:block;font-size:10px;color:rgba(248,250,252,.55);font-weight:500;margin-top:2px}'+
  '.pc-calrow .cd{display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:11.5px;font-weight:800;white-space:nowrap}'+
  '.pc-calrow .cst{font-size:9px;font-weight:800;padding:1px 8px;border-radius:7px}'+
  '.pc-calrow .cst.done{background:rgba(110,231,183,.15);color:#6ee7b7;border:1px solid rgba(110,231,183,.35)}'+
  '.pc-calrow .cst.soon{background:rgba(125,211,252,.15);color:#7dd3fc;border:1px solid rgba(125,211,252,.35)}'+
  '.pc-pop .empty{padding:26px 10px;text-align:center;color:#93aa9c;font-size:12.5px;line-height:2.1}'+
  '@media(max-width:560px){.pc-pop .panel{padding:16px 14px 14px}.pc-podium{gap:8px}.pc-podium .base{padding:8px 4px 10px}}';
  document.head.appendChild(el);
 }
 function shell(inner,wide){
  style();
  const old=document.getElementById('pc-season-pop');if(old)old.remove();
  const root=document.createElement('div');
  root.className='pc-pop';root.id='pc-season-pop';
  root.innerHTML='<div class="panel'+(wide?' wide':'')+'" role="dialog" aria-modal="true">'+inner+'</div>';
  root.addEventListener('click',e=>{if(e.target===root)close();});
  document.body.appendChild(root);
  document.body.style.overflow='hidden';
  const c=root.querySelector('.close');
  if(c)c.onclick=close;
  return root;
 }
 function close(){
  const root=document.getElementById('pc-season-pop');
  if(root)root.remove();
  document.body.style.overflow='';
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
 function settings(){try{return api.settings()||{};}catch(e){return {};}}
/* ══════════════ استوری ۱۰۸۰×۱۹۲۰ — همان تمپلیت پنل آکادمی ══════════════
   PC_SITE_STORY_V1 • پورت‌شده از source/js/app.js پنل، بدون تغییر در چیدمان.
   تفاوت‌ها: آواتار از دادهٔ منتشرشده (data-URI) به‌جای avatar(pid)،
   و برند از تنظیمات سایت به‌جای GA_BRAND. */
 const STORY_W=1080, STORY_H=1920;
 function brandOf(){
  const b={};
  try{ const s=settings(); Object.assign(b,(s&&s.brand)||{}); }catch(e){}
  /* نامزدهای لوگو به ترتیب اولویت: WebP سبک‌تر است و همان تصویر جی‌پی‌جی را دارد */
  const cand=[];
  const push=v=>{const s=String(v||'');if(s&&cand.indexOf(s)<0)cand.push(s);};
  push(String(b.logoHd||'').replace(/\.jpe?g$/i,'.webp'));
  push(b.logoHd);
  push('/images/academy-logo-hd.webp');
  push(String(b.logo||'').replace(/\.jpe?g$/i,'.webp'));
  push(b.logo);
  push('/images/academy-logo.webp');
  return {
   fa:b.faName||'آکادمی گلف پات کلاب',
   en:b.enName||'Putt Club Golf Academy',
   logo:cand[0]||'/images/academy-logo.webp',
   logos:cand,
   host:(location.hostname||'puttclub.ir').replace(/^www\./,''),
   ig:String(b.instagram||'puttclub').replace(/^@/,'')
  };
 }
 function storyBtnHTML(){
  return '<button type="button" class="pc-story" id="pc-story-btn" title="خروجی عکس ۱۰۸۰×۱۹۲۰ آمادهٔ استوری اینستاگرام">'+
   '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h10a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm0 2a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H7Zm5 12.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM12 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/></svg>'+
   '📱 استوری</button>';
 }
 function showStoryPreview(blob,fname){
  const url=URL.createObjectURL(blob);
  let pr=document.getElementById('pc-story-preview');
  if(!pr){pr=document.createElement('div');pr.id='pc-story-preview';document.body.appendChild(pr);}
  pr.style.cssText='position:fixed;inset:0;z-index:130;direction:rtl;background:rgba(3,7,12,.93);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:14px';
  pr.innerHTML='<div style="text-align:center;max-width:400px;width:100%">'+
   '<img src="'+url+'" alt="استوری" style="width:100%;max-height:70vh;object-fit:contain;border-radius:18px;border:2px solid rgba(212,175,55,.55);box-shadow:0 14px 60px rgba(0,0,0,.6)">'+
   '<div style="color:#cdd7e1;font-size:12.5px;line-height:2;margin:12px 4px">📥 عکس ۱۰۸۰×۱۹۲۰ ساخته شد — اگر خودکار دانلود نشد، روی تصویر <b>لمس طولانی → Add to Photos</b> بزن؛ بعد اینستاگرام ← استوری ← انتخاب عکس</div>'+
   '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'+
   '<a id="pc-spv-dl" href="'+url+'" download="'+fname+'" style="background:linear-gradient(135deg,#d4af37,#b08a28);color:#1a1407;font-weight:900;text-decoration:none;padding:10px 22px;border-radius:12px;display:inline-block;font-size:13px">⬇ دانلود عکس</a>'+
   '<button type="button" id="pc-spv-share" style="background:linear-gradient(135deg,#d62976,#fa7e1e);color:#fff;border:none;font:inherit;font-weight:900;padding:10px 22px;border-radius:12px;font-size:13px;cursor:pointer">📤 اشتراک (مستقیم استوری)</button>'+
   '<button type="button" id="pc-spv-x" style="background:rgba(255,255,255,.08);color:#e9eff6;border:1px solid rgba(255,255,255,.18);font:inherit;padding:10px 22px;border-radius:12px;font-size:13px;cursor:pointer">بستن</button></div></div>';
  const x=document.getElementById('pc-spv-x'); if(x)x.onclick=()=>{pr.style.display='none';};
  const sh=document.getElementById('pc-spv-share');
  if(sh)sh.onclick=()=>{
   try{
    const f=new File([blob],fname,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[f]})) navigator.share({files:[f],title:fname}).catch(()=>{});
    else if(navigator.share) navigator.share({title:fname}).catch(()=>{});
    else alert('اشتراک مستقیم در این مرورگر پشتیبانی نمی‌شود — از «دانلود عکس» استفاده کنید.');
   }catch(e){}
  };
 }
 /* موتور رندر — همان کد پنل */
 function igStory(btn,fname,paint,bgSrc){
  const old=btn?btn.innerHTML:'';
  const finish=()=>{if(btn){btn.disabled=false;btn.innerHTML=old;}};
  if(btn){btn.disabled=true;btn.innerHTML='⏳ در حال ساخت…';}
  const W=STORY_W,H=STORY_H,cvs=document.createElement('canvas');
  cvs.width=W;cvs.height=H;
  const c=(function(x){
   try{
    ['createLinearGradient','createRadialGradient','createConicGradient','createPattern'].forEach(k=>{
     const o=x[k]; if(typeof o!=='function'){x[k]=()=>({addColorStop:()=>{}});return;}
     x[k]=function(){try{return o.apply(x,arguments);}catch(e){return {addColorStop:()=>{}};}};
    });
   }catch(e){}
   return x;
  })(cvs.getContext('2d'));
  const GOLD='#d4af37',GL='#f3d779',FG='#e9eff6',MUT='#9aa7b5';
  const F=(w2,px)=>{c.font=w2+' '+px+'px Vazirmatn, Tahoma, sans-serif';};
  const rrect=(x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();};
  /* در موتور ضعیف، direction/measureText پشتیبانی‌نشده نباید کل paint را بکشد */
  const txt=(t2,x,y,w2,px,col,align,maxW)=>{t2=String(t2==null?'':t2);let s2=px;
   try{F(w2,s2);if(maxW){while(s2>13&&c.measureText(t2).width>maxW){s2-=2;F(w2,s2);}}}catch(e){}
   try{c.fillStyle=col;c.textAlign=align||'center';c.textBaseline='alphabetic';c.direction='rtl';c.fillText(t2,x,y);}
   catch(e){try{c.fillStyle=col;c.fillText(t2,x,y);}catch(e2){}}};
  /* STORY_BG_UNIFIED — همان پس‌زمینهٔ سبز V13 پنل، برای یکدستی با استوری تقویم */
  const paintTopBar=()=>{
   try{
    const t2=c.createLinearGradient(0,0,W,0);
    t2.addColorStop(0,'#7a5f17');t2.addColorStop(.25,'#d4af37');
    t2.addColorStop(.5,'#f7e7ac');t2.addColorStop(.75,'#d4af37');t2.addColorStop(1,'#7a5f17');
    c.fillStyle=t2;c.fillRect(0,0,W,14);
   }catch(e){c.fillStyle='#c9a227';c.fillRect(0,0,W,14);}
  };
  const paintUnifiedBg=(img)=>{
   if(img){try{c.drawImage(img,0,0,W,H);return;}catch(e){}}
   try{
    const g=c.createLinearGradient(0,0,W*.35,H);
    g.addColorStop(0,'#04140c');g.addColorStop(.5,'#07200f');g.addColorStop(1,'#020a06');
    c.fillStyle=g;c.fillRect(0,0,W,H);
   }catch(e){c.fillStyle='#05170e';c.fillRect(0,0,W,H);}
   const rg=(x,y,r,a)=>{
    try{const rr=c.createRadialGradient(x,y,0,x,y,r);rr.addColorStop(0,'rgba(228,168,30,'+a+')');rr.addColorStop(1,'rgba(228,168,30,0)');c.fillStyle=rr;c.fillRect(x-r,y-r,r*2,r*2);}
    catch(e){c.fillStyle='rgba(228,168,30,'+(a*.35)+')';c.beginPath();c.arc(x,y,r*.6,0,7);c.fill();}
   };
   rg(930,160,460,.20);rg(120,1760,500,.16);rg(540,980,760,.07);
  };
  paintUnifiedBg(null);paintTopBar();
  const helpers={W,H,GOLD,GL,FG,MUT,F,rrect,txt,c};
  const brand=brandOf();
  const done=()=>{
   const fy=H-118;
   /* STORY_FOOTER — همان فوتر طلایی گرم استوری تقویم */
   try{
    const gr=c.createLinearGradient(292,0,788,0);
    gr.addColorStop(0,'rgba(226,184,52,0)');gr.addColorStop(.3,'rgba(226,184,52,1)');
    gr.addColorStop(.7,'rgba(226,184,52,1)');gr.addColorStop(1,'rgba(226,184,52,0)');
    c.save();c.shadowColor='rgba(228,168,30,.55)';c.shadowBlur=12;
    c.fillStyle=gr;c.fillRect(292,fy-44,496,2);c.restore();
   }catch(e){c.fillStyle='rgba(226,184,52,.8)';c.fillRect(292,fy-44,496,2);}
   try{
    F('900',44);
    const lg=c.createLinearGradient(0,fy-30,0,fy+14);
    lg.addColorStop(0,'#ecc66c');lg.addColorStop(1,'#aa842e');
    c.save();c.shadowColor='rgba(228,168,30,.6)';c.shadowBlur=14;
    c.textAlign='center';c.textBaseline='alphabetic';
    c.fillStyle=lg;c.fillText(brand.host,W/2,fy+12);c.restore();
   }catch(e){txt(brand.host,W/2,fy+12,'900',44,'#ecc66c');}
   /* BIDI_HANDLE — «@» باید سمت چپ نام لاتین بماند (LRI/PDI) */
   txt('اینستاگرام  \u2066@'+brand.ig+'\u2069',W/2,fy+62,'500',26,'#e9eef0','center',960);
   cvs.toBlob(b=>{showStoryPreview(b,fname);finish();},'image/png');
  };
  const run=()=>{Promise.resolve(paint(helpers)).then(()=>done()).catch(()=>done());};
  const img=new Image();
  let drew=false, logoPic=null;
  /* پس‌زمینهٔ V13 — باید قبل از لوگو و محتوا کشیده شود */
  let bgImg=null,bgReady=false;
  try{
   const bgi=new Image();
   bgi.onload=()=>{bgImg=bgi;bgReady=true;};
   /* هر استوری می‌تواند بک اختصاصی خودش را بدهد؛ پیش‌فرض همان بک تقویم */
   bgi.src=bgSrc||'assets/story_bg.webp';
  }catch(e){}
  const afterLogo=()=>{
   /* STORY_HEADER_V13 — همان هدر تقویم/سکو: هالهٔ طلایی + حلقه + طلای سه‌سطحی */
   if(window.STORY_V13){try{window.STORY_V13.logo(c,W,logoPic,W/2,152,70);}catch(e){}}
   else{c.save();c.beginPath();c.arc(W/2,172,82,0,7);c.lineWidth=6;c.strokeStyle=GOLD;c.stroke();c.restore();}
   const gt=(t2,x,y,w2,px,top,bot,align)=>{
    t2=String(t2==null?'':t2);F(w2,px);
    try{c.textAlign=align||'center';c.textBaseline='alphabetic';c.direction='rtl';}catch(e){}
    let asc=px*.8,desc=px*.2;
    try{const m=c.measureText(t2);if(m&&isFinite(m.actualBoundingBoxAscent))asc=m.actualBoundingBoxAscent||asc;
        if(m&&isFinite(m.actualBoundingBoxDescent))desc=m.actualBoundingBoxDescent||desc;}catch(e){}
    let paint2=top;
    try{const lg2=c.createLinearGradient(0,y-asc,0,y+desc);lg2.addColorStop(0,top);lg2.addColorStop(1,bot);paint2=lg2;}
    catch(e){paint2=top;}
    try{c.fillStyle=paint2;c.fillText(t2,x,y);}catch(e){c.fillStyle=top;c.fillText(t2,x,y);}
   };
   gt(brand.fa,W/2,286,'900',50,'#fce89e','#ccac52');
   gt(brand.en.toUpperCase().split('').join(' '),W/2,324,'500',19,'#f4da82','#c4a040');
   if(window.STORY_V13){try{window.STORY_V13.rule(c,176,904,344,2);}catch(e){}}
   else{c.strokeStyle='rgba(212,175,55,.45)';c.lineWidth=2;c.beginPath();c.moveTo(240,386);c.lineTo(W-240,386);c.stroke();}
   run();
  };
  img.onload=()=>{if(drew)return;drew=true;logoPic=img;
   /* BUGFIX (سایت): اگر پس‌زمینه دیر می‌رسید، قبلاً کوتاه صبر می‌کرد ولی در نهایت
      ممکن بود بدون bg ادامه دهد. حالا همیشه paintUnifiedBg کشیده می‌شود
      (تصویر اثر یا گرادیان V13 به‌عنوان پشتیبان). */
   try{paintUnifiedBg(bgReady?bgImg:null);paintTopBar();}catch(e){}
   drawLogo();
   function drawLogo(){
   c.save();c.beginPath();c.arc(W/2,172,76,0,7);c.clip();
   try{c.drawImage(img,W/2-76,172-76,152,152);}catch(e){}
   c.restore();afterLogo();}};
  /* اگر یک نامزد لوگو بار نشد، بعدی را امتحان کن؛ در نهایت بدون لوگو ادامه بده */
  let li=0;
  img.onerror=()=>{
   if(drew)return;
   li++;
   if(brand.logos&&li<brand.logos.length){img.src=brand.logos[li];return;}
   drew=true;afterLogo();
  };
  /* فونت را قبل از رسم صبر کن تا تایپوگرافی دقیقاً مثل پنل باشد */
  const startDraw=()=>{img.src=brand.logo;};
  const fr=(document.fonts&&document.fonts.ready)?document.fonts.ready.catch(()=>{}):Promise.resolve();
  fr.then(startDraw,startDraw);
 }
 /* نقاشی سکو — دقیقاً چیدمان پنل: چپ ۳، وسط ۱، راست ۲ */
 /* سکوی قهرمانی استوری — PORT پنل (app.js STORY_PODIUM_V13) تا هر دو خروجی یکی باشند:
    نوار اطلاعات فصل، پله‌های مات+شیشه، مدال برند، امتیاز بزرگ، سه ستون آمار.
    تفاوت عمدی فقط در منبع داده است (snapshot منتشرشده) نه در طراحی. */
 function podiumStory(btn,d,top){
  /* PODIUM_BG_V7 — بک اختصاصی سکوی قهرمانی (شب فینال فصل).
     بک تقویم دست‌نخورده می‌ماند؛ استوری تقویم bgSrc نمی‌دهد. */
  igStory(btn,'استوری-سکوی-قهرمانی.png',({W,H,GOLD,GL,FG,MUT,F,rrect,txt,c})=>{
   const V13=window.STORY_V13;
   const C={LINE:'#fff596',LINE2:'#facd52',RULE:'#e2b834',TXT_TOP:'#fce89e',TXT_BOT:'#ccac52',CREAM:'#f0e8d6'};
   /* متن گرادیان + هاله — عیناً همان gradText پنل */
   const gradText=(t2,x,y,w2,px,topC,botC,align,glowA,glowR)=>{
    t2=String(t2==null?'':t2);F(w2,px);
    try{c.textAlign=align||'center';}catch(e){}
    try{c.textBaseline='alphabetic';}catch(e){}
    try{c.direction='rtl';}catch(e){}
    try{t2=t2.replace(/[\u06F0-\u06F9]+/g,m=>'\u2066'+m+'\u2069');}catch(e){}
    let asc=px*.8,desc=px*.2;
    try{const m=c.measureText(t2);
        if(m&&isFinite(m.actualBoundingBoxAscent))asc=m.actualBoundingBoxAscent||asc;
        if(m&&isFinite(m.actualBoundingBoxDescent))desc=m.actualBoundingBoxDescent||desc;}catch(e){}
    let paint=topC;
    try{const lg2=c.createLinearGradient(0,y-asc,0,y+desc);lg2.addColorStop(0,topC);lg2.addColorStop(1,botC);paint=lg2;}
    catch(e){paint=topC;}
    if(glowR){
     try{c.save();c.shadowColor='rgba(228,168,30,'+(glowA==null?.85:glowA)+')';c.shadowBlur=glowR;
         c.fillStyle=paint;c.fillText(t2,x,y);c.restore();}
     catch(e){try{c.restore();}catch(e2){}}
    }
    try{c.fillStyle=paint;c.fillText(t2,x,y);}
    catch(e){c.fillStyle=GL;c.fillText(t2,x,y);}
   };
   const glassBox=(x0,y0,x1,y1,r)=>{
    if(V13){try{return V13.glass(c,rrect,x0,y0,x1,y1,r);}catch(e){}}
    rrect(x0,y0,x1-x0,y1-y0,r);c.fillStyle='rgba(3,15,9,.92)';c.fill();
    c.strokeStyle=C.LINE2;c.lineWidth=2;c.stroke();
   };
   const goldRule=(x0,x1,y,th)=>{
    if(V13){try{return V13.rule(c,x0,x1,y,th);}catch(e){}}
    c.fillStyle=C.RULE;c.fillRect(x0,y,x1-x0,th);
   };

   /* ═══ PODIUM_LIGHTS_V2 — فقط نورِ نشسته روی کارت‌ها ═══
      پرتوها و جام بخشی از بک v7 هستند؛ اینجا تنها بازتاب نور روی سطح هر
      کادر اضافه می‌شود تا کارت‌ها «زیر نورافکن» دیده شوند. */
   /* نور نشسته روی بالای یک کارت: هایلایت لبه + افت روشنایی روی وجه */
   const lightCardTop=(x,by,cw,a)=>{
    try{c.save();c.globalCompositeOperation='lighter';
      /* هایلایت لبهٔ بالایی */
      const eg=c.createLinearGradient(0,by-6,0,by+26);
      eg.addColorStop(0,'rgba(255,238,190,'+(a*1.1)+')');
      eg.addColorStop(1,'rgba(255,238,190,0)');
      c.fillStyle=eg;
      c.fillRect(x+14,by-6,cw-28,32);
      /* نور پخش‌شده روی وجه کارت */
      const fg=c.createRadialGradient(x+cw/2,by,10,x+cw/2,by,cw*.95);
      fg.addColorStop(0,'rgba(255,232,170,'+(a*.62)+')');
      fg.addColorStop(.55,'rgba(245,205,120,'+(a*.20)+')');
      fg.addColorStop(1,'rgba(226,184,52,0)');
      c.fillStyle=fg;
      c.fillRect(x,by,cw,260);
      c.restore();
    }catch(e){try{c.restore();}catch(e2){}}
   };

   /* ── عنوان ── «سکوی قهرمانی فصل ۱۴۰۵» در یک عبارت پیوسته با جهت RTL.
      قبلاً عرض متن سمت چپ محاسبه می‌شد و سال به ابتدای جمله می‌پرید؛ حالا
      کل رشته یکجا و راست‌چین کشیده می‌شود تا سال درست بعد از «فصل» بنشیند.
      خط زیرین («FedEx Style • ۱۴۰۵») حذف شده است. ── */
   const YEAR=fa(d.seasonYear||1405);
   const TITLE='سکوی قهرمانی فصل';
   try{
     /* جام سمت راستِ عبارت (شروع خواندن در RTL) با فاصلهٔ کافی */
     try{
       F('800',42);
       const twAll=c.measureText(TITLE+'\u2009'+YEAR).width||480;
       const gx=(W+twAll)/2+46;
       if(gx<W-34)PC_MEDALS.paintTrophy(c,1,gx,436,62,{shadow:true});
     }catch(e){}
     /* فاصلهٔ کم بین «فصل» و سال تا یک عبارت پیوسته دیده شود؛ اعداد فارسی
        داخل gradText با LRI/PDI ایزوله می‌شوند و فاصلهٔ اضافه نمی‌سازند. */
     gradText(TITLE+'\u2009'+YEAR,W/2,452,'800',42,C.TXT_TOP,C.TXT_BOT,'center',.55,15);
   }catch(e){}
   goldRule(292,788,484,2);

   /* ── نوار اطلاعات فصل ── */
   try{
     const SX0=108,SY0=596,SX1=W-108,SY1=712;
     glassBox(SX0,SY0,SX1,SY1,26);
     const held=+d.matchesHeld||0;
     const act=+d.playersActive||0;
     /* نوار اطلاعات بدون هیچ آیکن/ایموجی — فقط عدد و برچسب (به‌درخواست).
        عدد کمی بزرگ‌تر و بالاتر نشست تا جای خالی آیکن‌ها حس نشود. */
     const itemsF=[
       ['مسابقهٔ فصل',fa(held)],
       ['بازیکن فعال',fa(act)],
       ['سکوی برتر',fa(top.filter(Boolean).length)]
     ];
     /* RTL: آیتم اول (مسابقهٔ فصل) باید سمت راست نوار باشد و آیتم آخر چپ.
        قبلاً از چپ چیده می‌شد و ترتیب خواندن فارسی را می‌شکست. */
     itemsF.forEach((it,k)=>{
       const cxk=SX0+(SX1-SX0)*(0.83-k*0.33);
       gradText(it[1],cxk,SY0+72,'900',40,C.TXT_TOP,C.TXT_BOT,'center',.35,9);
       txt(it[0],cxk,SY0+102,'500',19,'#b9a97f','center');
     });
   }catch(e){}

   const visual=[top[2],top[0],top[1]];
   const cw=300,gap=26;
   const x0=(W-(cw*3+gap*2))/2;
   const FLOOR=1600;
   const HTS=[440,700,580];                       /* ارتفاع پله: ۳،۱،۲ */
   const medalCol=[['#f0c49a','#c67b3a','#8a4e1c'],['#ffe38a','#d4af37','#8c6e1d'],['#f4f7fb','#b8c2cc','#7d8792']];
   const medalIcon=[3,1,2];

   /* PODIUM_LIGHTS_V2 — بک v7 خودش پرتو و جام را دارد، پس اینجا پرتوی تازه
      رسم نمی‌کنیم. فقط نوری که واقعاً روی هر کارت می‌نشیند اضافه می‌شود. */
   return Promise.all(visual.map((r,i)=>new Promise(res=>{
     if(!r){res(null);return;}
     const im=new Image();
     im.onload=()=>res({r,im,i});
     im.onerror=()=>res({r,im:null,i});
     im.src=r.avatar||'';
     setTimeout(()=>res({r,im:null,i}),2500);
   }))).then(rows=>{
     /* ۱) پله‌ها — از بلندترین به کوتاه تا هم‌پوشانی درست باشد */
     [1,2,0].forEach(i=>{
       const item=rows[i];
       if(!item||!item.r)return;
       const r=item.r;
       const x=x0+i*(cw+gap);
       const bh=HTS[i];
       const by=FLOOR-bh;
       /* بدنهٔ مات، بعد شیشه رویش */
       /* بدنهٔ مات با آلفای کم — نور پرتوها از پشتش رد می‌شود و مثل شیشهٔ
          دودی واقعی دیده می‌شود، نه یک صفحهٔ کدر. */
       try{
         const solid=c.createLinearGradient(0,by,0,FLOOR);
         solid.addColorStop(0,'rgba(11,36,24,.80)');
         solid.addColorStop(.55,'rgba(7,26,17,.86)');
         solid.addColorStop(1,'rgba(4,15,9,.92)');
         rrect(x,by,cw,bh,24);c.fillStyle=solid;c.fill();
       }catch(e){rrect(x,by,cw,bh,24);c.fillStyle='rgba(6,23,14,.88)';c.fill();}
       glassBox(x,by,x+cw,FLOOR,24);
       /* ═══ نور روی همین کارت ═══ — کارت وسط زیر نورافکن مرکزی روشن‌تر است */
       lightCardTop(x,by,cw, i===1?0.55:0.34);
       /* ته‌رنگ رتبه */
       try{
         c.save();rrect(x,by,cw,bh,24);c.clip();
         const tg2=c.createLinearGradient(0,by,0,FLOOR);
         if(r.rank===1){tg2.addColorStop(0,'rgba(226,184,52,.26)');tg2.addColorStop(1,'rgba(226,184,52,.02)');}
         else if(r.rank===2){tg2.addColorStop(0,'rgba(200,208,218,.20)');tg2.addColorStop(1,'rgba(200,208,218,.02)');}
         else{tg2.addColorStop(0,'rgba(200,124,60,.22)');tg2.addColorStop(1,'rgba(200,124,60,.02)');}
         c.fillStyle=tg2;c.fillRect(x,by,cw,bh);c.restore();
       }catch(e){try{c.restore();}catch(e2){}}
     });

     /* ۲) آواتار + حلقه + مدال + متن */
     rows.forEach(item=>{
       if(!item||!item.r)return;
       const r=item.r,i=item.i;
       const x=x0+i*(cw+gap);
       const bh=HTS[i];
       const by=FLOOR-bh;
       const cx=x+cw/2;
       const mc=medalCol[i];
       const ring=r.rankColor||mc[1];
       const ar=64,ay=by;

       /* هالهٔ پشت آواتار */
       try{
         const halo=c.createRadialGradient(cx,ay,0,cx,ay,ar*2);
         halo.addColorStop(0,'rgba(198,163,74,.40)');halo.addColorStop(1,'rgba(198,163,74,0)');
         c.fillStyle=halo;c.fillRect(cx-ar*2,ay-ar*2,ar*4,ar*4);
       }catch(e){}
       c.beginPath();c.arc(cx,ay,ar+8,0,7);c.fillStyle='#061009';c.fill();
       if(item.im){
         c.save();c.beginPath();c.arc(cx,ay,ar,0,7);c.clip();
         try{c.drawImage(item.im,cx-ar,ay-ar,ar*2,ar*2);}catch(e){}
         c.restore();
       }else{
         c.save();c.beginPath();c.arc(cx,ay,ar,0,7);c.clip();
         c.fillStyle='#0d2418';c.fillRect(cx-ar,ay-ar,ar*2,ar*2);
         gradText(String(r.name||'؟').trim().charAt(0),cx,ay+22,'900',58,C.TXT_TOP,C.TXT_BOT,'center',.4,10);
         c.restore();
       }
       c.beginPath();c.arc(cx,ay,ar+5,0,7);c.strokeStyle=ring;c.lineWidth=5;c.stroke();

       /* مدال برند — با فاصلهٔ کافی از آواتار؛ قبلاً فقط ۲px فاصله داشت
          و به عکس چسبیده دیده می‌شد. */
       const my=ay-ar-64;
       try{PC_MEDALS.paint(c,r.rank,cx,my,84,{shadow:true});}
       catch(e){gradText(medalIcon[i],cx,my+12,'900',30,C.TXT_TOP,C.TXT_BOT,'center',0,0);}

       /* چیدمان نسبی به ارتفاع پله */
       const tTop=ay+ar+26;
       const avail=Math.max(180,FLOOR-tTop);
       const at=f=>tTop+avail*f;

       gradText(r.name,cx,at(0.11),'800',34,C.CREAM,'#cfc4a8','center',.35,9);
       gradText(fa(r.pts||0),cx,at(0.32),'900',76,C.TXT_TOP,C.TXT_BOT,'center',.55,18);
       gradText('امتیاز فصل',cx,at(0.38),'500',23,'#d9c9a4','center',0,0);
       /* پیل رتبه */
       const pillC=r.rankColor||mc[1];
       const pillTxt=r.rankText||('رتبهٔ '+fa(r.rank));
       try{
         const pw=Math.min(cw-44,172),ph=40,pcy=at(0.50);
         c.fillStyle=pillC+'33';c.strokeStyle=pillC+'aa';c.lineWidth=2;
         rrect(cx-pw/2,pcy-ph/2,pw,ph,20);c.fill();c.stroke();
         txt(pillTxt,cx,pcy+8,'800',20,pillC,'center',pw-16);
       }catch(e){}
       /* سه ستون آمار — اگر هیچ‌کدام منتشر نشده باشد، بلوک کامل (خط + ستون‌ها)
          پنهان می‌شود تا کارت با سه خط تیرهٔ خالی دیده نشود. به‌محض اینکه پنل
          snapshot تازه را با آمار منتشر کند، همین بلوک خودش برمی‌گردد. */
       const hasStats=(r.matches!=null||r.win!=null||r.avg!=null);
       if(hasStats){
         const syTop=at(0.62);
         try{
           c.strokeStyle='rgba(226,184,52,.28)';c.lineWidth=2;
           c.beginPath();c.moveTo(x+26,syTop);c.lineTo(x+cw-26,syTop);c.stroke();
         }catch(e){}
         const nOr=v=>(v==null?'—':fa(v));
         [['مسابقه',nOr(r.matches)],['برد',nOr(r.win)],['میانگین',nOr(r.avg)]].forEach((st,k)=>{
           const sx2=x+cw*(0.17+k*0.33);
           gradText(st[1],sx2,at(0.78),'800',30,C.TXT_TOP,C.TXT_BOT,'center',.22,0);
           txt(st[0],sx2,at(0.87),'500',18,'#b9a97f','center');
         });
       }
       /* شمارهٔ بزرگ پله در گوشه — در نبود آمار کمرنگ‌تر تا تنها نماند */
       try{
         c.save();c.globalAlpha=hasStats?.13:.075;
         txt(fa(r.rank),x+cw-44,FLOOR-30,'900',96,mc[1],'center');
         c.restore();
       }catch(e){try{c.restore();}catch(e2){}}
     });
   });
  }, 'assets/podium_bg_v7.webp');
 }
 function wireStory(root,d,top){
  const b=root.querySelector('#pc-story-btn');
  if(b)b.onclick=()=>podiumStory(b,d,top);
 }

 function openPodium(){
  const d=settings().seasonPodium||{};
  const top=Array.isArray(d.top)?d.top.slice(0,3):[];
  const head='<button type="button" class="close" aria-label="بستن">×</button>'+
   '<div class="hd">'+TR_ICON+'<div><h3>سکوی قهرمانی فصل</h3><div class="sub">فصل '+fa(d.seasonYear||1405)+' • '+fa(d.matchesHeld||0)+' مسابقه برگزارشده • '+fa(d.playersActive||0)+' بازیکن فعال</div></div>'+storyBtnHTML()+'</div>';
  let body;
  if(!top.length){
   body='<div class="empty">هنوز نتیجه‌ای برای فصل '+fa(d.seasonYear||1405)+' منتشر نشده است.<br>نتایج از پنل آکادمی منتشر می‌شود.</div>';
  }else{
   const order=[1,0,2]; /* چیدمان مثل پنل: چپ ۳، وسط ۱، راست ۲ */
   const hs=[62,100,40];
   const cols=order.map((idx,pos)=>{
    const r=top[idx];if(!r)return'';
    const first=idx===0;
    const pill=r.rankColor?' style="background:' + esc(r.rankColor) + '22;color:' + esc(r.rankColor) + ';border-color:' + esc(r.rankColor) + '55"':'';
    return '<div class="step'+(first?' first':'')+'">'+
     '<div class="medal">'+(window.PC_MEDALS?PC_MEDALS.html(idx+1):['🥇','🥈','🥉'][idx])+'</div>'+
     '<img class="avatar" src="'+esc(r.avatar||'/images/academy-logo.webp')+'" alt="">'+
     '<div class="base" style="height:'+(hs[pos]+58)+'px">'+
     '<div class="pname">'+esc(r.name||'—')+'</div>'+
     '<div class="ppts">'+fa(r.pts||0)+' امتیاز</div>'+
     (r.rankText?'<span class="rank-pill"'+pill+'>'+esc(r.rankText)+'</span>':'')+
     '</div></div>';
   }).join('');
   body='<div class="pc-podium">'+cols+'</div>';
  }
  const root=shell(head+body);
  wireStory(root,d,top);
 }
 function openCalendar(){
  const d=settings().seasonCalendar||{};
  const events=Array.isArray(d.events)?d.events:[];
  /* current Jalali month (compact Gregorian→Jalali) */
  let month=0;
  try{
   const now=new Date();
   const g_d_m=[0,31,59,90,120,151,181,212,243,273,304,334];
   let gy=now.getFullYear(),gm=now.getMonth()+1,gd=now.getDate();
   let jy=(gy<=1600)?0:979;gy-=(gy<=1600)?621:1600;
   const gy2=(gm>2)?(gy+1):gy;
   let days=(365*gy)+Math.floor((gy2+3)/4)-Math.floor((gy2+99)/100)+Math.floor((gy2+399)/400)-80+gd+g_d_m[gm-1];
   jy+=33*Math.floor(days/12053);days%=12053;
   jy+=4*Math.floor(days/1461);days%=1461;
   if(days>365){jy+=Math.floor((days-1)/365);days=(days-1)%365;}
   month=((days<186)?1+Math.floor(days/31):7+Math.floor((days-186)/30))-1;
  }catch(e){}
  const head='<button type="button" class="close" aria-label="بستن">×</button>'+
   '<div class="hd"><span class="ic">📅</span><div><h3>تقویم آکادمی — فصل '+fa(d.seasonYear||1405)+'</h3><div class="sub">مسابقات · دوره‌ها · اردوها · تمرین‌ها</div></div></div>';
  const months='<div class="pc-cal-months">'+MONTHS.map((m,i)=>'<button type="button" data-pc-m="'+i+'" class="'+(i===month?'on':'')+'">'+m+'</button>').join('')+'</div>';
  const rowsFor=mm=>{
   const rows=events.filter(x=>+x.jm===mm+1);
   if(!rows.length)return'<div class="empty">رویدادی در ماه «'+MONTHS[mm]+'» ثبت نشده است.</div>';
   return rows.map(x=>'<div class="pc-calrow'+(x.past?' past':'')+'">'+
    '<span class="pnm"><span>'+iconOf(x.icon)+'</span><span class="tx">'+esc(x.name||'رویداد')+' <span class="ckind">'+esc(x.kind||'')+'</span>'+(x.extra?'<span class="cex">'+esc(x.extra)+'</span>':'')+'</span></span>'+
    '<span class="cd">'+fa(x.jd||'')+' '+MONTHS[mm]+'<span class="cst '+(x.past?'done':'soon')+'">'+(x.past?'✓ برگزار شد':'آینده')+'</span></span></div>').join('');
  };
  /* متن پانویس تقویم به‌درخواست حذف شد؛ فقط خود رویدادها می‌مانند. */
  const root=shell(head+months+'<div data-pc-rows>'+rowsFor(month)+'</div>',true);
  root.querySelectorAll('[data-pc-m]').forEach(b=>{
   b.onclick=()=>{
    root.querySelectorAll('[data-pc-m]').forEach(x=>x.classList.remove('on'));
    b.classList.add('on');
    root.querySelector('[data-pc-rows]').innerHTML=rowsFor(+b.dataset.pcM);
   };
  });
 }
 /* Cards are React-rendered; intercept the click before React's router runs. */
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-season-popup]');
  if(!b)return;
  e.preventDefault();e.stopPropagation();
  if(e.stopImmediatePropagation)e.stopImmediatePropagation();
  if(b.dataset.seasonPopup==='calendar')openCalendar();else openPodium();
 },true);
 /* تست‌پذیری: خروجی استوری بدون باز کردن پاپ‌آپ قابل ساخت باشد (مثل APP._test پنل) */
 try{window.PC_SEASON_TEST={podiumStory,openPodium};}catch(e){}
 /* Fresh publish while a popup is open → rebuild it on next open (just close). */
 if(api.subscribe)api.subscribe(()=>{close();});
})();
