# Kolby Schnelli — photography site

Next.js site with a built-in admin (`/admin`) so the photographer can edit everything himself:

- **Photos & galleries** — upload, drag to reorder, caption, hide, delete; add extra galleries (they appear in the menu)
- **About & Contact pages** — bio text, portrait, publications logos, contact intro
- **Site settings** — site name, Instagram link, footer, contact details, SEO description, grid style
- **Messages** — contact-form submissions land in the admin inbox with a *Reply by email* button

The old Squarespace export (and its store/cart) was removed; it remains in git history.

## Deploy on Vercel

1. **Import** this repo at <https://vercel.com/new> (framework: Next.js, defaults are fine).
2. **Add a database** — Project → *Storage* → *Create* → **Neon Postgres** → connect to the project.
   (Adds `DATABASE_URL`. Tables and the starter content — the 67 existing photos and About text — are created automatically on the next build.)
3. **Add photo storage** — *Storage* → *Create* → **Blob** → connect to the project.
   (Adds `BLOB_READ_WRITE_TOKEN`; required for uploading new photos.)
4. **Set the admin password** — *Settings → Environment Variables*: add `ADMIN_PASSWORD` (long and unique).
   Optional: `ADMIN_EMAIL` to also require an email at login.
5. **Redeploy**, then sign in at `/admin`. The Dashboard shows a setup checklist.

Until step 2 is done the public site still works, serving the bundled starter content.

## Local development

```bash
cp .env.example .env.local   # fill in DATABASE_URL (any Postgres) and ADMIN_PASSWORD
npm install
npm run db:setup             # create tables + seed
npm run dev
```

## How it works

| Piece | Where |
| --- | --- |
| Public pages | `src/app/(site)` |
| Admin UI & server actions | `src/app/admin`, `src/app/admin/actions.ts` |
| Auth (password, signed cookie) | `src/lib/auth.ts` |
| Content queries (+ seed fallback when no DB) | `src/lib/content.ts` |
| Photo upload (browser → Vercel Blob) | `src/lib/upload-client.ts`, `src/app/api/admin/upload` |
| Schema + seeding | `scripts/db-setup.mjs` (runs before every build) |
| Starter content | `content/seed.json`, `public/seed/` |

Admin edits call `revalidatePath`, so changes appear on the live site immediately.

Old Squarespace URLs (`/store`, `/cart`, `/contact-new`) redirect to the new pages.
