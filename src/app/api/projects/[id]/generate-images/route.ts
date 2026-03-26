import { NextResponse } from "next/server";
import { generateAllImages } from "@/lib/services/image-generation-service";

/** POST /api/projects/:id/generate-images — generate images for all scenes */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    let countPerScene = 1;
    try {
      const body = await request.json();
      if (body.countPerScene && typeof body.countPerScene === "number") {
        countPerScene = Math.min(Math.max(body.countPerScene, 1), 4);
      }
    } catch {
      // No body — use defaults
    }

    const result = await generateAllImages({
      projectId: id,
      countPerScene,
    });

    if (!result.success && result.totalImages === 0) {
      const errorMsg =
        result.errors.length > 0
          ? result.errors[0].error
          : "Failed to generate images";
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      totalImages: result.totalImages,
      scenesProcessed: result.scenesProcessed,
      provider: result.provider,
      errors: result.errors,
    });
  } catch (error) {
    console.error("Failed to generate all images:", error);
    return NextResponse.json(
      { error: "Failed to generate images" },
      { status: 500 }
    );
  }
}
