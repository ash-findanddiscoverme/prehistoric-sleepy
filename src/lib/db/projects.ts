import { prisma } from "./prisma";
import { storage, slugify } from "@/lib/storage";
import { assertTransition } from "@/lib/utils/project-status";
import type {
  CreateProjectInput,
  UpdateProjectInput,
  ProjectSummary,
  ProjectDetail,
  ProjectStatus,
  ProjectTone,
  ThemePreset,
  StylePreset,
} from "@/types";

// ─── List ───────────────────────────────────────────────────────

export async function listProjects(): Promise<ProjectSummary[]> {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { scenes: true, generatedImages: true } },
    },
  });

  return projects.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    
    status: p.status as ProjectStatus,
    tone: p.tone as ProjectTone,
    themePreset: p.themePreset as ThemePreset,
    stylePreset: p.stylePreset as StylePreset,
    sceneCount: p._count.scenes,
    imageCount: p._count.generatedImages,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));
}

// ─── Get ────────────────────────────────────────────────────────

export async function getProject(id: string): Promise<ProjectDetail | null> {
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      transcript: true,
      audioAssets: { orderBy: { createdAt: "asc" } },
      scenes: {
        orderBy: { order: "asc" },
        include: { generatedImages: { orderBy: { createdAt: "desc" } } },
      },
      scriptSections: { orderBy: { order: "asc" }, include: { _count: { select: { scenes: true } } } },
      renderJobs: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!project) return null;

  return {
    id: project.id,
    title: project.title,
    slug: project.slug,
    description: project.description,
    status: project.status as ProjectStatus,
    statusNote: project.statusNote,
    tone: project.tone as ProjectTone,
    themePreset: project.themePreset as ThemePreset,
    stylePreset: project.stylePreset as StylePreset,
    durationMs: project.durationMs,
    topic: project.topic,
    targetDurationMin: project.targetDurationMin,
    scriptStatus: project.scriptStatus,
    voiceId: project.voiceId,
    voiceSpeed: project.voiceSpeed,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    transcript: project.transcript
      ? {
          id: project.transcript.id,
          fullText: project.transcript.fullText,
          provider: project.transcript.provider,
          version: project.transcript.version,
          storagePath: project.transcript.storagePath,
          wordTimings: project.transcript.wordTimings
            ? JSON.parse(project.transcript.wordTimings)
            : null,
          createdAt: project.transcript.createdAt.toISOString(),
          updatedAt: project.transcript.updatedAt.toISOString(),
        }
      : null,
    audioAssets: project.audioAssets.map((a) => ({
      id: a.id,
      type: a.type as any,
      filename: a.filename,
      storagePath: a.storagePath,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      durationMs: a.durationMs,
      label: a.label,
      createdAt: a.createdAt.toISOString(),
    })),
    scriptSections: project.scriptSections.map((ss) => ({
      id: ss.id,
      order: ss.order,
      title: ss.title,
      summary: ss.summary,
      content: ss.content,
      targetWords: ss.targetWords,
      audioAssetId: ss.audioAssetId,
      narrationVerified: ss.narrationVerified,
      videoPath: ss.videoPath,
      sceneCount: ss._count.scenes,
      createdAt: ss.createdAt.toISOString(),
      updatedAt: ss.updatedAt.toISOString(),
    })),
    scenes: project.scenes.map((s) => ({
      id: s.id,
      order: s.order,
      title: s.title,
      narration: s.narration,
      summary: s.summary,
      visualBrief: s.visualBrief,
      prompt: s.prompt,
      negativePrompt: s.negativePrompt,
      notes: s.notes,
      startMs: s.startMs,
      endMs: s.endMs,
      sceneStatus: s.sceneStatus as any,
      transitionType: s.transitionType,
      shotType: s.shotType,
      scenePurpose: s.scenePurpose,
      importanceScore: s.importanceScore,
      cameraMotion: s.cameraMotion,
      emotionalTone: s.emotionalTone,
      continuityNote: s.continuityNote,
      scriptSectionId: s.scriptSectionId,
      images: s.generatedImages.map((img) => ({
        id: img.id,
        prompt: img.prompt,
        provider: img.provider,
        storagePath: img.storagePath,
        url: img.url,
        mimeType: img.mimeType,
        width: img.width,
        height: img.height,
        status: img.status as any,
        error: img.error,
        createdAt: img.createdAt.toISOString(),
      })),
    })),
    renderJobs: project.renderJobs.map((r) => ({
      id: r.id,
      status: r.status as any,
      progress: r.progress,
      outputPath: r.outputPath,
      exportPath: r.exportPath,
      format: r.format,
      resolution: r.resolution,
      fps: r.fps,
      error: r.error,
      metadata: r.metadata,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

/** Look up a project by slug instead of id */
export async function getProjectBySlug(slug: string): Promise<ProjectDetail | null> {
  const project = await prisma.project.findUnique({ where: { slug } });
  if (!project) return null;
  return getProject(project.id);
}

// ─── Create ─────────────────────────────────────────────────────

export async function createProject(input: CreateProjectInput) {
  const baseSlug = slugify(input.title);
  const slug = await ensureUniqueSlug(baseSlug);

  const project = await prisma.project.create({
    data: {
      title: input.title,
      slug,
      description: input.description ?? null,
      topic: input.topic ?? null,
      targetDurationMin: input.targetDurationMin ?? null,
      
      tone: input.tone ?? "calm",
      themePreset: input.themePreset ?? "lush-jungle",
      stylePreset: input.stylePreset ?? "photorealistic",
      status: "draft",
    },
  });

  // Initialize local asset directories
  await storage.initProjectStorage(slug);

  // Write initial manifest
  await storage.writeManifest(slug, {
    projectId: project.id,
    slug,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    assets: [],
  });

  return project;
}

// ─── Update ─────────────────────────────────────────────────────

export async function updateProject(id: string, input: UpdateProjectInput) {
  // If status is being changed, validate the transition
  if (input.status) {
    const current = await prisma.project.findUniqueOrThrow({ where: { id } });
    assertTransition(current.status as ProjectStatus, input.status);
  }

  return prisma.project.update({
    where: { id },
    data: {
      ...(input.title !== undefined && { title: input.title }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.tone !== undefined && { tone: input.tone }),
      ...(input.themePreset !== undefined && { themePreset: input.themePreset }),
      ...(input.stylePreset !== undefined && { stylePreset: input.stylePreset }),
      ...(input.status !== undefined && { status: input.status }),
      ...(input.statusNote !== undefined && { statusNote: input.statusNote }),
    },
  });
}

// ─── Delete ─────────────────────────────────────────────────────

export async function deleteProject(id: string) {
  const project = await prisma.project.findUniqueOrThrow({ where: { id } });

  // Remove filesystem assets first
  await storage.deleteProjectStorage(project.slug);

  // Cascade delete handles all child records
  return prisma.project.delete({ where: { id } });
}

// ─── Slug helpers ───────────────────────────────────────────────

async function ensureUniqueSlug(base: string): Promise<string> {
  let slug = base;
  let suffix = 1;

  while (await prisma.project.findUnique({ where: { slug } })) {
    slug = `${base}-${suffix}`;
    suffix++;
  }

  return slug;
}
