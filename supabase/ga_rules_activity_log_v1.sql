-- Private, server-written Academy activity/error audit trail.
-- Apply once in the Supabase SQL Editor before deploying ga-rules.
create table if not exists public.ga_rules_activity_events (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  username text,
  display_name text,
  course_id text,
  event_type text not null,
  section_id text,
  page_index integer,
  attempt_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ga_rules_activity_user_time_idx
  on public.ga_rules_activity_events (user_id, created_at desc);
create index if not exists ga_rules_activity_course_time_idx
  on public.ga_rules_activity_events (course_id, created_at desc);
alter table public.ga_rules_activity_events enable row level security;
revoke all on public.ga_rules_activity_events from anon, authenticated;
grant all on public.ga_rules_activity_events to service_role;
