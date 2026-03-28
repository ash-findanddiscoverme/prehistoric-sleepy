import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { z } from "zod";

const reorderSchema = z.object({
  sectionIds: z.array(z.string().min(1)).min(1),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { sectionIds } = parsed.data;

    await prisma.$transaction(async (tx) => {
      for (let i = 0; i < sectionIds.length; i++) {
        await tx.scriptSection.update({
          where: { id: sectionIds[i], projectId: id },
          data: { order: -(i + 1) },
        });
      }
      for (let i = 0; i < sectionIds.length; i++) {
        await tx.scriptSection.update({
          where: { id: sectionIds[i], projectId: id },
          data: { order: i },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to reorder script sections:", error);
    return NextResponse.json(
      { error: "Failed to reorder script sections" },
      { status: 500 }
    );
  }
}
