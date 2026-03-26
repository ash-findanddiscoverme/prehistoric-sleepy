/**
 * Provider adapter interface for transcription / text-to-speech services.
 *
 * Implementations might wrap Whisper, ElevenLabs, Google Cloud TTS, etc.
 */

export interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

export interface TranscriptionResult {
  fullText: string;
  wordTimings: WordTiming[];
  durationMs: number;
  provider: string;
}

export interface TTSRequest {
  text: string;
  voice?: string;
  speed?: number;
}

export interface TTSResult {
  audioFilePath: string;
  durationMs: number;
  provider: string;
}

export interface TranscriptionProvider {
  /** Provider name used for logging / DB storage */
  readonly name: string;

  /** Generate speech audio from text */
  textToSpeech(request: TTSRequest): Promise<TTSResult>;

  /** Transcribe an audio file, returning word-level timings */
  transcribe(audioFilePath: string): Promise<TranscriptionResult>;
}
