"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Menu, Search, Bell, ChevronDown, LogOut, User, X } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { sidebarStore } from "@/lib/sidebarStore";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export default function Topbar() {
  const { data: session } = useSession();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const email = session?.user?.email ?? "";
  const initials = email ? email.slice(0, 2).toUpperCase() : "??";
  const name = email.split("@")[0] ?? "Utilisateur";

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/95 backdrop-blur px-4 sm:px-6 shadow-sm">

      {/* Hamburger mobile */}
      <button
        onClick={() => sidebarStore.set(true)}
        className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-hover text-muted transition-colors md:hidden shrink-0"
        aria-label="Ouvrir le menu"
      >
        <Menu size={20} />
      </button>

      {/* Search */}
      <div className="flex flex-1 max-w-md items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 transition-all focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-400/20">
        <Search size={15} className="shrink-0 text-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un serveur, projet..."
          className="flex-1 bg-transparent text-sm text-fg placeholder:text-muted outline-none"
        />
        {query && (
          <button onClick={() => setQuery("")} className="shrink-0 text-muted hover:text-fg">
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Theme toggle */}
        <ThemeToggle />

        {/* Notifications */}
        <button
          onClick={() => router.push("/dashboard/alerts")}
          className="relative flex h-9 w-9 items-center justify-center rounded-xl hover:bg-hover text-muted transition-colors"
          aria-label="Alertes"
        >
          <Bell size={18} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-surface" />
        </button>

        {/* User dropdown */}
        <div ref={dropdownRef} className="relative">
          <button
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-2.5 py-1.5 transition-all hover:bg-hover hover:border-line"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-blue-700 to-blue-500 text-xs font-bold text-white">
              {initials}
            </span>
            <span className="hidden max-w-28 truncate text-sm font-medium text-fg sm:block">
              {name}
            </span>
            <ChevronDown
              size={14}
              className={`text-muted transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
            />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 rounded-2xl border border-line bg-surface shadow-xl overflow-hidden z-50">
              {/* User info */}
              <div className="px-4 py-3 border-b border-line">
                <p className="text-xs text-muted">Connecté en tant que</p>
                <p className="text-sm font-semibold text-fg truncate mt-0.5">{email}</p>
              </div>

              {/* Menu items */}
              <div className="py-1.5">
                <button
                  onClick={() => {
                    router.push("/dashboard/settings");
                    setDropdownOpen(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-fg hover:bg-hover transition-colors"
                >
                  <User size={15} className="text-muted" />
                  Mon compte
                </button>
              </div>

              <div className="border-t border-line py-1.5">
                <button
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-hover transition-colors"
                >
                  <LogOut size={15} />
                  Se déconnecter
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
