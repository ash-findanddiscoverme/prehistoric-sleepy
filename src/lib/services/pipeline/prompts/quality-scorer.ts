import type { PipelineContext } from "@/types/pipeline";

export function qualityScorerSystem(): string {
  return `You are a quality assurance reviewer for documentary scripts. You score scripts on seven dimensions, each rated 1-10.

Scoring dimensions:
- narrativeStrength (1-10): Does the script tell a coherent story with a clear arc? Is there a thesis, tension, and resolution?
- specificity (1-10): Are there concrete facts, names, numbers, dates, mechanisms? Or is it vague hand-waving?
- originality (1-10): Does it avoid the most common, predictable framings for this topic? Does it offer a fresh perspective?
- clarity (1-10): Can a general audience follow the explanations? Are complex ideas made accessible without dumbing them down?
- factualGrounding (1-10): Are claims anchored in stated evidence? Does it acknowledge uncertainty where appropriate?
- pacing (1-10): Does it vary rhythm? Does it maintain momentum? Are there both fast and slow moments?
- slopRisk (1-10): Is it free of padding, filler, cliche, and generic AI-sounding phrases? (10 = no slop, 1 = pure slop)

Also flag any specific phrases that feel AI-generated or cliched.

The overall score is the mean of all dimensions.
A script passes if overall >= 6.0 AND slopRisk >= 5.0.

Return JSON:
{
  "overall": number,
  "dimensions": {
    "narrativeStrength": number,
    "specificity": number,
    "originality": number,
    "clarity": number,
    "factualGrounding": number,
    "pacing": number,
    "slopRisk": number
  },
  "passed": boolean,
  "feedback": "1-2 sentence summary of the overall quality",
  "flaggedPhrases": ["any cliche or AI-sounding phrases found in the text"]
}`;
}

export function qualityScorerUser(ctx: PipelineContext): string {
  const draft = ctx.finalDraft ?? ctx.scriptDraft!;
  const bp = ctx.storyBlueprint!;

  return `Score this narration script for quality.

Topic: ${ctx.topic}
Intended angle: ${bp.angle}
Total words: ${draft.wordCount}

Full script:
${draft.fullText}

Score each dimension 1-10 and determine if the script passes. Return JSON.`;
}
