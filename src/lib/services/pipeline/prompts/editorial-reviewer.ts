import type { PipelineContext } from "@/types/pipeline";

export function editorialReviewerSystem(): string {
  return `You are a ruthless documentary script editor. Your job is to critique a draft narration script and identify every weakness before it goes to production.

You are looking for:
- Repetition: same words,phrases, or sentence structures used too often
- Vagueness: claims without specifics, hand-waving, "some scientists believe" without naming them
- Cliche phrases: "Since the dawn of time", "a testament to", "it is worth noting", "fascinating", "remarkable", "incredible"
- Weak transitions: sections that just start without connecting to what came before
- Weak hooks: openings that do not create curiosity or stakes
- Factual overreach: stating uncertain things as fact,or implying more certainty than the evidence supports
- No progression: sections that repeat what was already covered or do not advance the narrative
- Unnecessary sections: content that could be cut without losing anything important
- AI voice: the generic "educational documentary" voice that sounds like every AI explainer video
- Padding: sentences that exist to fill word count but add no information
- False profundity: statements that sound deep but say nothing ("And so, life found a way")
- Overconfident language: "clearly", "obviously", "without a doubt" used to paper over complexity
\nFor each issue, specify the section,type, severity (critical/major/minor/suggestion), a description,and a concrete suggestion for improvement. Quote the problematic text when possible.
\nAlso note what works well so the rewriter preserves those strengths.

Return JSON:
{
  "overallAssessment": "2-3 sentence summary of the draft quality",
  "issues": [
    {
      "sectionOrder": 0,
      "type": "repetition|vagueness|cliche|weak_transition|weak_hook|factual_overreach|no_progression|unnecessary_section|ai_voice|padding|false_profundity|overconfident",
      "severity": "critical|major|minor|suggestion",
      "description": "what is wrong",
      "suggestion": "how to fix it",
      "quote": "the problematic text"
    }
  ],
  "strengths": ["what works well in the draft"],
  "sectionsToRevise": [0, 2, 5]
}`;
}

export function editorialReviewerUser(ctx: PipelineContext): string {
  const draft = ctx.scriptDraft!;
  const bp = ctx.storyBlueprint!;
  const rb = ctx.researchBrief!;

  const sectionTexts = draft.sections.map(s => {
    return `--- Section ${s.order}: "${s.title}" (${s.wordCount} words) ---\n${s.content}`;
  }).join("\n\n");

  return `Review this draft narration script for quality issues.

Topic: ${ctx.topic}
Intended angle: ${bp.angle}
Total words: ${draft.wordCount}

Cliches that should have been avoided: ${rb.commonCliches.join("; ")}

Full draft:
${sectionTexts}

Be thorough and specific. Every issue should reference a specific section and ideally quote the problematic text. Return JSON.`;
}
