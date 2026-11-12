import { RecentInvestigations } from "@/components/recent-investigations";
import { ProviderStatusPanel } from "@/components/provider-status";
import Link from "next/link";
import {
  ArrowUpRight,
  FileCode2,
  Plus,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Action, PageHeading } from "@/components/ui";
import { demoInvestigations } from "@/lib/demo";
import { languages } from "@/config/app";
export default function Dashboard() {
  return (
    <>
      <div className="heading-row">
        <PageHeading
          eyebrow="YOUR DEBUGGING COMMAND CENTER"
          title="Welcome to your workspace."
          description="A clearer path from unexpected errors to understood problems."
        />
        <Action href="/dashboard/new">
          <Plus size={16} />
          New Investigation
        </Action>
      </div>
      <div className="notice">
        Phase 2 workspace · Real analysis requires server provider
        configuration. Example reports below remain demo data.
      </div>
      <section className="workspace-banner">
        <div>
          <span className="eyebrow">START WITH THE CONTEXT</span>
          <h2>
            Every bug has a story.
            <br />
            Let’s find yours.
          </h2>
          <p>Bring your code and error message into one focused workspace.</p>
          <Action href="/dashboard/new">Start an investigation</Action>
        </div>
        <Terminal size={100} strokeWidth={0.7} />
      </section>
      <RecentInvestigations />
      <div className="section-top compact">
        <h2>
          Sample investigations <span className="badge">DEMO DATA</span>
        </h2>
        <Link href="/dashboard/history">
          View all <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="investigation-list">
        {demoInvestigations.map((i) => (
          <Link
            className="panel investigation-card"
            href={`/dashboard/investigations/${i.id}`}
            key={i.id}
          >
            <span className="file-icon">
              <FileCode2 size={23} />
            </span>
            <div>
              <h3>{i.title}</h3>
              <p>
                {i.files[0]} · {i.language} · {i.createdAt}
              </p>
            </div>
            <span className="badge">{i.verification.status}</span>
            <ArrowUpRight size={18} />
          </Link>
        ))}
      </div>
      <div className="two-columns">
        <section className="panel padded">
          <h3>Five languages. One workflow.</h3>
          <p>Syntax-aware editing is ready for your stack.</p>
          <div className="language-chips">
            {languages.map((l) => (
              <span key={l.id}>{l.label}</span>
            ))}
          </div>
        </section>
        <section className="panel padded">
          <h3>
            <ShieldCheck size={18} /> Application status
          </h3>
          <ProviderStatusPanel />
          <div className="status-row">
            <span>Editor & safe source/ZIP inspection</span>
            <span className="good">Available</span>
          </div>
          <div className="status-row">
            <span>JS/TS syntax diagnostics</span>
            <span className="good">Available · no execution</span>
          </div>
          <div className="status-row">
            <span>History storage</span>
            <span className="muted">Temporary browser session</span>
          </div>
        </section>
      </div>
    </>
  );
}
