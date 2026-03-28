import type { PipelineContext, ResearchBrief } from "@/types/pipeline";
import { callLLMJson } from "../llm-client";
import { researchBriefSystem, researchBriefUser } from "../prompts/research-brief";

export async function runResearchBrief(ctx: PipelineContext): Promise<ResearchBrief> {
  const result = await callLLMJson<ResearchBrief>({
    messages: [
      { role: "system", content: researchBriefSystem() },
      { role: "user", content: researchBriefUser(ctx) },
    ],
    temperature: 0.6,
  });

  if (!result.keyFacts?.length) {
    throw new Error("Research brief returned no key facts");
  }

  return result;
}
