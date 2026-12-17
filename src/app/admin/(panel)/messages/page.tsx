import Link from "next/link";
import { dbConfigured, sql } from "@/lib/db";
import LocalTime from "@/components/admin/LocalTime";

export const dynamic = "force-dynamic";

interface Row {
  id: number;
  name: string;
  email: string;
  body: string;
  created_at: Date;
  read_at: Date | null;
  replied_at: Date | null;
}

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  const archived = view === "archived";
  const rows: Row[] = dbConfigured
    ? [
        ...(await sql()<Row[]>`
          select id, name, email, left(body, 160) as body, created_at, read_at, replied_at
          from messages where archived = ${archived}
          order by created_at desc limit 300`),
      ]
    : [];

  return (
    <>
      <h1>Messages</h1>
      <div className="tabs">
        <Link href="/admin/messages" className={!archived ? "active" : ""}>Inbox</Link>
        <Link href="/admin/messages?view=archived" className={archived ? "active" : ""}>Archived</Link>
      </div>
      {rows.length === 0 ? (
        <p className="hint">{archived ? "No archived messages." : "No messages yet. Messages sent through your Contact page will appear here."}</p>
      ) : (
        <ul className="msg-list">
          {rows.map((m) => (
            <li key={m.id} className={m.read_at ? "" : "unread"}>
              <Link href={`/admin/messages/${m.id}`}>
                <span className="m-from">
                  {m.name} <span className="m-email">&lt;{m.email}&gt;</span>
                </span>
                <span className="m-snippet">{m.body}</span>
                <span className="m-meta">
                  {m.replied_at && <span className="tag">Replied</span>}
                  {!m.read_at && <span className="tag new">New</span>}
                  <LocalTime iso={m.created_at.toISOString()} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
