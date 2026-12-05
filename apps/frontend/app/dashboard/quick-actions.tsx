"use client";

import { useRouter } from "next/navigation";
import { Server, AppWindow, Bell, FolderKanban } from "lucide-react";

export default function QuickActions() {
  const router = useRouter();

  const actions = [
    { 
      label: "Nouveau serveur", 
      path: "/dashboard/servers?create=true",
      icon: Server 
    },
    { 
      label: "Nouveau projet", 
      path: "/dashboard/projects?create=true",
      icon: FolderKanban 
    },
    { 
      label: "Déployer une appli", 
      path: "/dashboard/applications?create=true",
      icon: AppWindow 
    },
    { 
      label: "Nouvelle règle d'alerte", 
      path: "/dashboard/alerts?tab=rules&create=true",
      icon: Bell 
    },
  ];

  return (
    <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-6 shadow-sm backdrop-blur-sm">
      <h2 className="mb-4 text-sm font-semibold text-white">Actions rapides</h2>
      <div className="flex flex-wrap gap-3">
        {actions.map(({ label, path, icon: Icon }) => (
          <button
            key={label}
            onClick={() => router.push(path)}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition-all hover:from-orange-600 hover:to-orange-500 hover:shadow-xl"
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
