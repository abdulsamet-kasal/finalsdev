import { isIP } from "node:net";
import { betterAuth } from "better-auth";
import { Pool } from "pg";

export const db = new Pool({
  connectionString: process.env.DATABASE_URL?.replace(
    "sslmode=require",
    "sslmode=verify-full",
  ),
  max: 4,
  connectionTimeoutMillis: 12000,
  idleTimeoutMillis: 10000,
});
export const auth = betterAuth({
  appName: "finalsdev",
  database: db,
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 90,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
    },
  },
  session: { expiresIn: 604800, updateAge: 86400 },
});

export async function access(req: Request) {
  const user = (await auth.api.getSession({ headers: req.headers }))?.user;
  if (!user) return null;
  const forwarded =
    req.headers.get("x-vercel-forwarded-for") ||
    req.headers.get("x-forwarded-for");
  // Only the Vercel edge is trusted to supply the public client address.
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(process.env.BETTER_AUTH_URL).hostname,
  );
  const ip =
    process.env.VERCEL === "1" ? forwarded : local ? "127.0.0.1" : null;
  const valid = ip && isIP(ip) && !ip.includes("%") ? ip : null;
  const { rows } = await db.query(
    `INSERT INTO study_access(user_id,last_ip) VALUES($1,$2::inet)
 ON CONFLICT(user_id) DO UPDATE SET last_ip=EXCLUDED.last_ip
 RETURNING admin,approved,allowed_ip=$2::inet AS matches`,
    [user.id, valid],
  );
  const rule = rows[0];
  return {
    ...user,
    admin: Boolean(rule.admin),
    allowed: Boolean(rule.admin || (rule.approved && rule.matches)),
    approved: Boolean(rule.approved),
    ip: valid,
  };
}
export async function account(req: Request) {
  const u = await access(req);
  return u?.allowed ? u : null;
}
