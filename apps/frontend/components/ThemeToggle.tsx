"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const STORAGE_KEY = "cloudops-theme";

export default function ThemeToggle() {
  const [night, setNight] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setNight(document.documentElement.dataset.theme === "night");
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function toggleTheme() {
    const nextTheme = !night;
    setNight(nextTheme);
    document.documentElement.dataset.theme = nextTheme ? "night" : "";
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme ? "night" : "light");
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="theme-toggle relative flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
      aria-label={night ? "Activer le mode jour" : "Activer le mode nuit"}
      aria-pressed={night}
      title={night ? "Mode jour" : "Mode nuit"}
    >
      {night ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
