"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { dbConfigured, sql } from "@/lib/db";

export type ContactState = { ok: boolean; error?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function sendMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Bot traps: a hidden field humans never fill, and a "too fast" check.
  const honeypot = String(formData.get("website") ?? "");
  const started = Number(formData.get("started") ?? 0);
  if (honeypot || (started && Date.now() - started < 2500)) {
    return { ok: true }; // pretend success, store nothing
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const body = String(formData.get("message") ?? "").trim();

  if (!name || name.length > 120) return { ok: false, error: "Please enter your name." };
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (body.length < 2) return { ok: false, error: "Please write a message." };
  if (body.length > 5000) return { ok: false, error: "Your message is too long (5,000 characters max)." };

  if (!dbConfigured) {
    return { ok: false, error: "The contact form isn't available right now. Please try again later." };
  }

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = createHash("sha256")
    .update(ip + ":" + (process.env.ADMIN_PASSWORD ?? "salt"))
    .digest("hex");

  try {
    const db = sql();
    const [{ count }] = await db<{ count: number }[]>`
      select count(*)::int as count from messages
      where ip_hash = ${ipHash} and created_at > now() - interval '1 hour'`;
    if (count >= 5) {
      return { ok: false, error: "Too many messages from your connection. Please try again later." };
    }
    await db`insert into messages (name, email, body, ip_hash) values (${name}, ${email}, ${body}, ${ipHash})`;
    return { ok: true };
  } catch (err) {
    console.error("[contact] failed to store message", err);
    return { ok: false, error: "Something went wrong sending your message. Please try again." };
  }
}
