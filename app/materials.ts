import { extract, courseKey } from "./study";
import { materials, type Workspace } from "./workspace";

export async function prepare(
  file: File,
  userId: string,
  data: Workspace,
  progress: (value: string) => void,
) {
  const notes = (await extract(file, false, progress, userId))
    .join("\n")
    .trim();
  if (!notes) throw Error("Belge boş veya metin okunamadı.");
  const parts = notes.match(/[\s\S]{1,24000}/gu)!;
  const sets = [];
  for (const [i, part] of parts.entries()) {
    progress(
      "Konular, kartlar ve test hazırlanıyor · " + (i + 1) + "/" + parts.length,
    );
    const payload = JSON.stringify({
      dersler: data.courses.slice(0, 40).map((x) => x.name.slice(0, 100)),
      kaynak: part,
    });
    const request = () =>
      fetch("/api/ai", {
        method: "POST",
        headers: {
          "x-finals": "study",
          "x-account": userId,
          "x-materials": "generate",
        },
        body: payload,
      });
    let res = await request();
    const delay = Number(res.headers.get("Retry-After"));
    if (res.status === 429 && delay > 0 && delay <= 60) {
      progress("Kota yenilenince devam edilecek · " + delay + " sn");
      await new Promise((resolve) => setTimeout(resolve, delay * 1000 + 500));
      res = await request();
    }
    if (!res.ok) throw Error((await res.text()).slice(0, 200));
    const value = materials.safeParse(await res.json().catch(() => null));
    if (!value.success || !courseKey(value.data.subject))
      throw Error(
        "Geçerli bir çalışma seti oluşturulamadı. Daha net veya kısa bir belge dene.",
      );
    sets.push(value.data);
  }
  return {
    notes,
    subject: sets[0].subject,
    topics: [...new Set(sets.flatMap((x) => x.topics))],
    cards: sets.flatMap((x) => x.cards),
    questions: sets.flatMap((x) => x.questions),
    summary: sets.map((x) => x.summary).join("\n\n"),
  };
}

export function switchChat(s: Workspace, index = -1) {
  const archive = (s.archive ??= []);
  const next = index < 0 ? null : archive.splice(index, 1)[0];
  if (s.conversation.length)
    archive.unshift({
      title: s.chatTitle || s.conversation[0].slice(0, 55),
      subject: s.chatSubject || s.courses[s.selected]?.name || "",
      messages: s.conversation,
    });
  s.conversation = next?.messages || [];
  s.chatTitle = next?.title || "";
  s.chatSubject = next?.subject || "";
  const i = s.courses.findIndex((x) => x.name === next?.subject);
  if (i >= 0) s.selected = i;
}
