import { db, account, access } from "../../auth";
import { blank, workspace } from "../../workspace";

export async function GET(req: Request) {
  const user = await access(req);
  if (!user) return new Response(null, { status: 401 });
  if (!user.allowed)
    return Response.json(
      { reason: user.approved ? "ip" : "pending", ip: user.ip },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  const { rows } = await db.query(
    "SELECT data,revision FROM study_workspace WHERE user_id=$1",
    [user.id],
  );
  return Response.json(
    {
      id: user.id,
      email: user.email,
      admin: user.admin,
      revision: rows[0]?.revision ?? 0,
      data: rows[0]?.data ?? blank(user.name),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function PUT(req: Request) {
  const user = await account(req);
  if (!user || req.headers.get("x-account") !== user.id)
    return new Response(null, { status: 401 });
  const revision = Number(req.headers.get("if-match"));
  if (
    !req.headers.has("if-match") ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  )
    return new Response(null, { status: 400 });
  const body = await req.text();
  if (Buffer.byteLength(body) > 4000000)
    return new Response(null, { status: 413 });
  let value;
  try {
    value = workspace.parse(JSON.parse(body));
  } catch {
    return new Response(null, { status: 400 });
  }
  const result =
    revision === 0
      ? await db.query(
          "INSERT INTO study_workspace(user_id,data,revision) VALUES ($1,$2,1) ON CONFLICT DO NOTHING",
          [user.id, value],
        )
      : await db.query(
          "UPDATE study_workspace SET data=$2,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$3",
          [user.id, value, revision],
        );
  return new Response(null, { status: result.rowCount ? 204 : 409 });
}
