import { account, db } from "../../auth";
import { isIP } from "node:net";

export async function GET(req: Request) {
  const admin = await account(req);
  if (!admin?.admin) return new Response(null, { status: 403 });
  const { rows } =
    await db.query(`SELECT u.id,u.email,u.name,coalesce(a.approved,false) as approved,
 host(a.allowed_ip) as ip,host(a.last_ip) as recent
 FROM "user" u LEFT JOIN study_access a ON a.user_id=u.id
 WHERE NOT coalesce(a.admin,false) ORDER BY approved,u."createdAt" DESC`);
  return Response.json(rows, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function PUT(req: Request) {
  const admin = await account(req);
  if (!admin?.admin || req.headers.get("x-account") !== admin.id)
    return new Response(null, { status: 403 });
  const data = await req.json().catch(() => null);
  if (
    typeof data?.id !== "string" ||
    typeof data.approved !== "boolean" ||
    (data.approved &&
      (typeof data.ip !== "string" || !isIP(data.ip) || data.ip.includes("%")))
  )
    return new Response(null, { status: 400 });
  const result = await db.query(
    `INSERT INTO study_access(user_id,approved,allowed_ip)
 SELECT id,$2,$3::inet FROM "user" WHERE id=$1
 ON CONFLICT(user_id) DO UPDATE SET approved=EXCLUDED.approved,allowed_ip=EXCLUDED.allowed_ip
 WHERE NOT study_access.admin`,
    [data.id, data.approved, data.approved ? data.ip : null],
  );
  return new Response(null, { status: result.rowCount ? 204 : 409 });
}
