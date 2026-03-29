import type { ImageGenProvider, ImageGenInput, ImageGenResult } from "./types";

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image-preview:generateContent";

export class NanoBananaImageGenProvider implements ImageGenProvider {
  readonly name = "nanobanana";
  private apiKey: string;

  constructor() {
    const key = process.env.NANOBANANA_API_KEY;
    if (!key) {
      throw new Error("NANOBANANA_API_KEY is required for NanoBanana 2 provider.");
    }
    this.apiKey = key;
  }

  async generate(input: ImageGenInput): Promise<ImageGenResult> {
    const count = Math.min(input.count ?? 1, 4);
    const images = [];

    for (let i = 0; i < count; i++) {
      const res = await fetch(GEMINI_API_URL + "?key=" + this.apiKey, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: input.prompt }],
          }],
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"],
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "Unknown error");
        throw new Error("NanoBanana 2 failed (" + res.status + "): " + errText.substring(0, 300));
      }

      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts ?? [];

      let imageFound = false;
      for (const part of parts) {
        if (part.inlineData) {
          const buffer = Buffer.from(part.inlineData.data, "base64");
          images.push({
            data: buffer,
            mimeType: (part.inlineData.mimeType ?? "image/png") as string,
            width: input.width ?? 1280,
            height: input.height ?? 720,
            sizeBytes: buffer.length,
            metadata: { provider: "nanobanana2", model: "gemini-3.1-flash-image-preview" },
          });
          imageFound = true;
          break;
        }
      }

      if (!imageFound) {
        const textParts = parts.filter((p: Record<string, unknown>) => p.text).map((p: Record<string, unknown>) => p.text).join(" ");
        throw new Error("NanoBanana 2 returned no image. Response: " + textParts.substring(0, 200));
      }
    }

    return { images, provider: this.name };
  }
}
