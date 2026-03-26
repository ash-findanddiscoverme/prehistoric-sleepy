import { prisma } from "./prisma";
import type { CreateSceneInput, UpdateSceneInput } from "@/types";

/** Get scenes for a project, ordered by position */
export async function listScenes(projectId: string) {
  return prisma.scene.findMany({
    where: { projectId },
    orderBy: { order: "asc" },
    include: { generatedImages: true },
  });
}

/** Create a scene appended to the end of the project */
export async function createScene(projectId: string, input: CreateSceneInput) {
  // Find the next order index
  const last = await prisma.scene.findFirst({
    where: { projectId },
    orderBy: { order: "desc" },
    select: { order: true },
  });
  const nextOrder = (last?.order ?? -1) + 1;

  return prisma.scene.create({
    data: {
      projectId,
      order: nextOrder,
      title: input.title,
      narration: input.narration,
      summary: input.summary ?? null,
      visualBrief: input.visualBrief ?? null,
      prompt: input.prompt ?? null,
      negativePrompt: input.negativePrompt ?? null,
      notes: input.notes ?? null,
      startMs: input.startMs ?? null,
      endMs: input.endMs ?? null,
      sceneStatus: input.sceneStatus ?? "planned",
      transitionType: input.transitionType ?? "crossfade",
    },
  });
}

/** Bulk-create scenes (e.g. from script generation) */
export async function createManyScenes(
  projectId: string,
  scenes: CreateSceneInput[]
) {
  // Delete existing scenes for a clean replace
  await prisma.scene.deleteMany({ where: { projectId } });

  return prisma.$transaction(
    scenes.map((s, i) =>
      prisma.scene.create({
        data: {
          projectId,
          order: i,
          title: s.title,
          narration: s.narration,
          summary: s.summary ?? null,
          visualBrief: s.visualBrief ?? null,
          prompt: s.prompt ?? null,
          negativePrompt: s.negativePrompt ?? null,
          notes: s.notes ?? null,
          startMs: s.startMs ?? null,
          endMs: s.endMs ?? null,
          sceneStatus: s.sceneStatus ?? "planned",
          transitionType: s.transitionType ?? "crossfade",
        },
      })
    )
  );
}

/** Update a single scene */
export async function updateScene(sceneId: string, input: UpdateSceneInput) {
  return prisma.scene.update({
    where: { id: sceneId },
    data: {
      ...(input.title !== undefined && { title: input.title }),
      ...(input.narration !== undefined && { narration: input.narration }),
      ...(input.summary !== undefined && { summary: input.summary }),
      ...(input.visualBrief !== undefined && { visualBrief: input.visualBrief }),
      ...(input.prompt !== undefined && { prompt: input.prompt }),
      ...(input.negativePrompt !== undefined && { negativePrompt: input.negativePrompt }),
      ...(input.notes !== undefined && { notes: input.notes }),
      ...(input.startMs !== undefined && { startMs: input.startMs }),
      ...(input.endMs !== undefined && { endMs: input.endMs }),
      ...(input.sceneStatus !== undefined && { sceneStatus: input.sceneStatus }),
      ...(input.transitionType !== undefined && { transitionType: input.transitionType }),
    },
  });
}

/** Delete a scene and re-order remaining scenes */
export async function deleteScene(sceneId: string) {
  const scene = await prisma.scene.findUniqueOrThrow({ where: { id: sceneId } });

  await prisma.scene.delete({ where: { id: sceneId } });

  // Reorder remaining scenes to fill the gap
  const remaining = await prisma.scene.findMany({
    where: { projectId: scene.projectId },
    orderBy: { order: "asc" },
  });

  await prisma.$transaction(
    remaining.map((s, i) =>
      prisma.scene.update({ where: { id: s.id }, data: { order: i } })
    )
  );
}

/** Reorder scenes by providing an array of scene IDs in desired order */
export async function reorderScenes(projectId: string, sceneIds: string[]) {
  return prisma.$transaction(
    sceneIds.map((id, i) =>
      prisma.scene.update({ where: { id }, data: { order: i } })
    )
  );
}
