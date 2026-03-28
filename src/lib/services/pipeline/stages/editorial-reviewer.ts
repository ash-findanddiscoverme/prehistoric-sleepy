import type { PipelineContext, EditorialReview } from "@/types/pipeline";
import { callLLMJson } from "../llm-client";
import { editorialReviewerSystem, editorialReviewerUser } from "../prompts/editorial-reviewer";

export async function runEditorialReview(ctx: PipelineContext): Promise<EditorialReview> {
  const result = await callLLMJson<EditorialReview>({
    messages: [
      { role: "system", content: editorialReviewerSystem() },
      { role: "user", content: editorialReviewerUser(ctx) },
    ],
    temperature: 0.3,
  });

  if (!result.overallAssessment) {
    throw new Error("Editorial review returned no assessment");
  }

  if (!result.sectionsToRevise) {
    result.sectionsToRevise = result.issues
      .filter(i => i.severity === "critical" || i.severity === "major")
      .map(i => i.sectionOrder)
      .filter((v, i, a) => a.indexOf(v) === i);
  }

  return result;
}
