import type { PipelineContext, ScriptDraft } from "@/types/pipeline";
import { callLLMJson } from "../llm-client";
import { scriptWriterSystem, scriptWriterUser } from "../prompts/script-writer";

export async function runScriptWriter(ctx: PipelineContext): Promise<ScriptDraft> {
  const result = await callLLMJson<ScriptDraft>({
    messages: [
      { role: "system", content: scriptWriterSystem() },
      { role: "user", content: scriptWriterUser(ctx) },
    ],
    temperature: 0.8,
    maxTokens: 8000,
  });

  if (!result.sections?.length) {
    throw new Error("Script writer returned no sections");
  }

  result.sections = result.sections.map(s => ({
    ...s,
    wordCount: s.content.split(/\s+/).filter(Boolean).length,
  }));

  result.fullText = result.sections.map(s => s.content).join("\n\n");
  result.wordCount = result.fullText.split(/\s+/).filter(Boolean).length;

  return result;
}
