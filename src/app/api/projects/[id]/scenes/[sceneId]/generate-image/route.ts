import { NextResponse } from "next/server";
import { generateSceneImages } from "@/lib/services/image-generation-service";

/** POST /api/projects/:id/scenes/:sceneId/generate-image — generate image(s) for a scene */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; sceneId: string }> }
) {
  try {
    const { id, sceneId } = await params;

    // Optional count from body
    let count = 1;
    try {
      const body = await request.json();
      if (body.count && typeof body.count === "number") {
        count = Math.min(Math.max(body.count, 1), 4); // 1-4 images
      }
    } catch {
      // No body or invalid JSON — use defaults
    }

    const result = await generateSceneImages({
      projectId: id,
      sceneId,
      count,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      imageCount: result.imageCount,
      provider: result.provider,
    });
  } catch (error) {
    console.error("Failed to generate scene image:", error);
    return NextResponse.json(
      { error: "Failed to generate image" },
      { status: 500 }
    );
  }
}
