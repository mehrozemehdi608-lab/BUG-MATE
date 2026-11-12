"use client";
import { ProviderStatusPanel } from "./provider-status";

import { useSyncExternalStore } from "react";
import { PageHeading } from "./ui";
export function Settings() {
  const theme = useSyncExternalStore(
    (listener) => {
      window.addEventListener("bug-mate-theme", listener);
      return () => window.removeEventListener("bug-mate-theme", listener);
    },
    () => document.documentElement.dataset.theme ?? "dark",
    () => "dark",
  );
  function change(value: string) {
    document.documentElement.dataset.theme = value;
    try {
      localStorage.setItem("bug-mate-theme", value);
    } catch {}
    window.dispatchEvent(new Event("bug-mate-theme"));
  }
  return (
    <>
      <PageHeading
        eyebrow="SETTINGS"
        title="Make space for your workflow."
        description="Workspace preferences and application information."
      />
      <div className="settings-stack">
        <section className="panel padded">
          <h3>Appearance</h3>
          <p>Choose a theme. Your preference is saved in this browser.</p>
          <label className="setting-row">
            Theme preference
            <select value={theme} onChange={(e) => change(e.target.value)}>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </label>
        </section>
        <section className="panel padded">
          <h3>AI provider</h3>
          <ProviderStatusPanel />
          <p>
            API credentials are kept on the server. Uploads are inspected in
            memory. Explicit consent is required before sending code to the
            provider. Workspace access tokens are held only in the editor
            component memory.
          </p>
        </section>
        <section className="panel padded">
          <h3>
            Account preferences <span className="badge">PLANNED</span>
          </h3>
          <p>
            Accounts, synced history, and personal preferences are not available
            yet.
          </p>
        </section>
        <section className="panel padded">
          <h3>About BUG MATE</h3>
          <p>Stop Guessing. Start Debugging.</p>
          <div className="status-row">
            <span>Version</span>
            <span>0.2.0 · AI debugging engine</span>
          </div>
          <div className="status-row">
            <span>Code handling</span>
            <span>Server inspection & provider analysis; no execution</span>
          </div>
        </section>
      </div>
    </>
  );
}
