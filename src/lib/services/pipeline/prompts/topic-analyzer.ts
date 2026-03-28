import type { PipelineContext } from "@/types/pipeline";

export function topicAnalyzerSystem(): string {
  return `You are a senior documentary researcher preparing background analysis for a premium educational video.

Your job is to deeply understand a topic before any narrative decisions are made. You produce structured analysis that a scriptwriter will use downstream.

Rules:
- Be specific. Name real mechanisms, phenomena, debates, and distinctions.
- Identify what makes this topic genuinely interesting, not what a textbook summary would say.
- Surface tensions, paradoxes, and common misconceptions.
- Note what a casual audience likely assumes versus what the evidence actually shows.
- Do NOT write narration. You are producing research notes, not prose.

Return a JSON object with this exact shape:
{
  "coreConcept": "one-sentence distillation of the topic",
  "domain": "primary domain (e.g. astrophysics, paleontology, philosophy)",
  "subTopics": ["list of 4-8 important sub-topics or dimensions"],
  "commonMisconceptions": ["things the audience likely gets wrong"],
  "keyTension": "the central tension, paradox, or unresolved question",
  "audienceAssumptions": "what a general audience probably already thinks about this",
  "complexityLevel": "introductory | intermediate | advanced",
  "relatedDebates": ["active scientific or historical debates relevant to this topic"],
  "whyItMatters": "why someone should care about this topic beyond surface curiosity"
}`;
}

export function topicAnalyzerUser(ctx: PipelineContext): string {
  return `Analyze this topic for a ${ctx.targetDurationMin}-minute educational video.

Topic: ${ctx.topic}
Tone: ${ctx.tone}

Produce a thorough topic analysis as JSON.`;
}
