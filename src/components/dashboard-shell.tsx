"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Plus,
  History,
  Settings,
  ArrowUpRight,
  Code2,
} from "lucide-react";
import { Logo } from "./ui";
const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/new", label: "New Investigation", icon: Plus },
  { href: "/dashboard/history", label: "Investigation History", icon: History },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <div className="sidebar-label">WORKSPACE</div>
        <nav>
          {navigation.map((n) => (
            <Link
              href={n.href}
              key={n.href}
              className={path === n.href ? "active" : ""}
            >
              <n.icon size={18} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="panel">
            <Code2 size={21} />
            <h4>Built for clarity.</h4>
            <p>One focused investigation at a time.</p>
            <Link href="/">
              Explore BUG MATE <ArrowUpRight size={14} />
            </Link>
          </div>
          <span>
            <span className="dot" /> Phase 2 · Debugging engine
          </span>
        </div>
      </aside>
      <div className="app-content">
        <div className="app-topbar">
          <span>
            Workspace{" "}
            <span className="muted">
              /{" "}
              {navigation.find((n) => n.href === path)?.label ??
                "Investigation details"}
            </span>
          </span>
          <span className="badge">PRIVATE WORKSPACE</span>
        </div>
        <main className="dashboard-main">{children}</main>
        <div className="app-footer">
          BUG MATE <span>Stop Guessing. Start Debugging.</span>
        </div>
      </div>
    </div>
  );
}
