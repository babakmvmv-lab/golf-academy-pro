import { SEED } from "./seed.ts";
// Putt Club Rules Academy — private course/admin API and public certificate verifier.
// All attempts, cooldowns and scores are verified server-side; webcam is never uploaded.
import { createClient } from "jsr:@supabase/supabase-js@2";
const url=Deno.env.get("SUPABASE_URL")||"", key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"GET, POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...CORS,"Content-Type":"application/json"}});
const obj=(x:any)=>!!x&&typeof x==="object"&&!Array.isArray(x);
const preQuestionStuck=(a:any,now=Date.now())=>{if(a?.status!=="active"||!a.question_deadline||Date.parse(a.question_deadline)>now)return false;const answerCount=Array.isArray(a.answers)?a.answers.length:0;const cameraReady=Array.isArray(a.proctor_events)&&a.proctor_events.some((e:any)=>e?.event==="camera_ready");return answerCount===0&&!cameraReady;};
function shuffle<T>(a:T[]):T[]{const x=[...a];for(let i=x.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[x[i],x[j]]=[x[j],x[i]];}return x;}
async function identity(req:Request){
 const t=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"").trim(); if(!t) return null;
 const {data,error}=await db.auth.getUser(t); if(error||!data.user) return null;
 const uid=data.user.id;
 const [a,m]=await Promise.all([
  db.from("adminpanel_access").select("role,active").eq("user_id",uid).eq("active",true).maybeSingle(),
  db.from("ga_accounts").select("username,name,role,active,pid").eq("user_id",uid).eq("active",true).maybeSingle()
 ]);
 const admin=!!(a.data&&["owner","admin"].includes(a.data.role))||!!(m.data&&m.data.role==="admin");
 if(!admin&&!m.data) return null;
 return {uid,username:m.data?.username||data.user.email||"admin",name:m.data?.name||m.data?.username||"مدیر",admin};
}
async function config(){const {data,error}=await db.from("ga_rules_config").select("config,updated_at").eq("id",true).maybeSingle();if(error)throw error;return data;}
function coursesOf(row:any):any[]{const c=row?.config;if(Array.isArray(c?.courses))return c.courses;if(c&&Array.isArray(c.sections))return [c];return [];}
function getCourse(row:any,id:string):any|null{return coursesOf(row).find((x:any)=>String(x.id)===id)||null;}
function publicCourse(c:any){const v=structuredClone(c);v.questions=(v.questions||[]).map((q:any)=>{const x={...q};delete x.correctOptionId;return x;});return v;}
function courseProgress(raw:any,id:string){if(raw&&obj(raw.courses))return obj(raw.courses[id])?raw.courses[id]:{};if(raw&&raw.completedPages)return raw;return {}; }
function fail(e:any){const s=String(e?.message||e);return json({ok:false,error:s},/۲۴ ساعت|هفت روز|قبلاً|پیش از آزمون|قبلی|مجاز بعدی/i.test(s)?429:400);}
async function recordEvent(who:any,event:any){
 if(!who?.uid||!event?.event_type)return;
 const safeDetails=obj(event.details)?event.details:{};
 const {error}=await db.from("ga_rules_activity_events").insert({user_id:who.uid,username:String(who.username||"").slice(0,120),display_name:String(who.name||"").slice(0,120),course_id:event.course_id?String(event.course_id).slice(0,120):null,event_type:String(event.event_type).slice(0,48),section_id:event.section_id?String(event.section_id).slice(0,120):null,page_index:Number.isInteger(event.page_index)?event.page_index:null,attempt_id:event.attempt_id||null,details:safeDetails});
 if(error)console.error("academy activity log insert failed",error.message);
}
Deno.serve(async(req:Request)=>{
 let who:any=null, body:any={}, action="";
 const respond=async(payload:any,status=200)=>{
  if(payload?.ok===false&&who){await recordEvent(who,{course_id:body?.courseId,event_type:"operation_error",section_id:body?.sectionId,page_index:Number.isInteger(Number(body?.pageIndex))?Number(body.pageIndex):null,attempt_id:body?.attemptId,details:{action:action||"unknown",http_status:status,error:String(payload.error||"خطا").slice(0,500)}});}
  return json(payload,status);
 };
 if(req.method==="OPTIONS")return new Response("ok",{headers:CORS});
 try{
  if(req.method==="GET"){
   const u=new URL(req.url), action=u.searchParams.get("action");
   if(action!=="verify")return await respond({ok:false,error:"Use POST"},405);
   const id=u.searchParams.get("id")||"";if(!/^[0-9a-f-]{36}$/i.test(id))return await respond({ok:false,valid:false,error:"شناسهٔ گواهی نامعتبر است"},400);
   const {data,error}=await db.from("ga_rules_certificates").select("cert_id,course_id,holder_name,course_name,award_title,score,hours,display_fields,issue_type,award_type,issued_at,valid_until,revoked_at").eq("cert_id",id).maybeSingle();
   if(error)throw error;if(!data)return await respond({ok:true,valid:false,status:"not_found"});
   const valid=!data.revoked_at&&(!data.valid_until||new Date(data.valid_until).getTime()>Date.now());
   return await respond({ok:true,valid,status:data.revoked_at?"revoked":valid?"valid":"expired",holder:data.holder_name,course:data.course_name,awardTitle:data.award_title||null,score:data.score,hours:data.hours,displayFields:data.display_fields||{},issueType:data.issue_type||"exam",awardType:data.award_type||null,issuedAt:data.issued_at,validUntil:data.valid_until});
  }
  if(req.method!=="POST")return await respond({ok:false,error:"POST only"},405);
  const raw=await req.text();if(new TextEncoder().encode(raw).byteLength>2_000_000)return await respond({ok:false,error:"payload too large"},413);
  body=JSON.parse(raw);if(!obj(body))return await respond({ok:false,error:"invalid body"},400);
  who=await identity(req);if(!who)return await respond({ok:false,error:"ورود معتبر لازم است"},401);
  action=String(body.action||"");
  if(action==="get"){
   const row=await config();let courses=coursesOf(row);if(!courses.length&&who.admin)courses=[SEED];
   if(!courses.length)return await respond({ok:true,courses:[],progress:{},attempts:[],certificates:[]});
   const courseId=String(body.courseId||courses[0].id),selected=getCourse({config:{courses}},courseId)||courses[0];
   const [pr,at,cert,grants]=await Promise.all([
    db.from("ga_rules_progress").select("progress,updated_at").eq("user_id",who.uid).maybeSingle(),
    db.from("ga_rules_attempts").select("id,user_id,username,display_name,course_id,section_id,status,score,passed,started_at,finished_at,answers,proctor_events,question_ids,current_index,question_deadline").eq("user_id",who.uid).eq("course_id",courseId).order("started_at",{ascending:false}).limit(100),
    db.from("ga_rules_certificates").select("cert_id,attempt_id,course_id,holder_name,course_name,award_title,score,hours,display_fields,issue_type,award_type,issued_at,valid_until,revoked_at").eq("user_id",who.uid).order("issued_at",{ascending:false}).limit(20),
    db.from("ga_rules_retry_overrides").select("id,course_id,section_id,granted_at,reason").eq("user_id",who.uid).is("consumed_at",null).order("granted_at",{ascending:false})
   ]);if(pr.error||at.error||cert.error||grants.error)throw pr.error||at.error||cert.error||grants.error;
   return await respond({ok:true,courses:who.admin?courses:courses.map(publicCourse),courseId,updatedAt:row?.updated_at||null,draft:!row,progress:courseProgress(pr.data?.progress,courseId),attempts:at.data||[],certificates:cert.data||[],retryOverrides:grants.data||[]});
  }
  if(action==="activity"){
   const allowed=new Set(["course_opened","section_opened","exam_start_intent","client_error"]),eventType=String(body.eventType||"");
   if(!allowed.has(eventType))return await respond({ok:false,error:"رویداد نامعتبر"},400);
   const courseId=String(body.courseId||"");const row=await config();if(!getCourse(row,courseId))return await respond({ok:false,error:"دوره پیدا نشد"},404);
   const sectionId=body.sectionId?String(body.sectionId).slice(0,120):null;
   if(sectionId&&!getCourse(row,courseId).sections?.some((x:any)=>String(x.id)===sectionId)&&sectionId!=="final")return await respond({ok:false,error:"بخش پیدا نشد"},404);
   await recordEvent(who,{course_id:courseId,event_type:eventType==="client_error"?"operation_error":eventType,section_id:sectionId,details:eventType==="client_error"?{action:String(body.errorAction||"client").slice(0,80),source:"client",error:String(body.error||"خطا").slice(0,500)}:{}});return await respond({ok:true});
  }
  if(action==="config_save"){
   if(!who.admin)return await respond({ok:false,error:"فقط مدیر آموزش می‌تواند محتوا و تنظیمات را تغییر دهد"},403);
   const list=Array.isArray(body.courses)?body.courses:[];if(!list.length||list.length>50||list.some((c:any)=>!obj(c)||!c.id||!Array.isArray(c.sections)||!Array.isArray(c.questions)||c.questions.length>500))return await respond({ok:false,error:"ساختار دوره‌ها نامعتبر است"},400);
   const ids=new Set<string>();for(const c of list){if(ids.has(String(c.id)))return await respond({ok:false,error:"شناسهٔ دوره تکراری است"},400);ids.add(String(c.id));}
   const {error}=await db.from("ga_rules_config").upsert({id:true,config:{courses:list},updated_at:new Date().toISOString(),updated_by:who.uid},{onConflict:"id"});if(error)throw error;
   return await respond({ok:true,updatedAt:new Date().toISOString()});
  }
  if(action==="admin_activity"){
   if(!who.admin)return await respond({ok:false,error:"دسترسی مدیر لازم است"},403);
   const limit=Math.max(1,Math.min(1000,Number(body.limit)||750));
   const [ev,pr,accounts,grants]=await Promise.all([
    db.from("ga_rules_activity_events").select("id,user_id,username,display_name,course_id,event_type,section_id,page_index,attempt_id,details,created_at").order("created_at",{ascending:false}).limit(limit),
    db.from("ga_rules_progress").select("user_id,progress,updated_at").order("updated_at",{ascending:false}).limit(limit),
    db.from("ga_accounts").select("user_id,username,name,active").eq("active",true).limit(5000),
    db.from("ga_rules_retry_overrides").select("id,user_id,course_id,section_id,granted_by,reason,granted_at,consumed_at,attempt_id").order("granted_at",{ascending:false}).limit(1000)
   ]);
   if(ev.error||pr.error||accounts.error||grants.error)throw ev.error||pr.error||accounts.error||grants.error;
   return await respond({ok:true,events:ev.data||[],progress:pr.data||[],accounts:accounts.data||[],retryOverrides:grants.data||[]});
  }
  if(action==="admin_retry_grant"){
   if(!who.admin)return await respond({ok:false,error:"صدور مجوز آزمون فقط برای مدیر مجاز است"},403);
   const targetUserId=String(body.userId||""),courseId=String(body.courseId||""),sectionId=String(body.sectionId||""),reason=String(body.reason||"").trim();
   if(!/^[0-9a-f-]{36}$/i.test(targetUserId))return await respond({ok:false,error:"شناسهٔ عضو نامعتبر است"},400);
   if(reason.length<3||reason.length>500)return await respond({ok:false,error:"علت مجوز باید بین ۳ تا ۵۰۰ نویسه باشد"},400);
   const row=await config(),course=getCourse(row,courseId);if(!course)return await respond({ok:false,error:"دوره پیدا نشد"},404);
   if(sectionId!=="final"&&!course.sections?.some((x:any)=>String(x.id)===sectionId))return await respond({ok:false,error:"بخش پیدا نشد"},404);
   const {data:successful,error:successfulError}=await db.from("ga_rules_attempts").select("id").eq("user_id",targetUserId).eq("course_id",courseId).eq("section_id",sectionId).eq("status","complete").eq("passed",true).limit(1);
   if(successfulError)throw successfulError;if(successful?.length)return await respond({ok:false,error:"این عضو قبلاً همین آزمون را با موفقیت گذرانده است؛ مجوز تکرار صادر نمی‌شود"},409);
   const {data:last,error:lastError}=await db.from("ga_rules_attempts").select("id,user_id,username,display_name,status,passed,started_at,finished_at,question_deadline,answers,proctor_events").eq("user_id",targetUserId).eq("course_id",courseId).eq("section_id",sectionId).order("started_at",{ascending:false}).limit(1).maybeSingle();
   if(lastError)throw lastError;if(!last)return await respond({ok:false,error:"برای این عضو در این بخش تلاش آزمونی پیدا نشد"},404);
   const stuckActive=preQuestionStuck(last),activeExpired=last.status==="active"&&Date.now()-Date.parse(last.started_at)>=2*60*60*1000;
   const failed=last.passed!==true&&(last.passed===false||last.status==="abandoned"||activeExpired||stuckActive);
   if(!failed)return await respond({ok:false,error:"فقط برای تلاش ناموفق، آزمون رهاشده یا تلاش متوقف‌شده پیش از پاسخ می‌توان مهلت را برداشت"},409);
   const retryMs=sectionId==="final"?Math.max(1,Math.min(90,Number(course.finalRetryDays)||7))*86400000:Math.max(1,Math.min(720,Number(course.dailyRetryHours)||24))*3600000;
   const retryAt=(activeExpired||stuckActive?Date.now():new Date(last.finished_at||last.started_at).getTime())+retryMs;
   if(Date.now()>=retryAt)return await respond({ok:false,error:"مهلت محدودیت تمام شده؛ عضو می‌تواند آزمون را عادی شروع کند"},409);
   const retrySeconds=Math.ceil(retryMs/1000);
   const {data:grant,error:grantError}=await db.rpc("ga_rules_admin_retry_grant",{p_user_id:targetUserId,p_course_id:courseId,p_section_id:sectionId,p_attempt_id:last.id,p_granted_by:who.uid,p_reason:reason,p_retry_seconds:retrySeconds});
   if(grantError){if(grantError.code==="23505"||grantError.code==="P0001")return await respond({ok:false,error:String(grantError.message||"وضعیت تلاش تغییر کرده یا مجوز pending موجود است؛ پرونده را تازه کنید")},409);throw grantError;}
   await recordEvent({uid:targetUserId,username:last.username,name:last.display_name},{course_id:courseId,section_id:sectionId,event_type:"retry_override_granted",details:{grantId:grant.id,attemptId:last.id,grantedBy:who.name,grantedByUserId:who.uid,reason}});
   return await respond({ok:true,grant});
  }
  if(action==="admin_attempts"){
   if(!who.admin)return await respond({ok:false,error:"دسترسی مدیر لازم است"},403);
   const limit=Math.max(1,Math.min(250,Number(body.limit)||150));
   const {data,error}=await db.from("ga_rules_attempts").select("id,user_id,username,display_name,course_id,section_id,status,score,passed,started_at,finished_at,current_index,question_deadline,answers,proctor_events,question_ids").order("started_at",{ascending:false}).limit(limit);if(error)throw error;
   return await respond({ok:true,attempts:data||[]});
  }
  if(action==="admin_certificates"){
   if(!who.admin)return await respond({ok:false,error:"دسترسی مدیر لازم است"},403);
   const {data,error}=await db.from("ga_rules_certificates").select("cert_id,attempt_id,user_id,course_id,holder_name,course_name,award_title,score,hours,display_fields,issue_type,award_type,notes,issued_by,issued_at,valid_until,revoked_at").order("issued_at",{ascending:false}).limit(250);if(error)throw error;return await respond({ok:true,certificates:data||[]});
  }
  if(action==="manual_certificate_issue"){
   if(!who.admin)return await respond({ok:false,error:"صدور دستی فقط برای مدیر مجاز است"},403);
   const holder=String(body.holderName||"").trim().replace(/\s+/g," ");
   const title=String(body.awardTitle||"").trim().replace(/\s+/g," ");
   const kind=String(body.awardType||"");
   const courseId=String(body.courseId||"").trim();
   const notes=String(body.reason||"").trim();
   const username=String(body.recipientUsername||"").trim().toLowerCase();
   const days=Number(body.validityDays)||0;
   const scoreEnabled=body.scoreEnabled===true,hoursEnabled=body.hoursEnabled===true;
   const scoreRaw=body.manualScore,hoursRaw=body.hours;
   const score=scoreEnabled?Number(scoreRaw):null,hours=hoursEnabled?Number(hoursRaw):null;
   if(holder.length<2||holder.length>120)return await respond({ok:false,error:"نام دارنده باید بین ۲ تا ۱۲۰ نویسه باشد"},400);
   if(title.length<3||title.length>160)return await respond({ok:false,error:"عنوان مدرک باید بین ۳ تا ۱۶۰ نویسه باشد"},400);
   if(!["staff","instructor","player","coach","other"].includes(kind))return await respond({ok:false,error:"نوع مدرک نامعتبر است"},400);
   if(!courseId||courseId.length>120)return await respond({ok:false,error:"یک دورهٔ معتبر انتخاب کنید"},400);
   if(notes.length<3||notes.length>500)return await respond({ok:false,error:"مبنای صدور را کوتاه و روشن وارد کنید (۳ تا ۵۰۰ نویسه)"},400);
   if(scoreEnabled&&(scoreRaw==null||String(scoreRaw).trim()===""||!Number.isFinite(score)||score<0||score>100))return await respond({ok:false,error:"نمرهٔ ارزیابی دستی باید بین ۰ تا ۱۰۰ باشد"},400);
   if(hoursEnabled&&(hoursRaw==null||String(hoursRaw).trim()===""||!Number.isFinite(hours)||hours<0||hours>10000))return await respond({ok:false,error:"ساعت آموزشی باید بین ۰ تا ۱۰٬۰۰۰ باشد"},400);
   if(!Number.isInteger(days)||days<0||days>36500)return await respond({ok:false,error:"مدت اعتبار نامعتبر است؛ صفر یعنی بدون انقضا"},400);
   const row=await config(),course=getCourse(row,courseId);if(!course)return await respond({ok:false,error:"دورهٔ منتشرشده‌ای با این شناسه پیدا نشد"},404);
   const courseName=String(course.certificate?.courseName||course.titleFa||course.title||courseId).trim();
   let recipientId:string|null=null;
   if(username){
    if(!/^[a-z0-9][a-z0-9._-]{0,39}$/.test(username))return await respond({ok:false,error:"نام کاربری پیوندی نامعتبر است"},400);
    const {data:account,error:accountError}=await db.from("ga_accounts").select("user_id,name,active").eq("username",username).maybeSingle();
    if(accountError)throw accountError;
    if(!account||!account.active)return await respond({ok:false,error:"حساب فعال با این نام کاربری پیدا نشد؛ نام را بررسی کنید یا پیوند حساب را خالی بگذارید"},404);
    recipientId=account.user_id;
   }
   const issued=new Date(),validUntil=days?new Date(issued.getTime()+days*86400000).toISOString():null;
   const {data:cert,error}=await db.from("ga_rules_certificates").insert({
    attempt_id:null,user_id:recipientId,course_id:courseId,holder_name:holder,course_name:courseName,award_title:title,
    score,hours,display_fields:{score:scoreEnabled,hours:hoursEnabled},issue_type:"manual",award_type:kind,
    notes,issued_by:who.uid,issued_at:issued.toISOString(),valid_until:validUntil
   }).select("cert_id,attempt_id,user_id,course_id,holder_name,course_name,award_title,score,hours,display_fields,issue_type,award_type,notes,issued_by,issued_at,valid_until,revoked_at").single();
   if(error)throw error;
   return await respond({ok:true,certificate:cert});
  }
  if(action==="certificate_revoke"){
   if(!who.admin)return await respond({ok:false,error:"دسترسی مدیر لازم است"},403);
   const {error}=await db.from("ga_rules_certificates").update({revoked_at:new Date().toISOString(),revoked_by:who.uid}).eq("cert_id",body.certId);if(error)throw error;return await respond({ok:true});
  }
  if(action==="progress_page_start"||action==="progress_page_done"){
   const row=await config();if(!row)return await respond({ok:false,error:"مدیر هنوز دوره را منتشر نکرده است"},409);
   const courseId=String(body.courseId||""),c=getCourse(row,courseId);if(!c)return await respond({ok:false,error:"دوره پیدا نشد"},404);
   const sec=String(body.sectionId||""), ix=Number(body.pageIndex);const section=(c.sections||[]).find((s:any)=>s.id===sec);
   if(!section||!Number.isInteger(ix)||ix<0||ix>=section.pages.length)return await respond({ok:false,error:"صفحه نامعتبر است"},400);
   const {data:old,error:e1}=await db.from("ga_rules_progress").select("progress").eq("user_id",who.uid).maybeSingle();if(e1)throw e1;
   const store=obj(old?.progress)?structuredClone(old!.progress):{};store.courses=obj(store.courses)?store.courses:{};const p=courseProgress(store,courseId);p.completedPages=obj(p.completedPages)?p.completedPages:{};
   const done=Array.isArray(p.completedPages[sec])?p.completedPages[sec]:[];
   const order=(c.sections||[]).map((x:any)=>String(x.id));const ixSec=order.indexOf(sec);
   if(ixSec>0){const {data:prev,error:pe}=await db.from('ga_rules_attempts').select('id').eq('user_id',who.uid).eq('course_id',courseId).eq('section_id',order[ixSec-1]).eq('status','complete').eq('passed',true).limit(1);if(pe)throw pe;if(!prev?.length)return await respond({ok:false,error:'ابتدا بخش قبلی را با موفقیت بگذرانید'},403);}
   if(action==="progress_page_start"){
    if(ix>done.length)return await respond({ok:false,error:"ابتدا صفحه‌های قبلی را کامل کنید"},409);
    // A completed page is review-only: never create a new timed session for it.
    if(done.includes(ix)){await recordEvent(who,{course_id:courseId,section_id:sec,page_index:ix,event_type:"page_opened",details:{review:true}});return await respond({ok:true,progress:p,remainingSeconds:0,alreadyCompleted:true});}
    p.activePage={sectionId:sec,pageIndex:ix,startedAt:Date.now()};
   }else{
    // Make completion idempotent so revisiting or retrying cannot restart the timer.
    if(done.includes(ix)){await recordEvent(who,{course_id:courseId,section_id:sec,page_index:ix,event_type:"page_opened",details:{review:true}});return await respond({ok:true,progress:p,remainingSeconds:0,alreadyCompleted:true});}
    const active=p.activePage;
    if(!active||active.sectionId!==sec||active.pageIndex!==ix)return await respond({ok:false,error:"جلسهٔ مطالعه نامعتبر است؛ صفحه را دوباره باز کنید"},409);
    const required=Math.max(0,Number(section.pages[ix].minSeconds??c.pageMinSeconds??60))*1000;
    const elapsed=Date.now()-Number(active.startedAt||0);
    if(elapsed<required)return await respond({ok:false,error:"برای رفتن به صفحهٔ بعد، زمان مطالعهٔ این صفحه کامل نشده است",remainingSeconds:Math.ceil((required-elapsed)/1000)},429);
    done.push(ix);done.sort((a:number,b:number)=>a-b);p.completedPages[sec]=done;p.lastSectionId=sec;p.lastPageIndex=Math.min(ix+1,section.pages.length-1);p.updatedAt=new Date().toISOString();
    p.activePage=null;
   }
   store.courses[courseId]=p;const {error}=await db.from("ga_rules_progress").upsert({user_id:who.uid,progress:store,updated_at:new Date().toISOString()},{onConflict:"user_id"});if(error)throw error;await recordEvent(who,{course_id:courseId,section_id:sec,page_index:ix,event_type:action==="progress_page_start"?"page_opened":"page_completed"});return await respond({ok:true,progress:p,remainingSeconds:0});
  }
  if(action==="progress_page_back"){
   const row=await config();if(!row)return await respond({ok:false,error:"دوره منتشر نشده"},409);const courseId=String(body.courseId||""),c=getCourse(row,courseId);if(!c)return await respond({ok:false,error:"دوره پیدا نشد"},404);
   const sec=String(body.sectionId||""),ix=Number(body.pageIndex);const section=(c.sections||[]).find((s:any)=>s.id===sec);if(!section||!Number.isInteger(ix)||ix<0||ix>=section.pages.length)return await respond({ok:false,error:"صفحه نامعتبر"},400);
   const secOrder=(c.sections||[]).map((x:any)=>String(x.id)),secPos=secOrder.indexOf(sec);if(secPos>0){const {data:prev,error:pe}=await db.from('ga_rules_attempts').select('id').eq('user_id',who.uid).eq('course_id',courseId).eq('section_id',secOrder[secPos-1]).eq('status','complete').eq('passed',true).limit(1);if(pe)throw pe;if(!prev?.length)return await respond({ok:false,error:'ابتدا بخش قبلی را با موفقیت بگذرانید'},403);}
   const {data:old,error:e1}=await db.from("ga_rules_progress").select("progress").eq("user_id",who.uid).maybeSingle();if(e1)throw e1;const store=obj(old?.progress)?structuredClone(old!.progress):{};store.courses=obj(store.courses)?store.courses:{};const p=courseProgress(store,courseId);p.completedPages=obj(p.completedPages)?p.completedPages:{};if(ix>(p.completedPages[sec]||[]).length)return await respond({ok:false,error:"ابتدا صفحه‌های قبلی را کامل کنید"},409);p.activePage={sectionId:sec,pageIndex:ix,startedAt:Date.now()};store.courses[courseId]=p;
   const {error}=await db.from("ga_rules_progress").upsert({user_id:who.uid,progress:store,updated_at:new Date().toISOString()},{onConflict:"user_id"});if(error)throw error;return await respond({ok:true,progress:p});
  }
  if(action==="start_attempt"){
   const row=await config();if(!row)return await respond({ok:false,error:"مدیر هنوز دوره را منتشر نکرده است"},409);const courseId=String(body.courseId||""),c=getCourse(row,courseId);if(!c)return await respond({ok:false,error:"دوره پیدا نشد"},404);
   const sec=String(body.sectionId||""),sectionIndex=(c.sections||[]).findIndex((x:any)=>String(x.id)===sec),section=sec==='final'?null:c.sections?.[sectionIndex];
   if(sec!=='final'&&!section)return await respond({ok:false,error:'بخش نامعتبر است'},400);
   const questions=(c.questions||[]).filter((q:any)=>q.sectionId===sec&&q.active!==false);
   if(sec!=='final'){
    const {data:pr,error:pe}=await db.from('ga_rules_progress').select('progress').eq('user_id',who.uid).maybeSingle();if(pe)throw pe;
    const rp=courseProgress(pr?.progress,courseId);const done=Array.isArray(rp.completedPages?.[sec])?rp.completedPages[sec]:[];
    if(done.length<section.pages.length)return await respond({ok:false,error:'ابتدا همهٔ صفحه‌های آموزشی این بخش را کامل کنید'},403);
   }
   const expected=sec==='final'?Math.max(1,Math.min(200,Number(c.final?.questionCount)||50)):Math.max(1,Math.min(200,Number(section.questionCount)||10));
   if(questions.length<expected)return await respond({ok:false,error:`بانک سؤال ${sec} ناقص است (${questions.length}/${expected})`},409);
   const qids=shuffle(questions).slice(0,expected).map((q:any)=>String(q.id));
   const requiredSections=sec==='final'?(c.sections||[]).map((x:any)=>String(x.id)):(c.sections||[]).slice(0,sectionIndex).map((x:any)=>String(x.id));
   const timerById=new Map(questions.map((q:any)=>[String(q.id),Math.max(1,Math.min(600,Number(q.seconds)||Number(c.questionSeconds)||15))]));
   const qSeconds=qids.map(id=>timerById.get(id)||Math.max(1,Math.min(600,Number(c.questionSeconds)||15)));
   await recordEvent(who,{course_id:courseId,section_id:sec,event_type:"exam_start_requested"});
   const result=await db.rpc("ga_rules_start_attempt",{p_user_id:who.uid,p_username:who.username,p_display_name:who.name,p_course_id:c.id||courseId,p_section_id:sec,p_required_sections:requiredSections,p_question_ids:qids,p_question_seconds:qSeconds,p_pass_percent:Math.max(1,Math.min(100,Number(c.passPercent)||80)),p_daily_retry_hours:Math.max(1,Math.min(720,Number(c.dailyRetryHours)||24)),p_final_retry_days:Math.max(1,Math.min(90,Number(c.finalRetryDays)||7))});
   if(result.error)throw result.error;const a=result.data.attempt;await recordEvent(who,{course_id:courseId,section_id:sec,attempt_id:a.id,event_type:"exam_started",details:{resumed:!!result.data.resumed}});if(result.data.retryOverrideUsed)await recordEvent(who,{course_id:courseId,section_id:sec,attempt_id:a.id,event_type:"retry_override_used",details:{oneTime:true}});
   return await respond({ok:true,attempt:{id:a.id,sectionId:a.section_id,questionIds:a.question_ids,currentIndex:a.current_index,deadline:a.question_deadline,questionSeconds:a.question_seconds_list?.[a.current_index]||a.question_seconds,resumed:result.data.resumed,answerCount:Array.isArray(a.answers)?a.answers.length:0,hasCameraReady:Array.isArray(a.proctor_events)&&a.proctor_events.some((e:any)=>e?.event==='camera_ready')}});
  }
  if(action==="answer"){
   const row=await config();if(!row)return await respond({ok:false,error:"دوره منتشر نشده"},409);
   const {data:a,error:e}=await db.from("ga_rules_attempts").select("id,user_id,course_id,section_id,question_ids,current_index,status").eq("id",body.attemptId).eq("user_id",who.uid).maybeSingle();if(e)throw e;if(!a)return await respond({ok:false,error:"آزمون پیدا نشد"},404);const c=getCourse(row,a.course_id);if(!c)return await respond({ok:false,error:"دورهٔ آزمون حذف شده"},404);
   const qid=a.question_ids[a.current_index],q=(c.questions||[]).find((x:any)=>x.id===qid);if(!q)return await respond({ok:false,error:"سؤال آزمون در مخزن پیدا نشد"},409);
   const choice=String(body.choice||"");const correct=choice===q.correctOptionId;
   const result=await db.rpc("ga_rules_record_answer",{p_attempt_id:a.id,p_user_id:who.uid,p_choice:choice,p_correct:correct});if(result.error)throw result.error;
   const r=result.data;
   if(r.complete&&a.section_id==="final"&&r.passed){
    const issued=new Date();const validity=Math.max(0,Number(c.certificate?.validityDays)||0);const validUntil=validity?new Date(issued.getTime()+validity*86400000).toISOString():null;
    await db.from("ga_rules_certificates").upsert({attempt_id:a.id,user_id:who.uid,course_id:a.course_id,holder_name:who.name,course_name:c.certificate?.courseName||c.title,score:r.score,issued_at:issued.toISOString(),valid_until:validUntil},{onConflict:"attempt_id"});
    const {data:cert}=await db.from("ga_rules_certificates").select("cert_id,issued_at,valid_until,holder_name,course_name,score").eq("attempt_id",a.id).maybeSingle();r.certificate=cert;
   }
   return await respond({ok:true,result:r});
  }
  if(action==="proctor_event"){
   const id=String(body.attemptId||""),event=String(body.event||"").slice(0,40);if(!id||!['tab_hidden','camera_lost','fullscreen_exit','camera_ready'].includes(event))return await respond({ok:false,error:"رویداد نامعتبر"},400);
   const {data:a,error}=await db.from("ga_rules_attempts").select("proctor_events,status").eq("id",id).eq("user_id",who.uid).maybeSingle();if(error)throw error;if(!a||a.status!="active")return await respond({ok:true});
   const events=Array.isArray(a.proctor_events)?a.proctor_events:[];events.push({event,at:new Date().toISOString()});await db.from("ga_rules_attempts").update({proctor_events:events.slice(-200)}).eq("id",id).eq("user_id",who.uid);return await respond({ok:true});
  }
  return await respond({ok:false,error:"عملیات ناشناخته"},400);
 }catch(e){const failed=fail(e);if(who){const payload=await failed.clone().json().catch(()=>({error:"درخواست ناموفق"}));await recordEvent(who,{course_id:body?.courseId,event_type:"operation_error",section_id:body?.sectionId,page_index:Number.isInteger(Number(body?.pageIndex))?Number(body.pageIndex):null,attempt_id:body?.attemptId,details:{action:action||"unknown",http_status:failed.status,error:String(payload.error||"خطا").slice(0,500)}});}return failed;}
});
