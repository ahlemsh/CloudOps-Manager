"use client";

import { signOut } from "next-auth/react";

export default function DashboardActions() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
    >
      Se déconnecter
    </button>
  );
}
