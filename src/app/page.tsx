import Link from "next/link";
import {
  ArrowRight,
  Braces,
  GitCompareArrows,
  ScanLine,
  ShieldCheck,
  FileText,
  Workflow,
  Terminal,
  Check,
  Circle,
} from "lucide-react";
import { Action, Logo } from "@/components/ui";
const features = [
  {
    icon: Braces,
    title: "Multi-Language Support",
    text: "A familiar workspace for Python, C++, Java, JavaScript, and TypeScript.",
    tag: "Five languages",
  },
  {
    icon: ScanLine,
    title: "AI Root Cause Analysis",
    text: "Understand the why behind the error, with a focused investigation.",
    tag: "Provider configuration required",
  },
  {
    icon: Workflow,
    title: "Smart Code Fixes",
    text: "Review minimal, explainable patches that target the actual problem.",
    tag: "Provider configuration required",
  },
  {
    icon: GitCompareArrows,
    title: "Side-by-Side Code Comparison",
    text: "See exactly what changes, with original and suggested code together.",
    tag: "Available",
  },
  {
    icon: FileText,
    title: "Debugging Reports",
    text: "Keep reasoning and proposed changes in temporary session reports.",
    tag: "Available",
  },
  {
    icon: ShieldCheck,
    title: "Verification Tracking",
    text: "Know what was checked, what passed, and what still needs testing.",
    tag: "Available",
  },
];
export default function Home() {
  return (
    <>
      <nav className="landing-nav">
        <Logo />
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How It Works</a>
          <Link href="/dashboard">Dashboard</Link>
        </div>
        <Action href="/dashboard/new">Get Started</Action>
      </nav>
      <main>
        <section className="hero container">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="dot" />
              YOUR NEXT DEBUGGING WORKSPACE
            </div>
            <h1>
              Debug Smarter.
              <br />
              <span>Fix Faster.</span>
            </h1>
            <p>
              BUG MATE helps developers investigate errors, understand root
              causes, and review AI-powered code fixes through a structured
              debugging workflow.
            </p>
            <div className="actions">
              <Action href="/dashboard/new">Start Debugging</Action>
              <Action href="#features" secondary>
                Explore Features
              </Action>
            </div>
            <div className="hero-foot">
              <span>
                <Check size={14} /> Browser-local code input
              </span>
              <span>
                <Circle size={8} /> AI provider configuration required
              </span>
            </div>
          </div>
          <div className="hero-preview">
            <div className="window-bar">
              <span className="traffic">● ● ●</span>
              <span>investigation / statistics.py</span>
              <span className="badge">SAMPLE</span>
            </div>
            <div className="preview-body">
              <div className="preview-label">
                <Terminal size={15} /> A little context. A clearer fix.
              </div>
              <pre>
                <span className="purple">def</span> average(values):{"\n"}{" "}
                <span className="purple">return</span> sum(values) / len(values)
                {"\n\n"}
                <span className="muted">
                  # What happens when values is empty?
                </span>
                {"\n"}print(average([]))
              </pre>
              <div className="error-line">
                ZeroDivisionError: division by zero
              </div>
              <div className="finding">
                <span className="finding-icon">
                  <ScanLine size={20} />
                </span>
                <div>
                  <strong>Find the cause. Understand the change.</strong>
                  <p>A structured path from error to explanation.</p>
                </div>
              </div>
              <div className="preview-bottom">
                <span className="dot" />
                Illustrative preview <span>No analysis performed</span>
              </div>
            </div>
          </div>
        </section>
        <div className="language-strip container">
          <span>ONE WORKSPACE. FIVE LANGUAGES.</span>
          <strong>Python</strong>
          <strong>C++</strong>
          <strong>Java</strong>
          <strong>JavaScript</strong>
          <strong>TypeScript</strong>
        </div>
        <section className="container section" id="how-it-works">
          <div className="eyebrow">LESS GUESSWORK. MORE CLARITY.</div>
          <h2>A better debugging rhythm.</h2>
          <p className="section-copy">
            Keep every step of the investigation connected.
          </p>
          <div className="steps">
            {[
              "Upload your code",
              "Describe the error",
              "Analyze the problem",
              "Review the suggested fix",
            ].map((s, i) => (
              <div key={s}>
                <span className="step-number">0{i + 1}</span>
                <h3>{s}</h3>
                <p>
                  {
                    [
                      "Paste code or inspect a source file or project ZIP.",
                      "Add the error and the context that matters.",
                      "Request a structured analysis from the configured provider.",
                      "Explore an example diff and verification report.",
                    ][i]
                  }
                </p>
              </div>
            ))}
          </div>
        </section>
        <section className="container section" id="features">
          <div className="section-top">
            <div>
              <div className="eyebrow">BUILT FOR THE INVESTIGATION</div>
              <h2>Everything in context.</h2>
            </div>
            <p>
              A focused investigation workspace.
              <br />
              Review AI suggestions with transparent evidence.
            </p>
          </div>
          <div className="features">
            {features.map((f) => (
              <article className="panel feature" key={f.title}>
                <div className="feature-top">
                  <f.icon size={23} />
                  <span className="badge">{f.tag}</span>
                </div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="container cta">
          <div>
            <h2>Your next fix starts here.</h2>
            <p>Stop Guessing. Start Debugging.</p>
          </div>
          <Action href="/dashboard/new">
            Open the Workspace <ArrowRight size={16} />
          </Action>
        </section>
      </main>
      <footer className="container">
        <Logo />
        <span>© 2026 BUG MATE · Phase 2 debugging workspace</span>
        <LinkFooter />
      </footer>
    </>
  );
}
function LinkFooter() {
  return (
    <div className="nav-links">
      <a href="#features">Features</a>
      <Link href="/dashboard">Dashboard</Link>
    </div>
  );
}
