import { getMigrations } from "better-auth/db/migration";
import { auth, db } from "../app/auth.ts";
if (!process.env.DATABASE_URL) throw Error("DATABASE_URL eksik");
try {
  const plan = await getMigrations(auth.options);
  await plan.runMigrations();
  await db.query(`CREATE TABLE IF NOT EXISTS study_workspace(
 user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
 revision integer NOT NULL DEFAULT 0,
 data jsonb,
 updated_at timestamptz NOT NULL DEFAULT now()
 )`);
  console.log("Hesap ve çalışma alanı tabloları hazır.");
} finally {
  await db.end();
}
