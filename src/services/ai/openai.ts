import { z } from "zod";
import { aiReportSchema } from "../../lib/engine/schemas.ts";
import { AppError } from "../../lib/engine/security.ts";
import type { AnalysisInput } from "../../lib/engine/input.ts";
import type { AnalysisProvider } from "./types.ts";
import { SYSTEM } from "./prompt.ts";
export class OpenAIProvider implements AnalysisProvider {
  name = "openai";
  private key: string;
  model: string;
  private fetcher: typeof fetch;
  constructor(key: string, model: string, fetcher: typeof fetch = fetch) {
    this.key = key;
    this.model = model;
    this.fetcher = fetcher;
  }
  async analyze(input: AnalysisInput, signal?: AbortSignal): Promise<unknown> {
    const timeout = AbortSignal.timeout(45000);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    try {
      const response = await this.fetcher(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.key}`,
            "Content-Type": "application/json",
          },
          signal: combined,
          body: JSON.stringify({
            model: this.model,
            store: false,
            max_output_tokens: 10000,
            instructions: SYSTEM,
            input: [
              {
                role: "user",
                content: JSON.stringify({
                  primaryLanguage: input.language,
                  files: input.files.map(({ path, content, language }) => ({
                    path,
                    content,
                    language,
                  })),
                  error: input.error,
                }),
              },
            ],
            text: {
              format: {
                type: "json_schema",
                name: "bug_mate_report",
                strict: true,
                schema: z.toJSONSchema(aiReportSchema),
              },
            },
          }),
        },
      );
      if (!response.ok) {
        if (response.status === 401 || response.status === 403)
          throw new AppError(
            "PROVIDER_AUTH",
            "AI provider authentication failed. Ask the application owner to check server configuration.",
            503,
          );
        if (response.status === 429)
          throw new AppError(
            "PROVIDER_LIMIT",
            "AI provider quota or rate limit reached. Try later or check billing.",
            429,
          );
        throw new AppError(
          "PROVIDER_FAILURE",
          "AI provider rejected the request or is unavailable. No report was created.",
          502,
        );
      }
      const reader = response.body?.getReader();
      if (!reader)
        throw new AppError(
          "INVALID_AI_RESPONSE",
          "AI provider returned an empty response.",
          502,
        );
      let size = 0;
      const chunks: Uint8Array[] = [];
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > 1024 * 1024) {
            await reader.cancel();
            throw new AppError(
              "INVALID_AI_RESPONSE",
              "AI response exceeded the safety limit.",
              502,
            );
          }
          chunks.push(value);
        }
      } finally {
        reader.releaseLock();
      }
      const payload = JSON.parse(
        new TextDecoder().decode(Buffer.concat(chunks)),
      ) as {
        status?: string;
        output?: {
          type: string;
          content?: { type: string; text?: string }[];
        }[];
      };
      if (payload.status !== "completed")
        throw new AppError(
          "INCOMPLETE_AI_RESPONSE",
          "AI response was incomplete. Try a smaller code selection.",
          502,
        );
      const content = payload.output?.flatMap((o) => o.content ?? []) ?? [];
      if (content.some((c) => c.type === "refusal"))
        throw new AppError(
          "PROVIDER_REFUSAL",
          "The AI provider declined this analysis.",
          422,
        );
      const output = content
        .filter((c) => c.type === "output_text")
        .map((c) => c.text ?? "")
        .join("");
      return JSON.parse(output);
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (combined.aborted)
        throw new AppError(
          "PROVIDER_TIMEOUT",
          "AI analysis timed out or was cancelled. No report was created.",
          504,
        );
      throw new AppError(
        "PROVIDER_FAILURE",
        "AI service failed or returned malformed data. No report was created.",
        502,
      );
    }
  }
}
