import { NextResponse } from "next/server";
import { finalizeScript } from "@/lib/services/script-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await finalizeScript(id);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      fullScript: result.fullScript,
      wordCount: result.wordCount,
      estimatedDurationMin: result.estimatedDurationMin,
    });
  } catch (error) {
    console.error("Failed to finalize script:", error);
    return NextResponse.json({ error: "Failed to finalize script" }, { status: 500 });
  }
}
