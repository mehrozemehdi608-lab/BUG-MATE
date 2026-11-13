import { z } from "zod";
import { aiReportSchema } from "../../lib/engine/schemas.ts";
import { AppError } from "../../lib/engine/security.ts";

const omitted = new Set(["$schema", "minLength", "maxLength"]);
const scalarKeywords = new Set([
  "type",
  "minimum",
  "maximum",
  "minItems",
  "maxItems",
]);
// This projection covers the current report shape only. Unknown future schema
// keywords fail closed, rather than silently dropping new structural semantics.
export function projectGeminiSchema(
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (omitted.has(key)) continue;
    if (scalarKeywords.has(key)) result[key] = value;
    else if (key === "required" && Array.isArray(value))
      result[key] = [...value];
    else if (
      key === "properties" &&
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      result[key] = Object.fromEntries(
        Object.entries(value).map(([name, child]) => [
          name,
          projectGeminiSchema(child as Record<string, unknown>),
        ]),
      );
    } else if (
      key === "items" &&
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      result[key] = projectGeminiSchema(value as Record<string, unknown>);
    } else if (key === "additionalProperties") {
      if (typeof value === "boolean") result[key] = value;
      else if (value && typeof value === "object" && !Array.isArray(value))
        result[key] = projectGeminiSchema(value as Record<string, unknown>);
      else throw unsupportedSchema();
    } else throw unsupportedSchema();
  }
  return result;
}
function unsupportedSchema() {
  return new AppError(
    "UNSUPPORTED_PROVIDER_SCHEMA",
    "The Gemini report schema needs a compatibility review. No provider request was sent.",
    500,
  );
}
export function geminiResponseJsonSchema() {
  return projectGeminiSchema(z.toJSONSchema(aiReportSchema));
}
