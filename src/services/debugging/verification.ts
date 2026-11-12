import ts from "typescript";
import type { ProgrammingLanguage } from "../../types/investigation.ts";
import type { VerificationEvidence } from "../../lib/engine/schemas.ts";
export interface IsolatedVerificationRunner {
  verify(
    files: { path: string; content: string; language: ProgrammingLanguage }[],
    signal: AbortSignal,
  ): Promise<VerificationEvidence>;
}
export function staticCheck(
  path: string,
  content: string,
  language: ProgrammingLanguage,
): VerificationEvidence {
  const checkedAt = new Date().toISOString();
  if (!["javascript", "typescript"].includes(language))
    return {
      status: "VERIFICATION_UNAVAILABLE",
      evidence: [
        `No safe ${language} compiler is configured. Source was not executed.`,
      ],
      checkedAt,
    };
  let result: ts.TranspileOutput;
  try {
    result = ts.transpileModule(content, {
      fileName: path,
      reportDiagnostics: true,
      compilerOptions: {
        target: ts.ScriptTarget.ESNext,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.Preserve,
        isolatedModules: true,
        allowJs: true,
      },
    });
  } catch {
    return {
      status: "VERIFICATION_UNAVAILABLE",
      evidence: [
        `The syntax checker could not process ${path}. No test or execution was performed.`,
      ],
      checkedAt,
    };
  }
  const errors = (result.diagnostics ?? []).filter(
    (d) => d.category === ts.DiagnosticCategory.Error,
  );
  return {
    status: errors.length ? "STATIC_CHECK_FAILED" : "STATIC_CHECK_PASSED",
    evidence: [
      `TypeScript ${ts.version} syntax/transpilation diagnostics only for ${path}. No type, import, dependency, security, or runtime checks.`,
      ...errors.slice(0, 20).map((d) => {
        const pos =
          d.file && d.start !== undefined
            ? d.file.getLineAndCharacterOfPosition(d.start)
            : null;
        return `${pos ? `Line ${pos.line + 1}: ` : ""}${ts.flattenDiagnosticMessageText(d.messageText, " ")}`;
      }),
    ],
    checkedAt,
  };
}
export function combineVerification(
  results: VerificationEvidence[],
): VerificationEvidence {
  const checkedAt = new Date().toISOString();
  if (!results.length)
    return {
      status: "NOT_TESTED",
      evidence: ["No suggested changes to check. No tests executed."],
      checkedAt,
    };
  return {
    status: results.some((r) => r.status === "STATIC_CHECK_FAILED")
      ? "STATIC_CHECK_FAILED"
      : results.every((r) => r.status === "STATIC_CHECK_PASSED")
        ? "STATIC_CHECK_PASSED"
        : "VERIFICATION_UNAVAILABLE",
    evidence: [
      ...results.flatMap((r) => r.evidence),
      "No isolated runtime tests executed. Static success does not establish that the bug is fixed.",
    ],
    checkedAt,
  };
}
