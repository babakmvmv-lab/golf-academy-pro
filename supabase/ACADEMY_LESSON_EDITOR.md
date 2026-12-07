# Academy lesson editor

The lesson manager uses a browser-based rich-text editor for page content. It supports paragraph and heading styles, font family and size, bold/italic/underline/strike, foreground and highlight colors, RTL alignment including justify, ordered/unordered lists, links, callout boxes, tables, separators, image insertion, and video insertion. Existing plain-text page bodies are converted to safe paragraphs when opened; published HTML is sanitized against a strict tag, style, and media-URL allowlist before rendering.

Images can be uploaded (PNG/JPEG/WebP/GIF, up to 5 MB) or inserted from an HTTPS image URL. Videos can be uploaded (MP4/WebM/OGG, up to 50 MB) or embedded from HTTPS YouTube/Vimeo URLs and direct MP4/WebM/OGG URLs. Uploaded media uses the existing `ga-academy-media` bucket. Its public-read and admin-only write policies are unchanged; `academy_media_video_support_v1.sql` expands its allowed MIME types and upload size for course videos.

The current Level 1 course keeps its existing 14-page order and progress indexes; every page's minimum reading timer is 60 seconds. The client-safe fallback seed and server seed are kept in sync.
