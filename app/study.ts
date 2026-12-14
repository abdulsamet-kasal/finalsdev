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
