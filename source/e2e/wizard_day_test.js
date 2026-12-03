/* تست DAY_PICK_V2 + CARD_DAY_GUARD_V1 روی منطق استخراج‌شده */
const fs=require('fs');
const src=fs.readFileSync('/home/user/work/ga/source/js/mgmt.js','utf8');
let pass=0,fail=0;
const t=(n,c)=>{ c?pass++:fail++; console.log((c?'  PASS  ':'  FAIL  ')+n); };

// شبیه‌سازی حافظه
const LS={}; const localStorage={getItem:k=>LS[k]??null,setItem:(k,v)=>{LS[k]=String(v)},removeItem:k=>{delete LS[k]}};

// منطق rememberedDay
const DAYPICK_KEY='ga_wizard_day_1011';
function rememberedDay(daysLen){
  let v=null; try{v=JSON.parse(localStorage.getItem(DAYPICK_KEY)||'null')}catch(e){}
  if(typeof v==='number'&&v>=0&&v<daysLen) return v;
  return 0;
}
t('بدون انتخاب قبلی ⇒ روز اول', rememberedDay(2)===0);
localStorage.setItem(DAYPICK_KEY,'1');
t('انتخاب روز ۲ ذخیره شده ⇒ همان برمی‌گردد', rememberedDay(2)===1);
t('مسابقهٔ تک‌روزه تحت تأثیر نیست', rememberedDay(1)===0);
localStorage.setItem(DAYPICK_KEY,'9');
t('مقدار نامعتبر ⇒ بازگشت به صفر', rememberedDay(2)===0);

// منطق suggestedDay
function suggestedDay(draft, daysLen){
  const filled=i=>Object.keys(draft).some(k=>{
    if(k==='__meta'||!draft[k])return false;
    return Object.keys(((draft[k].days||{})[i]||{}).holes||{}).length>0;});
  for(let i=0;i<daysLen;i++) if(!filled(i)) return i;
  return daysLen-1;
}
t('هیچ داده‌ای نیست ⇒ روز ۱', suggestedDay({},2)===0);
t('روز ۱ پر است، روز ۲ خالی ⇒ روز ۲', suggestedDay({'11':{days:{'0':{holes:{1:{s:5}}}}}},2)===1);
t('هر دو پر ⇒ روز آخر', suggestedDay({'11':{days:{'0':{holes:{1:{s:5}}},'1':{holes:{1:{s:4}}}}}},2)===1);

// منطق CARD_DAY_GUARD_V1
function guard(holes, dayHoleIds){
  const set={}; dayHoleIds.forEach(h=>set[String(h)]=1);
  const out={};
  Object.entries(holes).forEach(([h,e])=>{ if(!set[String(h)])return; out[h]=e.s+(e.pen||0); });
  return out;
}
const day2=[1,2,3,4,5,6,7,8,9];
t('میدان‌های روز دیگر حذف می‌شوند', Object.keys(guard({1:{s:5},10:{s:4},18:{s:3}},day2)).length===1);
t('همهٔ میدان‌های همان روز می‌مانند', Object.keys(guard({1:{s:5},5:{s:4},9:{s:3}},day2)).length===3);
t('اگر فقط میدان بیگانه باشد ⇒ کارت خالی', Object.keys(guard({10:{s:4}},day2)).length===0);

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail?1:0);
