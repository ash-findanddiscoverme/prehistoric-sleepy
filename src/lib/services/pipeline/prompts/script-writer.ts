import type { PipelineContext } from "@/types/pipeline";

export function scriptWriterSystem(): string {
  return `You are an exceptional documentary scriptwriter. You write narration for premium educational videos. You receive a detailed story blueprint and research brief, and you produce the narration script section by section.

Your writing must feel authored and intentional, not generated. Every sentence should earn its place.

Style rules:
- Write for the ear, not the eye. Use natural spoken rhythm.
- Vary sentence length deliberately. Mix short punchy statements with longer exploratory ones.
- Prefer concrete and specific over abstract and general.
- Never use these phrases: "In fact", "It turns out", "But here is the thing", "Let that sink in", "Buckle up", "Journey", "Tapestry", "Dive deep", "Unravel", "Picture this", "Imagine a world".
- Do not start consecutive sentences the same way.
- Do not end sections with rhetorical questions unless the next section answers them.
- Explain complex ideas through analogy and comparison, not through adjectives.
- When stating facts, include the specific detail (the name, the number, the date) rather than vague references.
- Uncertainty is fine. Say "we do not know" or "the evidence is unclear" rather than hedging with "perhaps" and "maybe" repeatedly.
- Do not moralize or tell the audience how to feel. Let the facts create the emotional response.
- Each section must flow naturally from the previous one using the transition plan.

Return JSON:
{
  "sections": [
    { "order": 0, "title": "section title", "content": "narration text", "wordCount": number }
  ],
  "fullText": "all sections joined with double newlines",
  "wordCount": total_number
}`;
}

export function scriptWriterUser(ctx: PipelineContext): string {
  const bp = ctx.storyBlueprint!;
  const rb = ctx.researchBrief!;

  const sectionBriefs = bp.sections.map(s => {
    return `Section ${s.order}: "${s.title}"
  Purpose: ${s.purpose}
  Key points: ${s.keyPoints.join("; ")}
  Facts to use: ${s.factsToUse.join("; ")}
  Emotional beat: ${s.emotionalBeat}
  Transition from: ${s.transitionFrom ?? "opening"}
  Transition to: ${s.transitionTo ?? "closing"}
  Target words: ${s.targetWords}`;
  }).join("\n\n");

  const factReference = rb.keyFacts.map(f => `- ${f.claim}: ${f.detail} [${f.confidence}]`).join("\n");

  return `Write the narration script for this educational video.

Topic: ${ctx.topic}
Tone: ${ctx.tone}
Angle: ${bp.angle}
Opening strategy: ${bp.openingStrategy}
Closing strategy: ${bp.closingStrategy}

Section blueprint:
${sectionBriefs}

Available facts for reference:
${factReference}

Surprising details to weave in: ${rb.surprisingDetails.join("; ")}
Cliches to avoid: ${rb.commonCliches.join("; ")}

Write ONLY the narration text for each section. No meta-commentary, no section headers in the narration itself. Return JSON.`;
}
