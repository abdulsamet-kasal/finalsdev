import { account } from "../../auth";
import { generate } from "../../gemini";
export async function POST(req: Request) {
  const user = await account(req);
  if (!user || req.headers.get("x-account") !== user.id)
    return new Response("Oturum değişti. Sayfayı yenileyip tekrar giriş yap.", {
      status: 401,
    });
  return generate(req);
}
