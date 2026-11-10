import type { Investigation, ProgrammingLanguage } from "@/types/investigation";
export interface AnalysisInput {
  code: string;
  language: ProgrammingLanguage;
  error: string;
}
export interface AIService {
  analyze(input: AnalysisInput): Promise<Investigation>;
}
// Phase 2 boundary. No provider is configured or called in Phase 1.
