import type {
  TranscriptionProvider,
  TranscriptionInput,
  TranscriptionResult,
  TranscriptSegment,
} from "./types";
import { cleanTranscript } from "./mock-provider";

/**
 * ElevenLabs Speech-to-Text provider adapter.
 *
 * This is a placeholder that defines the adapter structure.
 * To activate it:
 *   1. Set TRANSCRIPTION_PROVIDER=elevenlabs in .env
 *   2. Set ELEVENLABS_API_KEY=your_key in .env
 *   3. Implement the transcribe() method below
 *
 * ElevenLabs STT API docs:
 *   https://elevenlabs.io/docs/api-reference/speech-to-text
 *
 * The API accepts audio files and returns transcribed text
 * with optional word-level timestamps.
 */

const ELEVENLABS_STT_URL = "https://api.elevenlabs.io/v1/speech-to-text";

export class ElevenLabsTranscriptionProvider implements TranscriptionProvider {
  readonly name = "elevenlabs";
  private apiKey: string;

  constructor() {
    const key = process.env.ELEVENLABS_API_KEY;
    if (!key) {
      throw new Error(
        "ELEVENLABS_API_KEY is required for the ElevenLabs transcription provider. " +
        "Set it in your .env file, or use TRANSCRIPTION_PROVIDER=mock for development."
      );
    }
    this.apiKey = key;
  }

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    // Build multipart form data for the ElevenLabs API
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(input.audioBuffer)], { type: input.mimeType });
    formData.append("audio", blob, input.filename);
    if (input.language) {
      formData.append("language_code", input.language);
    }

    const response = await fetch(ELEVENLABS_STT_URL, {
      method: "POST",
      headers: {
        "xi-api-key": this.apiKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "unknown error");
      throw new Error(
        `ElevenLabs STT failed (${response.status}): ${errorBody}`
      );
    }

    const data = await response.json();

    // Parse ElevenLabs response format
    // The exact shape depends on the API version; adjust as needed
    const rawText = data.text ?? "";
    const segments = parseElevenLabsSegments(data);
    const lastSegment = segments[segments.length - 1];

    return {
      rawText,
      cleanedText: cleanTranscript(rawText),
      jsonData: {
        elevenLabsResponse: data,
        model: data.model_id ?? null,
      },
      segments,
      durationMs: lastSegment?.endMs ?? null,
      provider: this.name,
    };
  }
}

/**
 * Parse word/segment timing from ElevenLabs response.
 * Adjust this function when the actual API response shape is confirmed.
 */
function parseElevenLabsSegments(data: any): TranscriptSegment[] {
  // ElevenLabs may return word-level data in data.words or data.segments
  const words = data.words ?? data.alignment?.words ?? [];

  return words.map((w: any) => ({
    text: w.text ?? w.word ?? "",
    startMs: Math.round((w.start ?? w.start_time ?? 0) * 1000),
    endMs: Math.round((w.end ?? w.end_time ?? 0) * 1000),
    confidence: w.confidence ?? undefined,
  }));
}
