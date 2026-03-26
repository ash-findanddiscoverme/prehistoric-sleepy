import type { ImageGenProvider } from "./types";
import { MockImageGenProvider } from "./mock-provider";
import { LeonardoImageGenProvider } from "./leonardo-provider";

export type { ImageGenProvider } from "./types";
export type {
  ImageGenInput,
  ImageGenResult,
  GeneratedImageResult,
} from "./types";

// ─── Singleton Factory ───────────────────────────────────────────
// Switched by IMAGE_GEN_PROVIDER env var, defaults to "mock".

let _instance: ImageGenProvider | null = null;

function createProvider(): ImageGenProvider {
  const provider = process.env.IMAGE_GEN_PROVIDER ?? "mock";

  switch (provider) {
    case "leonardo":
      return new LeonardoImageGenProvider();
    case "mock":
      return new MockImageGenProvider();
    default:
      throw new Error(`Unknown image generation provider: ${provider}`);
  }
}

export const imageGenProvider: ImageGenProvider = (() => {
  if (!_instance) _instance = createProvider();
  return _instance;
})();
