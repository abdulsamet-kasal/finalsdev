export async function POST(req: Request) {
  const {
    GEMINI_API_KEY: key,
    GEMINI_MODEL: model = "gemini-3.1-flash-lite",
    FINALS_TOKEN: token,
  } = process.env;
  if (!key || !model || !token)
    return new Response(
      "AI için sunucuda GEMINI_API_KEY ve FINALS_TOKEN ayarlanmalı.",
      { status: 503 },
    );
  if (req.headers.get("authorization") !== "Bearer " + token)
    return new Response("Erişim kodu geçersiz.", { status: 401 });
  const message = await req.text();
  if (message.length > 24000)
    return new Response("Metni kısalt.", { status: 413 });
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) +
        ":generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: "Türkçe bir final çalışma asistanısın. Kaynakta bulunmayan bilgileri belirt.",
              },
            ],
          },
          contents: [{ role: "user", parts: [{ text: message }] }],
        }),
        signal: AbortSignal.timeout(45000),
      },
    );
    if (r.status === 429)
      return new Response(
        "Gemini kota sınırına ulaşıldı. Daha sonra tekrar dene.",
        { status: 429 },
      );
    if (!r.ok) throw Error();
    const answer = (await r.json()).candidates?.[0]?.content?.parts
      ?.filter((p: { thought?: boolean }) => !p.thought)
      .map((p: { text?: string }) => p.text)
      .join("")
      .trim();
    if (!answer) throw Error();
    return new Response(answer);
  } catch {
    return new Response(
      "Gemini yanıt veremedi. Model ve bağlantıyı kontrol et.",
      { status: 502 },
    );
  }
}
