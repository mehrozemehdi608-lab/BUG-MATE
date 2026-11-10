import Link from "next/link";
export default function NotFound() {
  return (
    <main className="container section">
      <div className="eyebrow">404 · NOT FOUND</div>
      <h1>This investigation isn’t here.</h1>
      <p>Return to the workspace to explore the available samples.</p>
      <Link className="button" href="/dashboard">
        Back to dashboard
      </Link>
    </main>
  );
}
