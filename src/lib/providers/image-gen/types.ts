// ─── Image Generation Provider Interface ─────────────────────────
// Adapter pattern matching transcription, storage, and LLM providers.

/** Input for generating a single image */
export interface ImageGenInput {
  /** The positive image prompt */
  prompt: string;
  /** Negative prompt for unwanted elements */
  negativePrompt?: string;
  /** Desired width in pixels */
  width?: number;
  /** Desired height in pixels */
  height?: number;
  /** Reproducibility seed */
  seed?: number;
  /** Number of images to generate (default 1) */
  count?: number;
}

/** A single generated image result */
export interface GeneratedImageResult {
  /** Raw image data as a Buffer */
  data: Buffer;
  /** MIME type (e.g. "image/png") */
  mimeType: string;
  /** Width in pixels */
  width: number;
  /** Height in pixels */
  height: number;
  /** Size in bytes */
  sizeBytes: number;
  /** Seed used (if available) */
  seed?: number;
  /** Provider-specific metadata */
  metadata?: Record<string, unknown>;
}

/** Result from an image generation call */
export interface ImageGenResult {
  images: GeneratedImageResult[];
  provider: string;
}

/** The image generation provider interface */
export interface ImageGenProvider {
  readonly name: string;

  /** Generate one or more images from a prompt */
  generate(input: ImageGenInput): Promise<ImageGenResult>;
}
