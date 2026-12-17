import "server-only";
import postgres from "postgres";

export const DATABASE_URL =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

/** True when a Postgres connection string is configured. */
export const dbConfigured = DATABASE_URL !== "";

const globalForDb = globalThis as unknown as { __sql?: postgres.Sql };

export function sql(): postgres.Sql {
  if (!DATABASE_URL) {
    throw new Error(
      "No database configured. Set DATABASE_URL (Vercel: Storage → Neon Postgres).",
    );
  }
  if (!globalForDb.__sql) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(DATABASE_URL);
    globalForDb.__sql = postgres(DATABASE_URL, {
      ssl: local ? false : "require",
      // Neon's pooled endpoint (pgbouncer) does not support prepared statements.
      prepare: false,
      max: 5,
      idle_timeout: 20,
    });
  }
  return globalForDb.__sql;
}
