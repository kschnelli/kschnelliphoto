import Link from "next/link";
import { notFound } from "next/navigation";
import { dbConfigured, sql } from "@/lib/db";
import { getSettings } from "@/lib/content";
import LocalTime from "@/components/admin/LocalTime";
import ConfirmButton from "@/components/admin/ConfirmButton";
import MarkRead from "@/components/admin/MarkRead";
import { messageAction } from "../../../actions";

export const dynamic = "force-dynamic";

interface Msg {
  id: number;
  name: string;
  email: string;
  body: string;
  created_at: Date;
  read_at: Date | null;
  replied_at: Date | null;
  archived: boolean;
}

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!dbConfigured || !Number.isInteger(n)) notFound();
  const d = sql();
  const [m] = await d<Msg[]>`
    select id, name, email, body, created_at, read_at, replied_at, archived
    from messages where id = ${n}`;
  if (!m) notFound();
  const settings = await getSettings();

  const when = m.created_at.toUTCString();
  const quoted = m.body.split("\n").map((l) => `> ${l}`).join("\n");
  const subject = `Re: Your message to ${settings.site_title}`;
  const mailto =
    `mailto:${m.email}?subject=${encodeURIComponent(subject)}` +
    `&body=${encodeURIComponent(`Hi ${m.name.split(" ")[0]},\n\n\n\nOn ${when}, ${m.name} wrote:\n${quoted}`)}`;

  return (
    <>
      {!m.read_at && <MarkRead id={m.id} />}
      <p><Link href="/admin/messages">← All messages</Link></p>
      <div className="card message">
        <div className="msg-head">
          <h1>{m.name}</h1>
          <p>
            <a href={`mailto:${m.email}`}>{m.email}</a> · <LocalTime iso={m.created_at.toISOString()} />
            {m.replied_at && <span className="tag">Replied</span>}
          </p>
        </div>
        <p className="msg-body">{m.body}</p>
        <div className="row">
          <a className="btn" href={mailto}>Reply by email</a>
          <form action={messageAction}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="op" value="replied" />
            <button className="btn-small" disabled={Boolean(m.replied_at)}>
              {m.replied_at ? "Marked as replied" : "Mark as replied"}
            </button>
          </form>
          <form action={messageAction}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="op" value={m.archived ? "unarchive" : "archive"} />
            <button className="btn-small">{m.archived ? "Move to inbox" : "Archive"}</button>
          </form>
          <form action={messageAction}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="op" value="unread" />
            <button className="btn-small ghost">Mark unread</button>
          </form>
          <form action={messageAction}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="op" value="delete" />
            <ConfirmButton label="Delete" message="Delete this message permanently?" />
          </form>
        </div>
        <p className="hint">“Reply by email” opens your email app with the message quoted, so the reply comes from your own address.</p>
      </div>
    </>
  );
}
