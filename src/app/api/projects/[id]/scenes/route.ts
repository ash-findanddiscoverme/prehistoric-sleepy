import { NextResponse } from "next/server";
import { createSceneSchema } from "@/lib/utils/validation";
import { listScenes, createScene } from "@/lib/db/scenes";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const scenes = await listScenes(id);
    return NextResponse.json(scenes);
  } catch (error) {
    console.error("Failed to list scenes:", error);
    return NextResponse.json({ error: "Failed to list scenes" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = createSceneSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const scene = await createScene(id, parsed.data);
    return NextResponse.json(scene, { status: 201 });
  } catch (error) {
    console.error("Failed to create scene:", error);
    return NextResponse.json({ error: "Failed to create scene" }, { status: 500 });
  }
}
