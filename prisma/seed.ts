import { PrismaClient } from "@prisma/client";
import fs from "fs/promises";
import path from "path";

const prisma = new PrismaClient();

const ASSET_FOLDERS = ["audio", "transcripts", "prompts", "images", "renders", "exports"];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function initProjectDirs(slug: string) {
  const dataDir = process.env.STORAGE_DATA_DIR ?? path.join(process.cwd(), "data");
  for (const folder of ASSET_FOLDERS) {
    await fs.mkdir(path.join(dataDir, "projects", slug, folder), { recursive: true });
  }
  // Write manifest
  const manifestPath = path.join(dataDir, "projects", slug, "manifest.json");
  const manifest = {
    slug,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    assets: [],
  };
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
}

async function main() {
  console.log("Seeding database...\n");

  // ─── Project 1: Jurassic ──────────────────────────────────
  const slug1 = "the-jurassic-world";
  const p1 = await prisma.project.upsert({
    where: { slug: slug1 },
    update: {},
    create: {
      title: "The Jurassic World",
      slug: slug1,
      description:
        "A calming journey through the Jurassic period — when giant sauropods roamed and the first birds took flight.",
      
      status: "scripting",
      tone: "calm",
    },
  });
  await initProjectDirs(slug1);

  // Transcript for project 1
  await prisma.transcript.upsert({
    where: { projectId: p1.id },
    update: {},
    create: {
      projectId: p1.id,
      fullText:
        "The Jurassic period began around 201 million years ago. " +
        "Warm seas covered much of the globe, and lush forests of ferns and conifers stretched across every continent. " +
        "In this verdant world, the dinosaurs rose to dominance. " +
        "Enormous sauropods like Brachiosaurus moved slowly through the canopy, their long necks reaching the tallest trees. " +
        "Meanwhile, smaller theropods darted through the undergrowth, and the first feathered creatures took to the skies.",
      provider: "mock",
      version: 1,
      storagePath: "transcripts/transcript-v1.json",
    },
  });

  // Scenes for project 1
  const scenes1 = [
    {
      title: "Dawn of the Jurassic",
      narration:
        "The Jurassic period began around 201 million years ago. Warm seas covered much of the globe, and lush forests of ferns and conifers stretched across every continent.",
      prompt:
        "Panoramic prehistoric landscape, early Jurassic period, warm shallow seas, lush fern forests, conifer trees, golden morning light, photorealistic, cinematic, 16:9",
      negativePrompt: "text, watermark, modern buildings, humans",
    },
    {
      title: "Rise of the Giants",
      narration:
        "In this verdant world, the dinosaurs rose to dominance. Enormous sauropods like Brachiosaurus moved slowly through the canopy, their long necks reaching the tallest trees.",
      prompt:
        "Majestic Brachiosaurus sauropods walking through dense Jurassic forest, long necks above the tree canopy, warm dappled sunlight, photorealistic, educational illustration",
      negativePrompt: "text, watermark, cartoon, modern objects",
    },
    {
      title: "First Wings",
      narration:
        "Meanwhile, smaller theropods darted through the undergrowth, and the first feathered creatures took to the skies.",
      prompt:
        "Archaeopteryx taking flight from a Jurassic tree branch, small feathered dinosaurs below, lush fern undergrowth, golden hour lighting, photorealistic",
      negativePrompt: "text, watermark, modern birds, cartoon",
    },
  ];

  for (let i = 0; i < scenes1.length; i++) {
    const s = scenes1[i];
    await prisma.scene.upsert({
      where: { projectId_order: { projectId: p1.id, order: i } },
      update: {},
      create: {
        projectId: p1.id,
        order: i,
        title: s.title,
        narration: s.narration,
        prompt: s.prompt,
        negativePrompt: s.negativePrompt,
        transitionType: "crossfade",
      },
    });
  }

  console.log(`  Created project: "${p1.title}" (${slug1}) with ${scenes1.length} scenes`);

  // ─── Project 2: Cambrian ──────────────────────────────────
  const slug2 = "the-cambrian-explosion";
  const p2 = await prisma.project.upsert({
    where: { slug: slug2 },
    update: {},
    create: {
      title: "The Cambrian Explosion",
      slug: slug2,
      description:
        "When life as we know it truly began — the dramatic appearance of complex animal life in the ancient oceans.",
      
      status: "draft",
      tone: "educational",
    },
  });
  await initProjectDirs(slug2);

  console.log(`  Created project: "${p2.title}" (${slug2}) — empty draft`);

  // ─── Project 3: Permian ───────────────────────────────────
  const slug3 = "the-great-dying";
  const p3 = await prisma.project.upsert({
    where: { slug: slug3 },
    update: {},
    create: {
      title: "The Great Dying",
      slug: slug3,
      description:
        "The Permian extinction — Earth's most devastating mass extinction, when 96% of marine species vanished.",
      
      status: "draft",
      tone: "storytelling",
    },
  });
  await initProjectDirs(slug3);

  console.log(`  Created project: "${p3.title}" (${slug3}) — empty draft`);

  console.log("\nSeed complete.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
