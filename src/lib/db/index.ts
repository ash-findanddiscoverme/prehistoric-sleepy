export { prisma } from "./prisma";

// ─── Project CRUD ───────────────────────────────────────────────
export {
  listProjects,
  getProject,
  getProjectBySlug,
  createProject,
  updateProject,
  deleteProject,
} from "./projects";

// ─── Scene CRUD ─────────────────────────────────────────────────
export {
  listScenes,
  createScene,
  createManyScenes,
  updateScene,
  deleteScene,
  reorderScenes,
} from "./scenes";

// ─── Audio assets ───────────────────────────────────────────────
export {
  createAudioAsset,
  listAudioAssets,
  deleteAudioAsset,
} from "./audio-assets";

// ─── Transcripts ────────────────────────────────────────────────
export {
  upsertTranscript,
  getTranscript,
  readTranscriptTimings,
} from "./transcripts";

// ─── Generated images ───────────────────────────────────────────
export {
  createGeneratedImage,
  completeGeneratedImage,
  failGeneratedImage,
  listGeneratedImages,
  deleteGeneratedImage,
} from "./generated-images";

// ─── Render jobs ────────────────────────────────────────────────
export {
  createRenderJob,
  startRenderJob,
  updateRenderProgress,
  completeRenderJob,
  failRenderJob,
  listRenderJobs,
  getRenderJob,
} from "./render-jobs";
