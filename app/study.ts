export function required([mid, weight, project, pw, goal, min]: number[]) {
  const fw = 100 - weight - pw;
  if (fw <= 0) return "Ağırlıkları kontrol et";
  const n = Math.max(
    min,
    Math.ceil((100 * goal - mid * weight - project * pw) / fw),
  );
  return n > 100 ? "Hedefe ulaşılamıyor" : String(n);
}
export async function extract(file: File) {
  if (file.size > 12000000) throw Error();
  const data = new Uint8Array(await file.arrayBuffer());
  if (/pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const task = pdf.getDocument({ data });
    const doc = await task.promise;
    let out = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i);
      out +=
        "\n[" +
        i +
        "] " +
        (await p.getTextContent()).items
          .map((a) => ("str" in a ? a.str : ""))
          .join(" ");
    }
    await task.destroy();
    return out;
  }
  if (/(docx|pptx)$/i.test(file.name)) {
    const { unzipSync, strFromU8 } = await import("fflate");
    let total = 0;
    const files = unzipSync(data, {
      filter: (f) => {
        if (!/^(word\/document|ppt\/slides\/slide\d+)\.xml$/.test(f.name))
          return false;
        total += f.originalSize;
        if (total > 15000000) throw Error();
        return true;
      },
    });
    return Object.keys(files)
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
      .map((k) =>
        Array.from(
          new DOMParser()
            .parseFromString(strFromU8(files[k]), "application/xml")
            .getElementsByTagNameNS("*", "t"),
        )
          .map((t) => t.textContent)
          .join(" "),
      )
      .join("\n");
  }
  return file.text();
}

// Split the entire source into study blocks, preserving references to the original text.
export function schedule(
  notes: string,
  minutes: number,
  level: string,
  days: number,
  weak: string[],
) {
  const source = notes.trim();
  if (!source) return [];
  const count = Math.min(
    Math.max(1, days),
    Math.ceil(source.length / (minutes * (level === "Başlangıç" ? 30 : 60))),
  );
  const blocks = [];
  let offset = 0;
  for (let i = 0; i < count; i++) {
    let end = offset + Math.ceil((source.length - offset) / (count - i));
    if (i < count - 1) {
      const space = source.lastIndexOf(" ", end);
      if (space > offset + (end - offset) * 0.8) end = space;
    }
    const text = source.slice(offset, end).trim();
    offset = end;
    const review = Math.ceil(minutes * (weak.length ? 0.4 : 0.2));
    blocks.push({
      text,
      title: text.slice(0, 72) + (text.length > 72 ? "…" : ""),
      task:
        minutes -
        review +
        " dk " +
        (level === "Başlangıç"
          ? "temel kavramları örneklerle açıkla"
          : level === "İleri"
            ? "sınav soruları yaz ve çöz"
            : "ana fikirleri özetle") +
        " · " +
        review +
        " dk " +
        (weak.length
          ? "yanlışını tekrar et — " + weak[i % weak.length]
          : "notlara bakmadan kendini sına"),
    });
  }
  return blocks;
}
