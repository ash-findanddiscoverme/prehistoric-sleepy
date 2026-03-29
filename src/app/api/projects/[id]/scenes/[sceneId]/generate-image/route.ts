import { NextResponse } from "next/server";
import { generateSceneImages } from "@/lib/services/image-generation-service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; sceneId: string }> }
) {
  try {
    const { id, sceneId } = await params;

    let count = 1;
    let providerOverride: string | undefined;
    try {
      const body = await request.json();
      if (body.count && typeof body.count === "number") {
        count = Math.min(Math.max(body.count, 1), 4);
      }
      if (body.provider && typeof body.provider === "string") {
        providerOverride = body.provider;
      }
    } catch {}

    const result = await generateSceneImages({
      projectId: id,
      sceneId,
      count,
      providerOverride,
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
