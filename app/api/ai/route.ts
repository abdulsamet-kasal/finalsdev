export async function POST(req: Request) {
  const {
    EVREN_API_KEY: key,
    EVREN_MODEL: model,
    FINALS_TOKEN: token,
  } = process.env;
  if (!key || !model || !token)
    return new Response(
      "AI için sunucuda EVREN_API_KEY, EVREN_MODEL ve FINALS_TOKEN ayarlanmalı.",
      { status: 503 },
    );
  if (req.headers.get("authorization") !== "Bearer " + token)
    return new Response("Erişim kodu geçersiz.", { status: 401 });
  const message = await req.text();
  if (message.length > 24000)
    return new Response("Metni kısalt.", { status: 413 });
  try {
    const r = await fetch(
      "https://evren-llmapi.ssyz.org.tr/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content:
                "Türkçe bir final çalışma asistanısın. Kaynakta bulunmayan bilgileri belirt.",
            },
            { role: "user", content: message },
          ],
        }),
        signal: AbortSignal.timeout(45000),
      },
    );
    const answer = (await r.json()).choices?.[0]?.message?.content;
    if (!answer) throw Error();
    return new Response(answer);
  } catch {
    return new Response(
      "Evren yanıt veremedi. Model ve bağlantıyı kontrol et.",
      { status: 502 },
    );
  }
}
