export interface StyleConfig {
  lensStyle: string;
  lighting: string;
  colorGrade: string;
  texture: string;
  renderStyle: string;
}

export const STYLE_DEFINITIONS: Record<string, StyleConfig> = {
  photorealistic: {
    lensStyle: "85mm prime lens, shallow depth of field, f/1.8 aperture",
    lighting: "natural golden hour lighting with soft ambient fill",
    colorGrade: "neutral color science, true-to-life tones",
    texture: "fine grain film texture, high resolution detail",
    renderStyle: "photorealistic rendering, 8K resolution",
  },
  "cinematic-4k": {
    lensStyle: "anamorphic lens, 2.39:1 aspect ratio, lens flare",
    lighting: "dramatic three-point lighting with motivated practicals",
    colorGrade: "teal and orange color grade, high contrast",
    texture: "clean digital cinema texture, subtle film grain",
    renderStyle: "cinematic 4K production quality, Hollywood blockbuster",
  },
  "oil-painting": {
    lensStyle: "wide angle perspective, classical composition",
    lighting: "chiaroscuro lighting, Rembrandt-style dramatic shadows",
    colorGrade: "rich warm palette, deep earth tones and saturated pigments",
    texture: "thick impasto brushstrokes, visible canvas weave",
    renderStyle: "traditional oil painting on canvas, museum quality",
  },
  "watercolor-illustration": {
    lensStyle: "flat perspective, gentle vignette",
    lighting: "soft diffused natural light, minimal shadows",
    colorGrade: "pastel washes, transparent layered pigments",
    texture: "wet-on-wet bleeding edges, visible paper grain",
    renderStyle: "delicate watercolor illustration, hand-painted feel",
  },
  "digital-art": {
    lensStyle: "dynamic angles, exaggerated perspective",
    lighting: "vibrant rim lighting with neon accents",
    colorGrade: "hyper-saturated palette, complementary color pops",
    texture: "clean digital brushwork, smooth gradients",
    renderStyle: "professional digital illustration, concept art quality",
  },
  nature: {
    lensStyle: "200mm telephoto lens, compressed perspective, f/2.8",
    lighting: "soft overcast natural light, dappled forest light",
    colorGrade: "lush greens, earthy browns, natural color palette",
    texture: "ultra-sharp detail, nature photography clarity",
    renderStyle: "National Geographic quality nature photography",
  },
  documentary: {
    lensStyle: "35mm documentary lens, handheld slight movement",
    lighting: "available ambient light, practical sources only",
    colorGrade: "desaturated muted tones, slight cool cast",
    texture: "high ISO grain, raw unpolished look",
    renderStyle: "raw documentary footage, observational cinema style",
  },
};

export function buildStyleBlock(preset: string): string {
  const style = STYLE_DEFINITIONS[preset];
  if (!style) {
    return `VISUAL STYLE:\nNo style definition found for "${preset}".`;
  }
  return [
    "VISUAL STYLE:",
    `  Lens: ${style.lensStyle}`,
    `  Lighting: ${style.lighting}`,
    `  Color Grade: ${style.colorGrade}`,
    `  Texture: ${style.texture}`,
    `  Render: ${style.renderStyle}`,
  ].join("\n");
}

export function getStyleModifiers(preset: string): string {
  const style = STYLE_DEFINITIONS[preset];
  if (!style) return "";
  return [
    style.lensStyle,
    style.lighting,
    style.colorGrade,
    style.texture,
    style.renderStyle,
  ].join(", ");
}

export function getStyleNegatives(preset: string): string {
  const baseNegatives = [
    "text",
    "watermark",
    "logo",
    "signature",
    "caption",
    "subtitle",
    "username",
    "banner",
    "ugly",
    "deformed",
    "disfigured",
    "low quality",
    "blurry",
  ];

  const styleNegatives: Record<string, string[]> = {
    photorealistic: ["cartoon", "illustration", "painting", "anime", "CGI", "3D render"],
    "cinematic-4k": ["amateur", "home video", "low budget", "flat lighting", "documentary"],
    "oil-painting": ["photorealistic", "digital", "3D render", "photograph", "smooth gradient"],
    "watercolor-illustration": ["photorealistic", "oil painting", "sharp edges", "digital render", "heavy contrast"],
    "digital-art": ["photorealistic", "film grain", "noise", "muted colors", "washed out"],
    nature: ["studio lighting", "artificial", "urban", "man-made", "illustration", "painting"],
    documentary: ["cinematic", "stylized", "saturated", "polished", "glossy", "CGI"],
  };

  const extras = styleNegatives[preset] ?? [];
  return [...baseNegatives, ...extras].join(", ");
}
