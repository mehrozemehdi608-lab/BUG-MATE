import { createTwoFilesPatch, applyPatch } from "diff";
import { randomUUID } from "node:crypto";
import { aiReportSchema, reportSchema, type DebugReport } from "./schemas.ts";
import {
  AppError,
  isBinary,
  redactSecrets,
  safePath,
  utf8Bytes,
  getLimits,
} from "./security.ts";
import type { AnalysisInput } from "./input.ts";
import {
  staticCheck,
  combineVerification,
} from "../../services/debugging/verification.ts";
export function finalizeReport(
  raw: unknown,
  input: AnalysisInput,
  provider: string,
  model: string,
): DebugReport {
  const result = aiReportSchema.safeParse(raw);
  if (!result.success)
    throw new AppError(
      "INVALID_AI_RESPONSE",
      "The AI provider returned an invalid report. No patch was accepted.",
      502,
    );
  const report = result.data;
  const files = new Map(input.files.map((f) => [f.path, f]));
  const seen = new Set<string>();
  for (const related of report.relatedFiles) {
    const file = files.get(related.path);
    if (
      !safePath(related.path) ||
      !file ||
      related.lines.some((n) => n > file.content.split("\n").length)
    )
      throw new AppError(
        "INVALID_AI_PATH",
        "The report references an unsubmitted path or invalid line number.",
        502,
      );
  }
  const patches = report.changes.map((change) => {
    const file = files.get(change.path);
    if (
      !safePath(change.path) ||
      !file?.language ||
      seen.has(change.path) ||
      file.redacted ||
      file.content.includes("[REDACTED_SECRET]")
    )
      throw new AppError(
        "INVALID_PATCH",
        "AI patches must target distinct submitted source files without redacted secrets.",
        502,
      );
    seen.add(change.path);
    const start = file.content.indexOf(change.oldText);
    if (
      start < 0 ||
      file.content.indexOf(change.oldText, start + 1) >= 0 ||
      change.oldText === change.newText ||
      isBinary(change.newText)
    )
      throw new AppError(
        "INVALID_PATCH",
        "AI patch context must match exactly once and change valid text.",
        502,
      );
    const corrected =
      file.content.slice(0, start) +
      change.newText +
      file.content.slice(start + change.oldText.length);
    if (
      utf8Bytes(corrected) > getLimits().fileBytes ||
      redactSecrets(corrected).count > 0 ||
      corrected.includes("[REDACTED_SECRET]")
    )
      throw new AppError(
        "UNSAFE_PATCH",
        "Suggested file is too large or includes potential secrets.",
        502,
      );
    const diff = createTwoFilesPatch(
      `a/${file.path}`,
      `b/${file.path}`,
      file.content,
      corrected,
      "",
      "",
      { context: 3, timeout: 1000, maxEditLength: 10000 },
    );
    if (!diff || applyPatch(file.content, diff) !== corrected)
      throw new AppError(
        "INVALID_PATCH",
        "Generated patch failed validation.",
        502,
      );
    return {
      path: file.path,
      language: file.language,
      original: file.content,
      corrected,
      diff,
      explanation: change.explanation,
      verification: staticCheck(file.path, corrected, file.language),
    };
  });
  return reportSchema.parse({
    id: randomUUID(),
    language: input.language,
    errorSummary: report.errorSummary,
    suspectedRootCause: report.suspectedRootCause,
    explanation: report.explanation,
    relatedFiles: report.relatedFiles,
    patches,
    verification: combineVerification(patches.map((p) => p.verification)),
    warnings: [
      ...input.warnings,
      ...report.warnings,
      "AI-generated changes can be incorrect or unsafe. Review patches before applying them.",
    ],
    limitations: [
      ...report.limitations,
      "No uploaded code was executed. No project dependencies were installed.",
      "Only submitted files are available as context. Runtime behavior is unverified.",
    ],
    createdAt: new Date().toISOString(),
    provider,
    model,
    analysisStatus: "COMPLETED",
    demo: false,
    files: input.files.map(({ path, language }) => ({ path, language })),
  });
}
