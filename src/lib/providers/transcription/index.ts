/**
 * Transcription provider barrel export and singleton factory.
 *
 * Usage:
 *   import { transcriptionProvider } from "@/lib/providers/transcription";
 *   const result = await transcriptionProvider.transcribe({ ... });
 *
 * The active provider is selected by the TRANSCRIPTION_PROVIDER env variable.
 * Defaults to "mock" so the app runs without API keys.
 */

import type { TranscriptionProvider } from "./types";
import { MockTranscriptionProvider } from "./mock-provider";
import { ElevenLabsTranscriptionProvider } from "./elevenlabs-provider";
import { OpenAITranscriptionProvider } from "./openai-provider";

export type {
  TranscriptionProvider,
  TranscriptionInput,
  TranscriptionResult,
  TranscriptSegment,
} from "./types";

export { cleanTranscript } from "./mock-provider";

// ─── Factory ────────────────────────────────────────────────────

function createTranscriptionProvider(): TranscriptionProvider {
  const provider = process.env.TRANSCRIPTION_PROVIDER ?? "mock";

  switch (provider) {
    case "mock":
      return new MockTranscriptionProvider();
    case "elevenlabs":
      return new ElevenLabsTranscriptionProvider();
    case "openai":
      return new OpenAITranscriptionProvider();
    default:
      throw new Error(
        `Unknown transcription provider: "${provider}". ` +
        `Valid options: mock, elevenlabs, openai`
      );
  }
}

// ─── Singleton ──────────────────────────────────────────────────

const globalForTranscription = globalThis as unknown as {
  transcriptionProvider: TranscriptionProvider | undefined;
};

export const transcriptionProvider: TranscriptionProvider =
  globalForTranscription.transcriptionProvider ?? createTranscriptionProvider();

if (process.env.NODE_ENV !== "production") {
  globalForTranscription.transcriptionProvider = transcriptionProvider;
}
