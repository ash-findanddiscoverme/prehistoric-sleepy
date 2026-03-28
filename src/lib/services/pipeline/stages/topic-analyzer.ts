import type { PipelineContext, TopicAnalysis } from "@/types/pipeline";
import { callLLMJson } from "../llm-client";
import { topicAnalyzerSystem, topicAnalyzerUser } from "../prompts/topic-analyzer";

export async function runTopicAnalysis(ctx: PipelineContext): Promise<TopicAnalysis> {
  const result = await callLLMJson<TopicAnalysis>({
    messages: [
      { role: "system", content: topicAnalyzerSystem() },
      { role: "user", content: topicAnalyzerUser(ctx) },
    ],
    temperature: 0.6,
  });

  if (!result.coreConcept || !result.subTopics?.length) {
    throw new Error("Topic analysis returned incomplete data");
  }

  return result;
}
