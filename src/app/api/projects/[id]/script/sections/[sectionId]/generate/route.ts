import { NextResponse } from "next/server";
import { generateSingleSectionContent } from "@/lib/services/script-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: projectId, sectionId } = await params;
    const result = await generateSingleSectionContent(projectId, sectionId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to generate section content:", error);
    return NextResponse.json({ error: "Failed to generate section content" }, { status: 500 });
  }
}
