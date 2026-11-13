import { AppError } from "../../lib/engine/security.ts";
import { OpenAIProvider } from "./openai.ts";
import { GeminiProvider } from "./gemini.ts";
import type { AnalysisProvider } from "./types.ts";

export function providerConfiguration(
  env: Record<string, string | undefined> = process.env,
) {
  const provider = env.AI_PROVIDER ?? "gemini";
  return {
    provider,
    model:
      provider === "gemini"
        ? env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"
        : env.OPENAI_MODEL?.trim() || "gpt-4.1-mini",
    configured:
      provider === "gemini"
        ? Boolean(env.GEMINI_API_KEY?.trim())
        : provider === "openai" && Boolean(env.OPENAI_API_KEY?.trim()),
    accessRequired:
      Boolean(env.BUG_MATE_ACCESS_TOKEN) || env.NODE_ENV === "production",
  };
}

export function createProvider(
  env: Record<string, string | undefined> = process.env,
): AnalysisProvider {
  const config = providerConfiguration(env);
  if (!config.configured)
    throw new AppError(
      "PROVIDER_NOT_CONFIGURED",
      "AI provider is not configured. Set AI_PROVIDER=gemini, GEMINI_API_KEY and GEMINI_MODEL on the server (or explicitly configure OpenAI).",
      503,
    );
  if (config.provider === "gemini")
    return new GeminiProvider(env.GEMINI_API_KEY!.trim(), config.model);
  return new OpenAIProvider(env.OPENAI_API_KEY!.trim(), config.model);
}
