"use client";
import Link from "next/link";
import { useInvestigations } from "@/services/storage/session";
export function RecentInvestigations() {
  const records = useInvestigations();
  return (
    <section className="recent-session">
      <div className="section-top compact">
        <h2>
          Your recent investigations <span className="badge">SESSION ONLY</span>
        </h2>
        <Link href="/dashboard/history">View history →</Link>
      </div>
      {!records.length ? (
        <div className="panel padded">
          <p>
            No AI investigations in this session yet. Start an investigation to
            see real results here.
          </p>
        </div>
      ) : (
        <div className="investigation-list">
          {records.slice(0, 3).map((r) => (
            <Link
              className="panel investigation-card"
              key={r.id}
              href={`/dashboard/results?id=${r.id}`}
            >
              <div>
                <h3>{r.errorSummary}</h3>
                <p>
                  {r.language} · {r.createdAt.slice(0, 10)} · Completed
                </p>
              </div>
              <span className="badge">
                {r.verification.status.replaceAll("_", " ")}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
