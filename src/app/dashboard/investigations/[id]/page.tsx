import { notFound } from "next/navigation";
import { FileCode2, GitCompareArrows, ShieldCheck } from "lucide-react";
import { demoInvestigations } from "@/lib/demo";
import { verificationStatuses, languages } from "@/config/app";
import { DemoNotice, PageHeading, Action } from "@/components/ui";
export function generateStaticParams() {
  return demoInvestigations.map((i) => ({ id: i.id }));
}
export default async function Results({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const i = demoInvestigations.find((i) => i.id === id);
  if (!i) notFound();
  return (
    <>
      <div className="heading-row">
        <PageHeading
          eyebrow="SAMPLE INVESTIGATION"
          title={i.title}
          description={`${languages.find((l) => l.id === i.language)?.label} · ${i.createdAt} · ${i.id}`}
        />
        <Action href="/dashboard/new" secondary>
          New Investigation
        </Action>
      </div>
      <DemoNotice />
      <div className="two-columns">
        <section className="panel padded">
          <h3>Investigation summary</h3>
          <p>
            This hand-written example demonstrates a debugging report. No AI
            analysis has been performed.
          </p>
          <h4>Error description</h4>
          <code className="error-text">{i.error}</code>
          <h4>Suspected root cause · sample</h4>
          <p>{i.rootCause}</p>
          <h4>Related files</h4>
          {i.files.map((f) => (
            <span className="file-tag" key={f}>
              <FileCode2 size={15} />
              {f}
            </span>
          ))}
        </section>
        <section className="panel padded">
          <h3>
            <ShieldCheck size={19} />
            Verification status
          </h3>
          <span className="badge warning">{i.verification.status}</span>
          <p>{i.verification.details}</p>
          <h4>Verification state reference</h4>
          <p className="small">
            Design examples below are not results for this investigation.
          </p>
          <div className="status-samples">
            {verificationStatuses.map((s) => (
              <span
                key={s}
                className={`badge ${s.includes("Failed") ? "danger" : s.includes("Passed") || s === "Test Verified" ? "success" : ""}`}
              >
                {s}
              </span>
            ))}
          </div>
        </section>
      </div>
      <section className="panel comparison">
        <div className="panel-toolbar">
          <span>
            <GitCompareArrows size={18} />
            Suggested code fix · illustrative only
          </span>
          <span className="badge">UNVERIFIED</span>
        </div>
        <div className="diff-columns">
          <div>
            <div className="diff-label">ORIGINAL · {i.patch.file}</div>
            <pre>{i.patch.original}</pre>
          </div>
          <div>
            <div className="diff-label good">SUGGESTED · {i.patch.file}</div>
            <pre>{i.patch.corrected}</pre>
          </div>
        </div>
        <p className="diff-note">{i.patch.explanation}</p>
      </section>
      <section className="panel padded">
        <h3>
          Investigation timeline <span className="badge">SAMPLE</span>
        </h3>
        <ol className="timeline">
          <li>
            <strong>Source context added</strong>
            <p>{i.files[0]} and the error message.</p>
          </li>
          <li>
            <strong>Explanation drafted</strong>
            <p>Hand-written demo root cause and proposed patch.</p>
          </li>
          <li>
            <strong>Verification pending</strong>
            <p>No code has been executed or tested.</p>
          </li>
        </ol>
      </section>
    </>
  );
}
