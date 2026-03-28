import type { PipelineContext, NarrativeAngle } from "@/types/pipeline";
import { callLLMJson } from "../llm-client";
import { narrativeAngleSystem, narrativeAngleUser } from "../prompts/narrative-angle";

export async function runNarrativeAngle(ctx: PipelineContext): Promise<NarrativeAngle> {
  const result = await callLLMJson<NarrativeAngle>({
    messages: [
      { role: "system", content: narrativeAngleSystem() },
      { role: "user", content: narrativeAngleUser(ctx) },
    ],
    temperature: 0.7,
  });

  if (!result.chosen?.thesis || !result.centralQuestion) {
    throw new Error("Narrative angle returned incomplete data");
  }

  return result;
}
