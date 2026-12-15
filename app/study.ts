export function required([mid, weight, project, pw, goal, min]: number[]) {
  const fw = 100 - weight - pw;
  if (fw <= 0) return "Ağırlıkları kontrol et";
  const n = Math.max(
    min,
    Math.ceil((100 * goal - mid * weight - project * pw) / fw),
  );
  return n > 100 ? "Hedefe ulaşılamıyor" : String(n);
}

export type Exam = { name: string; exam: string; time: string; room: string };
export const courseKey = (name: string) =>
  name
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .replace(/[^a-zçğöşü0-9]/g, "");
export function readExams(raw: string): Exam[] {
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw Error("Program okunamadı.");
  return rows.flatMap((x) => {
    const name = typeof x?.name === "string" ? x.name.trim() : "";
    if (
      !courseKey(name) ||
      name.length > 150 ||
      typeof x.exam !== "string" ||
      !/^20\d\d-\d\d-\d\d$/.test(x.exam)
    )
      return [];
    const d = Date.parse(x.exam);
    if (
      !Number.isFinite(d) ||
      new Date(d).toISOString().slice(0, 10) !== x.exam
    )
      return [];
    return [
      {
        name,
        exam: x.exam,
        time:
          typeof x.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)
            ? x.time
            : "",
        room: typeof x.room === "string" ? x.room.slice(0, 80) : "",
      },
    ];
  });
}

function canvasFor(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  return context;
}

export async function extract(
  file: File,
  exam: boolean,
  progress: (label: string) => void,
  accountId: string,
) {
  if (file.size > 12000000) throw Error("En fazla 12 MB dosya seç.");
  async function scan(canvas: HTMLCanvasElement) {
    let image = "";
    for (const quality of [0.9, 0.75, 0.55]) {
      image = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      if (image.length <= 3800000) break;
    }
    if (image.length > 3800000)
      throw Error("Görsel çok büyük. Daha küçük bir fotoğraf seç.");
    const request = () =>
      fetch("/api/ai", {
        method: "POST",
        headers: {
          "x-finals": "study",
          "x-account": accountId,
          "x-document": exam ? "exam" : "notes",
        },
        body: JSON.stringify({ image }),
      });
    let response = await request();
    const delay = Number(response.headers.get("Retry-After"));
    if (response.status === 429 && delay > 0 && delay <= 60) {
      progress("Sayfalar okunuyor… Kota için " + delay + " saniye bekleniyor.");
      await new Promise((resolve) => setTimeout(resolve, delay * 1000 + 500));
      response = await request();
    }
    const value = await response.text();
    if (!response.ok) throw Error(value.slice(0, 250));
    return value;
  }
  if (/\.(png|jpe?g|webp)$/i.test(file.name)) {
    const bitmap = await createImageBitmap(file);
    const ratio = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
    const ctx = canvasFor(
      Math.round(bitmap.width * ratio),
      Math.round(bitmap.height * ratio),
    );
    ctx.drawImage(bitmap, 0, 0, ctx.canvas.width, ctx.canvas.height);
    bitmap.close();
    return [await scan(ctx.canvas)];
  }
  const data = new Uint8Array(await file.arrayBuffer());
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const task = pdf.getDocument({ data });
    try {
      const doc = await task.promise;
      const pages: string[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        progress("Sayfa " + i + " / " + doc.numPages + " okunuyor…");
        const page = await doc.getPage(i);
        let value = exam
          ? ""
          : (await page.getTextContent()).items
              .map((t) => ("str" in t ? t.str : ""))
              .join(" ")
              .trim();
        if (
          !value ||
          (value.length < 60 &&
            (await page.getOperatorList()).fnArray.includes(
              pdf.OPS.paintImageXObject,
            ))
        ) {
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({
            scale: 2200 / Math.max(base.width, base.height),
          });
          const ctx = canvasFor(
            Math.ceil(viewport.width),
            Math.ceil(viewport.height),
          );
          await page.render({ canvas: ctx.canvas, viewport }).promise;
          value = await scan(ctx.canvas);
        }
        if (value) pages.push(exam ? value : "[" + i + "] " + value);
        page.cleanup();
      }
      return pages;
    } finally {
      await task.destroy();
    }
  }
  if (exam) throw Error("Program için PDF, JPG, PNG veya WebP seç.");
  return [await localText(file, data)];
}
async function localText(file: File, data: Uint8Array) {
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
  if (!/\.txt$/i.test(file.name)) throw Error("Desteklenmeyen dosya türü.");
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
