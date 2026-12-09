"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  useEffect,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "cloudops-theme";
const TRANSITION_MS = 200;

type ThemeContextValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/* ── External store read via useSyncExternalStore (no setState in effect) ── */
const themeListeners = new Set<() => void>();

function subscribeTheme(cb: () => void) {
  themeListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    themeListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function readStoredMode(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getMode(stored: string | null): ThemeMode {
  return stored === "light" ? "light" : "dark";
}

function applyToHtml(dark: boolean) {
  const root = document.documentElement;
  if (dark) {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const stored = useSyncExternalStore(subscribeTheme, readStoredMode, () => null);
  const mode = getMode(stored);

  // Synchronise the DOM class whenever mode changes (DOM = external system).
  useEffect(() => {
    applyToHtml(mode === "dark");
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* non-blocking */
    }
    themeListeners.forEach((l) => l());
    // Brief transition class for a smooth switch
    const root = document.documentElement;
    root.classList.add("theme-transition");
    applyToHtml(next === "dark");
    window.setTimeout(() => root.classList.remove("theme-transition"), TRANSITION_MS);
  }, []);

  const value = useMemo(() => ({ mode, setMode }), [mode, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme doit être utilisé dans un ThemeProvider");
  return ctx;
}
