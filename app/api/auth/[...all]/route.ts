import { auth } from "../../../auth";
import { toNextJsHandler } from "better-auth/next-js";
const handler = toNextJsHandler(auth);
export async function POST(req: Request) {
  if (
    ![
      "/api/auth/sign-in/email",
      "/api/auth/sign-up/email",
      "/api/auth/sign-out",
    ].includes(new URL(req.url).pathname)
  )
    return new Response(null, { status: 404 });
  return handler.POST(req);
}
