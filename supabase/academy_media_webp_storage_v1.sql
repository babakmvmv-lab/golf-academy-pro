-- Store raster lesson images as optimized WebP only; keep video formats enabled.
-- Existing objects are untouched. Admin-only write and public-read policies remain unchanged.
BEGIN;
UPDATE storage.buckets
SET file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
      'image/webp', 'video/mp4', 'video/webm', 'video/ogg'
    ]::text[]
WHERE id = 'ga-academy-media';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'ga-academy-media') THEN
    RAISE EXCEPTION 'Storage bucket ga-academy-media does not exist';
  END IF;
END $$;
COMMIT;
