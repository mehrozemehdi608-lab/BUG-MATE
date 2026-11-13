import { z } from "zod";
import { languageSchema } from "./input.ts";
const text = z.string().min(1).max(12000);
export const aiReportSchema = z
  .object({
    errorSummary: text,
    suspectedRootCause: text,
    explanation: text,
    relatedFiles: z
      .array(
        z
          .object({
            path: z.string().min(1).max(180),
            // Inclusive bounds use Gemini's documented JSON Schema subset.
            // For integers, min(1) accepts exactly the same values as positive().
            lines: z.array(z.number().int().min(1)).max(30),
          })
          .strict(),
      )
      .max(20),
    changes: z
      .array(
        z
          .object({
            path: z.string().min(1).max(180),
            oldText: z.string().min(1).max(30000),
            newText: z.string().max(30000),
            explanation: text,
          })
          .strict(),
      )
      .max(5),
    warnings: z.array(text).max(20),
    limitations: z.array(text).min(1).max(20),
  })
  .strict();
export const verificationCodeSchema = z.enum([
  "NOT_TESTED",
  "STATIC_CHECK_PASSED",
  "STATIC_CHECK_FAILED",
  "TEST_VERIFIED",
  "TEST_FAILED",
  "VERIFICATION_UNAVAILABLE",
]);
export const verificationSchema = z
  .object({
    status: verificationCodeSchema,
    evidence: z.array(z.string().max(20000)).max(100),
    checkedAt: z.string(),
  })
  .strict();
export const patchSchema = z
  .object({
    path: z.string(),
    language: languageSchema,
    original: z.string(),
    corrected: z.string(),
    diff: z.string(),
    explanation: z.string(),
    verification: verificationSchema,
  })
  .strict();
export const reportSchema = z
  .object({
    id: z.string().uuid(),
    language: languageSchema,
    errorSummary: text,
    suspectedRootCause: text,
    explanation: text,
    relatedFiles: aiReportSchema.shape.relatedFiles,
    patches: z.array(patchSchema).max(5),
    verification: verificationSchema,
    warnings: z.array(z.string()).max(200),
    limitations: z.array(z.string()).max(100),
    createdAt: z.string(),
    provider: z.string(),
    model: z.string(),
    analysisStatus: z.literal("COMPLETED"),
    demo: z.literal(false),
    files: z
      .array(
        z.object({ path: z.string(), language: languageSchema.nullable() }),
      )
      .max(60),
  })
  .strict();
export type AIReport = z.infer<typeof aiReportSchema>;
export type DebugReport = z.infer<typeof reportSchema>;
export type DebugPatch = z.infer<typeof patchSchema>;
export type VerificationEvidence = z.infer<typeof verificationSchema>;
