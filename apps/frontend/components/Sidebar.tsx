"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cloud,
  LayoutDashboard,
  FolderKanban,
  Server,
  AppWindow,
  BarChart2,
  Bell,
  Settings,
  X,
  ChevronRight,
  Users,
} from "lucide-react";
import { sidebarStore } from "@/lib/sidebarStore";

const navGroups = [
  {
    label: "Principal",
    links: [
      { href: "/dashboard",              label: "Tableau de bord", icon: LayoutDashboard },
      { href: "/dashboard/projects",     label: "Projets",         icon: FolderKanban },
    ],
  },
  {
    label: "Infrastructure",
    links: [
      { href: "/dashboard/servers",      label: "Serveurs",        icon: Server },
      { href: "/dashboard/applications", label: "Applications",    icon: AppWindow },
    ],
  },
  {
    label: "Supervision",
    links: [
      { href: "/dashboard/metrics",      label: "Métriques",       icon: BarChart2 },
      { href: "/dashboard/alerts",       label: "Alertes",         icon: Bell },
    ],
  },
  {
    label: "Administration",
    links: [
      { href: "/dashboard/users",        label: "Utilisateurs",    icon: Users },
      { href: "/dashboard/settings",     label: "Paramètres",      icon: Settings },
    ],
  },
];

function NavLinks({ pathname }: { pathname: string }) {
  return (
    <nav className="flex flex-col gap-6 flex-1 overflow-y-auto py-4 px-3">
      {navGroups.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-blue-300/60">
            {group.label}
          </p>
          <ul className="flex flex-col gap-0.5">
            {group.links.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                      active
                        ? "bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-lg shadow-orange-500/25"
                        : "text-blue-100/70 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <Icon
                      size={17}
                      className={active ? "text-white" : "text-blue-300/70 group-hover:text-white transition-colors"}
                      strokeWidth={active ? 2.5 : 2}
                    />
                    <span className="flex-1">{label}</span>
                    {active && <ChevronRight size={14} className="opacity-70" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarContent({ pathname, onClose }: { pathname: string; onClose?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-white/8">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-orange-500/20 border border-orange-400/30">
            <Cloud size={18} className="text-orange-400" strokeWidth={2.25} />
          </span>
          <div className="leading-none">
            <p className="text-base font-bold tracking-tight text-white">
              Cloud<span className="text-orange-400">Ops</span>
            </p>
            <p className="text-[10px] font-light text-blue-200/60 mt-0.5">Manager</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-blue-200/60 hover:text-white transition-colors md:hidden"
            aria-label="Fermer le menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <NavLinks pathname={pathname} />

      <div className="px-5 py-4 border-t border-white/8">
        <p className="text-[10px] text-blue-200/40 text-center">CloudOps Manager v1.0</p>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const unsub = sidebarStore.subscribe(setOpen);
    return () => unsub();
  }, []);

  useEffect(() => { sidebarStore.set(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <aside className="hidden md:flex w-60 shrink-0 flex-col min-h-screen bg-gradient-to-b from-[#061a3c] to-[#082050] border-r border-white/8">
        <SidebarContent pathname={pathname} />
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => sidebarStore.set(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={`fixed top-0 left-0 z-50 h-full w-60 bg-gradient-to-b from-[#061a3c] to-[#082050] flex flex-col shadow-2xl transition-transform duration-300 md:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarContent pathname={pathname} onClose={() => sidebarStore.set(false)} />
      </div>
    </>
  );
}
