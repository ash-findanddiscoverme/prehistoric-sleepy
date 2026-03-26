import type {
  ImageGenProvider,
  ImageGenInput,
  ImageGenResult,
  GeneratedImageResult,
} from "./types";

// ─── Mock SVG Generator ──────────────────────────────────────────
// Produces deterministic placeholder SVG images based on prompt content.
// Each image has a unique color palette derived from the prompt hash,
// prehistoric-themed composition, and embedded metadata.

const PALETTE_SETS = [
  { sky: "#1a1a2e", ground: "#16213e", accent: "#0f3460", highlight: "#e94560" },
  { sky: "#0d1b2a", ground: "#1b2838", accent: "#2d4654", highlight: "#c9a96e" },
  { sky: "#1a0a2e", ground: "#2d1b4e", accent: "#532b6c", highlight: "#e8a87c" },
  { sky: "#0a1628", ground: "#1c2e3a", accent: "#365c6d", highlight: "#8ecae6" },
  { sky: "#1e1e1e", ground: "#2d2d1e", accent: "#5c5c3d", highlight: "#d4a574" },
  { sky: "#0f0f23", ground: "#1a1a3e", accent: "#2e2e5e", highlight: "#7eb8da" },
];

function hashPrompt(prompt: string): number {
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = (hash * 31 + prompt.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function generateMockSVG(
  prompt: string,
  width: number,
  height: number,
  variant: number
): string {
  const hash = hashPrompt(prompt + variant);
  const palette = PALETTE_SETS[hash % PALETTE_SETS.length];

  // Determine landscape features from prompt keywords
  const hasVolcano = /volcan|lava|erupt/i.test(prompt);
  const hasWater = /ocean|sea|water|river|lake|swamp/i.test(prompt);
  const hasMountain = /mountain|peak|cliff|ridge/i.test(prompt);
  const hasForest = /forest|jungle|tree|vegetation|flora|canopy/i.test(prompt);

  // Generate deterministic "random" values from hash
  const r = (i: number) => ((hash * (i + 1) * 7919) % 1000) / 1000;

  const horizonY = height * (0.55 + r(1) * 0.1);
  const moonX = width * (0.15 + r(2) * 0.7);
  const moonY = height * (0.1 + r(3) * 0.15);
  const moonR = 20 + r(4) * 30;

  let landscapeElements = "";

  // Background mountains / hills
  const hillCount = 3 + Math.floor(r(5) * 3);
  for (let i = 0; i < hillCount; i++) {
    const cx = (width / hillCount) * i + r(10 + i) * (width / hillCount);
    const hillH = height * (0.15 + r(20 + i) * 0.2);
    const hillW = width * (0.2 + r(30 + i) * 0.3);
    const opacity = 0.3 + r(40 + i) * 0.4;
    landscapeElements += `<ellipse cx="${cx}" cy="${horizonY}" rx="${hillW / 2}" ry="${hillH}" fill="${palette.accent}" opacity="${opacity}"/>`;
  }

  if (hasVolcano) {
    const vx = width * (0.3 + r(50) * 0.4);
    landscapeElements += `
      <polygon points="${vx - 80},${horizonY} ${vx},${horizonY - 120} ${vx + 80},${horizonY}" fill="#3d2b1f" opacity="0.8"/>
      <polygon points="${vx - 15},${horizonY - 120} ${vx},${horizonY - 135} ${vx + 15},${horizonY - 120}" fill="${palette.highlight}" opacity="0.6"/>
    `;
  }

  if (hasMountain) {
    const mx = width * (0.2 + r(60) * 0.6);
    landscapeElements += `
      <polygon points="${mx - 120},${horizonY} ${mx - 20},${horizonY - 160} ${mx + 20},${horizonY - 140} ${mx + 100},${horizonY}" fill="${palette.accent}" opacity="0.5"/>
    `;
  }

  if (hasWater) {
    landscapeElements += `
      <rect x="0" y="${horizonY}" width="${width}" height="${height - horizonY}" fill="${palette.accent}" opacity="0.4"/>
      <line x1="0" y1="${horizonY + 20}" x2="${width}" y2="${horizonY + 20}" stroke="${palette.highlight}" stroke-width="0.5" opacity="0.2"/>
      <line x1="0" y1="${horizonY + 45}" x2="${width}" y2="${horizonY + 45}" stroke="${palette.highlight}" stroke-width="0.5" opacity="0.15"/>
    `;
  }

  if (hasForest) {
    const treeCount = 5 + Math.floor(r(70) * 6);
    for (let i = 0; i < treeCount; i++) {
      const tx = r(80 + i) * width;
      const th = 30 + r(90 + i) * 60;
      const ty = horizonY - th * 0.3;
      landscapeElements += `
        <ellipse cx="${tx}" cy="${ty}" rx="${th * 0.3}" ry="${th * 0.5}" fill="#1a3a2a" opacity="${0.4 + r(100 + i) * 0.3}"/>
      `;
    }
  }

  // Stars
  let stars = "";
  const starCount = 15 + Math.floor(r(110) * 20);
  for (let i = 0; i < starCount; i++) {
    const sx = r(120 + i) * width;
    const sy = r(140 + i) * horizonY * 0.8;
    const sr = 0.5 + r(160 + i) * 1.5;
    const so = 0.3 + r(180 + i) * 0.7;
    stars += `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="white" opacity="${so}"/>`;
  }

  // Truncated prompt label
  const label = prompt.length > 60 ? prompt.substring(0, 57) + "..." : prompt;
  const escapedLabel = label.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="sky${variant}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.sky}"/>
      <stop offset="100%" stop-color="${palette.ground}"/>
    </linearGradient>
    <radialGradient id="glow${variant}" cx="${moonX / width}" cy="${moonY / height}" r="0.3">
      <stop offset="0%" stop-color="${palette.highlight}" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="${palette.highlight}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <!-- Sky -->
  <rect width="${width}" height="${height}" fill="url(#sky${variant})"/>
  <!-- Atmospheric glow -->
  <rect width="${width}" height="${height}" fill="url(#glow${variant})"/>
  <!-- Stars -->
  ${stars}
  <!-- Moon/sun -->
  <circle cx="${moonX}" cy="${moonY}" r="${moonR}" fill="${palette.highlight}" opacity="0.8"/>
  <circle cx="${moonX}" cy="${moonY}" r="${moonR * 1.5}" fill="${palette.highlight}" opacity="0.05"/>
  <!-- Landscape -->
  ${landscapeElements}
  <!-- Ground plane -->
  <rect x="0" y="${horizonY}" width="${width}" height="${height - horizonY}" fill="${palette.ground}" opacity="${hasWater ? 0 : 0.8}"/>
  <!-- Atmospheric fog -->
  <rect x="0" y="${horizonY - 30}" width="${width}" height="60" fill="${palette.ground}" opacity="0.3"/>
  <!-- Label overlay -->
  <rect x="0" y="${height - 48}" width="${width}" height="48" fill="black" opacity="0.5"/>
  <text x="${width / 2}" y="${height - 20}" text-anchor="middle" fill="white" font-family="sans-serif" font-size="12" opacity="0.7">${escapedLabel}</text>
  <text x="${width / 2}" y="${height - 6}" text-anchor="middle" fill="white" font-family="sans-serif" font-size="9" opacity="0.4">Mock · ${width}×${height} · variant ${variant + 1}</text>
</svg>`;
}

// ─── Mock Provider ───────────────────────────────────────────────

export class MockImageGenProvider implements ImageGenProvider {
  readonly name = "mock";

  async generate(input: ImageGenInput): Promise<ImageGenResult> {
    const width = input.width ?? 1280;
    const height = input.height ?? 720;
    const count = input.count ?? 1;

    // Simulate 500-1500ms generation time per image
    const delay = 500 + hashPrompt(input.prompt) % 1000;
    await new Promise((resolve) => setTimeout(resolve, delay));

    const images: GeneratedImageResult[] = [];

    for (let i = 0; i < count; i++) {
      const svg = generateMockSVG(input.prompt, width, height, i);
      const data = Buffer.from(svg, "utf-8");

      images.push({
        data,
        mimeType: "image/svg+xml",
        width,
        height,
        sizeBytes: data.length,
        seed: (hashPrompt(input.prompt) + i) % 999999,
        metadata: {
          variant: i,
          generator: "mock-prehistoric-svg",
          promptHash: hashPrompt(input.prompt),
        },
      });
    }

    return { images, provider: "mock" };
  }
}
