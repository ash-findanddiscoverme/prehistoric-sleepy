/**
 * Transcription provider interface.
 *
 * All transcription providers (mock, ElevenLabs, Whisper, etc.) implement
 * this contract so they can be swapped via environment config.
 */

// ─── Segment timing (word or phrase level) ──────────────────────

export interface TranscriptSegment {
  /** The text of this segment (word or phrase) */
  text: string;
  /** Start time in milliseconds from audio start */
  startMs: number;
  /** End time in milliseconds from audio start */
  endMs: number;
  /** Confidence score 0–1 if the provider supplies it */
  confidence?: number;
}

// ─── Provider output ────────────────────────────────────────────

export interface TranscriptionResult {
  /** Raw transcript text exactly as returned by the provider */
  rawText: string;
  /** Cleaned / normalized transcript text */
  cleanedText: string;
  /** Structured JSON data (provider-specific extras live here) */
  jsonData: Record<string, unknown>;
  /** Word/phrase-level timing segments, if the provider supports them */
  segments: TranscriptSegment[];
  /** Total detected audio duration in ms (from the provider) */
  durationMs: number | null;
  /** Which provider produced this result */
  provider: string;
}

// ─── Provider input ─────────────────────────────────────────────

export interface TranscriptionInput {
  /** Raw audio file content */
  audioBuffer: Buffer;
  /** MIME type of the audio file */
  mimeType: string;
  /** Original filename (some providers use the extension) */
  filename: string;
  /** Optional language hint (ISO 639-1, e.g. "en") */
  language?: string;
}

// ─── Provider contract ──────────────────────────────────────────

export interface TranscriptionProvider {
  /** Human-readable provider name (e.g. "mock", "elevenlabs") */
  readonly name: string;

  /**
   * Transcribe an audio file.
   * Throws on unrecoverable errors.
   */
  transcribe(input: TranscriptionInput): Promise<TranscriptionResult>;
}
