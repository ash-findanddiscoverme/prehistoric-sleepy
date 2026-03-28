import { NextResponse } from "next/server";
import { generateScriptContent } from "@/lib/services/script-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await generateScriptContent(id);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to generate script content:", error);
    return NextResponse.json({ error: "Failed to generate script content" }, { status: 500 });
  }
}
