import { redirect } from "next/navigation";
import { authConfigured, isAdmin } from "@/lib/auth";
import { login } from "../actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  const needsEmail = Boolean(process.env.ADMIN_EMAIL);
  return (
    <div className="login-wrap">
      <form action={login} className="login-card">
        <h1>Sign in</h1>
        <p className="hint">Manage the photos, pages and messages on your site.</p>
        {!authConfigured && (
          <p className="notice error">
            Admin login isn&apos;t set up yet. Add an <code>ADMIN_PASSWORD</code> environment
            variable in Vercel (Project → Settings → Environment Variables) and redeploy.
          </p>
        )}
        {error && <p className="notice error">Incorrect {needsEmail ? "email or " : ""}password.</p>}
        {needsEmail && (
          <label className="field">
            <span className="field-label">Email</span>
            <input name="email" type="email" autoComplete="username" required autoFocus />
          </label>
        )}
        <label className="field">
          <span className="field-label">Password</span>
          <input name="password" type="password" autoComplete="current-password" required autoFocus={!needsEmail} />
        </label>
        <button className="btn" disabled={!authConfigured}>Sign in</button>
      </form>
    </div>
  );
}
