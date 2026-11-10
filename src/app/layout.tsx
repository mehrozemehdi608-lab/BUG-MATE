import type { Metadata } from "next";
import "./globals.css";
import { ThemeBootstrap } from "@/components/theme-bootstrap";
export const metadata: Metadata = {
  title: "BUG MATE — Stop Guessing. Start Debugging.",
  description: "A focused workspace for code debugging investigations.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeBootstrap />
        {children}
      </body>
    </html>
  );
}
