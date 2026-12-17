"use client";

import { useActionState, useState } from "react";
import { sendMessage, type ContactState } from "./actions";

export default function ContactForm({ success }: { success: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, { ok: false });
  const [started] = useState(() => Date.now());

  if (state.ok) {
    return <p className="notice" role="status">{success}</p>;
  }

  return (
    <form action={action} className="form">
      {state.error && <p className="notice error" role="alert">{state.error}</p>}
      <input type="hidden" name="started" value={started} />
      <div className="hp" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label>
        Name
        <input name="name" required maxLength={120} autoComplete="name" />
      </label>
      <label>
        Email
        <input name="email" type="email" required maxLength={200} autoComplete="email" />
      </label>
      <label>
        Message
        <textarea name="message" required maxLength={5000} />
      </label>
      <button className="btn" disabled={pending}>{pending ? "Sending…" : "Send"}</button>
    </form>
  );
}
