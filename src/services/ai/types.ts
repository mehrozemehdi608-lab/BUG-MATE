import type { AnalysisInput } from "../../lib/engine/input.ts";
export interface AnalysisProvider {
  name: string;
  model: string;
  analyze(input: AnalysisInput, signal?: AbortSignal): Promise<unknown>;
}
