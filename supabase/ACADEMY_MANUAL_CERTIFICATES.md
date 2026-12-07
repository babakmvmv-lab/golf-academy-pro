# Admin-issued course certificates

Manual certificates are linked to a selected Rules Academy course and clearly identified as admin-issued. The selected category can be staff, instructor, player, coach, or other. Optional manually evaluated score and training hours are stored on the certificate record only; they never create or modify an exam attempt, score, or pass result. A single certificate layout is reused, with the manager choosing whether score and/or hours are shown for each issuance.

Deployment order:
1. Apply `academy_rules_manual_certificates_v1.sql` to the project database (after the Rules Academy base schema is installed).
2. Apply `academy_manual_course_certificate_fields_v1.sql`; it adds the course-certificate title, optional hours, and per-certificate display flags, and expands only the manual award categories.
3. Deploy the `ga-rules` Edge Function from `supabase/functions/ga-rules/` with the configured project and secrets.
4. Merge/deploy the frontend and certificate-verification page.

Do not publish the frontend before steps 2–3: manual course issuance and the verification page require these columns and Edge Function fields. The exam score and attempt tables remain separate and untouched by manual issuance.
