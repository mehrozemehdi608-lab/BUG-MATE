import { z } from "zod";
import { detectLanguage, primaryLanguage } from "./languages.ts";
import {
  AppError,
  blockedPath,
  getLimits,
  isBinary,
  isConfig,
  redactSecrets,
  safePath,
  utf8Bytes,
  type UploadLimits,
} from "./security.ts";
export const languageSchema = z.enum([
  "python",
  "cpp",
  "java",
  "javascript",
  "typescript",
]);
export const inputSchema = z
  .object({
    files: z
      .array(
        z
          .object({
            path: z.string(),
            content: z.string(),
            language: languageSchema.nullable().optional(),
          })
          .strict(),
      )
      .min(1)
      .max(60),
    error: z.string().max(20000).default(""),
    language: languageSchema.optional(),
    consent: z.literal(true),
  })
  .strict();
export interface SourceFile {
  path: string;
  content: string;
  language: z.infer<typeof languageSchema> | null;
  redacted: boolean;
}
export interface AnalysisInput {
  files: SourceFile[];
  error: string;
  language: z.infer<typeof languageSchema>;
  warnings: string[];
}
export function validateFiles(
  files: { path: string; content: string; language?: unknown }[],
  limits: UploadLimits = getLimits(),
): SourceFile[] {
  if (!files.length || files.length > limits.maxFiles)
    throw new AppError(
      "FILE_COUNT",
      `Submit between 1 and ${limits.maxFiles} files.`,
    );
  const seen = new Set<string>();
  let total = 0;
  let sources = 0;
  const result = files.map((f) => {
    if (!safePath(f.path) || blockedPath(f.path))
      throw new AppError(
        "UNSAFE_PATH",
        "A submitted path is unsafe or excluded.",
      );
    const key = f.path.toLowerCase();
    if (seen.has(key))
      throw new AppError(
        "DUPLICATE_PATH",
        "Duplicate file paths are not allowed.",
      );
    seen.add(key);
    const language = detectLanguage(f.path);
    if (!language && !isConfig(f.path))
      throw new AppError("UNSUPPORTED_FILE", "Unsupported file extension.");
    if (language) sources++;
    const size = utf8Bytes(f.content);
    total += size;
    if (size > limits.fileBytes || total > limits.totalBytes)
      throw new AppError(
        "FILE_SIZE",
        "Source files exceed the configured size limits.",
        413,
      );
    if (isBinary(f.content))
      throw new AppError(
        "BINARY_FILE",
        "Only UTF-8 text source files are accepted.",
      );
    const redacted = redactSecrets(f.content);
    return {
      path: f.path,
      content: redacted.text,
      language,
      redacted: redacted.count > 0,
    };
  });
  if (!sources || !result.some((f) => f.language && f.content.trim()))
    throw new AppError(
      "EMPTY_CODE",
      "Provide nonempty source code in a supported language.",
    );
  return result;
}
export function parseAnalysisInput(
  raw: unknown,
  limits: UploadLimits = getLimits(),
): AnalysisInput {
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success)
    throw new AppError(
      "INVALID_INPUT",
      "Provide valid files, an optional error log, and explicit sharing consent.",
    );
  const files = validateFiles(parsed.data.files, limits);
  if (utf8Bytes(parsed.data.error) > limits.errorChars * 4)
    throw new AppError("ERROR_SIZE", "Error log is too large.", 413);
  const error = redactSecrets(parsed.data.error);
  const language = parsed.data.language ?? primaryLanguage(files);
  return {
    files,
    error: error.text,
    language,
    warnings: [
      ...(files.some((f) => f.redacted) || error.count
        ? [
            "Recognized secrets were redacted. Redaction is best-effort; review code before sharing. Files containing redactions cannot receive downloadable patches.",
          ]
        : []),
    ],
  };
}
