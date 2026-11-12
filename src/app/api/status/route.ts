import { providerConfiguration } from "@/services/ai/provider";
import { getLimits } from "@/lib/engine/security";
import { jsonResponse } from "@/lib/engine/http";
export const dynamic = "force-dynamic";
export async function GET() {
  return jsonResponse({
    ...providerConfiguration(),
    limits: getLimits(),
    storage: "session-local",
    verification: "JS/TS syntax checks only; no execution",
  });
}
