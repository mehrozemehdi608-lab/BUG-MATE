"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";
import { languages } from "@/config/app";
import { demoInvestigations } from "@/lib/demo";
import { PageHeading } from "./ui";
import {
  sessionInvestigationStorage,
  useInvestigations,
} from "@/services/storage/session";
export function History() {
  const reports = useInvestigations();
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("all");
  const [showSamples, setShowSamples] = useState(true);
  const [message, setMessage] = useState("");
  const rows = [
    ...reports.map((r) => ({
      id: r.id,
      title: r.errorSummary,
      language: r.language,
      date: r.createdAt,
      status: r.verification.status.replaceAll("_", " "),
      analysis: r.analysisStatus,
      files: r.files.map((f) => f.path),
      demo: false,
      href: `/dashboard/results?id=${r.id}`,
    })),
    ...(showSamples
      ? demoInvestigations.map((r) => ({
          id: r.id,
          title: r.title,
          language: r.language,
          date: r.createdAt,
          status: r.verification.status,
          analysis: "SAMPLE",
          files: r.files,
          demo: true,
          href: `/dashboard/investigations/${r.id}`,
        }))
      : []),
  ].filter(
    (r) =>
      (language === "all" || r.language === language) &&
      `${r.title} ${r.files.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow="INVESTIGATION HISTORY"
        title="A trail of understanding."
        description="Recent AI investigations are stored temporarily in this browser tab, separate from illustrative samples."
      />
      <div className="notice">
        Session-local storage · Up to five recent reports. Closing this tab,
        clearing browser data, or clearing history removes them. No server
        database is configured.
      </div>
      <div className="filter-row">
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Search investigations"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search investigations…"
          />
        </label>
        <select
          aria-label="Filter language"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option value="all">All languages</option>
          {languages.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
        <label className="small">
          <input
            type="checkbox"
            checked={showSamples}
            onChange={(e) => setShowSamples(e.target.checked)}
          />{" "}
          Show samples
        </label>
        <span className="muted">{rows.length} results</span>
      </div>
      <div className="section-top compact">
        <p>
          {reports.length} real session investigations · Samples are
          hand-written and not AI results.
        </p>
        <button
          className="small-button"
          disabled={!reports.length}
          onClick={() => {
            try {
              sessionInvestigationStorage.clear();
              setMessage("Session history cleared.");
            } catch {
              setMessage("Session storage is unavailable.");
            }
          }}
        >
          Clear session history
        </button>
      </div>
      <div className="panel table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Investigation</th>
              <th>Language</th>
              <th>Analysis / Verification</th>
              <th>Date</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.title}</strong>
                  <span className="table-sub">
                    {r.files[0]} · {r.demo ? "Demo" : "Temporary session"}
                  </span>
                </td>
                <td>{languages.find((l) => l.id === r.language)?.label}</td>
                <td>
                  <span className="table-sub">{r.analysis}</span>
                  <span className="badge">{r.status}</span>
                </td>
                <td>{r.date.slice(0, 10)}</td>
                <td>
                  <Link className="text-link" href={r.href}>
                    View Details <ArrowUpRight size={14} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <div className="empty-state">
            No investigations match your filters. Start a new investigation or
            show samples.
          </div>
        )}
      </div>
      {message && <p role="status">{message}</p>}
    </>
  );
}
