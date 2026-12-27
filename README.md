# Dhruvang Bari portfolio

The dhruvang-bari-studio project tracks main on Vercel. Pushes to main trigger production builds. Use Node 24 and npm ci. Run npm test before pushing.

## Editing
Open /admin in a private window. Use admin and the production ADMIN_PASSWORD from Vercel. Close all private windows to clear browser credentials. Publish to save changes. Versions & backup provides rollback and export.

Use a private Vercel Blob store with BLOB_READ_WRITE_TOKEN. Content and revisions are private. Uploaded media is served by its public /media URL. Uploads are limited to 4 MB each. Published edits take precedence over bundled content. Keep credentials out of Git. Set a unique ADMIN_PASSWORD of at least 20 characters by default (ADMIN_ALLOW_11_CHAR_PASSWORD=true opts into an 11-character minimum) in production and redeploy after rotation. Without credentials the site serves its bundled content and disables editing.
