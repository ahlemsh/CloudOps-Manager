import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import DashboardActions from "./dashboard-actions";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
            CloudOps Manager
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-2 text-slate-600">
            Connexion réussie{session?.user?.email ? ` : ${session.user.email}` : "."}
          </p>
        </div>
        <DashboardActions />
      </div>
    </div>
  );
}
