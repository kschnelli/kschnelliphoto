import Link from "next/link";
import { dbConfigured, sql } from "@/lib/db";
import { getSettings } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const storageReady = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  let photos = 0;
  let unread = 0;
  let total = 0;
  if (dbConfigured) {
    const d = sql();
    [{ count: photos }] = await d<{ count: number }[]>`select count(*)::int as count from photos`;
    [{ count: unread }] = await d<{ count: number }[]>`
      select count(*)::int as count from messages where read_at is null and not archived`;
    [{ count: total }] = await d<{ count: number }[]>`select count(*)::int as count from messages`;
  }
  const settings = await getSettings();

  const checks = [
    {
      ok: dbConfigured,
      title: "Database",
      help: "Stores your galleries, page text and messages. In Vercel: Storage → Create → Neon Postgres, connect it to this project, then redeploy.",
    },
    {
      ok: storageReady,
      title: "Photo storage",
      help: "Needed to upload new photos. In Vercel: Storage → Create → Blob, connect it to this project, then redeploy.",
    },
    {
      ok: Boolean(settings.contact_email),
      title: "Public contact email (optional)",
      help: "Add your email under Site settings if you want it shown on the Contact page.",
    },
  ];

  return (
    <>
      <h1>Dashboard</h1>
      <div className="stats">
        <Link href="/admin/messages" className="stat">
          <strong>{unread}</strong>
          <span>new message{unread === 1 ? "" : "s"}</span>
        </Link>
        <Link href="/admin/photos" className="stat">
          <strong>{photos}</strong>
          <span>photos online</span>
        </Link>
        <Link href="/admin/messages" className="stat">
          <strong>{total}</strong>
          <span>messages total</span>
        </Link>
      </div>

      <h2>Quick links</h2>
      <ul className="quick">
        <li><Link href="/admin/photos">Add or reorder photos →</Link></li>
        <li><Link href="/admin/pages">Edit the About page →</Link></li>
        <li><Link href="/admin/messages">Read and reply to messages →</Link></li>
        <li><Link href="/admin/settings">Site title, Instagram link, footer →</Link></li>
      </ul>

      <h2>Setup checklist</h2>
      <ul className="checks">
        {checks.map((c) => (
          <li key={c.title} className={c.ok ? "ok" : "todo"}>
            <span className="tick">{c.ok ? "✓" : "○"}</span>
            <div>
              <strong>{c.title}</strong>
              {!c.ok && <p className="hint">{c.help}</p>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
