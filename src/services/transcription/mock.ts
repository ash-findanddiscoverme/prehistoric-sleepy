import type {
  TranscriptionProvider,
  TranscriptionResult,
  TTSRequest,
  TTSResult,
} from "./types";

/**
 * Mock transcription provider for local development.
 * Returns plausible placeholder data without calling any external API.
 */
export class MockTranscriptionProvider implements TranscriptionProvider {
  readonly name = "mock";

  async textToSpeech(request: TTSRequest): Promise<TTSResult> {
    // Estimate ~150 words per minute
    const wordCount = request.text.split(/\s+/).length;
    const durationMs = Math.round((wordCount / 150) * 60 * 1000);

    return {
      audioFilePath: `/tmp/mock-tts-${Date.now()}.mp3`,
      durationMs,
      provider: this.name,
    };
  }

  async transcribe(audioFilePath: string): Promise<TranscriptionResult> {
    void audioFilePath;
    const words = ["The", "ancient", "Earth", "was", "a", "very", "different", "place."];
    const msPerWord = 400;

    return {
      fullText: words.join(" "),
      wordTimings: words.map((word, i) => ({
        word,
        startMs: i * msPerWord,
        endMs: (i + 1) * msPerWord,
      })),
      durationMs: words.length * msPerWord,
      provider: this.name,
    };
  }
}
