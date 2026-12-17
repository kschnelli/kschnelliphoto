import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { dbConfigured, sql } from "@/lib/db";
import { logout } from "../actions";
import AdminNav from "./AdminNav";

async function unreadCount(): Promise<number> {
  if (!dbConfigured) return 0;
  try {
    const [{ count }] = await sql()<{ count: number }[]>`
      select count(*)::int as count from messages where read_at is null and not archived`;
    return count;
  } catch {
    return 0;
  }
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const unread = await unreadCount();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">Site admin</div>
        <AdminNav unread={unread} />
        <div className="sidebar-foot">
          <Link href="/" target="_blank">View site ↗</Link>
          <form action={logout}><button className="link-btn">Sign out</button></form>
        </div>
      </aside>
      <div className="content">
        {!dbConfigured && (
          <p className="notice error">
            No database is connected, so changes can&apos;t be saved yet. See the checklist on the
            Dashboard.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
