# Dhruvang Bari portfolio

Import the repository in Vercel with framework Other and Node 24. Use the included vercel.json. Set these environment variables in Vercel before deployment.

- DATABASE_URL — pooled PostgreSQL connection string with TLS from a dedicated database such as Neon. The app creates its tables on first use.
- ADMIN_PASSWORD — unique random password of at least 20 characters. Keep secrets out of Git.
- The portfolio is public by default. Set PUBLIC_PORTFOLIO=false to restrict the website. Source files remain public on GitHub. Without both credentials the site serves bundled content and disables admin access.

Open /admin with username admin and the configured password. Start with the bundled content or import your original backup under Versions & backup. Verify photos and re-upload missing media separately. Upload limit is 4 MB per file.

Run npm ci and npm test for local worker tests. These use SQLite. Verify saving, restoring and media on a private Vercel deployment with PostgreSQL before launch.
