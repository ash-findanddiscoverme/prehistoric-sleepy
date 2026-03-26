import { NextResponse } from "next/server";
import { updateScene } from "@/lib/db/scenes";

/** POST /api/projects/:id/scenes/:sceneId/approve — mark a scene as approved/complete */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; sceneId: string }> }
) {
  try {
    const { sceneId } = await params;

    await updateScene(sceneId, { sceneStatus: "complete" });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to approve scene:", error);
    return NextResponse.json(
      { error: "Failed to approve scene" },
      { status: 500 }
    );
  }
}
