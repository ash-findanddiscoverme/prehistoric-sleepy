import { prisma } from "@/lib/db/prisma";
import { getProject } from "@/lib/db/projects";
import { transcribeAudio } from "@/lib/services/transcription-service";
import type { WordTimingDTO } from "@/types";

export async function buildSectionScenes(projectId: string, sectionId: string) {
  try {
    const project = await getProject(projectId);
    if (!project) return { success: false as const, error: "Project not found" };

    const section = project.scriptSections.find((s) => s.id === sectionId);
    if (!section) return { success: false as const, error: "Section not found" };
    if (!section.audioAssetId) return { success: false as const, error: "Section has no narration audio. Generate narration first." };

    console.log("[SectionPipeline] Transcribing section", section.order, section.title);
    const transcriptResult = await transcribeAudio({ projectId, audioAssetId: section.audioAssetId });
    if (!transcriptResult.success) {
      return { success: false as const, error: "Transcription failed: " + transcriptResult.error };
    }

    const transcript = await prisma.transcript.findFirst({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });

    if (!transcript || !transcript.wordTimings) {
      return { success: false as const, error: "No word timings available after transcription" };
    }

    const wordTimings = JSON.parse(transcript.wordTimings) as WordTimingDTO[];

    const prevSection = project.scriptSections.find((s) => s.order === section.order - 1);
    const nextSection = project.scriptSections.find((s) => s.order === section.order + 1);

    console.log("[SectionPipeline] Planning cinematic scenes for section", section.title);
    
    const { OpenAILLMProvider } = await import("@/lib/providers/llm/openai-provider");
    const llm = new OpenAILLMProvider();
    
    const cinematicResult = await llm.planCinematicScenes({
      narration: transcript.fullText,
      sectionTitle: section.title,
      sectionSummary: section.summary ?? "",
      overallTopic: project.topic ?? project.title,
      tone: project.tone,
      stylePreset: project.stylePreset,
      wordTimings: wordTimings.map((w) => ({ word: w.word, startMs: w.startMs, endMs: w.endMs })),
      previousSectionSummary: prevSection?.summary ?? prevSection?.title,
      nextSectionSummary: nextSection?.summary ?? nextSection?.title,
    });

    console.log("[SectionPipeline] Got", cinematicResult.scenes.length, "cinematic scenes");

    const { checkVariation, applyVariationFixes } = await import("@/lib/providers/llm/variation-checker");
    const issues = checkVariation(cinematicResult.scenes);
    const finalScenes = issues.length > 0
      ? applyVariationFixes(cinematicResult.scenes, issues)
      : cinematicResult.scenes;

    if (issues.length > 0) {
      console.log("[SectionPipeline] Fixed", issues.length, "variation issues");
    }

    await prisma.scene.deleteMany({ where: { scriptSectionId: sectionId } });

    for (let i = 0; i < finalScenes.length; i++) {
      const cs = finalScenes[i];
      
      const startIdx = Math.max(0, Math.min(cs.startWordIndex, wordTimings.length - 1));
      const endIdx = Math.max(0, Math.min(cs.endWordIndex, wordTimings.length - 1));
      const startMs = wordTimings[startIdx]?.startMs ?? 0;
      const endMs = wordTimings[endIdx]?.endMs ?? startMs + 10000;

      await prisma.scene.create({
        data: {
          projectId,
          scriptSectionId: sectionId,
          order: i,
          title: cs.title,
          narration: cs.narration,
          summary: cs.visualFocus,
          visualBrief: cs.environmentDesc,
          prompt: cs.prompt,
          negativePrompt: cs.negativePrompt,
          startMs,
          endMs,
          sceneStatus: "prompt_ready",
          transitionType: "crossfade",
          shotType: cs.shotType,
          scenePurpose: cs.purpose,
          importanceScore: cs.importanceScore,
          cameraMotion: cs.cameraMotion,
          emotionalTone: cs.emotionalTone,
          continuityNote: cs.continuityNote,
        },
      });
    }

    return { success: true as const, sceneCount: finalScenes.length };
  } catch (err) {
    console.error("[SectionPipeline] Error:", err);
    return { success: false as const, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
