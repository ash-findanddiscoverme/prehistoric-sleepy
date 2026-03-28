import type { PipelineContext, QualityScore, PipelineConfig } from "@/types/pipeline";
import { callLLMJson } from "../llm-client";
import { qualityScorerSystem, qualityScorerUser } from "../prompts/quality-scorer";

export async function runQualityScore(
  ctx: PipelineContext,
  config: PipelineConfig = { maxRetries: 2, qualityThreshold: 6.0, slopThreshold: 5.0 },
): Promise<QualityScore> {
  const result = await callLLMJson<QualityScore>({
    messages: [
      { role: "system", content: qualityScorerSystem() },
      { role: "user", content: qualityScorerUser(ctx) },
    ],
    temperature: 0.2,
  });

  const dims = result.dimensions;
  const values = [
    dims.narrativeStrength,
    dims.specificity,
    dims.originality,
    dims.clarity,
    dims.factualGrounding,
    dims.pacing,
    dims.slopRisk,
  ];
  result.overall = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
  result.passed = result.overall >= config.qualityThreshold && dims.slopRisk >= config.slopThreshold;

  return result;
}
