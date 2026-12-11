import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

export type RecruitmentPdfMetadata = {
  noticeId: string;
  engineKey: string;
  title: string;
  sourceUrl: string;
  retrievedAt?: string;
};

export type RecruitmentPdfPage = {
  pageNumber: number;
  text: string;
  characterCount: number;
};

export type RecruitmentPdfExtraction = {
  fileHash: string;
  pageCount: number;
  pages: RecruitmentPdfPage[];
  fullText: string;
  totalCharacters: number;
  ocrRequiredPages: number[];
  metadata: RecruitmentPdfMetadata;
};

export type PdfIngestionOptions = {
  maxBytes?: number;
  maxPages?: number;
  maxCharacters?: number;
  minimumTextCharactersPerPage?: number;
};

const DEFAULTS = {
  maxBytes: 20 * 1024 * 1024,
  maxPages: 200,
  maxCharacters: 3_000_000,
  minimumTextCharactersPerPage: 30,
};

function nonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/** Runtime validation at the untrusted PDF-ingestion boundary. */
export function validateRecruitmentPdfMetadata(
  value: unknown,
): RecruitmentPdfMetadata {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("PDF metadata must be an object.");
  }

  const input = value as Record<string, unknown>;
  for (const field of ["noticeId", "engineKey", "title", "sourceUrl"] as const) {
    if (!nonEmptyString(input[field])) {
      throw new TypeError(`PDF metadata field "${field}" is required.`);
    }
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(input.sourceUrl as string);
  } catch {
    throw new TypeError("PDF sourceUrl must be a valid URL.");
  }
  if (parsedUrl.protocol !== "https:") {
    throw new TypeError("PDF sourceUrl must use HTTPS.");
  }

  const retrievedAt = input.retrievedAt;
  if (retrievedAt !== undefined &&
      (typeof retrievedAt !== "string" || !Number.isFinite(Date.parse(retrievedAt)))) {
    throw new TypeError("PDF retrievedAt must be a valid date-time string.");
  }

  return {
    noticeId: (input.noticeId as string).trim(),
    engineKey: (input.engineKey as string).trim(),
    title: (input.title as string).trim(),
    sourceUrl: parsedUrl.toString(),
    ...(typeof retrievedAt === "string" ? { retrievedAt } : {}),
  };
}

function normalizeExtractedText(value: string): string {
  return value
    .replace(/\u0000/g, " ")
    .replace(/[\t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function validatePdfBytes(input: Uint8Array, maxBytes: number): void {
  if (!(input instanceof Uint8Array) || input.byteLength < 8) {
    throw new TypeError("A non-empty PDF byte buffer is required.");
  }
  if (input.byteLength > maxBytes) {
    throw new RangeError(`PDF exceeds the ${maxBytes}-byte ingestion limit.`);
  }
  const signature = String.fromCharCode(...input.subarray(0, 5));
  if (signature !== "%PDF-") {
    throw new TypeError("The uploaded file does not have a valid PDF signature.");
  }
}

function safeLimit(value: number | undefined, fallback: number, minimum: number): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < minimum) {
    throw new RangeError("PDF ingestion limits must be positive integers.");
  }
  return value;
}

/**
 * Extracts selectable text from a PDF and identifies pages likely to need OCR.
 * OCR is deliberately not fabricated here: scanned pages are returned in
 * ocrRequiredPages for a separately configured rasterization/OCR worker.
 */
export async function extractRecruitmentPdfText(
  bytes: Uint8Array,
  metadataInput: unknown,
  options: PdfIngestionOptions = {},
): Promise<RecruitmentPdfExtraction> {
  const metadata = validateRecruitmentPdfMetadata(metadataInput);
  const maxBytes = safeLimit(options.maxBytes, DEFAULTS.maxBytes, 1024);
  const maxPages = safeLimit(options.maxPages, DEFAULTS.maxPages, 1);
  const maxCharacters = safeLimit(options.maxCharacters, DEFAULTS.maxCharacters, 1);
  const minimumTextCharactersPerPage = safeLimit(
    options.minimumTextCharactersPerPage,
    DEFAULTS.minimumTextCharactersPerPage,
    0,
  );

  validatePdfBytes(bytes, maxBytes);

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const documentTask = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    isEvalSupported: false,
    useSystemFonts: true,
    stopAtErrors: true,
  });

  let document: Awaited<typeof documentTask.promise> | undefined;
  try {
    document = await documentTask.promise;
    if (document.numPages > maxPages) {
      throw new RangeError(`PDF has ${document.numPages} pages; limit is ${maxPages}.`);
    }

    const pages: RecruitmentPdfPage[] = [];
    const ocrRequiredPages: number[] = [];
    let totalCharacters = 0;

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const rawText = content.items
        .map((item: unknown) => {
          if (!item || typeof item !== "object" || !("str" in item)) return "";
          return typeof item.str === "string" ? item.str : "";
        })
        .filter(Boolean)
        .join(" ");
      const text = normalizeExtractedText(rawText);
      totalCharacters += text.length;

      if (totalCharacters > maxCharacters) {
        throw new RangeError(`Extracted PDF text exceeds the ${maxCharacters}-character limit.`);
      }
      if (text.replace(/\s/g, "").length < minimumTextCharactersPerPage) {
        ocrRequiredPages.push(pageNumber);
      }

      pages.push({ pageNumber, text, characterCount: text.length });
      page.cleanup();
    }

    return {
      fileHash: createHash("sha256").update(bytes).digest("hex"),
      pageCount: document.numPages,
      pages,
      fullText: pages.map((page) => page.text).filter(Boolean).join("\n\n"),
      totalCharacters,
      ocrRequiredPages,
      metadata: {
        ...metadata,
        retrievedAt: metadata.retrievedAt || new Date().toISOString(),
      },
    };
  } finally {
    if (document) await document.destroy();
    else await documentTask.destroy();
  }
}
