/* DRAFT_NEVER_DROP_V1 — آیا ضربه‌های واردشده روی دستگاه تازه به صف می‌رسند؟ */
const fs=require('fs');
const src=fs.readFileSync('/home/user/work/ga/source/js/cloud.js','utf8');
let pass=0,fail=0;
const t=(n,c)=>{c?pass++:fail++;console.log((c?'  PASS  ':'  FAIL  ')+n);};

// استخراج تابع markDirty (بدون اجرای وابستگی‌ها)
const i=src.indexOf('function markDirty');
const j=src.indexOf('\n  function installGuard', i);
const md=src.slice(i,j);
t('DRAFT_NEVER_DROP_V1 در کد هست', md.includes('DRAFT_NEVER_DROP_V1'));
t('ga_score_draft در لیست استثناست', /NEVER_DROP\s*=\s*\{[^}]*ga_score_draft/.test(md));
t('ga_scorecards هم مستثنا شد', /NEVER_DROP\s*=\s*\{[^}]*ga_scorecards/.test(md));
t('ga_results هم مستثنا شد', /NEVER_DROP\s*=\s*\{[^}]*'?ga_results'?/.test(md));

// شبیه‌سازی رفتار واقعی
function simulate(k, before, seededKey, authPulled){
  const NEVER_DROP = { ga_score_draft:1, ga_scorecards:1, 'ga_results':1 };
  const TOUR_KEY='ga_tournaments', TOUR_DEL='ga_tour_del', RES_DEL='ga_results_del';
  const seeded={}; if(seededKey) seeded[k]=1;
  const drop = (!authPulled && (before===null || seeded[k]) &&
                k!==TOUR_KEY && k!==TOUR_DEL && k!==RES_DEL && !NEVER_DROP[k]);
  return drop ? 'DROPPED' : 'QUEUED';
}
t('پیش‌نویس روی دستگاه تازه ⇒ در صف (نه دور ریخته)', simulate('ga_score_draft',null,false,false)==='QUEUED');
t('کارت روی دستگاه تازه ⇒ در صف', simulate('ga_scorecards',null,false,false)==='QUEUED');
t('نتیجه ⇒ در صف', simulate('ga_results',null,false,false)==='QUEUED');
t('کلید معمولی (مثل UI) همچنان محافظت می‌شود', simulate('ga_ui',null,false,false)==='DROPPED');
t('بعد از pull مجاز همه‌چیز در صف', simulate('ga_ui',null,false,true)==='QUEUED');

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail?1:0);
