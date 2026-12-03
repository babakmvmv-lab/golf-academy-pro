/* DRAFT_DAY_MERGE_V1 — پیاده‌سازی مستقلِ همان منطق برای تست */
function isObj(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }

function mergeDraftRecord(cur, inc){
  const out = JSON.parse(JSON.stringify(isObj(cur) ? cur : {}));
  for (const pid of Object.keys(inc)){
    const nv = inc[pid];
    if (pid === '__meta'){ out.__meta = Object.assign({}, out.__meta||{}, nv||{}); continue; }
    if (!isObj(nv)) continue;
    const ov = isObj(out[pid]) ? out[pid] : {};
    const merged = Object.assign({}, ov, nv);
    if (isObj(ov.days) || isObj(nv.days)){
      merged.days = Object.assign({}, isObj(ov.days)?ov.days:{});
      Object.keys(isObj(nv.days)?nv.days:{}).forEach(di => {
        const nd = nv.days[di]||{}, od = merged.days[di]||{};
        const nh = isObj(nd.holes)?nd.holes:{}, oh = isObj(od.holes)?od.holes:{};
        merged.days[di] = Object.assign({}, od, nd, { holes: Object.keys(nh).length ? Object.assign({}, oh, nh) : oh });
      });
    }
    if (isObj(ov.holes) || isObj(nv.holes)){
      const nh = isObj(nv.holes)?nv.holes:{}, oh = isObj(ov.holes)?ov.holes:{};
      merged.holes = Object.keys(nh).length ? Object.assign({}, oh, nh) : oh;
    }
    if (isObj(ov.finalDays) || isObj(nv.finalDays)){
      merged.finalDays = Object.assign({}, isObj(ov.finalDays)?ov.finalDays:{}, isObj(nv.finalDays)?nv.finalDays:{});
    }
    out[pid] = merged;
  }
  return out;
}
function mergeByTour(cur, inc, tombKeys, deep){
  if (!isObj(cur)) return isObj(inc) ? inc : cur;
  if (!isObj(inc)) return cur;
  const out = JSON.parse(JSON.stringify(cur));
  for (const tid of Object.keys(inc)){
    if (tombKeys[tid]){ delete out[tid]; continue; }
    const v = inc[tid];
    if (v == null || !isObj(v)) continue;
    out[tid] = deep ? mergeDraftRecord(out[tid], v) : v;
  }
  for (const tid of Object.keys(tombKeys)) delete out[tid];
  return out;
}

let pass=0, fail=0;
const t=(n,c)=>{ c?pass++:fail++; console.log((c?'  PASS  ':'  FAIL  ')+n); };

const A={'1011':{'2':{holes:{},final:false,days:{'0':{holes:{1:{s:5},2:{s:4}}}}}}};
const B={'1011':{'2':{holes:{},final:false,days:{'1':{holes:{1:{s:4},2:{s:3}}}}}}};

const d2 = mergeByTour(A,B,{},true)['1011']['2'].days;
t('روز ۱ دستگاه A حفظ شد', !!d2['0'] && Object.keys(d2['0'].holes).length===2);
t('روز ۲ دستگاه B اضافه شد', !!d2['1'] && Object.keys(d2['1'].holes).length===2);

const e2 = mergeByTour(B,A,{},true)['1011']['2'].days;
t('برعکس هم هر دو روز می‌مانند', !!e2['0'] && !!e2['1']);

const m3 = mergeByTour({'1011':{'2':{days:{'0':{holes:{1:{s:5},2:{s:4}}}}}}},
                       {'1011':{'2':{days:{'0':{holes:{1:{s:9}}}}}}}, {}, true)['1011']['2'].days['0'].holes;
t('حفرهٔ ۱ از نسخهٔ تازه', m3['1'].s===9);
t('حفرهٔ ۲ (غایب در تازه) حفظ شد', !!m3['2'] && m3['2'].s===4);

const m4 = mergeByTour({'1011':{__meta:{name:'x'}}},{'1011':{__meta:{startedAt:'t'}}},{},true);
t('__meta کامل می‌ماند', m4['1011'].__meta.name==='x' && m4['1011'].__meta.startedAt==='t');

const r5 = mergeByTour({'1011':{top:{'1':1}}},{'1011':{top:{'1':2}}},{},false);
t('نتایج همچنان جایگزین (رفتار قبلی)', r5['1011'].top['1']===2);

const m6 = mergeByTour(A, B, {}, true);
t('ساختار پیش‌نویس خراب نشد', isObj(m6['1011']['2']));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail?1:0);
