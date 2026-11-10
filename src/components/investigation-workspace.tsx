"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { loader } from "@monaco-editor/react";
import { Upload, FileCode2, ScanLine, Info } from "lucide-react";
import { languages } from "@/config/app";
import { PageHeading } from "./ui";
import { validateSourceFile } from "@/lib/upload";
import type { ProgrammingLanguage } from "@/types/investigation";
loader.config({ paths: { vs: "/monaco/vs" } });
const Editor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="editor-loading">Loading local code editor…</div>
  ),
});
export function InvestigationWorkspace() {
  const [language, setLanguage] = useState<ProgrammingLanguage>("python");
  const [code, setCode] = useState(
    "# Paste your code here, or open a source file.\n",
  );
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [filename, setFilename] = useState("untitled.py");
  const [busy, setBusy] = useState(false);
  async function openFile(file?: File) {
    if (!file) return;
    const issue = validateSourceFile(file.name, file.size);
    if (issue) {
      setMessage(issue);
      return;
    }
    setBusy(true);
    try {
      const value = await file.text();
      if (value.includes("\0")) {
        setMessage(
          "This appears to be a binary file. Choose a text source file.",
        );
        return;
      }
      const ext = file.name.split(".").pop()?.toLowerCase();
      const id =
        ext === "py"
          ? "python"
          : ext === "java"
            ? "java"
            : ["ts", "tsx"].includes(ext ?? "")
              ? "typescript"
              : ["js", "jsx"].includes(ext ?? "")
                ? "javascript"
                : "cpp";
      setLanguage(id);
      setCode(value);
      setFilename(file.name);
      setMessage(
        "Source file opened locally. Nothing was uploaded to a server.",
      );
    } catch {
      setMessage("Could not read this file. Please choose it again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="NEW INVESTIGATION"
        title="Let’s understand the bug."
        description="Start with your source code and the error you’re seeing."
      />
      <div className="notice">
        <Info size={16} />
        Your code stays in this browser tab. It is never executed, stored, or
        sent for analysis.
      </div>
      <div className="workspace-grid">
        <section className="panel code-panel">
          <div className="panel-toolbar">
            <span>
              <FileCode2 size={17} />
              {filename}
            </span>
            <label>
              Language{" "}
              <select
                aria-label="Language"
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as ProgrammingLanguage)
                }
              >
                {languages.map((l) => (
                  <option value={l.id} key={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Editor
            height="460px"
            language={language}
            value={code}
            onChange={(v) => setCode(v ?? "")}
            theme="vs-dark"
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              padding: { top: 20 },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 4,
              wordWrap: "on",
              ariaLabel: "Source code editor",
            }}
          />
          <div className="editor-footer">
            UTF-8 <span>Paste directly into the editor · Ctrl/Cmd + V</span>
          </div>
        </section>
        <aside className="input-side">
          <section className="panel padded">
            <h3>Bring your code</h3>
            <p>Open one source file, up to 1 MB.</p>
            <label
              className="dropzone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void openFile(e.dataTransfer.files[0]);
              }}
            >
              <Upload size={24} />
              <strong>
                {busy ? "Reading file…" : "Drop a source file here"}
              </strong>
              <span>or click to browse</span>
              <input
                type="file"
                aria-label="Open source file"
                accept=".py,.cpp,.cc,.cxx,.h,.hpp,.java,.js,.jsx,.ts,.tsx"
                disabled={busy}
                onChange={(e) => {
                  void openFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <div className="zip-status">
              Project ZIP upload <span className="badge">PHASE 2</span>
            </div>
            <p className="small">ZIP extraction is not available yet.</p>
          </section>
          <section className="panel padded">
            <label htmlFor="error-input" className="field-label">
              What went wrong?
            </label>
            <p>Compiler errors, stack traces, or failing tests.</p>
            <textarea
              id="error-input"
              maxLength={20000}
              value={error}
              onChange={(e) => setError(e.target.value)}
              placeholder="Paste the full error message here…"
              rows={7}
            />
          </section>
        </aside>
      </div>
      <div className="analyze-bar">
        <p>AI provider is not connected. No analysis will run.</p>
        <button
          className="button"
          onClick={() =>
            setMessage(
              "AI debugging will be enabled in Phase 2. Your code has not been analyzed or sent anywhere.",
            )
          }
        >
          <ScanLine size={17} />
          Analyze Bug
        </button>
      </div>
      {message && (
        <div role="status" className="notice feedback">
          {message}
        </div>
      )}
    </>
  );
}
