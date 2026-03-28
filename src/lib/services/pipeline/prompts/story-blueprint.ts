import type { PipelineContext } from "@/types/pipeline";

export function storyBlueprintSystem(): string {
  return `You are a senior documentary showrunner designing the structure of an educational video. You receive a narrative angle and a research brief, and you produce a detailed section-by-section blueprint.
\nYour blueprint must create genuine narrative momentum. Each section should have a clear purpose in the overall arc, and the audience should feel the story is going somewhere.
\nRules:
- Never use generic section titles like "Introduction", "Background", "Conclusion" unless they genuinely serve the narrative.
- Each section needs a stated purpose (why it exists in this story), key points,specific facts from the research brief to use, an emotional beat, and transition logic.
- The narrative arc must have identifiable setup, tension,climax, and resolution phases.
- Describe the opening strategy (how do we hook the audience?) and closing strategy (how do we leave them?).
- Target word counts per section should reflect pacing: faster sections for tension, slower for explanation.
- Every section must add something new. If two sections cover similar ground, merge them.

Return JSON:
{
  "angle": "the thesis from the narrative angle",
  "narrativeArc": {
    "setup": "what we establish first",
    "tension": "what creates uncertainty or stakes",
    "climax": "the key insight or turning point",
    "resolution": "how we leave the audience"
  },
  "openingStrategy": "specific approach for the first 30 seconds",
  "closingStrategy": "specific approach for the final section",
  "totalTargetWords": number,
  "sections": [
    {
      "order": 0,
      "title": "specific evocative title",
      "purpose": "why this section exists in the narrative",
      "keyPoints": ["what this section must convey"],
      "factsToUse": ["specific facts from the research brief"],
      "emotionalBeat": "how the audience should feel during this section",
      "transitionFrom": null,
      "transitionTo": "what the next section picks up",
      "targetWords": number
    }
  ]
}`;
}

export function storyBlueprintUser(ctx: PipelineContext): string {
  const na = ctx.narrativeAngle!;
  const rb = ctx.researchBrief!;
  const factSummary = rb.keyFacts.map(f => `- ${f.claim} [${f.confidence}]`).join("\n");
  const figureSummary = rb.keyFigures.map(f => `- ${f.name}: ${f.relevance}`).join("\n");
  const timelineSummary = rb.timeline.map(t => `- ${t.date}: ${t.event}`).join("\n");

  return `Design a story blueprint for this ${ctx.targetDurationMin}-minute educational video.

Topic: ${ctx.topic}
Tone: ${ctx.tone}
Total target words: ${ctx.totalTargetWords}

Narrative angle:
- Thesis: ${na.chosen.thesis}
- Hook: ${na.chosen.hook}
- Central question: ${na.centralQuestion}
- Emotional arc: ${na.emotionalArc}
- Avoid: ${na.avoidances.join(", ")}

Research brief summary:

Key facts:
${factSummary}

Key figures:
${figureSummary}

Timeline:
${timelineSummary}

Mechanisms: ${rb.mechanisms.join("; ")}
Open questions: ${rb.openQuestions.join("; ")}
Surprising details: ${rb.surprisingDetails.join("; ")}
Cliches to avoid: ${rb.commonCliches.join("; ")}

Design the section blueprint. Return JSON.`;
}
