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
export async function account(req: Request) {
  return (await auth.api.getSession({ headers: req.headers }))?.user;
}
