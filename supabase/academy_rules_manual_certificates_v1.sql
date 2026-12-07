-- Admin-issued staff/instructor certificates. Does not create exam attempts or exam scores.
alter table public.ga_rules_certificates
  alter column attempt_id drop not null,
  alter column user_id drop not null,
  alter column score drop not null;

alter table public.ga_rules_certificates
  drop constraint if exists ga_rules_certificates_attempt_id_key;
create unique index if not exists ga_rules_certificates_attempt_id_unique
  on public.ga_rules_certificates(attempt_id) where attempt_id is not null;

alter table public.ga_rules_certificates
  add column if not exists issue_type text not null default 'exam',
  add column if not exists award_type text,
  add column if not exists notes text,
  add column if not exists issued_by uuid references auth.users(id);

do $$ begin
  if not exists (select 1 from pg_constraint where conname='ga_rules_certificates_issue_type_check') then
    alter table public.ga_rules_certificates add constraint ga_rules_certificates_issue_type_check
      check (issue_type in ('exam','manual'));
  end if;
  if not exists (select 1 from pg_constraint where conname='ga_rules_certificates_award_type_check') then
    alter table public.ga_rules_certificates add constraint ga_rules_certificates_award_type_check
      check (award_type is null or award_type in ('staff','instructor'));
  end if;
end $$;

create index if not exists ga_rules_certificates_issued_by on public.ga_rules_certificates(issued_by, issued_at desc);
