import {
  checkAccess,
  createLimiter,
  errorResponse,
  jsonResponse,
  readBoundedBody,
} from "../../lib/engine/http.ts";
import { getLimits, AppError } from "../../lib/engine/security.ts";
import { parseAnalysisInput } from "../../lib/engine/input.ts";
import { finalizeReport } from "../../lib/engine/report.ts";
import { createProvider } from "./provider.ts";
import type { AnalysisProvider } from "./types.ts";
export function createAnalyzeHandler(
  providerFactory: () => AnalysisProvider = createProvider,
  env: Record<string, string | undefined> = process.env,
) {
  const limit = createLimiter();
  return async (request: Request) => {
    try {
      checkAccess(request, env);
      if (!request.headers.get("content-type")?.startsWith("application/json"))
        throw new AppError("CONTENT_TYPE", "Use application/json.", 415);
      const bytes = await readBoundedBody(request, getLimits(env).requestBytes);
      let raw: unknown;
      try {
        raw = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(bytes),
        );
      } catch {
        throw new AppError(
          "INVALID_JSON",
          "Request body must be valid UTF-8 JSON.",
        );
      }
      const input = parseAnalysisInput(raw, getLimits(env));
      limit();
      const provider = providerFactory();
      const result = await provider.analyze(input, request.signal);
      return jsonResponse({
        report: finalizeReport(result, input, provider.name, provider.model),
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
