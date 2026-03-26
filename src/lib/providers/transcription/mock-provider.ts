import type {
  TranscriptionProvider,
  TranscriptionInput,
  TranscriptionResult,
  TranscriptSegment,
} from "./types";

/**
 * Mock transcription provider.
 *
 * Returns realistic-looking sample transcript data
 * with simulated word-level timing. Useful for local development
 * without API keys.
 */

const MOCK_PARAGRAPHS = [
  "Welcome to another journey through deep time. Tonight, we travel back over two hundred million years to an Earth you would barely recognize.",
  "The continents were fused into a single vast landmass called Pangaea. The air was thick and warm, and the great reptiles were only beginning their reign.",
  "In the shallow seas, ammonites drifted in coiled shells, their tentacles catching plankton in the moonlit water. These ancient creatures had survived multiple extinction events, adapting and enduring through eons.",
  "On land, the first true dinosaurs were small and agile. They darted between fern-covered understories, hunting insects and small vertebrates. Their time of dominance was still to come.",
  "As we drift deeper into this primordial night, listen to the sounds of ancient forests. The rustle of cycad fronds, the distant call of early amphibians, and the gentle hum of a world still young.",
];

function generateMockSegments(text: string, startOffsetMs: number): TranscriptSegment[] {
  const words = text.split(/\s+/);
  const segments: TranscriptSegment[] = [];
  let currentMs = startOffsetMs;

  for (const word of words) {
    // Average speaking rate: ~150 words/min ≈ 400ms/word
    const wordDurationMs = 300 + Math.floor(Math.random() * 200);
    // Small gaps between words
    const gapMs = 50 + Math.floor(Math.random() * 100);

    segments.push({
      text: word,
      startMs: currentMs,
      endMs: currentMs + wordDurationMs,
      confidence: 0.85 + Math.random() * 0.15,
    });

    currentMs += wordDurationMs + gapMs;
  }

  return segments;
}

export class MockTranscriptionProvider implements TranscriptionProvider {
  readonly name = "mock";

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    // Simulate processing delay (500ms–1.5s)
    await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 1000));

    const rawText = MOCK_PARAGRAPHS.join("\n\n");

    // Generate word-level timing segments across all paragraphs
    const allSegments: TranscriptSegment[] = [];
    let offset = 0;
    for (const para of MOCK_PARAGRAPHS) {
      const paraSegments = generateMockSegments(para, offset);
      allSegments.push(...paraSegments);
      // Paragraph gap
      offset = (paraSegments[paraSegments.length - 1]?.endMs ?? offset) + 800;
    }

    const totalDurationMs = allSegments[allSegments.length - 1]?.endMs ?? 0;

    return {
      rawText,
      cleanedText: cleanTranscript(rawText),
      jsonData: {
        paragraphs: MOCK_PARAGRAPHS,
        wordCount: rawText.split(/\s+/).length,
        mockGenerated: true,
      },
      segments: allSegments,
      durationMs: totalDurationMs,
      provider: this.name,
    };
  }
}

// ─── Transcript cleaning (shared utility) ──────────────────────

/**
 * Basic transcript cleaning pipeline.
 * Kept simple and modular — each step is a pure function.
 */
export function cleanTranscript(raw: string): string {
  let text = raw;
  text = normalizeWhitespace(text);
  text = fixCommonTranscriptionErrors(text);
  text = normalizePunctuation(text);
  return text.trim();
}

function normalizeWhitespace(text: string): string {
  // Collapse multiple spaces, normalize line breaks
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n");
}

function fixCommonTranscriptionErrors(text: string): string {
  // Fix common speech-to-text artifacts
  return text
    .replace(/\buh\b/gi, "")
    .replace(/\bum\b/gi, "")
    .replace(/\blike,?\s+/gi, "")
    .replace(/\byou know,?\s+/gi, "")
    .replace(/\s{2,}/g, " ");
}

function normalizePunctuation(text: string): string {
  // Ensure sentences end with proper punctuation
  return text
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/([.!?])\s*([a-z])/g, (_, punct, letter) => `${punct} ${letter.toUpperCase()}`);
}
