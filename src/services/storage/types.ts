import type { DebugReport } from "@/lib/engine/schemas";
export interface PersistentInvestigationStorage {
  list(ownerId: string): Promise<DebugReport[]>;
  save(ownerId: string, record: DebugReport): Promise<void>;
  delete(ownerId: string, id: string): Promise<void>;
}
// Future PostgreSQL adapters must scope every query by authenticated owner ID.
