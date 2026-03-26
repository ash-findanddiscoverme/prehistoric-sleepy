import { NextResponse } from "next/server";
import { regenerateScenePrompt } from "@/lib/services/scene-planning-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; sceneId: string }> }
) {
  try {
    const { id, sceneId } = await params;
    const result = await regenerateScenePrompt(id, sceneId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to regenerate scene prompt:", error);
    return NextResponse.json(
      { error: "Failed to regenerate prompt" },
      { status: 500 }
    );
  }
}
