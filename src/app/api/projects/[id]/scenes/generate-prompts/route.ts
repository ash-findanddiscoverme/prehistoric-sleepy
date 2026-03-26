import { NextResponse } from "next/server";
import { generateImagePrompts } from "@/lib/services/scene-planning-service";

/** POST /api/projects/:id/scenes/generate-prompts — generate image prompts for all scenes */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await generateImagePrompts(id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      count: result.count,
    });
  } catch (error) {
    console.error("Failed to generate image prompts:", error);
    return NextResponse.json(
      { error: "Failed to generate image prompts" },
      { status: 500 }
    );
  }
}
