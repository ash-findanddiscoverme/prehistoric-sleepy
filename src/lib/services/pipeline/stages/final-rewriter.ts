import type { PipelineContext, ScriptDraft } from "@/types/pipeline";
import { callLLMJson } from "../llm-client";
import { finalRewriterSystem, finalRewriterUser } from "../prompts/final-rewriter";

export async function runFinalRewrite(ctx: PipelineContext): Promise<ScriptDraft> {
  const review = ctx.editorialReview;

  if (!review || review.sectionsToRevise.length === 0) {
    return ctx.scriptDraft!;
  }

  const result = await callLLMJson<ScriptDraft>({
    messages: [
      { role: "system", content: finalRewriterSystem() },
      { role: "user", content: finalRewriterUser(ctx) },
    ],
    temperature: 0.7,
    maxTokens: 8000,
  });

  if (!result.sections?.length) {
    throw new Error("Final rewriter returned no sections");
  }

  result.sections = result.sections.map(s => ({
    ...s,
    wordCount: s.content.split(/\s+/).filter(Boolean).length,
  }));

  result.fullText = result.sections.map(s => s.content).join("\n\n");
  result.wordCount = result.fullText.split(/\s+/).filter(Boolean).length;

  return result;
}
