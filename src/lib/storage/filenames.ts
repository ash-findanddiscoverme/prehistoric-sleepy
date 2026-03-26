import path from "path";

/**
 * Filename utilities for generating safe, predictable asset names.
 *
 * All generated filenames are:
 * - lowercase
 * - use hyphens instead of spaces/underscores
 * - stripped of special characters
 * - prefixed with a category or scene identifier
 */

/** Strip unsafe characters and normalize to a URL/filesystem-safe slug */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "") // remove non-alphanumeric (except spaces, hyphens)
    .replace(/[\s_]+/g, "-")       // spaces/underscores → hyphens
    .replace(/-+/g, "-")           // collapse multiple hyphens
    .replace(/^-|-$/g, "");        // trim leading/trailing hyphens
}

/** Generate a safe filename for an audio asset */
export function audioFilename(
  type: string,
  label?: string,
  extension = "mp3"
): string {
  const parts = [type];
  if (label) parts.push(slugify(label));
  parts.push(timestamp());
  return `${parts.join("-")}.${extension}`;
}

/** Generate a safe filename for a scene image */
export function sceneImageFilename(
  sceneOrder: number,
  version = 1,
  extension = "png"
): string {
  return `scene-${String(sceneOrder).padStart(2, "0")}-v${version}.${extension}`;
}

/** Generate a safe filename for a transcript version */
export function transcriptFilename(version = 1): string {
  return `transcript-v${version}.json`;
}

/** Generate a safe filename for a prompt file */
export function promptFilename(sceneOrder: number): string {
  return `scene-${String(sceneOrder).padStart(2, "0")}-prompt.json`;
}

/** Generate a safe filename for a render output */
export function renderFilename(
  format = "mp4",
  label?: string
): string {
  const parts = ["render"];
  if (label) parts.push(slugify(label));
  parts.push(timestamp());
  return `${parts.join("-")}.${format}`;
}

/** Generate a safe filename for a final export */
export function exportFilename(
  projectTitle: string,
  format = "mp4"
): string {
  return `${slugify(projectTitle)}-final.${format}`;
}

/**
 * Sanitize a user-provided filename, keeping its extension.
 * If the name becomes empty after sanitization, use a fallback.
 */
export function sanitizeFilename(
  original: string,
  fallback = "file"
): string {
  const ext = path.extname(original);
  const base = path.basename(original, ext);
  const clean = slugify(base) || fallback;
  return `${clean}${ext.toLowerCase()}`;
}

/** Compact timestamp for uniqueness in filenames: YYYYMMDD-HHmmss */
function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}
