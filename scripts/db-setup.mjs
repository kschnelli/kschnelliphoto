// Creates the tables (idempotent) and seeds starter content on first run.
// Runs automatically before `next build`; safe to run any number of times.
import postgres from "postgres";
import { readFileSync } from "node:fs";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  console.log("[db-setup] No DATABASE_URL set - skipping (site will serve bundled starter content).");
  process.exit(0);
}

const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const sql = postgres(url, { ssl: local ? false : "require", prepare: false, max: 1, onnotice: () => {} });
const seed = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8"));

try {
  await sql`create table if not exists settings (
    key text primary key,
    value text not null default ''
  )`;
  await sql`create table if not exists galleries (
    id serial primary key,
    slug text not null unique,
    title text not null,
    description text not null default '',
    sort integer not null default 0,
    is_home boolean not null default false,
    show_in_nav boolean not null default false,
    published boolean not null default true,
    created_at timestamptz not null default now()
  )`;
  await sql`create table if not exists photos (
    id serial primary key,
    gallery_id integer not null references galleries(id) on delete cascade,
    url text not null,
    width integer not null default 0,
    height integer not null default 0,
    alt text not null default '',
    caption text not null default '',
    sort integer not null default 0,
    published boolean not null default true,
    created_at timestamptz not null default now()
  )`;
  await sql`create index if not exists photos_gallery_sort on photos (gallery_id, sort)`;
  await sql`create table if not exists messages (
    id serial primary key,
    name text not null,
    email text not null,
    subject text not null default '',
    body text not null,
    created_at timestamptz not null default now(),
    read_at timestamptz,
    replied_at timestamptz,
    archived boolean not null default false,
    ip_hash text
  )`;
  await sql`create index if not exists messages_created on messages (created_at desc)`;

  // New settings keys get defaults; existing (edited) values are never overwritten.
  for (const [key, value] of Object.entries(seed.settings)) {
    await sql`insert into settings (key, value) values (${key}, ${value}) on conflict (key) do nothing`;
  }

  const [{ count }] = await sql`select count(*)::int as count from galleries`;
  if (count === 0) {
    let order = 0;
    for (const g of seed.galleries) {
      const [row] = await sql`
        insert into galleries (slug, title, description, sort, is_home, show_in_nav)
        values (${g.slug}, ${g.title}, ${g.description}, ${order++}, ${g.is_home}, ${g.show_in_nav})
        returning id`;
      let i = 0;
      for (const p of g.photos) {
        await sql`insert into photos (gallery_id, url, width, height, alt, caption, sort)
          values (${row.id}, ${p.url}, ${p.width}, ${p.height}, ${p.alt}, ${p.caption}, ${i++})`;
      }
    }
    console.log("[db-setup] Seeded starter content.");
  }
  console.log("[db-setup] Database ready.");
} catch (err) {
  console.error("[db-setup] Failed:", err);
  process.exitCode = 1;
} finally {
  await sql.end();
}
