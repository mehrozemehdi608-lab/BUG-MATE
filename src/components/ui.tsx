import Link from "next/link";
import { Bug, ArrowUpRight } from "lucide-react";
export function Logo() {
  return (
    <Link href="/" className="logo">
      <span className="logo-icon">
        <Bug size={22} />
      </span>
      BUG<span className="muted">MATE</span>
    </Link>
  );
}
export function Action({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: React.ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link className={secondary ? "button secondary" : "button"} href={href}>
      {children}
      <ArrowUpRight size={16} />
    </Link>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="page-heading">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}
export function DemoNotice() {
  return (
    <div className="notice">
      <span className="dot" />
      Sample report · Hand-written demonstration only. No AI analysis or tests
      were performed on this example.
    </div>
  );
}
