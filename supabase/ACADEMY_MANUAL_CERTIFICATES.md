# Admin-issued staff/instructor certificates

These certificates are stored and verified independently of exam attempts. They carry no exam score and are visibly identified as manually issued recognition/role certificates.

Deployment order:
1. Apply `academy_rules_manual_certificates_v1.sql` to the existing project database (after the Rules Academy base schema has been installed).
2. Deploy the Edge Function: `supabase functions deploy ga-rules` from the project root, with the configured Supabase project and secrets.
3. Merge/push the frontend changes to `main`. The existing `panel-sync.yml` workflow builds and syncs the member panel and dispatches the admin-panel deployment.

Do not publish the frontend before steps 1–2: the new admin action requires the schema columns and Edge Function handler.
