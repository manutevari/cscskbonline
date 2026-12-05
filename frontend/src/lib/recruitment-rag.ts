import { createHash } from "node:crypto";

export type NoticeChunk = {
  chunkIndex: number;
  text: string;
  contentHash: string;
  metadata: {
    noticeId: string;
    engineKey: string;
    title: string;
    sourceUrl: string;
    sourceDomain: string;
    retrievedAt: string;
    evidenceStatus: "discovery_lead";
  };
};

export function normalizeNoticeText(input: string): string {
  return input
    .replace(/\r/g, "\n")
    .replace(/[\t ]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\n[ \t]+/g, "\n")
    .trim();
}

export function chunkNotice(
  input: string,
  metadata: Omit<NoticeChunk["metadata"], "evidenceStatus">,
  maxChars = 1400,
  overlap = 180,
): NoticeChunk[] {
  const text = normalizeNoticeText(input);
  if (!text) return [];
  const safeMax = Math.max(400, Math.min(maxChars, 2400));
  const safeOverlap = Math.max(0, Math.min(overlap, Math.floor(safeMax / 4)));
  const paragraphs = text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if (paragraph.length > safeMax) {
      if (current) { chunks.push(current); current = ""; }
      let offset = 0;
      while (offset < paragraph.length) {
        const end = Math.min(offset + safeMax, paragraph.length);
        chunks.push(paragraph.slice(offset, end));
        if (end === paragraph.length) break;
        offset = end - safeOverlap;
      }
      continue;
    }
    if (!current) current = paragraph;
    else if (current.length + paragraph.length + 2 <= safeMax) current += "\n\n" + paragraph;
    else { chunks.push(current); current = paragraph; }
  }
  if (current) chunks.push(current);

  return chunks.map((chunk, chunkIndex) => ({
    chunkIndex,
    text: chunk,
    contentHash: createHash("sha256").update(chunk).digest("hex"),
    metadata: { ...metadata, evidenceStatus: "discovery_lead" },
  }));
}
