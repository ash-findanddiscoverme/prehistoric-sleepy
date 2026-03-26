import type {
  LLMProvider,
  ScenePlanInput,
  ScenePlanResult,
  ImagePromptInput,
  ImagePromptResult,
  PlannedScene,
} from "./types";
import { STYLE_RULES } from "./mock-provider";

const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";


interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function matchNarrationToTimings(
  narration: string,
  timings: WordTiming[]
): { startMs: number; endMs: number } {
  const narrationWords = narration.trim().split(" ").filter(Boolean).map(normalizeWord);
  if (narrationWords.length < 1 || timings.length < 1) {
    return { startMs: 0, endMs: 0 };
  }

  const firstWord = narrationWords[0];

  let bestStart = -1;
  let bestScore = 0;

  for (let i = 0; i <= timings.length - narrationWords.length; i++) {
    if (normalizeWord(timings[i].word) !== firstWord) continue;

    let score = 0;
    const checkLen = Math.min(5, narrationWords.length);
    for (let j = 0; j < checkLen; j++) {
      if (i + j < timings.length && normalizeWord(timings[i + j].word) === narrationWords[j]) {
        score++;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestStart = i;
    }
  }

  if (bestStart < 0) bestStart = 0;

  const endIdx = Math.min(bestStart + narrationWords.length - 1, timings.length - 1);

  return {
    startMs: timings[bestStart].startMs,
    endMs: timings[endIdx].endMs,
  };
}

export class OpenAILLMProvider implements LLMProvider {
  readonly name = "openai";
  private apiKey: string;
  private model: string;

  constructor() {
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      throw new Error(
        "OPENAI_API_KEY is required for the OpenAI LLM provider. " +
          "Set it in your .env file, or use LLM_PROVIDER=mock for development."
      );
    }
    this.apiKey = key;
    this.model = process.env.OPENAI_LLM_MODEL ?? "gpt-4o";
  }

  async planScenes(input: ScenePlanInput): Promise<ScenePlanResult> {
    const { transcript, tone, wordTimings, targetDurationMs } = input;
    const minDuration = targetDurationMs?.min ?? 10_000;
    const maxDuration = targetDurationMs?.max ?? 30_000;
    const minSec = minDuration / 1000;
    const maxSec = maxDuration / 1000;

    let durationHint = "";
    if (wordTimings && wordTimings.length > 0) {
      const totalSec = Math.round(wordTimings[wordTimings.length - 1].endMs / 1000);
      const targetCount = Math.round((totalSec) / ((minSec + maxSec) / 2));
      durationHint = `The narration is ${totalSec} seconds long. Target approximately ${targetCount} scenes of ${minSec}-${maxSec} seconds each.`;
    }

    const rules = [
      "You are an expert video editor. Split the narration below into scenes.",
      "",
      "RULES:",
      "- Each scene should be " + minSec + " to " + maxSec + " seconds of spoken narration",
      "- Break at natural narrative boundaries",
      "- Each scene must have one coherent visual theme",
      "- EVERY word in the transcript must appear in exactly one scene",
      "- Scene narrations must be VERBATIM consecutive chunks of the transcript",
      "- The concatenation of all scene narrations must reconstruct the full transcript",
      "",
      durationHint,
      "",
      "The video has a " + tone + " tone.",
      "",
      "Return a JSON object with a scenes array. Each scene needs:",
      "narration - exact verbatim text from transcript",
      "title - short evocative title in 3 to 5 words",
      "summary - one sentence description",
      "visualBrief - detailed visual description for AI image generation",
    ].filter(Boolean).join("\n");

    const userMsg = "TRANSCRIPT:\n" + transcript + "\n\nReturn ONLY valid JSON.";

    const response = await fetch(OPENAI_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: rules },
          { role: "user", content: userMsg },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
        max_tokens: 16000,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "unknown error");
      throw new Error(`OpenAI scene planning failed (${response.status}): ${errorBody}`);
    }

    const data = await response.json();
    const respContent = data.choices?.[0]?.message?.content ?? "{}";

    interface RawScene {
      narration: string;
      title: string;
      summary: string;
      visualBrief: string;
    }

    let parsed: { scenes?: RawScene[] };
    try {
      parsed = JSON.parse(respContent);
    } catch {
      throw new Error("Failed to parse scene planning response as JSON");
    }

    const rawScenes = parsed.scenes ?? [];

    const countWords = (text: string) => text.trim().split(" ").filter(Boolean).length;

    const scenes: PlannedScene[] = rawScenes.map((s, idx) => {
      let startMs = 0;
      let endMs = 0;

      if (wordTimings && wordTimings.length > 0) {
        const matched = matchNarrationToTimings(s.narration, wordTimings);
        startMs = matched.startMs;
        endMs = matched.endMs;
      } else {
        const msPerWord = 400;
        const words = countWords(s.narration);
        const prev = rawScenes.slice(0, idx);
        const prevWords = prev.reduce((sum, ps) => sum + countWords(ps.narration), 0);
        startMs = prevWords * msPerWord;
        endMs = startMs + words * msPerWord;
      }

      return {
        index: idx,
        title: s.title,
        narration: s.narration,
        summary: s.summary,
        visualBrief: s.visualBrief,
        startMs,
        endMs,
      };
    });

    for (let i = 1; i < scenes.length; i++) {
      if (scenes[i].startMs <= scenes[i - 1].startMs) {
        scenes[i].startMs = scenes[i - 1].endMs;
      }
      if (scenes[i].endMs <= scenes[i].startMs) {
        scenes[i].endMs = scenes[i].startMs + 10000;
      }
    }

    return { scenes, provider: this.name };
  }

    async generateImagePrompt(input: ImagePromptInput): Promise<ImagePromptResult> {
    const { narration, visualBrief, tone, stylePreset, previousVisualBrief } = input;

    const systemPrompt = `You are an expert at writing prompts for AI image generation. Create detailed evocative prompts for a narrated video with a ${tone} aesthetic.

Focus heavily on the PRIMARY SUBJECT with rich physical and material details
Describe the primary focal element first with detailed physical attributes. Then describe the scene context. No text or humans or modern elements.

Use cinematic composition with dramatic lighting. Video tone is ${tone} and style is ${stylePreset}.`;

    const userPrompt = `Create an image generation prompt for this scene:

Narration: ${narration}
Visual Brief: ${visualBrief}
${previousVisualBrief ? `Previous Scene: ${previousVisualBrief}` : ""}

Return JSON with "prompt" and "negativePrompt".`;

    const response = await fetch(OPENAI_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.5,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "unknown error");
      throw new Error(`OpenAI prompt generation failed (${response.status}): ${errorBody}`);
    }

    const data = await response.json();
    const responseContent = data.choices?.[0]?.message?.content ?? "{}";

    let parsed: { prompt?: string; negativePrompt?: string };
    try {
      parsed = JSON.parse(responseContent);
    } catch {
      return {
        prompt: [visualBrief, ...STYLE_RULES.positiveModifiers].join(", "),
        negativePrompt: STYLE_RULES.negativeModifiers.join(", "),
        provider: this.name,
      };
    }

    return {
      prompt: parsed.prompt ?? visualBrief,
      negativePrompt: parsed.negativePrompt ?? STYLE_RULES.negativeModifiers.join(", "),
      provider: this.name,
    };
  }
}
