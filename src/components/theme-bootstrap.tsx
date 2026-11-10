"use client";
import { useEffect } from "react";
export function ThemeBootstrap() {
  useEffect(() => {
    try {
      const saved = localStorage.getItem("bug-mate-theme");
      if (saved === "light" || saved === "dark")
        document.documentElement.dataset.theme = saved;
    } catch {}
  }, []);
  return null;
}
