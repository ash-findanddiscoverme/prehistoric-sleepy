import { prisma } from "@/lib/db/prisma";
import type {
  PipelineContext,
  PipelineState,
  PipelineStage,
  PipelineConfig,
} from "@/types/pipeline";
import { DEFAULT_PIPELINE_CONFIG } from "@/types/pipeline";
import { runTopicAnalysis } from "./stages/topic-analyzer";
import { runNarrativeAngle } from "./stages/narrative-angle";
import { runResearchBrief } from "./stages/research-brief";
import { runStoryBlueprint } from "./stages/story-blueprint";
import { runScriptWriter } from "./stages/script-writer";
import { runEditorialReview } from "./stages/editorial-reviewer";
import { runFinalRewrite } from "./stages/final-rewriter";
import { runQualityScore } from "./stages/quality-scorer";

const BASE_WPM = 150;

function getWPM(voiceSpeed?: number | null): number {
  return Math.round(BASE_WPM * (voiceSpeed ?? 1.0));
}

async function updatePipelineState(
  projectId: string,
  state: PipelineState
): Promise<void> {
  state.updatedAt = new Date().toISOString();
  await prisma.project.update({
    where: { id: projectId },
    data: { pipelineState: JSON.stringify(state) },
  });
}

async function updateScriptStatus(
  projectId: string,
  status: string
): Promise<void> {
  await prisma.project.update({
    where: { id: projectId },
    data: { scriptStatus: status },
  });
}

async function persistSections(
  projectId: string,
  ctx: PipelineContext
): Promise<void> {
  const draft = ctx.finalDraft ?? ctx.scriptDraft;
  if (!draft) return;

  await prisma.scriptSection.deleteMany({ where: { projectId } });

  await prisma.scriptSection.createMany({
    data: draft.sections.map((s) => ({
      projectId,
      order: s.order,
      title: s.title,
      content: s.content,
      targetWords: s.wordCount,
      summary: ctx.storyBlueprint?.sections[s.order]?.purpose ?? null,
    })),
  });
}

export async function getPipelineState(
  projectId: string
): Promise<PipelineState | null> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { pipelineState: true },
  });
  if (!project?.pipelineState) return null;
  return JSON.parse(project.pipelineState) as PipelineState;
}

export async function runPipeline(
  projectId: string,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG
): Promise<{ success: boolean; error?: string }> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      topic: true,
      tone: true,
      targetDurationMin: true,
      voiceSpeed: true,
      pipelineVersion: true,
    },
  });

  if (!project) return { success: false, error: "Project not found" };
  if (!project.topic) return { success: false, error: "Project has no topic" };

  const targetDurationMin = project.targetDurationMin ?? 10;
  const wpm = getWPM(project.voiceSpeed);
  const totalTargetWords = targetDurationMin * wpm;

  const ctx: PipelineContext = {
    projectId,
    topic: project.topic,
    tone: project.tone ?? "calm",
    targetDurationMin,
    totalTargetWords,
  };

  const state: PipelineState = {
    status: "running",
    currentStage: null,
    completedStages: [],
    context: ctx,
    retryCount: 0,
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await prisma.project.update({
    where: { id: projectId },
    data: { pipelineVersion: (project.pipelineVersion ?? 0) + 1 },
  });

  try {
    state.currentStage = "topic_analysis";
    await updatePipelineState(projectId, state);
    await updateScriptStatus(projectId, "analyzing");
    ctx.topicAnalysis = await runTopicAnalysis(ctx);
    state.completedStages.push("topic_analysis");
    await updatePipelineState(projectId, state);

    state.currentStage = "narrative_angle";
    await updatePipelineState(projectId, state);
    await updateScriptStatus(projectId, "planning");
    ctx.narrativeAngle = await runNarrativeAngle(ctx);
    state.completedStages.push("narrative_angle");
    await updatePipelineState(projectId, state);

    state.currentStage = "research_brief";
    await updatePipelineState(projectId, state);
    await updateScriptStatus(projectId, "researching");
    ctx.researchBrief = await runResearchBrief(ctx);
    state.completedStages.push("research_brief");
    await updatePipelineState(projectId, state);

    state.currentStage = "story_blueprint";
    await updatePipelineState(projectId, state);
    await updateScriptStatus(projectId, "blueprinting");
    ctx.storyBlueprint = await runStoryBlueprint(ctx);
    state.completedStages.push("story_blueprint");
    await updatePipelineState(projectId, state);

    state.currentStage = "script_draft";
    await updatePipelineState(projectId, state);
    await updateScriptStatus(projectId, "drafting");
    ctx.scriptDraft = await runScriptWriter(ctx);
    state.completedStages.push("script_draft");
    await updatePipelineState(projectId, state);

    let passedQuality = false;
    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
      state.retryCount = attempt;

      state.currentStage = "editorial_review";
      await updatePipelineState(projectId, state);
      await updateScriptStatus(projectId, "reviewing");
      ctx.editorialReview = await runEditorialReview(ctx);
      state.completedStages = state.completedStages.filter(
        (s) => s !== "editorial_review" && s !== "final_rewrite" && s !== "quality_score"
      );
      state.completedStages.push("editorial_review");
      await updatePipelineState(projectId, state);

      state.currentStage = "final_rewrite";
      await updatePipelineState(projectId, state);
      await updateScriptStatus(projectId, "rewriting");
      ctx.finalDraft = await runFinalRewrite(ctx);
      state.completedStages.push("final_rewrite");
      await updatePipelineState(projectId, state);

      state.currentStage = "quality_score";
      await updatePipelineState(projectId, state);
      await updateScriptStatus(projectId, "scoring");
      ctx.qualityScore = await runQualityScore(ctx, config);
      state.completedStages.push("quality_score");
      await updatePipelineState(projectId, state);

      if (ctx.qualityScore.passed) {
        passedQuality = true;
        break;
      }

      ctx.scriptDraft = ctx.finalDraft;
    }

    await persistSections(projectId, ctx);

    state.status = "completed";
    state.currentStage = null;
    state.completedAt = new Date().toISOString();
    state.context = ctx;
    await updatePipelineState(projectId, state);
    await updateScriptStatus(
      projectId,
      passedQuality ? "complete" : "complete_with_warnings"
    );

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    state.status = "failed";
    state.error = message;
    await updatePipelineState(projectId, state);
    await updateScriptStatus(projectId, "error");
    return { success: false, error: message };
  }
}
