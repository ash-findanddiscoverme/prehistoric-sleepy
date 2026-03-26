/**
 * Provider adapter interface for image generation services.
 *
 * Implementations might wrap DALL-E, Stable Diffusion, Midjourney, etc.
 */

export interface ImageGenerationRequest {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  style?: string;
}

export interface ImageGenerationResult {
  filePath?: string;
  url?: string;
  provider: string;
  metadata?: Record<string, unknown>;
}

export interface ImageGenerationProvider {
  readonly name: string;

  /** Generate a single image from a prompt */
  generate(request: ImageGenerationRequest): Promise<ImageGenerationResult>;

  /** Check if the provider is properly configured and reachable */
  healthCheck(): Promise<boolean>;
}
