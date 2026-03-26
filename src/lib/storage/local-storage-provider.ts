import fs from "fs/promises";
import path from "path";
import type {
  StorageProvider,
  WriteFileOptions,
  WriteFileResult,
  ReadFileResult,
  AssetFolder,
  ProjectManifest,
  ASSET_FOLDERS,
} from "./types";

const MANIFEST_FILENAME = "manifest.json";

/**
 * Local filesystem storage provider.
 *
 * Stores all project assets under:
 *   {dataDir}/projects/{projectSlug}/
 *     ├── audio/
 *     ├── transcripts/
 *     ├── prompts/
 *     ├── images/
 *     ├── renders/
 *     ├── exports/
 *     └── manifest.json
 *
 * The dataDir defaults to `./data` relative to the project root,
 * but can be configured via the STORAGE_DATA_DIR env variable.
 */
export class LocalStorageProvider implements StorageProvider {
  readonly name = "local";
  private readonly dataDir: string;

  constructor(dataDir?: string) {
    this.dataDir = dataDir ?? process.env.STORAGE_DATA_DIR ?? path.join(process.cwd(), "data");
  }

  // ─── Path helpers ──────────────────────────────────────────

  private projectDir(projectSlug: string): string {
    return path.join(this.dataDir, "projects", projectSlug);
  }

  resolveAbsolutePath(projectSlug: string, relativePath: string): string {
    return path.join(this.projectDir(projectSlug), relativePath);
  }

  // ─── Init ──────────────────────────────────────────────────

  async initProjectStorage(projectSlug: string): Promise<void> {
    const folders: AssetFolder[] = [
      "audio",
      "transcripts",
      "prompts",
      "images",
      "renders",
      "exports",
    ];

    for (const folder of folders) {
      await fs.mkdir(path.join(this.projectDir(projectSlug), folder), {
        recursive: true,
      });
    }
  }

  // ─── Write ─────────────────────────────────────────────────

  async writeFile(
    projectSlug: string,
    options: WriteFileOptions
  ): Promise<WriteFileResult> {
    const absPath = this.resolveAbsolutePath(projectSlug, options.relativePath);

    // Ensure parent directory exists
    await fs.mkdir(path.dirname(absPath), { recursive: true });

    const buf =
      typeof options.content === "string"
        ? Buffer.from(options.content, "utf-8")
        : options.content;

    await fs.writeFile(absPath, buf);

    return {
      relativePath: options.relativePath,
      absolutePath: absPath,
      sizeBytes: buf.length,
    };
  }

  // ─── Read ──────────────────────────────────────────────────

  async readFile(
    projectSlug: string,
    relativePath: string
  ): Promise<ReadFileResult> {
    const absPath = this.resolveAbsolutePath(projectSlug, relativePath);
    const content = await fs.readFile(absPath);

    return {
      content,
      sizeBytes: content.length,
    };
  }

  // ─── Exists ────────────────────────────────────────────────

  async exists(projectSlug: string, relativePath: string): Promise<boolean> {
    try {
      await fs.access(this.resolveAbsolutePath(projectSlug, relativePath));
      return true;
    } catch {
      return false;
    }
  }

  // ─── Delete ────────────────────────────────────────────────

  async deleteFile(projectSlug: string, relativePath: string): Promise<void> {
    const absPath = this.resolveAbsolutePath(projectSlug, relativePath);
    try {
      await fs.unlink(absPath);
    } catch (err: any) {
      if (err.code !== "ENOENT") throw err;
    }
  }

  // ─── List ──────────────────────────────────────────────────

  async listFiles(
    projectSlug: string,
    folder: AssetFolder
  ): Promise<string[]> {
    const dir = path.join(this.projectDir(projectSlug), folder);
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      return entries
        .filter((e) => e.isFile())
        .map((e) => path.join(folder, e.name));
    } catch (err: any) {
      if (err.code === "ENOENT") return [];
      throw err;
    }
  }

  // ─── Delete project ────────────────────────────────────────

  async deleteProjectStorage(projectSlug: string): Promise<void> {
    const dir = this.projectDir(projectSlug);
    try {
      await fs.rm(dir, { recursive: true, force: true });
    } catch (err: any) {
      if (err.code !== "ENOENT") throw err;
    }
  }

  // ─── Manifest ──────────────────────────────────────────────

  async readManifest(projectSlug: string): Promise<ProjectManifest | null> {
    const manifestPath = path.join(
      this.projectDir(projectSlug),
      MANIFEST_FILENAME
    );
    try {
      const raw = await fs.readFile(manifestPath, "utf-8");
      return JSON.parse(raw) as ProjectManifest;
    } catch (err: any) {
      if (err.code === "ENOENT") return null;
      throw err;
    }
  }

  async writeManifest(
    projectSlug: string,
    manifest: ProjectManifest
  ): Promise<void> {
    const manifestPath = path.join(
      this.projectDir(projectSlug),
      MANIFEST_FILENAME
    );
    await fs.mkdir(this.projectDir(projectSlug), { recursive: true });
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  }
}
