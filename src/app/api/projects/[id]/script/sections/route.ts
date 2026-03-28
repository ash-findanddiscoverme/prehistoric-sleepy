import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { z } from "zod";

const createSectionSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  summary: z.string().max(5000).optional(),
  order: z.number().int().min(0).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = createSectionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    let order = parsed.data.order;

    if (order === undefined) {
      const last = await prisma.scriptSection.findFirst({
        where: { projectId: id },
        orderBy: { order: "desc" },
        select: { order: true },
      });
      order = (last?.order ?? -1) + 1;
    }

    const section = await prisma.scriptSection.create({
      data: {
        projectId: id,
        title: parsed.data.title,
        summary: parsed.data.summary ?? null,
        order,
      },
    });

    return NextResponse.json(section, { status: 201 });
  } catch (error) {
    console.error("Failed to create script section:", error);
    return NextResponse.json(
      { error: "Failed to create script section" },
      { status: 500 }
    );
  }
}
