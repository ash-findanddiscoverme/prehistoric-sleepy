import { NextResponse } from "next/server";
import { generateSectionNarration } from "@/lib/services/tts-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: projectId, sectionId } = await params;
    const result = await generateSectionNarration(projectId, sectionId);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ success: true, assetId: result.assetId });
  } catch (error) {
    console.error("Failed to generate section narration:", error);
    return NextResponse.json({ error: "Failed to generate section narration" }, { status: 500 });
  }
}
