/**
 * Backward-compatible entry point for contextual recruitment date extraction.
 * Parsing, schema checks, evidence checks and bounded retries run in LangGraph.
 */
import { runRecruitmentExtractionGraph } from "@/lib/recruitment-extraction-graph";

export async function extractRecruitmentDatesWithHuggingFace(
  sourceText: string,
  deterministicDates: Record<string, string | null>,
): Promise<Record<string, string | null>> {
  try {
    return await runRecruitmentExtractionGraph(sourceText, deterministicDates);
  } catch {
    // Keep official-source discovery resilient; never log provider payloads or secrets.
    return deterministicDates;
  }
}
