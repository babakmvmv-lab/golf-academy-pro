-- One-use, administrator-authorized early retry. The grant is consumed atomically
-- by ga_rules_start_attempt when a new attempt row is successfully inserted.
begin;
create table if not exists public.ga_rules_retry_overrides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  section_id text not null,
  based_on_attempt_id uuid not null references public.ga_rules_attempts(id),
  granted_by uuid not null references auth.users(id),
  reason text not null check (length(trim(reason)) between 3 and 500),
  granted_at timestamptz not null default now(),
  consumed_at timestamptz,
  attempt_id uuid references public.ga_rules_attempts(id)
);
create unique index if not exists ga_rules_retry_overrides_one_pending
  on public.ga_rules_retry_overrides(user_id,course_id,section_id) where consumed_at is null;
create index if not exists ga_rules_retry_overrides_user_time
  on public.ga_rules_retry_overrides(user_id,granted_at desc);
alter table public.ga_rules_retry_overrides enable row level security;
revoke all on public.ga_rules_retry_overrides from anon, authenticated;
grant all on public.ga_rules_retry_overrides to service_role;

create or replace function public.ga_rules_admin_retry_grant(
  p_user_id uuid, p_course_id text, p_section_id text, p_attempt_id uuid, p_granted_by uuid, p_reason text, p_retry_seconds integer
) returns jsonb language plpgsql security definer set search_path=public as $$
declare last_row public.ga_rules_attempts%rowtype; grant_row public.ga_rules_retry_overrides%rowtype; lock_key bigint; anchor timestamptz; active_expired boolean;
begin
  if p_user_id is null or p_granted_by is null or p_attempt_id is null or p_course_id is null or p_section_id is null then raise exception 'invalid grant target'; end if;
  if length(trim(coalesce(p_reason,'')))<3 or length(trim(p_reason))>500 then raise exception 'invalid reason'; end if;
  if p_retry_seconds<1 then raise exception 'invalid retry interval'; end if;
  lock_key := hashtextextended(p_user_id::text || ':' || p_course_id || ':' || p_section_id, 0);
  perform pg_advisory_xact_lock(lock_key);
  select * into last_row from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=p_section_id order by started_at desc limit 1 for update;
  if not found or last_row.id<>p_attempt_id then raise exception 'attempt changed; refresh the member record'; end if;
  if exists(select 1 from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=p_section_id and a.status='complete' and a.passed=true) then raise exception 'member already passed this exam'; end if;
  active_expired := last_row.status='active' and last_row.started_at<=now()-interval '2 hours';
  if last_row.passed is true or not (last_row.passed=false or last_row.status='abandoned' or active_expired) then raise exception 'latest attempt is not failed or abandoned'; end if;
  anchor := case when active_expired then now() else coalesce(last_row.finished_at,last_row.started_at) end;
  if now()>=anchor+make_interval(secs=>p_retry_seconds) then raise exception 'retry cooldown has expired'; end if;
  insert into public.ga_rules_retry_overrides(user_id,course_id,section_id,based_on_attempt_id,granted_by,reason)
  values(p_user_id,p_course_id,p_section_id,last_row.id,p_granted_by,trim(p_reason)) returning * into grant_row;
  return to_jsonb(grant_row);
end $$;
revoke all on function public.ga_rules_admin_retry_grant(uuid,text,text,uuid,uuid,text,integer) from public, anon, authenticated;
grant execute on function public.ga_rules_admin_retry_grant(uuid,text,text,uuid,uuid,text,integer) to service_role;

