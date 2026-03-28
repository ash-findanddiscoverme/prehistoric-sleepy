import { NextResponse } from "next/server";
import { reviseSection } from "@/lib/services/script-service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: projectId, sectionId } = await params;
    const body = await request.json();
    const { feedback } = body;

    if (!feedback || typeof feedback !== "string") {
      return NextResponse.json({ error: "feedback is required" }, { status: 400 });
    }

    const result = await reviseSection(projectId, sectionId, feedback);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to revise section:", error);
    return NextResponse.json({ error: "Failed to revise section" }, { status: 500 });
  }
}
