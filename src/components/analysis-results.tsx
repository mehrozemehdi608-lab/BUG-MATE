"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { loader } from "@monaco-editor/react";
import { Download, Copy, ShieldCheck } from "lucide-react";
import type { DebugReport } from "@/lib/engine/schemas";
import { safePath } from "@/lib/engine/security";
loader.config({ paths: { vs: "/monaco/vs" } });
const DiffEditor = dynamic(
  () => import("@monaco-editor/react").then((m) => m.DiffEditor),
  {
    ssr: false,
    loading: () => (
      <div className="editor-loading">Loading code comparison…</div>
    ),
  },
);
function download(content: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function AnalysisResults({ report }: { report: DebugReport }) {
  const [message, setMessage] = useState("");
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Corrected code copied.");
    } catch {
      setMessage(
        "Clipboard access was denied. Select the code to copy it manually.",
      );
    }
  }
  return (
    <section className="analysis-results" aria-label="Analysis results">
      <div className="heading-row">
        <div>
          <div className="eyebrow">
            AI INVESTIGATION · {report.language.toUpperCase()}
          </div>
          <h2>{report.errorSummary}</h2>
          <p>
            {new Date(report.createdAt).toLocaleString()} · {report.provider} /{" "}
            {report.model}
          </p>
        </div>
        {report.patches.length > 0 && (
          <button
            className="button secondary"
            onClick={() =>
              download(
                report.patches.map((p) => p.diff).join("\n"),
                `bug-mate-${report.id}.patch`,
              )
            }
          >
            <Download size={16} />
            Download patch
          </button>
        )}
      </div>
      <div className="two-columns">
        <section className="panel padded">
          <h3>Suspected root cause</h3>
          <p>{report.suspectedRootCause}</p>
          <h4>Root-cause explanation</h4>
          <p className="preserve-text">{report.explanation}</p>
          <h4>Affected files</h4>
          <ul className="report-list">
            {report.relatedFiles.map((f) => (
              <li key={f.path}>
                <code>{f.path}</code>
                {f.lines.length > 0 && ` · lines ${f.lines.join(", ")}`}
              </li>
            ))}
          </ul>
        </section>
        <section className="panel padded">
          <h3>
            <ShieldCheck size={18} />
            Verification evidence
          </h3>
          <span
            className={`badge ${report.verification.status === "STATIC_CHECK_PASSED" ? "success" : report.verification.status === "STATIC_CHECK_FAILED" ? "danger" : "warning"}`}
          >
            {report.verification.status.replaceAll("_", " ")}
          </span>
          <ul className="report-list">
            {report.verification.evidence.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
          <p>
            No runtime tests executed. Syntax checks do not prove a repair
            works.
          </p>
        </section>
      </div>
      {!report.patches.length && (
        <div className="notice">
          The AI did not propose a safe, targeted patch. Review the explanation
          and provide more context.
        </div>
      )}
      {report.patches.map((p) => (
        <section className="panel comparison" key={p.path}>
          <div className="panel-toolbar">
            <span>
              {p.path} · {p.verification.status.replaceAll("_", " ")}
            </span>
            <div className="actions-inline">
              <button
                className="small-button"
                onClick={() => copy(p.corrected)}
              >
                <Copy size={14} />
                Copy corrected code
              </button>
              <button
                className="small-button"
                onClick={() => {
                  if (safePath(p.path))
                    download(p.corrected, p.path.split("/").pop()!);
                }}
              >
                Download corrected file
              </button>
            </div>
          </div>
          <DiffEditor
            height="340px"
            original={p.original}
            modified={p.corrected}
            language={p.language}
            theme="vs-dark"
            options={{
              readOnly: true,
              originalEditable: false,
              minimap: { enabled: false },
              renderSideBySide: true,
              automaticLayout: true,
              scrollBeyondLastLine: false,
              fontSize: 12,
              wordWrap: "on",
              ariaLabel: `Code comparison for ${p.path}`,
            }}
          />
          <p className="diff-note">{p.explanation}</p>
          <details className="patch-details">
            <summary>Unified diff</summary>
            <pre>{p.diff}</pre>
          </details>
        </section>
      ))}
      <section className="panel padded">
        <h3>Warnings & limitations</h3>
        <ul className="report-list">
          {[...report.warnings, ...report.limitations].map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      </section>
      {message && (
        <div className="notice feedback" role="status">
          {message}
        </div>
      )}
    </section>
  );
}
