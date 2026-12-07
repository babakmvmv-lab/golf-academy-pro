-- Expand the existing public Academy media bucket for lesson-video uploads.
-- Admin-only INSERT/UPDATE/DELETE policies remain unchanged; public read is retained.
BEGIN;
UPDATE storage.buckets
SET file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'video/mp4', 'video/webm', 'video/ogg'
    ]::text[]
WHERE id = 'ga-academy-media';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'ga-academy-media') THEN
    RAISE EXCEPTION 'Storage bucket ga-academy-media does not exist';
  END IF;
END $$;
COMMIT;
