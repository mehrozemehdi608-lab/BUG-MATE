export type ProgrammingLanguage =
  "python" | "cpp" | "java" | "javascript" | "typescript";
export type VerificationStatus =
  | "Not Tested"
  | "Static Check Passed"
  | "Static Check Failed"
  | "Test Verified"
  | "Test Failed"
  | "Verification Unavailable";
export interface SuggestedPatch {
  file: string;
  original: string;
  corrected: string;
  explanation: string;
}
export interface VerificationResult {
  status: VerificationStatus;
  details: string;
  checkedAt?: string;
}
export interface Investigation {
  id: string;
  title: string;
  language: ProgrammingLanguage;
  error: string;
  rootCause: string;
  files: string[];
  patch: SuggestedPatch;
  verification: VerificationResult;
  createdAt: string;
  demo: boolean;
}
