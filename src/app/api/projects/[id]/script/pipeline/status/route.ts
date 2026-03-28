import { NextRequest, NextResponse } from "next/server";
import { getPipelineState } from "@/lib/services/pipeline";
import { prisma } from "@/lib/db/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true, scriptStatus: true },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const state = await getPipelineState(id);

    return NextResponse.json({
      scriptStatus: project.scriptStatus,
      pipeline: state
        ? {
            status: state.status,
            currentStage: state.currentStage,
            completedStages: state.completedStages,
            retryCount: state.retryCount,
            error: state.error ?? null,
            startedAt: state.startedAt,
            updatedAt: state.updatedAt,
            completedAt: state.completedAt ?? null,
            qualityScore: state.context.qualityScore ?? null,
            topicAnalysis: state.context.topicAnalysis ?? null,
            narrativeAngle: state.context.narrativeAngle
              ? {
                  thesis: state.context.narrativeAngle.chosen.thesis,
                  hook: state.context.narrativeAngle.chosen.hook,
                  centralQuestion: state.context.narrativeAngle.centralQuestion,
                }
              : null,
            blueprint: state.context.storyBlueprint
              ? {
                  angle: state.context.storyBlueprint.angle,
                  sectionCount: state.context.storyBlueprint.sections.length,
                  narrativeArc: state.context.storyBlueprint.narrativeArc,
                }
              : null,
          }
        : null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
