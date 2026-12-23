import { createHash } from "node:crypto";

export type NoticeChunk = {
  chunkIndex: number;
  text: string;
  contentHash: string;
  tokenCount: number;
  metadata: {
    noticeId: string;
    engineKey: string;
    title: string;
    sourceUrl: string;
    sourceDomain: string;
    retrievedAt: string;
    evidenceStatus: "discovery_lead";
    tokenCount: number;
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
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Token-bounded chunking for notices. The current tokenizer uses whitespace
 * tokens as a deterministic proxy; it is not a model-specific subword tokenizer.
 * Defaults are 500 tokens with 50-token overlap. Replace with the configured
 * tokenizer when one is available without changing the chunk metadata contract.
 */
export function chunkNotice(
  input: string,
  metadata: Omit<NoticeChunk["metadata"], "evidenceStatus" | "tokenCount">,
  maxTokens = 500,
  overlap = 50,
): NoticeChunk[] {
  const text = normalizeNoticeText(input);
  if (!text) return [];
  const safeMax = Math.max(100, Math.min(maxTokens, 1200));
  const safeOverlap = Math.max(0, Math.min(overlap, Math.floor(safeMax / 4)));
  const tokens = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let offset = 0;

  while (offset < tokens.length) {
    const end = Math.min(offset + safeMax, tokens.length);
    chunks.push(tokens.slice(offset, end).join(" "));
    if (end === tokens.length) break;
    offset = end - safeOverlap;
  }

  return chunks.map((chunk, chunkIndex) => {
    const tokenCount = chunk.split(/\s+/).filter(Boolean).length;
    return {
      chunkIndex,
      text: chunk,
      contentHash: createHash("sha256").update(chunk).digest("hex"),
      tokenCount,
      metadata: { ...metadata, evidenceStatus: "discovery_lead", tokenCount },
    };
  });
}
