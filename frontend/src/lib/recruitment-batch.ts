import { chunkNotice, normalizeNoticeText, type NoticeChunk } from "@/lib/recruitment-rag";

export type RecruitmentBatchItem = {
  engineKey: string;
  examName: string;
  title: string;
  url: string;
  domain: string;
  text: string;
  chunks: NoticeChunk[];
  retrievedAt: string;
  dates: Record<string, string | null>;
  dateEvidence?: Array<{ field: string; rawDateText: string; excerpt: string }>;
  status: "discovery_lead" | "pending_review";
  sourceScore: number | null;
  signals?: string[];
  routing?: { distributorKey: string; category: string; authority: string };
};

export type RecruitmentBatchReport = {
  inputCount: number;
  acceptedCount: number;
  rejectedCount: number;
  duplicateCount: number;
  processedBatches: number;
  distributorCounts: Record<string, number>;
  failures: Array<{ sourceUrl: string; reason: string }>;
};

const BATCH_SIZE = 25;
const CHUNK_SIZE = 500;
const CHUNK_OVERLAP = 50;

function classify(engineKey: string, title: string, examName: string) {
  const key = engineKey.toLowerCase();
  const text = (title + " " + examName + " " + key).toLowerCase();
  if (key.includes("upsc") || key === "nda-cds") return { distributorKey: "upsc", category: "central_recruitment", authority: "Union Public Service Commission" };
  if (key.startsWith("ssc-")) return { distributorKey: "ssc", category: "central_recruitment", authority: "Staff Selection Commission" };
  if (key.startsWith("rrb-")) return { distributorKey: "railway", category: "railway_recruitment", authority: "Railway Recruitment Boards" };
  if (key.includes("ibps") || key.includes("sbi") || key.includes("rbi")) return { distributorKey: "banking", category: "banking_recruitment", authority: "Banking authority" };
  if (key.includes("tet") || key.includes("teacher") || /teaching|teacher/.test(text)) return { distributorKey: "teaching", category: "teaching_recruitment", authority: "Education recruitment authority" };
  if (key.startsWith("up") || key.includes("uppsc")) return { distributorKey: "up_state", category: "state_recruitment", authority: "Uttar Pradesh recruitment authority" };
  return { distributorKey: "general", category: "general_recruitment", authority: examName || "Recruitment authority" };
}

function validateItem(item: RecruitmentBatchItem): string | null {
  if (!item.engineKey?.trim()) return "Missing engineKey";
  if (!item.title?.trim()) return "Missing notice title";
  if (!item.text?.trim()) return "Empty extracted notice text";
  try {
    const parsed = new URL(item.url);
    if (parsed.protocol !== "https:") return "Notice URL must use HTTPS";
    if (parsed.hostname.toLowerCase() !== item.domain.toLowerCase()) return "Source domain does not match notice URL host";
  } catch {
    return "Invalid notice URL";
  }
  return null;
}

/**
 * Batch distribution/classification/cleaning stage for the recruitment graph.
 * Deterministic and model-free. Any rejection is surfaced in the report, not silently dropped.
 */
export function processRecruitmentBatch(input: RecruitmentBatchItem[]): {
  notices: RecruitmentBatchItem[];
  report: RecruitmentBatchReport;
} {
  const report: RecruitmentBatchReport = {
    inputCount: input.length, acceptedCount: 0, rejectedCount: 0, duplicateCount: 0,
    processedBatches: Math.ceil(input.length / BATCH_SIZE), distributorCounts: {}, failures: [],
  };
  const seenUrls = new Set<string>();
  const accepted: RecruitmentBatchItem[] = [];

  for (let batchStart = 0; batchStart < input.length; batchStart += BATCH_SIZE) {
    const batch = input.slice(batchStart, batchStart + BATCH_SIZE);
    for (const item of batch) {
      const normalizedUrl = item.url.trim().replace(/#.*$/, "");
      if (seenUrls.has(normalizedUrl)) {
        report.duplicateCount++;
        continue;
      }
      seenUrls.add(normalizedUrl);
      const issue = validateItem(item);
      if (issue) {
        report.rejectedCount++;
        report.failures.push({ sourceUrl: item.url || "unknown", reason: issue });
        continue;
      }

      const cleaned = normalizeNoticeText(item.text).slice(0, 60000);
      const route = classify(item.engineKey, item.title, item.examName);
      const chunks = chunkNotice(cleaned, {
        noticeId: normalizedUrl,
        engineKey: item.engineKey,
        title: item.title.trim().slice(0, 240),
        sourceUrl: normalizedUrl,
        sourceDomain: item.domain.toLowerCase(),
        retrievedAt: item.retrievedAt,
      }, CHUNK_SIZE, CHUNK_OVERLAP);

      if (!chunks.length) {
        report.rejectedCount++;
        report.failures.push({ sourceUrl: normalizedUrl, reason: "No chunks generated after cleaning" });
        continue;
      }

      accepted.push({
        ...item,
        title: item.title.trim().slice(0, 240),
        url: normalizedUrl,
        domain: item.domain.toLowerCase(),
        text: cleaned,
        chunks,
        status: "pending_review",
        routing: route,
      });
      report.distributorCounts[route.distributorKey] = (report.distributorCounts[route.distributorKey] || 0) + 1;
      report.acceptedCount++;
    }
  }
  return { notices: accepted, report };
}
