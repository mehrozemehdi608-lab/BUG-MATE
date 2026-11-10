"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";
import { languages } from "@/config/app";
import { demoInvestigations } from "@/lib/demo";
import { DemoNotice, PageHeading } from "./ui";
export function History() {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("all");
  const items = demoInvestigations.filter(
    (i) =>
      (language === "all" || i.language === language) &&
      `${i.title} ${i.error} ${i.files.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow="INVESTIGATION HISTORY"
        title="A trail of understanding."
        description="Explore sample investigations. Persistent history arrives in a future phase."
      />
      <DemoNotice />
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
        <span className="muted">{items.length} sample results</span>
      </div>
      <div className="panel table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Investigation</th>
              <th>Language</th>
              <th>Verification</th>
              <th>Date</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td>
                  <strong>{i.title}</strong>
                  <span className="table-sub">{i.files[0]} · Demo</span>
                </td>
                <td>{languages.find((l) => l.id === i.language)?.label}</td>
                <td>
                  <span className="badge">{i.verification.status}</span>
                </td>
                <td>{i.createdAt}</td>
                <td>
                  <Link
                    className="text-link"
                    href={`/dashboard/investigations/${i.id}`}
                  >
                    View Details <ArrowUpRight size={14} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <div className="empty-state">
            No sample investigations match your filters.
          </div>
        )}
      </div>
    </>
  );
}
