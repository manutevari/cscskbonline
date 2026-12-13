import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const MAX_PDF_BYTES = 15 * 1024 * 1024;
const MAX_PAGES = 60;

export async function extractOfficialPdfText(bytes: Uint8Array): Promise<{ text: string; pages: number }> {
  if (!bytes.byteLength || bytes.byteLength > MAX_PDF_BYTES) {
    throw new Error("PDF size is empty or exceeds the 15 MB extraction limit.");
  }
  const task = getDocument({
    data: bytes,
    useSystemFonts: true,
    disableFontFace: true,
    isEvalSupported: false,
    useWorkerFetch: false,
    verbosity: 0,
  });
  const document = await task.promise;
  try {
    const pageLimit = Math.min(document.numPages, MAX_PAGES);
    const pageTexts: string[] = [];
    for (let pageNumber = 1; pageNumber <= pageLimit; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items
        .map((item: any) => typeof item.str === "string" ? item.str : "")
        .filter(Boolean)
        .join(" ");
      pageTexts.push(text);
    }
    return { text: pageTexts.join("\n\n").replace(/[ \t]+/g, " ").trim(), pages: document.numPages };
  } finally {
    await document.destroy();
  }
}
