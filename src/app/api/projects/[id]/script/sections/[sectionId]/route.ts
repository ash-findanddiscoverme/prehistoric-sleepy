import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { z } from "zod";

const updateSectionSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  summary: z.string().max(5000).optional(),
  content: z.string().optional(),
  order: z.number().int().min(0).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { sectionId } = await params;
    const body = await request.json();
    const parsed = updateSectionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const section = await prisma.scriptSection.update({
      where: { id: sectionId },
      data: {
        ...(parsed.data.title !== undefined && { title: parsed.data.title }),
        ...(parsed.data.summary !== undefined && { summary: parsed.data.summary }),
        ...(parsed.data.content !== undefined && { content: parsed.data.content }),
        ...(parsed.data.order !== undefined && { order: parsed.data.order }),
      },
    });

    return NextResponse.json(section);
  } catch (error) {
    console.error("Failed to update script section:", error);
    return NextResponse.json(
      { error: "Failed to update script section" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id, sectionId } = await params;

    await prisma.scriptSection.delete({ where: { id: sectionId } });

    const remaining = await prisma.scriptSection.findMany({
      where: { projectId: id },
      orderBy: { order: "asc" },
    });

    await prisma.$transaction(
      remaining.map((s, i) =>
        prisma.scriptSection.update({ where: { id: s.id }, data: { order: i } })
      )
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete script section:", error);
    return NextResponse.json(
      { error: "Failed to delete script section" },
      { status: 500 }
    );
  }
}
