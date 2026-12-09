"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChartColumn,
  Bell,
  FolderKanban,
  Server,
  AppWindow,
  LayoutDashboard,
  Users,
  Settings,
  Search,
  CornerDownLeft,
  Sun,
  Moon,
  Monitor,
  Plus,
} from "lucide-react";
import { useTheme, type ThemeMode } from "./theme/ThemeProvider";
import { useEscapeKey, useFocusTrap } from "@/lib/hooks";

type Entry = {
  id: string;
  label: string;
  hint?: string;
  keywords: string;
  section: "Navigation" | "Actions" | "Apparence";
  icon: typeof Server;
  run: () => void;
};

const NAV = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, kw: "accueil home dashboard" },
  { href: "/dashboard/projects", label: "Projets", icon: FolderKanban, kw: "projets projects" },
  { href: "/dashboard/servers", label: "Serveurs", icon: Server, kw: "serveurs servers infrastructure" },
  { href: "/dashboard/applications", label: "Applications", icon: AppWindow, kw: "applications apps deploiements" },
  { href: "/dashboard/metrics", label: "Métriques", icon: ChartColumn, kw: "metriques metrics cpu ram supervision" },
  { href: "/dashboard/alerts", label: "Alertes", icon: Bell, kw: "alertes alerts incidents" },
  { href: "/dashboard/users", label: "Utilisateurs", icon: Users, kw: "utilisateurs users comptes roles" },
  { href: "/dashboard/settings", label: "Paramètres", icon: Settings, kw: "parametres settings profil configuration" },
];

const ACTIONS = [
  { href: "/dashboard/servers", label: "Créer un serveur", icon: Plus, kw: "nouveau serveur create server ajouter" },
  { href: "/dashboard/applications", label: "Déployer une application", icon: Plus, kw: "nouvelle application deploy creer" },
  { href: "/dashboard/projects", label: "Créer un projet", icon: Plus, kw: "nouveau projet create project" },
];

const SECTIONS: Entry["section"][] = ["Navigation", "Actions", "Apparence"];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { setMode } = useTheme();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const trapRef = useFocusTrap<HTMLDivElement>(open);
  const listRef = useRef<HTMLDivElement>(null);
  useEscapeKey(open, onClose);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${selected}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const entries: Entry[] = useMemo(() => {
    const nav: Entry[] = NAV.map((n) => ({
      id: `nav-${n.href}`,
      label: n.label,
      hint: n.href,
      keywords: n.kw,
      section: "Navigation",
      icon: n.icon,
      run: () => {
        router.push(n.href);
        onClose();
      },
    }));
    const actions: Entry[] = ACTIONS.map((a) => ({
      id: `act-${a.href}-${a.label}`,
      label: a.label,
      hint: a.href,
      keywords: a.kw,
      section: "Actions",
      icon: a.icon,
      run: () => {
        router.push(a.href);
        onClose();
      },
    }));
    const themes: Entry[] = (
      [
        { id: "light", label: "Thème clair", icon: Sun, kw: "theme clair light apparence" },
        { id: "dark", label: "Thème sombre", icon: Moon, kw: "theme sombre dark apparence" },
        { id: "system", label: "Thème système", icon: Monitor, kw: "theme systeme auto apparence" },
      ] as { id: ThemeMode; label: string; icon: typeof Sun; kw: string }[]
    ).map((t) => ({
      id: `theme-${t.id}`,
      label: t.label,
      hint: "Apparence",
      keywords: t.kw,
      section: "Apparence" as const,
      icon: t.icon,
      run: () => {
        setMode(t.id);
        onClose();
      },
    }));
    return [...nav, ...actions, ...themes];
  }, [router, onClose, setMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) => e.label.toLowerCase().includes(q) || e.keywords.toLowerCase().includes(q)
    );
  }, [entries, query]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${selected}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/50 p-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-label="Palette de commandes"
        className="fade-up w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Search size={16} className="shrink-0 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelected((s) => Math.min(s + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelected((s) => Math.max(s - 1, 0));
              } else if (e.key === "Enter" && filtered[selected]) {
                e.preventDefault();
                filtered[selected].run();
              }
            }}
            placeholder="Rechercher une page, une action…"
            aria-label="Rechercher une page, une action ou changer de thème"
            className="flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-muted/70"
          />
          <kbd className="hidden shrink-0 rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-muted sm:block">
            Échap
          </kbd>
        </div>

        <div ref={listRef} className="max-h-80 overflow-y-auto p-2" role="listbox">
          {filtered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted">Aucun résultat pour « {query} »</p>
          )}
          {SECTIONS.map((section) => {
            const items = filtered.filter((e) => e.section === section);
            if (items.length === 0) return null;
            return (
              <div key={section} className="mb-1">
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-widest text-muted">
                  {section}
                </p>
                {items.map((e) => {
                  const idx = filtered.indexOf(e);
                  const Icon = e.icon;
                  const active = idx === selected;
                  return (
                    <button
                      key={e.id}
                      data-idx={idx}
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setSelected(idx)}
                      onClick={() => e.run()}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                        active ? "bg-accent-soft text-fg" : "text-fg"
                      }`}
                    >
                      <Icon size={15} className={active ? "text-accent-strong" : "text-muted"} />
                      <span className="flex-1 text-left">{e.label}</span>
                      {active && <CornerDownLeft size={13} className="text-muted" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
