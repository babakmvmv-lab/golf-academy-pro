-- Per-course manually issued certificates and optional evaluated fields.
-- This affects only Rules Academy certificate records; it does not create or alter exam attempts.
alter table public.ga_rules_certificates
  add column if not exists award_title text,
  add column if not exists hours numeric(8,2),
  add column if not exists display_fields jsonb not null default '{"score":false,"hours":false}'::jsonb;

alter table public.ga_rules_certificates
  drop constraint if exists ga_rules_certificates_award_type_check;

alter table public.ga_rules_certificates
  add constraint ga_rules_certificates_award_type_check
  check (award_type is null or award_type in ('staff','instructor','player','coach','other'));
