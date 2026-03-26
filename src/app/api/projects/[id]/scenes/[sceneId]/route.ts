import { NextResponse } from "next/server";
import { updateSceneSchema } from "@/lib/utils/validation";
import { updateScene, deleteScene } from "@/lib/db/scenes";

/** PATCH /api/projects/:id/scenes/:sceneId — update a scene's fields */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; sceneId: string }> }
) {
  try {
    const { sceneId } = await params;
    const body = await request.json();
    const parsed = updateSceneSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const scene = await updateScene(sceneId, parsed.data);
    return NextResponse.json(scene);
  } catch (error) {
    console.error("Failed to update scene:", error);
    return NextResponse.json(
      { error: "Failed to update scene" },
      { status: 500 }
    );
  }
}

/** DELETE /api/projects/:id/scenes/:sceneId — delete a scene */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; sceneId: string }> }
) {
  try {
    const { sceneId } = await params;
    await deleteScene(sceneId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete scene:", error);
    return NextResponse.json(
      { error: "Failed to delete scene" },
      { status: 500 }
    );
  }
}
