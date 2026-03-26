import type {
  ImageGenProvider,
  ImageGenInput,
  ImageGenResult,
  GeneratedImageResult,
} from "./types";

const LEONARDO_API_BASE = "https://cloud.leonardo.ai/api/rest/v1";

export class LeonardoImageGenProvider implements ImageGenProvider {
  readonly name = "leonardo";
  private apiKey: string;
  private modelId: string;

  constructor() {
    const key = process.env.LEONARDO_API_KEY;
    if (!key) {
      throw new Error(
        "LEONARDO_API_KEY is required for the Leonardo.ai image generation provider. " +
          "Set it in your .env file, or use IMAGE_GEN_PROVIDER=mock for development."
      );
    }
    this.apiKey = key;
    this.modelId = process.env.LEONARDO_MODEL_ID ?? "b24e16ff-06e3-43eb-8d33-4416c2d75876";
  }

  async generate(input: ImageGenInput): Promise<ImageGenResult> {
    const width = this.roundToMultipleOf8(input.width ?? 1280);
    const height = this.roundToMultipleOf8(input.height ?? 720);
    const numImages = Math.min(input.count ?? 1, width > 768 || height > 768 ? 4 : 8);

    const generationsUrl = LEONARDO_API_BASE + "/generations";
    
    const createResponse = await fetch(generationsUrl, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: input.prompt,
        negative_prompt: input.negativePrompt ?? "blurry, low quality, distorted, deformed",
        width,
        height,
        num_images: numImages,
        modelId: this.modelId,
        guidance_scale: 7,
        seed: input.seed,
        alchemy: true,
        presetStyle: "CINEMATIC",
        public: false,
      }),
    });

    if (!createResponse.ok) {
      const errorBody = await createResponse.text().catch(() => "unknown error");
      throw new Error("Leonardo.ai generation failed (" + createResponse.status + "): " + errorBody);
    }

    const createData = await createResponse.json();
    const generationId = createData.sdGenerationJob?.generationId;

    if (!generationId) {
      throw new Error("Leonardo.ai did not return a generation ID");
    }

    const generatedImages = await this.pollForCompletion(generationId);
    const images: GeneratedImageResult[] = [];

    for (const img of generatedImages) {
      try {
        const imageResponse = await fetch(img.url);
        if (!imageResponse.ok) continue;

        const buffer = Buffer.from(await imageResponse.arrayBuffer());
        const contentType = imageResponse.headers.get("content-type") ?? "image/png";

        images.push({
          data: buffer,
          mimeType: contentType.includes("jpeg") ? "image/jpeg" : "image/png",
          width: img.width ?? width,
          height: img.height ?? height,
          sizeBytes: buffer.length,
          seed: img.seed,
          metadata: {
            leonardoId: img.id,
            generationId,
            nsfw: img.nsfw,
          },
        });
      } catch {
        continue;
      }
    }

    if (images.length === 0) {
      throw new Error("Leonardo.ai generation completed but no images could be downloaded");
    }

    return { images, provider: this.name };
  }

  private async pollForCompletion(
    generationId: string,
    maxAttempts: number = 60,
    delayMs: number = 2000
  ): Promise<Array<{ id: string; url: string; width?: number; height?: number; seed?: number; nsfw?: boolean }>> {
    const pollUrl = LEONARDO_API_BASE + "/generations/" + generationId;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const response = await fetch(pollUrl, {
        headers: {
          Authorization: "Bearer " + this.apiKey,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to poll Leonardo.ai generation: " + response.status);
      }

      const data = await response.json();
      const generation = data.generations_by_pk;

      if (!generation) {
        throw new Error("Generation not found");
      }

      const status = generation.status;

      if (status === "COMPLETE") {
        const imgs = generation.generated_images ?? [];
        if (imgs.length === 0) {
          throw new Error("Generation completed but no images were produced");
        }
        return imgs;
      }

      if (status === "FAILED") {
        throw new Error("Leonardo.ai generation failed");
      }

      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    throw new Error("Leonardo.ai generation timed out after polling");
  }

  private roundToMultipleOf8(value: number): number {
    return Math.round(value / 8) * 8;
  }
}
