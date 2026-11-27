import { z } from "zod";
import { aiReportSchema } from "../../lib/engine/schemas.ts";
import { AppError } from "../../lib/engine/security.ts";
import type { AnalysisInput } from "../../lib/engine/input.ts";
import type { AnalysisProvider } from "./types.ts";
import { SYSTEM, JSON_REPORT_INSTRUCTIONS } from "./prompt.ts";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_TIMEOUT_MS = 45000;
// Groq's free plan lists 8K tokens/minute for openai/gpt-oss-120b, and TPM
// counts prompt plus completion tokens. Keep the serialized investigation,
// system instructions and completion under that ceiling; larger projects can
// use the Gemini provider.
const GROQ_INPUT_BYTES = 10 * 1024;
const GROQ_MAX_COMPLETION_TOKENS = 3072;

interface GroqChatResponse {
  choices?: {
    message?: { content?: string | null; refusal?: string | null };
    finish_reason?: string | null;
  }[];
}

const omittedSchemaKeywords = new Set(["$schema", "minLength", "maxLength"]);
// Groq strict structured output needs the report structure, but the string
// length metadata is not needed for generation; Zod remains authoritative.
function projectGroqSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(projectGroqSchema);
  if (typeof value !== "object" || value === null) return value;
  const record = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(record)) {
    if (omittedSchemaKeywords.has(key)) continue;
    if (
      key === "properties" &&
      typeof child === "object" &&
      child !== null &&
      !Array.isArray(child)
    ) {
      result[key] = Object.fromEntries(
        Object.entries(child).map(([name, schema]) => [
          name,
          projectGroqSchema(schema),
        ]),
      );
    } else {
      result[key] = projectGroqSchema(child);
    }
  }
  return result;
}

const responseFormat = {
  type: "json_schema",
  json_schema: {
    name: "bug_mate_report",
    strict: true,
    schema: projectGroqSchema(z.toJSONSchema(aiReportSchema)),
  },
};

function groqError(status: number): AppError {
  if (status === 401 || status === 403)
    return new AppError(
      "PROVIDER_AUTH",
      "Groq rejected the credentials. Check the server GROQ_API_KEY; no report was created.",
      503,
    );
  if (status === 404)
    return new AppError(
      "PROVIDER_MODEL",
      "The configured Groq model is unavailable. Check GROQ_MODEL; no fallback model was used.",
      503,
    );
  if (status === 413)
    return new AppError(
      "PROVIDER_INPUT_SIZE",
      "Groq rejected the request as too large. Select less code; no report was created.",
      413,
    );
  if (status === 429)
    return new AppError(
      "PROVIDER_LIMIT",
      "Groq free-tier rate or daily quota reached. Wait for the limit to reset; no automatic retry was used.",
      429,
    );
  if (status === 400 || status === 422)
    return new AppError(
      "PROVIDER_BAD_REQUEST",
      "Groq rejected the request configuration or report schema. No report was created.",
      502,
    );
  return new AppError(
    "PROVIDER_FAILURE",
    "Groq is unavailable or the request failed. No report was created. Try again later manually.",
    502,
  );
}

async function readBoundedText(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader)
    throw new AppError(
      "INVALID_AI_RESPONSE",
      "Groq returned an empty response. No report was created.",
      502,
    );
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 1024 * 1024) {
        await reader.cancel();
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Groq returned an oversized response. No report was created.",
          502,
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

export class GroqProvider implements AnalysisProvider {
  name = "groq";
  model: string;
  private key: string;
  private fetcher: typeof fetch;

  constructor(key: string, model: string, fetcher: typeof fetch = fetch) {
    this.key = key;
    this.model = model;
    this.fetcher = fetcher;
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
    if (Buffer.byteLength(contents, "utf8") > GROQ_INPUT_BYTES)
      throw new AppError(
        "PROVIDER_INPUT_SIZE",
        "For Groq free-tier analysis, select at most 10 KiB of code and debugging context. Use the Gemini provider for larger inputs.",
        413,
      );
    const combined = AbortSignal.any([
      AbortSignal.timeout(GROQ_TIMEOUT_MS),
      ...(signal ? [signal] : []),
    ]);
    try {
      combined.throwIfAborted();
      const response = await this.fetcher(GROQ_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.key}`,
          "Content-Type": "application/json",
        },
        signal: combined,
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: "system",
              content: `${SYSTEM}\n${JSON_REPORT_INSTRUCTIONS}`,
            },
            { role: "user", content: contents },
          ],
          response_format: responseFormat,
          max_completion_tokens: GROQ_MAX_COMPLETION_TOKENS,
          reasoning_effort: "low",
          stream: false,
        }),
      });
      if (!response.ok) throw groqError(response.status);
      const text = await readBoundedText(response);
      if (!text)
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Groq returned an empty response. No report was created.",
          502,
        );
      let payload: GroqChatResponse;
      try {
        payload = JSON.parse(text) as GroqChatResponse;
      } catch {
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Groq returned invalid JSON. No report was created.",
          502,
        );
      }
      const choice = payload.choices?.[0];
      if (!choice)
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Groq returned no completion choices. No report was created.",
          502,
        );
      if (choice.message?.refusal)
        throw new AppError(
          "PROVIDER_REFUSAL",
          "Groq declined this analysis. No report was created.",
          422,
        );
      if (choice.finish_reason !== "stop")
        throw new AppError(
          "INCOMPLETE_AI_RESPONSE",
          "Groq did not finish this response. Try a smaller, harmless code selection. No report was created.",
          502,
        );
      const content = choice.message?.content;
      if (!content || Buffer.byteLength(content, "utf8") > 1024 * 1024)
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Groq returned empty or oversized structured output. No report was created.",
          502,
        );
      let parsed: unknown;
      try {
        parsed = JSON.parse(content);
      } catch {
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Groq returned invalid JSON. No report was created; you may retry manually.",
          502,
        );
      }
      const result = aiReportSchema.safeParse(parsed);
      if (!result.success)
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "Groq returned an invalid report structure. No report was created; you may retry manually.",
          502,
        );
      return result.data;
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (
        combined.aborted ||
        (error instanceof Error &&
          ["TimeoutError", "AbortError"].includes(error.name))
      )
        throw new AppError(
          "PROVIDER_TIMEOUT",
          "Groq analysis timed out or was cancelled. No automatic retry was sent.",
          504,
        );
      throw new AppError(
        "PROVIDER_FAILURE",
        "Groq is unavailable or the request failed. No report was created. Try again later manually.",
        502,
      );
    }
  }
}
