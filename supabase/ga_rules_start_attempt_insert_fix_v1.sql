-- Fix ga_rules_start_attempt: insert the per-question timer array into its target column.
-- Apply after the ga_rules activity-log migration, in the Supabase SQL Editor.
begin;
create or replace function public.ga_rules_start_attempt(
  p_user_id uuid, p_username text, p_display_name text, p_course_id text, p_section_id text, p_required_sections text[],
  p_question_ids text[], p_question_seconds integer[], p_pass_percent integer, p_daily_retry_hours integer, p_final_retry_days integer
) returns jsonb language plpgsql security definer set search_path=public as $$
declare last_row public.ga_rules_attempts%rowtype; row_new public.ga_rules_attempts%rowtype; prev text; lock_key bigint;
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
  if found and last_row.started_at > now()-interval '2 hours' then return jsonb_build_object('attempt',to_jsonb(last_row),'resumed',true); end if;
  update public.ga_rules_attempts set status='abandoned',finished_at=now() where user_id=p_user_id and course_id=p_course_id and section_id=p_section_id and status='active' and started_at<=now()-interval '2 hours';
  if p_section_id='final' then
    select * into last_row from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=p_section_id order by started_at desc limit 1;
    if found and coalesce(last_row.finished_at,last_row.started_at) > now()-make_interval(days=>greatest(1,p_final_retry_days)) then raise exception 'آزمون پایانی در بازهٔ تعیین‌شده قابل تکرار نیست؛ زمان مجاز بعدی: %', coalesce(last_row.finished_at,last_row.started_at) + make_interval(days=>greatest(1,p_final_retry_days)); end if;
  else
    select * into last_row from public.ga_rules_attempts a where a.user_id=p_user_id and a.course_id=p_course_id and a.section_id=p_section_id and a.status in ('complete','abandoned') order by started_at desc limit 1;
    if found and coalesce(last_row.passed,false)=false and coalesce(last_row.finished_at,last_row.started_at) > now()-make_interval(hours=>greatest(1,p_daily_retry_hours)) then raise exception 'پس از مردودی، در بازهٔ تعیین‌شده امکان تکرار این آزمون نیست؛ زمان مجاز بعدی: %', coalesce(last_row.finished_at,last_row.started_at) + make_interval(hours=>greatest(1,p_daily_retry_hours)); end if;
  end if;
  insert into public.ga_rules_attempts(user_id,username,display_name,course_id,section_id,question_ids,question_seconds,question_seconds_list,pass_percent,question_deadline)
  values(p_user_id,p_username,p_display_name,p_course_id,p_section_id,p_question_ids,p_question_seconds[1],p_question_seconds,p_pass_percent,now()+make_interval(secs=>p_question_seconds[1])) returning * into row_new;
  return jsonb_build_object('attempt',to_jsonb(row_new),'resumed',false);
end $$;
revoke all on function public.ga_rules_start_attempt(uuid,text,text,text,text,text[],text[],integer[],integer,integer,integer) from public, anon, authenticated;
grant execute on function public.ga_rules_start_attempt(uuid,text,text,text,text,text[],text[],integer[],integer,integer,integer) to service_role;
commit;
