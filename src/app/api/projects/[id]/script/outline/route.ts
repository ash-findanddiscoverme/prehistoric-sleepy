import { NextResponse } from "next/server";
import { generateOutline } from "@/lib/services/script-service";

/** POST /api/projects/:id/script/outline — generate script outline */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await generateOutline(id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      sectionCount: result.sectionCount,
    });
  } catch (error) {
    console.error("Failed to generate outline:", error);
    return NextResponse.json(
      { error: "Failed to generate outline" },
      { status: 500 }
    );
  }
}
