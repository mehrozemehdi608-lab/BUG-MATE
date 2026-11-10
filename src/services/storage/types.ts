import type { Investigation } from "@/types/investigation";
export interface InvestigationStorage {
  list(): Promise<Investigation[]>;
  save(record: Investigation): Promise<void>;
}
// No source code persistence is enabled in Phase 1.
