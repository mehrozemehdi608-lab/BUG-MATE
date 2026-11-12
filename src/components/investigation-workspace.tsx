"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { loader } from "@monaco-editor/react";
import { Upload, FileCode2, ScanLine, Info, LoaderCircle } from "lucide-react";
import { languages } from "@/config/app";
import { PageHeading } from "./ui";
import {
  detectLanguage,
  detectPastedLanguage,
  primaryLanguage,
} from "@/lib/engine/languages";
import { defaultLimits, utf8Bytes } from "@/lib/engine/security";
import { reportSchema, type DebugReport } from "@/lib/engine/schemas";
import type { SourceFile } from "@/lib/engine/input";
import { sessionInvestigationStorage } from "@/services/storage/session";
import { useProviderStatus } from "./provider-status";
import { AnalysisResults } from "./analysis-results";
import type { ProgrammingLanguage } from "@/types/investigation";
loader.config({ paths: { vs: "/monaco/vs" } });
const Editor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="editor-loading">Loading local code editor…</div>
  ),
});
const initial: SourceFile = {
  path: "untitled.py",
  content: "",
  language: "python",
  redacted: false,
};
export function InvestigationWorkspace() {
  const status = useProviderStatus();
  const limits = status?.limits ?? defaultLimits;
  const [files, setFiles] = useState<SourceFile[]>([initial]);
  const [active, setActive] = useState(0);
  const [manualLanguage, setManualLanguage] =
    useState<ProgrammingLanguage | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<"upload" | "analysis" | null>(null);
  const [token, setToken] = useState("");
  const [consent, setConsent] = useState(false);
  const [report, setReport] = useState<DebugReport | null>(null);
  const [saved, setSaved] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const current = files[active] ?? files[0];
  const language = manualLanguage ?? primaryLanguage(files);
  function edit(value: string) {
    setReport(null);
    setFiles((previous) =>
      previous.map((f, i) => (i === active ? { ...f, content: value } : f)),
    );
  }
  function chooseLanguage(id: ProgrammingLanguage) {
    setManualLanguage(id);
    if (files.length === 1 && current.path.startsWith("untitled.")) {
      setFiles([
        {
          ...current,
          path: `untitled${languages.find((l) => l.id === id)?.extension ?? ".py"}`,
          language: id,
        },
      ]);
    }
  }
  function autoDetect() {
    const detected =
      files.length === 1 && current.path.startsWith("untitled.")
        ? detectPastedLanguage(current.content, error)
        : primaryLanguage(files);
    if (!detected) {
      setMessage("Language is ambiguous. Select a language manually.");
      return;
    }
    chooseLanguage(detected);
    setMessage(
      `Detected ${languages.find((l) => l.id === detected)?.label}. Review the selection before analyzing.`,
    );
  }
  async function openFile(file?: File) {
    if (!file || busy) return;
    if (file.size > limits.uploadBytes) {
      setMessage(
        `Upload must be ${Math.round(limits.uploadBytes / 1024)} KB or smaller.`,
      );
      return;
    }
    if (!/\.zip$/i.test(file.name) && !detectLanguage(file.name)) {
      setMessage(
        "Choose a Python, C++, Java, JavaScript, TypeScript source file, or ZIP.",
      );
      return;
    }
    setBusy("upload");
    setMessage("");
    setReport(null);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error?.message ?? "Upload failed.");
      setFiles(data.files);
      setActive(0);
      setManualLanguage(null);
      setMessage(
        `Opened ${data.files.length} validated source/context file(s). ${data.warnings.join(" ")}${data.files.some((f: SourceFile) => f.redacted) ? " Recognized secrets were redacted; patches to those files are blocked." : ""}`,
      );
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not inspect the upload.",
      );
    } finally {
      setBusy(null);
    }
  }
  async function analyze() {
    if (busy) return;
    setMessage("");
    setReport(null);
    if (!consent) {
      setMessage(
        "Confirm that you consent to share this code and error log with the configured AI provider.",
      );
      return;
    }
    if (!files.some((f) => f.language && f.content.trim())) {
      setMessage("Paste nonempty source code or open a source file first.");
      return;
    }
    if (
      files.some((f) => utf8Bytes(f.content) > limits.fileBytes) ||
      files.reduce((n, f) => n + utf8Bytes(f.content), 0) > limits.totalBytes
    ) {
      setMessage(
        "Source content exceeds the configured analysis limits. Select a smaller project.",
      );
      return;
    }
    setBusy("analysis");
    controller.current = new AbortController();
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          files: files.map(({ path, content }) => ({ path, content })),
          language,
          error,
          consent: true,
        }),
        signal: AbortSignal.any([
          controller.current.signal,
          AbortSignal.timeout(55000),
        ]),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error?.message ?? "Analysis failed.");
      const validated = reportSchema.safeParse(data.report);
      if (!validated.success)
        throw new Error("The server returned an invalid report.");
      setReport(validated.data);
      try {
        sessionInvestigationStorage.save(validated.data);
        setSaved(true);
        setMessage(
          "Analysis completed. Saved temporarily in this browser tab’s session history.",
        );
      } catch {
        setSaved(false);
        setMessage(
          "Analysis completed, but session storage is unavailable or full. This report is only visible here.",
        );
      }
    } catch (e) {
      setMessage(
        controller.current?.signal.aborted
          ? "Analysis cancelled. No result was saved."
          : e instanceof Error
            ? e.message
            : "Analysis could not be completed.",
      );
    } finally {
      setBusy(null);
      controller.current = null;
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="NEW INVESTIGATION"
        title="Let’s understand the bug."
        description="Bring code, project context, and errors into one focused investigation."
      />
      <div className="notice">
        <Info size={16} />
        Opening a file sends it to this server for safe text inspection. Analyze
        Bug shares validated code and logs with{" "}
        {status?.provider ?? "the AI provider"}. Code is never executed. Secret
        redaction is best-effort.
      </div>
      <div className="workspace-grid">
        <section className="panel code-panel">
          <div className="panel-toolbar">
            <span>
              <FileCode2 size={17} />
              {current.path}
            </span>
            <div className="actions-inline">
              <label>
                Primary language{" "}
                <select
                  aria-label="Language"
                  value={language}
                  disabled={Boolean(busy)}
                  onChange={(e) =>
                    chooseLanguage(e.target.value as ProgrammingLanguage)
                  }
                >
                  {languages.map((l) => (
                    <option value={l.id} key={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="small-button"
                disabled={Boolean(busy)}
                onClick={autoDetect}
              >
                Auto-detect
              </button>
            </div>
          </div>
          {files.length > 1 && (
            <div
              className="file-tabs"
              role="tablist"
              aria-label="Project files"
            >
              {files.map((f, i) => (
                <button
                  role="tab"
                  aria-selected={i === active}
                  key={f.path}
                  disabled={Boolean(busy)}
                  onClick={() => setActive(i)}
                >
                  {f.path}
                  <span>{f.language ?? "config"}</span>
                </button>
              ))}
            </div>
          )}
          <Editor
            height="460px"
            language={current.language ?? "json"}
            value={current.content}
            onChange={(v) => edit(v ?? "")}
            theme="vs-dark"
            options={{
              readOnly: Boolean(busy),
              minimap: { enabled: false },
              fontSize: 13,
              padding: { top: 20 },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              wordWrap: "on",
              ariaLabel: "Source code editor",
            }}
          />
          <div className="editor-footer">
            {files.length} file(s) ·{" "}
            {Math.ceil(
              files.reduce((n, f) => n + utf8Bytes(f.content), 0) / 1024,
            )}{" "}
            KB <span>Paste into the editor · Ctrl/Cmd + V</span>
          </div>
        </section>
        <aside className="input-side">
          <section className="panel padded">
            <h3>Source or project ZIP</h3>
            <p>
              Up to {Math.round(limits.uploadBytes / 1024)} KB compressed ·{" "}
              {limits.maxFiles} selected files ·{" "}
              {Math.round(limits.fileBytes / 1024)} KB per file.
            </p>
            {status?.accessRequired && (
              <label className="access-label">
                Workspace access token
                <input
                  type="password"
                  autoComplete="off"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Provided by the app owner"
                />
              </label>
            )}
            <label
              className="dropzone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!busy) void openFile(e.dataTransfer.files[0]);
              }}
            >
              <Upload size={24} />
              <strong>
                {busy === "upload"
                  ? "Inspecting upload…"
                  : "Drop a source file or ZIP"}
              </strong>
              <span>or click to browse</span>
              <input
                type="file"
                aria-label="Open source file"
                accept=".py,.cpp,.cc,.cxx,.h,.hpp,.java,.js,.jsx,.mjs,.cjs,.ts,.tsx,.zip"
                disabled={Boolean(busy)}
                onChange={(e) => {
                  void openFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <p className="small">
              ZIPs are inspected in memory. Dependencies, binaries, hidden
              files, and unsupported files are excluded.
            </p>
          </section>
          <section className="panel padded">
            <label htmlFor="error-input" className="field-label">
              What went wrong?
            </label>
            <p>
              Compiler errors, stack traces, failing tests, and debugging
              context.
            </p>
            <textarea
              id="error-input"
              maxLength={20000}
              disabled={Boolean(busy)}
              value={error}
              onChange={(e) => setError(e.target.value)}
              placeholder="Paste the full error message here…"
              rows={7}
            />
          </section>
        </aside>
      </div>
      <label className="consent-row">
        <input
          type="checkbox"
          checked={consent}
          disabled={Boolean(busy)}
          onChange={(e) => setConsent(e.target.checked)}
        />
        I consent to share this code and debugging context with the configured
        AI provider. I have reviewed it for sensitive data.
      </label>
      <div className="analyze-bar">
        <p>
          {status?.configured
            ? `${status.provider} / ${status.model} · Syntax-only JS/TS checks. No runtime tests.`
            : "AI provider is not configured. The server will return a configuration error, never a fake report."}
        </p>
        <div className="actions-inline">
          {busy === "analysis" && (
            <button
              className="small-button"
              onClick={() => controller.current?.abort()}
            >
              Cancel
            </button>
          )}
          <button className="button" disabled={Boolean(busy)} onClick={analyze}>
            {busy ? (
              <LoaderCircle size={17} className="spinner" />
            ) : (
              <ScanLine size={17} />
            )}{" "}
            {busy === "analysis" ? "Analyzing…" : "Analyze Bug"}
          </button>
        </div>
      </div>
      {message && (
        <div role="status" className="notice feedback">
          {message}
        </div>
      )}
      {report && (
        <>
          {saved && (
            <Link
              className="text-link"
              href={`/dashboard/results?id=${report.id}`}
            >
              Open saved session report →
            </Link>
          )}
          <AnalysisResults report={report} />
        </>
      )}
    </>
  );
}
