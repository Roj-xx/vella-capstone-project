export async function readPdf(file) {
  if (!file.name.toLowerCase().endsWith(".pdf") || file.size > 20 * 1024 * 1024)
    throw Error("Choose a PDF smaller than 20 MB.");
  const [pdfjs, worker] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  });
  try {
    const pdf = await task.promise,
      sections = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n),
        content = await page.getTextContent();
      const text = content.items
        .filter((i) => "str" in i)
        .map((i) => i.str + (i.hasEOL ? "\n" : " "))
        .join("")
        .trim();
      if (!text)
        throw Error(
          "Page " +
            n +
            " has no selectable text. Import a text-based PDF or apply OCR first.",
        );
      sections.push(text);
      page.cleanup();
    }
    return sections;
  } finally {
    await task.destroy();
  }
}
