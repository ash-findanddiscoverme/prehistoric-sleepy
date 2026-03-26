import type { LLMProvider } from "./types";
import { MockLLMProvider } from "./mock-provider";
import { OpenAILLMProvider } from "./openai-provider";

export type { LLMProvider } from "./types";
export type {
  ScenePlanInput,
  ScenePlanResult,
  ImagePromptInput,
  ImagePromptResult,
  PlannedScene,
} from "./types";

// ─── Singleton Factory ───────────────────────────────────────────
// Switched by LLM_PROVIDER env var, defaults to "mock".

let _instance: LLMProvider | null = null;

function createProvider(): LLMProvider {
  const provider = process.env.LLM_PROVIDER ?? "mock";

  switch (provider) {
    case "mock":
      return new MockLLMProvider();
    case "openai":
      return new OpenAILLMProvider();
    default:
      throw new Error(`Unknown LLM provider: ${provider}`);
  }
}

export const llmProvider: LLMProvider = (() => {
  if (!_instance) _instance = createProvider();
  return _instance;
})();
