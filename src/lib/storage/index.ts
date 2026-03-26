/**
 * Storage module barrel export.
 *
 * Usage:
 *   import { storage } from "@/lib/storage";
 *   await storage.initProjectStorage("my-project-slug");
 *   await storage.writeFile("my-project-slug", { relativePath: "audio/narration.mp3", content: buf });
 *
 * The active provider is selected by the STORAGE_PROVIDER env variable.
 * Defaults to "local" (filesystem). Add "s3" later by implementing StorageProvider.
 */

import { LocalStorageProvider } from "./local-storage-provider";
import type { StorageProvider } from "./types";

export type { StorageProvider, WriteFileOptions, WriteFileResult, ReadFileResult } from "./types";
export type { AssetFolder, ProjectManifest, ManifestAssetEntry } from "./types";
export { ASSET_FOLDERS } from "./types";
export { LocalStorageProvider } from "./local-storage-provider";
export {
  slugify,
  audioFilename,
  sceneImageFilename,
  transcriptFilename,
  promptFilename,
  renderFilename,
  exportFilename,
  sanitizeFilename,
} from "./filenames";

// ─── Singleton ─────────────────────────────────────────────────

function createStorageProvider(): StorageProvider {
  const provider = process.env.STORAGE_PROVIDER ?? "local";

  switch (provider) {
    case "local":
      return new LocalStorageProvider();
    // case "s3":
    //   return new S3StorageProvider();
    default:
      throw new Error(`Unknown storage provider: ${provider}`);
  }
}

const globalForStorage = globalThis as unknown as {
  storage: StorageProvider | undefined;
};

export const storage: StorageProvider =
  globalForStorage.storage ?? createStorageProvider();

if (process.env.NODE_ENV !== "production") {
  globalForStorage.storage = storage;
}
