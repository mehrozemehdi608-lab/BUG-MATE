import { AppError } from "../../lib/engine/security.ts";
import { OpenAIProvider } from "./openai.ts";
import { GeminiProvider } from "./gemini.ts";
import { GroqProvider } from "./groq.ts";
import type { AnalysisProvider } from "./types.ts";

export function providerConfiguration(
  env: Record<string, string | undefined> = process.env,
) {
  const provider = env.AI_PROVIDER ?? "groq";
  return {
    provider,
    model:
      provider === "groq"
        ? env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b"
        : provider === "gemini"
          ? env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"
          : env.OPENAI_MODEL?.trim() || "gpt-4.1-mini",
    configured:
      provider === "groq"
        ? Boolean(env.GROQ_API_KEY?.trim())
        : provider === "gemini"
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
      "AI provider is not configured. Set AI_PROVIDER=groq, GROQ_API_KEY and GROQ_MODEL on the server (or explicitly configure Gemini/OpenAI).",
      503,
    );
  if (config.provider === "groq")
    return new GroqProvider(env.GROQ_API_KEY!.trim(), config.model);
  if (config.provider === "gemini")
    return new GeminiProvider(env.GEMINI_API_KEY!.trim(), config.model);
  if (config.provider === "openai")
    return new OpenAIProvider(env.OPENAI_API_KEY!.trim(), config.model);
  throw new AppError(
    "PROVIDER_NOT_CONFIGURED",
    "AI provider is not configured. Set AI_PROVIDER=groq, GROQ_API_KEY and GROQ_MODEL on the server (or explicitly configure Gemini/OpenAI).",
    503,
  );
}
