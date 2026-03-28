import type { PipelineContext, StoryBlueprint } from "@/types/pipeline";
import { callLLMJson } from "../llm-client";
import { storyBlueprintSystem, storyBlueprintUser } from "../prompts/story-blueprint";

export async function runStoryBlueprint(ctx: PipelineContext): Promise<StoryBlueprint> {
  const result = await callLLMJson<StoryBlueprint>({
    messages: [
      { role: "system", content: storyBlueprintSystem() },
      { role: "user", content: storyBlueprintUser(ctx) },
    ],
    temperature: 0.7,
  });

  if (!result.sections?.length || !result.narrativeArc) {
    throw new Error("Story blueprint returned incomplete data");
  }

  result.totalTargetWords = ctx.totalTargetWords;

  const currentTotal = result.sections.reduce((sum, s) => sum + (s.targetWords || 0), 0);
  if (currentTotal > 0) {
    const ratio = ctx.totalTargetWords / currentTotal;
    result.sections = result.sections.map(s => ({
      ...s,
      targetWords: Math.round((s.targetWords || 0) * ratio),
    }));
  }

  return result;
}
