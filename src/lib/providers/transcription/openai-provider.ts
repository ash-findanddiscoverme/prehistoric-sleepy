import type {
  TranscriptionProvider,
  TranscriptionInput,
  TranscriptionResult,
  TranscriptSegment,
} from "./types";
import { cleanTranscript } from "./mock-provider";

const OPENAI_TRANSCRIPTION_URL =
  "https://api.openai.com/v1/audio/transcriptions";

export class OpenAITranscriptionProvider implements TranscriptionProvider {
  readonly name = "openai";
  private apiKey: string;
  private model: string;

  constructor() {
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      throw new Error(
        "OPENAI_API_KEY is required for the OpenAI transcription provider. " +
          "Set it in your .env file, or use TRANSCRIPTION_PROVIDER=mock for development."
      );
    }
    this.apiKey = key;
    this.model = process.env.OPENAI_TRANSCRIPTION_MODEL ?? "whisper-1";
  }

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(input.audioBuffer)], { type: input.mimeType });
    formData.append("file", blob, input.filename);
    formData.append("model", this.model);

    const supportsVerbose = this.model === "whisper-1";

    if (supportsVerbose) {
      formData.append("response_format", "verbose_json");
      formData.append("timestamp_granularities[]", "word");
    } else {
      formData.append("response_format", "json");
    }

    if (input.language) {
      formData.append("language", input.language);
    }

    const response = await fetch(OPENAI_TRANSCRIPTION_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "unknown error");
      throw new Error(
        `OpenAI transcription failed (${response.status}): ${errorBody}`
      );
    }

    const data = await response.json();
    const rawText: string = data.text ?? "";
    const segments = parseWhisperWords(data);
    const durationMs = data.duration ? Math.round(data.duration * 1000) : null;

    return {
      rawText,
      cleanedText: cleanTranscript(rawText),
      jsonData: {
        openaiResponse: data,
        model: this.model,
        language: data.language ?? null,
      },
      segments,
      durationMs,
      provider: this.name,
    };
  }
}

function parseWhisperWords(data: Record<string, unknown>): TranscriptSegment[] {
  const words = data.words as
    | Array<{
        word: string;
        start: number;
        end: number;
      }>
    | undefined;

  if (words && words.length > 0) {
    return words.map((w) => ({
      text: w.word,
      startMs: Math.round(w.start * 1000),
      endMs: Math.round(w.end * 1000),
    }));
  }

  const segments = data.segments as
    | Array<{
        text: string;
        start: number;
        end: number;
      }>
    | undefined;

  if (segments && segments.length > 0) {
    return segments.map((s) => ({
      text: s.text.trim(),
      startMs: Math.round(s.start * 1000),
      endMs: Math.round(s.end * 1000),
    }));
  }

  return [];
}
