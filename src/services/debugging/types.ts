import type { SuggestedPatch, VerificationResult } from "@/types/investigation";
export interface VerificationService {
  verify(patch: SuggestedPatch): Promise<VerificationResult>;
}
// Future verification must use an isolated execution service, never the web server.
