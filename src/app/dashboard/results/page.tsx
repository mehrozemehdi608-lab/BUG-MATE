"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useInvestigations } from "@/services/storage/session";
import { AnalysisResults } from "@/components/analysis-results";
function SessionResult() {
  const id = useSearchParams().get("id");
  const reports = useInvestigations();
  const report = reports.find((r) => r.id === id);
  return report ? (
    <>
      <div className="notice">
        Temporary session report · Kept only in this browser tab. Closing the
        tab or clearing history removes it.
      </div>
      <AnalysisResults report={report} />
    </>
  ) : (
    <div className="panel padded">
      <h1>Report not available in this session.</h1>
      <p>
        This temporary report may have expired or belongs to a different browser
        tab.
      </p>
      <Link className="button" href="/dashboard/new">
        New Investigation
      </Link>
    </div>
  );
}
export default function Results() {
  return (
    <Suspense fallback={<p>Loading session report…</p>}>
      <SessionResult />
    </Suspense>
  );
}
