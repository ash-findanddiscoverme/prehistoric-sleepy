import type { PipelineContext } from "@/types/pipeline";

export function researchBriefSystem(): string {
  return `You are a meticulous fact-checker and research assistant preparing a research brief for a documentary scriptwiter.
\nYour job is to produce a rich, specific, well-sourced (by claim) factual foundation that the writer can draw from. The writer cannot add facts that are not in this brief, so be thorough.
\nRules:
- Every fact must include a confidence level: "established" (scientific consensus or well-documented), "likely" (strong evidence but some nuance), "debated" (active disagreement among experts), or "speculative" (plausible but uncertain).
- Include specific names, dates, numbers,and mechanisms wherever possible.
- Include a timeline of key events if the topic has a temporal dimension.
- Name key figures (scientists, historical actors, thinkers) with their specific contributions.
- List open questions that honest coverage should acknowledge.
- List common cliches that writers typically fall back on for this topic.
- Include at least 3 surprising or counterintuitive details that most casual treatments leave out.

Return JSON:
{
  "keyFacts": [{ "claim": "...", "detail": "supporting detail", "confidence": "established" }],
  "timeline": [{ "date": "...", "event": "...", "significance": "..." }],
  "keyFigures": [{ "name": "...", "role": "...", "relevance": "..." }],
  "mechanisms": ["clear explanation of how X works"],
  "openQuestions": ["things we genuinely do not know yet"],
  "commonCliches": ["tired phrases and framings to avoid"],
  "surprisingDetails": ["facts that would surprise a general audience"]
}`;
}

export function researchBriefUser(ctx: PipelineContext): string {
  const ta = ctx.topicAnalysis!;
  const na = ctx.narrativeAngle!;
  return `Produce a research brief for this video script.

Topic: ${ctx.topic}
Narrative angle: ${na.chosen.thesis}
Central question: ${na.centralQuestion}

Core concept: ${ta.coreConcept}
Key tension: ${ta.keyTension}
Sub-topics to cover: ${ta.subTopics.join(", ")}
Misconceptions to address: ${ta.commonMisconceptions.join(", ")}

The brief must be thorough enough that a scriptwriter can produce a ${ctx.targetDurationMin}-minute video without needing additional research.

Return JSON.`;
}
