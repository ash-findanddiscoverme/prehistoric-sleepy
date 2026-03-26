import { NextResponse } from "next/server";
import { planScenes } from "@/lib/services/scene-planning-service";

/** POST /api/projects/:id/scenes/plan — trigger scene planning from transcript */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await planScenes({ projectId: id });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      sceneCount: result.sceneCount,
      provider: result.provider,
    });
  } catch (error) {
    console.error("Failed to plan scenes:", error);
    return NextResponse.json(
      { error: "Failed to plan scenes" },
      { status: 500 }
    );
  }
}
