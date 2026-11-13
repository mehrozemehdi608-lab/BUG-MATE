import {
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";
import { aiReportSchema } from "../../lib/engine/schemas.ts";
import { AppError } from "../../lib/engine/security.ts";
import type { AnalysisInput } from "../../lib/engine/input.ts";
import type { AnalysisProvider } from "./types.ts";
import { SYSTEM, JSON_REPORT_INSTRUCTIONS } from "./prompt.ts";
import {
  geminiDiagnostic,
  logGeminiDiagnostic,
  type GeminiDiagnostic,
  type GeminiFailureStage,
} from "./diagnostics.ts";

type Generate = (
  request: GenerateContentParameters,
) => Promise<GenerateContentResponse>;
// Instance-local safeguards supplement, but cannot replace, Google's project quotas.
export function createGeminiBudget(now = Date.now) {
  let minute = -1,
    day = -1,
    minuteCount = 0,
    dayCount = 0;
  return () => {
    const time = now();
    const currentMinute = Math.floor(time / 60000);
    const currentDay = Math.floor(time / 86400000);
    if (minute !== currentMinute) {
      minute = currentMinute;
      minuteCount = 0;
    }
    if (day !== currentDay) {
      day = currentDay;
      dayCount = 0;
    }
    if (minuteCount >= 2 || dayCount >= 20)
      throw new AppError(
        "PROVIDER_LOCAL_LIMIT",
        "Local Gemini safety limit reached (2 requests/minute, 20/day per server instance). Wait before trying again; no automatic retry was sent.",
        429,
      );
    minuteCount++;
    dayCount++;
  };
}
const budget = createGeminiBudget();

export class GeminiProvider implements AnalysisProvider {
  name = "gemini";
  model: string;
  private createGenerate: () => Generate;
  private reserve: () => void;
  private diagnostic: (event: GeminiDiagnostic) => void;
  constructor(
    key: string,
    model: string,
    generate?: Generate,
    reserve = budget,
    diagnostic = logGeminiDiagnostic,
  ) {
    this.model = model;
    this.reserve = reserve;
    this.diagnostic = diagnostic;
    this.createGenerate = () => {
      if (generate) return generate;
      const client = new GoogleGenAI({
        apiKey: key,
        vertexai: false,
        httpOptions: { timeout: 45000, retryOptions: { attempts: 1 } },
      });
      return (request) => client.models.generateContent(request);
    };
  }
  async analyze(input: AnalysisInput, signal?: AbortSignal): Promise<unknown> {
    const contents = JSON.stringify({
      primaryLanguage: input.language,
      files: input.files.map(({ path, content, language }) => ({
        path,
        content,
        language,
      })),
      error: input.error,
    });
    if (Buffer.byteLength(contents, "utf8") > 65536)
      throw new AppError(
        "PROVIDER_INPUT_SIZE",
        "For free-tier Gemini analysis, select at most 64 KiB of code and debugging context.",
        413,
      );
    const combined = AbortSignal.any([
      AbortSignal.timeout(45000),
      ...(signal ? [signal] : []),
    ]);
    let stage: GeminiFailureStage = "preflight";
    let sdkRequestInitiated = false;
    try {
      combined.throwIfAborted();
      this.reserve();
      stage = "request_formatting";
      const request: GenerateContentParameters = {
        model: this.model,
        contents,
        config: {
          systemInstruction: `${SYSTEM}\n${JSON_REPORT_INSTRUCTIONS}`,
          responseMimeType: "application/json",
          maxOutputTokens: 8192,
          automaticContinuation: false,
          abortSignal: combined,
          httpOptions: { timeout: 45000, retryOptions: { attempts: 1 } },
        },
      };
      stage = "sdk_initialization";
      const generate = this.createGenerate();
      stage = "sdk_request";
      sdkRequestInitiated = true;
      const response = await generate(request);
      stage = "response_validation";
      if (
        response.promptFeedback?.blockReason ||
        response.candidates?.[0]?.finishReason !== "STOP"
      )
        throw new AppError(
          "INCOMPLETE_AI_RESPONSE",
          "Gemini declined or did not finish this response. Try a smaller, harmless code selection. No report was created.",
          502,
        );
      const text = response.text;
      if (!text || Buffer.byteLength(text, "utf8") > 1024 * 1024)
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Gemini returned empty or oversized structured output. No report was created.",
          502,
        );
      let parsed: unknown;
      stage = "json_parsing";
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Gemini returned invalid JSON. No patch was applied; you may retry manually.",
          502,
        );
      }
      stage = "schema_validation";
      const result = aiReportSchema.safeParse(parsed);
      if (!result.success)
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Gemini returned an invalid report structure. No patch was applied; you may retry manually.",
          502,
        );
      return result.data;
    } catch (error) {
      try {
        this.diagnostic(geminiDiagnostic(error, stage, sdkRequestInitiated));
      } catch {
        /* Logging must not change API behavior. */
      }
      if (error instanceof AppError) throw error;
      if (
        combined.aborted ||
        (error instanceof Error &&
          ["TimeoutError", "AbortError"].includes(error.name))
      )
        throw new AppError(
          "PROVIDER_TIMEOUT",
          "Gemini analysis timed out or was cancelled. No automatic retry was sent.",
          504,
        );
      const status =
        typeof error === "object" && error !== null && "status" in error
          ? Number(error.status)
          : 0;
      if (status === 400)
        throw new AppError(
          "PROVIDER_BAD_REQUEST",
          "Gemini rejected the request configuration. No report was created. The owner can check sanitized server diagnostics before retrying.",
          502,
        );
      if ([401, 403].includes(status))
        throw new AppError(
          "PROVIDER_AUTH",
          "Gemini rejected the credentials or request configuration. Check the server API key, project permissions and model; do not enable billing.",
          503,
        );
      if (status === 404)
        throw new AppError(
          "PROVIDER_MODEL",
          "The configured Gemini model is unavailable or unsupported. Check its free-tier availability; no fallback model was used.",
          503,
        );
      if (status === 429)
        throw new AppError(
          "PROVIDER_LIMIT",
          "Gemini free-tier rate or daily quota reached. Wait for quota to reset; no automatic retry or paid fallback was used.",
          429,
        );
      throw new AppError(
        "PROVIDER_FAILURE",
        "Gemini is unavailable or the request failed. No report was created. Try again later manually.",
        502,
      );
    }
  }
}
