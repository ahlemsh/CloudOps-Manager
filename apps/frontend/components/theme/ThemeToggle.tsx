"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { mode, setMode } = useTheme();
  const isDark = mode === "dark";

  return (
    <button
      type="button"
      aria-label={isDark ? "Passer en mode jour" : "Passer en mode nuit"}
      aria-pressed={isDark}
      onClick={() => setMode(isDark ? "light" : "dark")}
      className="relative flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-colors"
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
