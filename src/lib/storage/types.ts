/**
 * Storage provider interface.
 *
 * All paths used by the storage layer are RELATIVE to the project root.
 * For example: "audio/narration-01.mp3", "images/scene-02-v1.png".
 *
 * The provider resolves these to absolute paths (local filesystem)
 * or remote keys (S3) internally. Consumers never deal with absolute paths.
 */

// ─── Asset categories ──────────────────────────────────────────

export const ASSET_FOLDERS = [
  "audio",
  "transcripts",
  "prompts",
  "images",
  "renders",
  "exports",
] as const;

export type AssetFolder = (typeof ASSET_FOLDERS)[number];

// ─── Write / read payloads ─────────────────────────────────────

export interface WriteFileOptions {
  /** Relative path within the project: e.g. "audio/narration-01.mp3" */
  relativePath: string;
  /** File content — Buffer for binary, string for text/JSON */
  content: Buffer | string;
  /** MIME type for metadata tracking */
  mimeType?: string;
}

export interface WriteFileResult {
  /** The relative path that was written (same as input, normalized) */
  relativePath: string;
  /** Absolute path on disk (local) or full key (S3) */
  absolutePath: string;
  /** File size in bytes */
  sizeBytes: number;
}

export interface ReadFileResult {
  content: Buffer;
  sizeBytes: number;
  mimeType?: string;
}

// ─── Manifest (project-level metadata file) ────────────────────

export interface ProjectManifest {
  projectId: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  assets: ManifestAssetEntry[];
}

export interface ManifestAssetEntry {
  relativePath: string;
  type: AssetFolder;
  mimeType?: string;
  sizeBytes?: number;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

// ─── Provider contract ─────────────────────────────────────────

export interface StorageProvider {
  readonly name: string;

  /**
   * Ensure the full project directory tree exists.
   * Called once when a project is created.
   */
  initProjectStorage(projectSlug: string): Promise<void>;

  /** Write a file into a project's asset tree */
  writeFile(projectSlug: string, options: WriteFileOptions): Promise<WriteFileResult>;

  /** Read a file from a project's asset tree */
  readFile(projectSlug: string, relativePath: string): Promise<ReadFileResult>;

  /** Check whether a file exists */
  exists(projectSlug: string, relativePath: string): Promise<boolean>;

  /** Delete a single file */
  deleteFile(projectSlug: string, relativePath: string): Promise<void>;

  /** List files in a subfolder (non-recursive) */
  listFiles(projectSlug: string, folder: AssetFolder): Promise<string[]>;

  /** Delete all assets for a project */
  deleteProjectStorage(projectSlug: string): Promise<void>;

  /** Resolve a relative path to the absolute/accessible path */
  resolveAbsolutePath(projectSlug: string, relativePath: string): string;

  /** Read a JSON manifest for a project, or null if none exists */
  readManifest(projectSlug: string): Promise<ProjectManifest | null>;

  /** Write/overwrite a project manifest */
  writeManifest(projectSlug: string, manifest: ProjectManifest): Promise<void>;
}
