import { NextRequest, NextResponse } from "next/server";
import { runPipeline } from "@/lib/services/pipeline";
import { prisma } from "@/lib/db/prisma";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true, topic: true, scriptStatus: true },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (!project.topic) {
      return NextResponse.json(
        { error: "Project has no topic set" },
        { status: 400 }
      );
    }

    const isRunning = [
      "analyzing",
      "planning",
      "researching",
      "blueprinting",
      "drafting",
      "reviewing",
      "rewriting",
      "scoring",
    ].includes(project.scriptStatus);

    if (isRunning) {
      return NextResponse.json(
        { error: "Pipeline is already running" },
        { status: 409 }
      );
    }

    runPipeline(id).catch((err) => {
      console.error("[pipeline] Unhandled error:", err);
    });

    return NextResponse.json({ started: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
