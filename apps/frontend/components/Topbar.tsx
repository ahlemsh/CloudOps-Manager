"use client";
import { useState, useEffect, useRef } from "react";
import { Search, User, LogOut, FileText, X, Menu } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useProfile } from "@/lib/useProfile";
import { sidebarStore } from "@/lib/sidebarStore";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface SearchResult {
  id: number;
  filename: string;
  snippet: string;
}

export default function Topbar() {
  const { data: session } = useSession();
  const { fullName } = useProfile();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounce recherche
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }
    const token = (session as { backendToken?: string })?.backendToken;
    if (!token) return;

    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`${API}/search?q=${encodeURIComponent(query.trim())}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((data: SearchResult[]) => {
          setResults(Array.isArray(data) ? data : []);
          setShowResults(true);
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 400);

    return () => clearTimeout(timer);
  }, [query, session]);

  // Fermer au clic extérieur
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowResults(false);
        setFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSelect(result: SearchResult) {
    setQuery("");
    setShowResults(false);
    router.push(`/dashboard/historique?id=${result.id}`);
  }

  function handleClear() {
    setQuery("");
    setResults([]);
    setShowResults(false);
    inputRef.current?.focus();
  }

  return (
    <header className="flex h-16 items-center gap-2 border-b border-slate-200 bg-white px-4 sm:px-6">
      {/* Hamburger à gauche sur mobile */}
      <button
        onClick={() => sidebarStore.set(true)}
        className="flex items-center justify-center w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-700 md:hidden shrink-0"
        aria-label="فتح القائمة"
      >
        <Menu size={20} />
      </button>

      {/* بحث */}
      <div ref={containerRef} className="relative w-full md:w-120 min-w-0" dir="rtl">
        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition-all ${
          focused ? "border-amber-400 bg-white shadow-sm" : "border-slate-200 bg-slate-50"
        }`}>
          <Search size={16} className={focused ? "text-amber-500" : "text-slate-400"} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            placeholder="بحث في القضايا..."
            className="flex-1 bg-transparent text-sm text-slate-700 placeholder:text-slate-400 outline-none"
          />
          {loading && (
            <div className="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0" />
          )}
          {query && !loading && (
            <button onClick={handleClear} className="text-slate-400 hover:text-slate-600 shrink-0">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Dropdown résultats */}
        {showResults && (
          <div className="absolute top-full mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
            {results.length === 0 ? (
              <div className="px-4 py-3 text-sm text-slate-400 text-center">
                لا توجد نتائج لـ "{query}"
              </div>
            ) : (
              <>
                <div className="px-3 py-1.5 text-xs text-slate-400 border-b border-slate-100">
                  {results.length} نتيجة
                </div>
                <ul className="max-h-72 overflow-y-auto">
                  {results.map((r) => (
                    <li key={r.id}>
                      <button
                        onClick={() => handleSelect(r)}
                        className="w-full flex items-start gap-3 px-4 py-3 hover:bg-amber-50 transition-colors text-right"
                      >
                        <FileText size={15} className="text-amber-400 mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">{r.filename}</p>
                          {r.snippet && (
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{r.snippet}</p>
                          )}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>

      {/* Logout à droite */}
      <div className="flex items-center gap-2 shrink-0 md:ml-auto">
        <div className="hidden sm:flex items-center gap-2 rounded-full bg-slate-100 px-2.5 py-1.5 sm:px-3">
          <User size={16} className="text-slate-600" />
          <span className="max-w-32 truncate text-sm font-medium text-slate-700 sm:max-w-none">
            القاضي {fullName ?? ""}
          </span>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="p-2 hover:bg-red-50 rounded-full text-red-500"
          title="تسجيل الخروج"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