create or replace function public.ga_rules_start_attempt(
  p_user_id uuid, p_username text, p_display_name text, p_course_id text, p_section_id text, p_required_sections text[],
  p_question_ids text[], p_question_seconds integer[], p_pass_percent integer, p_daily_retry_hours integer, p_final_retry_days integer
) returns jsonb language plpgsql security definer set search_path=public as $$
declare last_row public.ga_rules_attempts%rowtype; row_new public.ga_rules_attempts%rowtype; prev text; lock_key bigint; override_id uuid; has_override boolean := false;
begin
  if p_section_id is null or length(p_section_id)>80 then raise exception 'invalid section'; end if;
  if coalesce(array_length(p_question_ids,1),0) < 1 then raise exception 'empty question set'; end if;
  if array_length(p_question_seconds,1) <> array_length(p_question_ids,1) or exists(select 1 from unnest(p_question_seconds) s where s < 1 or s > 600) then raise exception 'invalid question timer'; end if;
  lock_key := hashtextextended(p_user_id::text || ':' || p_course_id || ':' || p_section_id, 0);
  perform pg_advisory_xact_lock(lock_key);
  if coalesce(array_length(p_required_sections,1),0)>0 then
    if exists(select 1 from unnest(p_required_sections) req where not exists(
      select 1 from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=req and a.status='complete' and a.passed=true)) then
      raise exception 'برای بازشدن آزمون، بخش‌های قبلی را با موفقیت بگذرانید';
    end if;
  end if;
  if p_section_id <> 'final' then
    if exists(select 1 from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=p_section_id and a.status='complete' and a.passed=true) then
      raise exception 'این بخش را قبلاً با موفقیت گذرانده‌اید';
    end if;
  end if;
  select * into last_row from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=p_section_id and a.status='active' order by started_at desc limit 1;
  if found and last_row.started_at > now()-interval '2 hours' then return jsonb_build_object('attempt',to_jsonb(last_row),'resumed',true,'retryOverrideUsed',false); end if;
  update public.ga_rules_attempts set status='abandoned',finished_at=now() where user_id=p_user_id and course_id=p_course_id and section_id=p_section_id and status='active' and started_at<=now()-interval '2 hours';
  if p_section_id='final' then
    select * into last_row from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=p_section_id order by started_at desc limit 1;
    if found and coalesce(last_row.passed,false)=false then
      select id into override_id from public.ga_rules_retry_overrides where user_id=p_user_id and course_id=p_course_id and section_id=p_section_id and based_on_attempt_id=last_row.id and consumed_at is null order by granted_at desc limit 1 for update;
      has_override := override_id is not null;
      if coalesce(last_row.finished_at,last_row.started_at) > now()-make_interval(days=>greatest(1,p_final_retry_days)) and not has_override then raise exception 'آزمون پایانی در بازهٔ تعیین‌شده قابل تکرار نیست؛ زمان مجاز بعدی: %', coalesce(last_row.finished_at,last_row.started_at) + make_interval(days=>greatest(1,p_final_retry_days)); end if;
    end if;
  else
    select * into last_row from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=p_section_id and a.status in ('complete','abandoned') order by started_at desc limit 1;
    if found and coalesce(last_row.passed,false)=false then
      select id into override_id from public.ga_rules_retry_overrides where user_id=p_user_id and course_id=p_course_id and section_id=p_section_id and based_on_attempt_id=last_row.id and consumed_at is null order by granted_at desc limit 1 for update;
      has_override := override_id is not null;
      if coalesce(last_row.finished_at,last_row.started_at) > now()-make_interval(hours=>greatest(1,p_daily_retry_hours)) and not has_override then raise exception 'پس از مردودی، در بازهٔ تعیین‌شده امکان تکرار این آزمون نیست؛ زمان مجاز بعدی: %', coalesce(last_row.finished_at,last_row.started_at) + make_interval(hours=>greatest(1,p_daily_retry_hours)); end if;
    end if;
  end if;
  insert into public.ga_rules_attempts(user_id,username,display_name,course_id,section_id,question_ids,question_seconds,question_seconds_list,pass_percent,question_deadline)
  values(p_user_id,p_username,p_display_name,p_course_id,p_section_id,p_question_ids,p_question_seconds[1],p_question_seconds,p_pass_percent,now()+make_interval(secs=>p_question_seconds[1])) returning * into row_new;
  if has_override then
    update public.ga_rules_retry_overrides set consumed_at=now(),attempt_id=row_new.id where id=override_id and consumed_at is null;
    if not found then raise exception 'امتیاز شروع یک‌باره قبلاً مصرف شده است؛ با مدیر تماس بگیرید'; end if;
  end if;
  return jsonb_build_object('attempt',to_jsonb(row_new),'resumed',false,'retryOverrideUsed',has_override);
end $$;
revoke all on function public.ga_rules_start_attempt(uuid,text,text,text,text,text[],text[],integer[],integer,integer,integer) from public, anon, authenticated;
grant execute on function public.ga_rules_start_attempt(uuid,text,text,text,text,text[],text[],integer[],integer,integer,integer) to service_role;
commit;
