"use client";
import { useEffect, useState } from "react";
import type { UploadLimits } from "@/lib/engine/security";
export interface ProviderStatus {
  configured: boolean;
  provider: string;
  model: string;
  accessRequired: boolean;
  limits: UploadLimits;
}
export function useProviderStatus() {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/status", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setStatus)
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return status;
}
export function ProviderStatusPanel() {
  const status = useProviderStatus();
  return (
    <>
      <div className="status-row">
        <span>AI provider configuration</span>
        <span className="badge">
          {status
            ? status.configured
              ? "CONFIGURED · NOT LIVE-TESTED"
              : "NOT CONFIGURED"
            : "CHECKING…"}
        </span>
      </div>
      {status && (
        <p>
          {status.provider} · {status.model}.{" "}
          {status.configured
            ? "Credentials are present; actual service availability is checked when you analyze."
            : `Set server-side ${status.provider === "gemini" ? "GEMINI_API_KEY" : "OPENAI_API_KEY"} to enable real analysis.`}{" "}
          {status.accessRequired
            ? "Workspace access token required for uploads and analysis."
            : "Local development access enabled."}
        </p>
      )}
    </>
  );
}
