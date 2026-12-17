import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

export const authConfigured = Boolean(process.env.ADMIN_PASSWORD);

function secretKey(): string {
  // SESSION_SECRET is optional; otherwise derive a key from the password so
  // that changing the password signs everyone out.
  return (
    process.env.SESSION_SECRET ||
    createHash("sha256")
      .update("session-key:" + (process.env.ADMIN_PASSWORD ?? ""))
      .digest("hex")
  );
}

function sign(payload: string): string {
  return createHmac("sha256", secretKey()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkCredentials(email: string, password: string): boolean {
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedPassword) return false;
  const expectedEmail = process.env.ADMIN_EMAIL;
  // Evaluate both so timing does not reveal which one was wrong.
  const passwordOk = safeEqual(password, expectedPassword);
  const emailOk = expectedEmail
    ? safeEqual(email.trim().toLowerCase(), expectedEmail.trim().toLowerCase())
    : true;
  return passwordOk && emailOk;
}

export async function createSession(): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `v1.${exp}`;
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  if (!authConfigured) return false;
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  const [version, exp, sig] = parts;
  if (version !== "v1") return false;
  if (!safeEqual(sig, sign(`${version}.${exp}`))) return false;
  return Number(exp) > Math.floor(Date.now() / 1000);
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
