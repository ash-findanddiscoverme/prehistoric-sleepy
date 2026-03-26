import type {
  ImageGenerationProvider,
  ImageGenerationRequest,
  ImageGenerationResult,
} from "./types";

export class MockImageGenerationProvider implements ImageGenerationProvider {
  readonly name = "mock";

  async generate(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    void request;
    // Return a placeholder image URL
    const width = request.width ?? 1920;
    const height = request.height ?? 1080;

    return {
      url: `https://placehold.co/${width}x${height}/1a4a34/f5e6d0?text=Prehistoric+Scene`,
      provider: this.name,
      metadata: { generatedAt: new Date().toISOString() },
    };
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}
