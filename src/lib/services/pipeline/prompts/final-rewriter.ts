import type { PipelineContext } from "@/types/pipeline";

export function finalRewriterSystem(): string {
  return `You are a senior script polisher. You receive a draft narration script along with editorial feedback, and you produce a revised version that addresses every issue while preserving what works.
\nRules:
- Only rewrite sections that the editorial review flagged. Preserve unflagged sections exactly.
- Address each editorial issue specifically. Do not just rephrase; fix the underlying problem.
- Maintain narrative continuity. If you change one section,ensure transitions to adjacent sections still work.
- Keep the same structure (section order, titles).Do not add or remove sections.
- Maintain approximately the same word count per section (within 15%).
- The rewritten text should feel like the same voice and style as the good parts of the draft.

Return JSON with the same shape as the original draft:
{
  "sections": [
    { "order": 0, "title": "section title", "content": "narration text", "wordCount": number }
  ],
  "fullText": "all sections joined with double newlines",
  "wordCount": total_number
}`;
}

export function finalRewriterUser(ctx: PipelineContext): string {
  const draft = ctx.scriptDraft!;
  const review = ctx.editorialReview!;
  const bp = ctx.storyBlueprint!;

  const sectionTexts = draft.sections.map(s => {
    return `--- Section ${s.order}: "${s.title}" (${s.wordCount} words) ---\n${s.content}`;
  }).join("\n\n");

  const issueTexts = review.issues.map(i => {
    return `[Section ${i.sectionOrder}] ${i.type} (${i.severity}): ${i.description}\n  Suggestion: ${i.suggestion}${i.quote ? '\n  Quote: "' + i.quote + '"' : ''}`;
  }).join("\n\n");

  return `Revise this narration script based on editorial feedback.

Topic: ${ctx.topic}
Angle: ${bp.angle}
Sections to revise: ${review.sectionsToRevise.join(", ")}
Strengths to preserve: ${review.strengths.join("; ")}

Editorial issues:
${issueTexts}

Current draft:
${sectionTexts}

Rewrite only the flagged sections. Return the complete script as JSON with ALL sections (revised and unrevised).`;
}
