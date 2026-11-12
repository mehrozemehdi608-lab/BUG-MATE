"use client";
import { useMemo, useSyncExternalStore } from "react";
import { reportSchema, type DebugReport } from "../../lib/engine/schemas.ts";
export interface InvestigationStorage {
  list(): DebugReport[];
  save(record: DebugReport): void;
  clear(): void;
}
const KEY = "bug-mate-investigations-v2";
const EVENT = "bug-mate-history";
function snapshot() {
  try {
    return sessionStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}
function parse(value: string): DebugReport[] {
  try {
    const raw: unknown = JSON.parse(value);
    return Array.isArray(raw)
      ? raw
          .flatMap((r) => {
            const parsed = reportSchema.safeParse(r);
            return parsed.success ? [parsed.data] : [];
          })
          .slice(0, 5)
      : [];
  } catch {
    return [];
  }
}
export const sessionInvestigationStorage: InvestigationStorage = {
  list: () => parse(snapshot()),
  save(record) {
    const validated = reportSchema.parse(record);
    const all = [
      validated,
      ...parse(snapshot()).filter((r) => r.id !== record.id),
    ].slice(0, 5);
    let json = JSON.stringify(all);
    while (json.length > 1500000 && all.length > 1) {
      all.pop();
      json = JSON.stringify(all);
    }
    sessionStorage.setItem(KEY, json);
    window.dispatchEvent(new Event(EVENT));
  },
  clear() {
    sessionStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  },
};
function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
export function useInvestigations() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => parse(raw), [raw]);
}
