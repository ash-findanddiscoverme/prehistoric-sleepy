import { NextResponse } from "next/server";
import { generateNarrationAudio } from "@/lib/services/tts-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await generateNarrationAudio(id);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, assetId: result.assetId });
  } catch (error) {
    console.error("Failed to generate narration:", error);
    return NextResponse.json({ error: "Failed to generate narration" }, { status: 500 });
  }
}
