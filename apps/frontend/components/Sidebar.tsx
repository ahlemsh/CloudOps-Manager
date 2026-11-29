"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PlusCircle, Clock, Star, Settings, ShieldCheck, X } from "lucide-react";
import { sidebarStore } from "@/lib/sidebarStore";

const links = [
  { href: "/dashboard",                   label: "الرئيسية",          icon: Home },
  { href: "/dashboard/nouvelle-affaire",  label: "إضافة قضية جديدة", icon: PlusCircle },
  { href: "/dashboard/historique",        label: "السجل",             icon: Clock },
  { href: "/dashboard/favoris",           label: "المفضلة",           icon: Star },
  { href: "/dashboard/parametres",        label: "الإعدادات",         icon: Settings },
];

import { useProfile } from "@/lib/useProfile";

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { profile } = useProfile();

  // S'abonner au store pour répondre au bouton hamburger dans la Topbar
  useEffect(() => {
    const unsub = sidebarStore.subscribe(setOpen);
    return () => unsub();
  }, []);

  // Fermer le menu au changement de route
  useEffect(() => {
    sidebarStore.set(false);
  }, [pathname]);

  // Bloquer le scroll du body quand le drawer est ouvert
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const navLinks = links /*profile?.role === "admin"
    ? [...links, { href: "/dashboard/admin", label: "الإدارة", icon: ShieldCheck }]
    : links;
  */
  const NavLinks = () => (
    <>
      {navLinks.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
              active ? "bg-amber-500 text-white" : "text-slate-300 hover:bg-slate-700"
            }`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        );
      })}
    </>
  );

  return (
    <>
      {/* Sidebar desktop */}
      <aside
        className="hidden md:flex w-64 min-h-screen shrink-0 flex-col gap-2 bg-slate-900 px-4 py-6 text-white"
        dir="rtl"
      >
        <div className="mb-6 text-center text-xl font-bold text-amber-400">⚖️ محلل الأحكام</div>
        <NavLinks />
      </aside>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => sidebarStore.set(false)}
          aria-hidden="true"
        />
      )}

      {/* Drawer mobile — glisse depuis la droite */}
      <div
        dir="rtl"
        className={`fixed top-0 right-0 z-50 h-full w-64 bg-slate-900 text-white flex flex-col px-4 py-6 shadow-2xl transition-transform duration-300 md:hidden ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between mb-6">
          <span className="text-xl font-bold text-amber-400">⚖️ محلل الأحكام</span>
          <button
            onClick={() => sidebarStore.set(false)}
            className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400"
            aria-label="إغلاق القائمة"
          >
            <X size={20} />
          </button>
        </div>
        <nav className="flex flex-col gap-2">
          <NavLinks />
        </nav>
      </div>
    </>
  );
}
