import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import {
  Server,
  AppWindow,
  Bell,
  FolderKanban,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
} from "lucide-react";


interface DashboardSummary {
  servers: {
    total: number;
    running: number;
    stopped: number;
    statusDistribution: { status: string; count: number }[];
  };
  applications: { total: number; running: number };
  alerts: {
    active: number;
    critical: number;
    recent: {
      id: string;
      status: string;
      severity: string;
      message: string;
      triggered_at: string;
      server: { id: string; name: string };
      alert_rule: { name: string; metric_type: string };
    }[];
  };
  projects: { total: number };
}

interface ServerItem {
  id: string;
  name: string;
  provider: string;
  region: string;
  status: string;
  environment: { name: string; type: string } | null;
  _count: { applications: number };
}

interface ApiList<T> {
  data: T[];
  meta: { total: number };
}

// fetcher
async function fetchWithToken<T>(path: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(`${getApiBaseUrl(process.env.BACKEND_URL)}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as T;
  } catch {
    return null;
  }
}


function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string; dot: string }> = {
    RUNNING:      { label: "En ligne",    cls: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
    STOPPED:      { label: "Arrêté",      cls: "bg-slate-100 text-slate-500 border-slate-200",      dot: "bg-slate-400" },
    MAINTENANCE:  { label: "Maintenance", cls: "bg-amber-50 text-amber-700 border-amber-200",        dot: "bg-amber-500" },
    TERMINATED:   { label: "Terminé",     cls: "bg-red-50 text-red-600 border-red-200",              dot: "bg-red-500" },
    PROVISIONING: { label: "Provisioning",cls: "bg-blue-50 text-blue-700 border-blue-200",           dot: "bg-blue-500" },
  };
  const s = map[status] ?? map.STOPPED;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const map: Record<string, { icon: React.ReactNode; cls: string }> = {
    CRITICAL: { icon: <XCircle size={13} />,       cls: "bg-red-50 text-red-600 border-red-200" },
    WARNING:  { icon: <AlertTriangle size={13} />, cls: "bg-amber-50 text-amber-700 border-amber-200" },
    INFO:     { icon: <CheckCircle2 size={13} />,  cls: "bg-blue-50 text-blue-700 border-blue-200" },
  };
  const s = map[severity] ?? map.INFO;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${s.cls}`}>
      {s.icon}
      {severity}
    </span>
  );
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60)  return `il y a ${diff} s`;
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  return `il y a ${Math.floor(diff / 86400)} j`;
}


export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const token = session?.backendToken ?? "";
  const firstName = session?.user?.email?.split("@")[0] ?? "là";

  const [summary, serversResp] = await Promise.all([
    fetchWithToken<DashboardSummary>("/dashboard/summary", token),
    fetchWithToken<ApiList<ServerItem>>("/servers?limit=5", token),
  ]);

  const servers = serversResp?.data ?? [];
  const alerts  = summary?.alerts.recent ?? [];

  const stats = [
    {
      label: "Serveurs",
      value: String(summary?.servers.total ?? 0),
      sub: `${summary?.servers.running ?? 0} en ligne`,
      trend: (summary?.servers.running ?? 0) > 0 ? "up" : "neutral",
      icon: Server,
      color: "blue",
    },
    {
      label: "Applications",
      value: String(summary?.applications.total ?? 0),
      sub: `${summary?.applications.running ?? 0} actives`,
      trend: (summary?.applications.running ?? 0) > 0 ? "up" : "neutral",
      icon: AppWindow,
      color: "indigo",
    },
    {
      label: "Alertes actives",
      value: String(summary?.alerts.active ?? 0),
      sub: `${summary?.alerts.critical ?? 0} critiques`,
      trend: (summary?.alerts.active ?? 0) > 0 ? "down" : "up",
      icon: Bell,
      color: "orange",
    },
    {
      label: "Projets",
      value: String(summary?.projects.total ?? 0),
      sub: "projets actifs",
      trend: "neutral",
      icon: FolderKanban,
      color: "emerald",
    },
  ];

  const colorMap: Record<string, string> = {
    blue:    "bg-blue-50 text-blue-700 border-blue-100",
    indigo:  "bg-indigo-50 text-indigo-700 border-indigo-100",
    orange:  "bg-orange-50 text-orange-600 border-orange-100",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
            CloudOps Manager
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Bonjour, <span className="text-blue-700">{firstName}</span> 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Voici l'état de votre infrastructure en temps réel.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-500 shadow-sm">
          <Activity size={15} className="text-blue-500" />
          Données en direct
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, sub, trend, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-1.5 text-3xl font-bold text-slate-900">{value}</p>
              </div>
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl border ${colorMap[color]}`}>
                <Icon size={18} />
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              {trend === "up"      && <TrendingUp   size={13} className="text-emerald-500" />}
              {trend === "down"    && <TrendingDown  size={13} className="text-red-500" />}
              {trend === "neutral" && <Activity      size={13} className="text-slate-400" />}
              <span className={`text-xs font-medium ${
                trend === "up" ? "text-emerald-600" :
                trend === "down" ? "text-red-500" :
                "text-slate-400"
              }`}>
                {sub}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid gap-6 lg:grid-cols-3">

        {/* Servers */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <Server size={16} className="text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">Serveurs</h2>
              <span className="rounded-full bg-blue-50 border border-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                {summary?.servers.total ?? 0}
              </span>
            </div>
            <button className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors">
              Voir tout <ArrowRight size={13} />
            </button>
          </div>

          {servers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <Server size={32} className="mb-3 opacity-30" />
              <p className="text-sm">Aucun serveur enregistré</p>
              <p className="text-xs mt-1 opacity-70">Ajoutez votre premier serveur pour commencer</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Nom</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Environnement</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Statut</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Apps</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {servers.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-slate-800">{s.name}</p>
                        <p className="text-xs text-slate-400">{s.provider} · {s.region}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-500">
                          {s.environment?.name ?? "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-500">
                        {s._count.applications}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Alerts */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <Bell size={16} className="text-orange-500" />
              <h2 className="text-sm font-semibold text-slate-900">Alertes récentes</h2>
              {(summary?.alerts.active ?? 0) > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-orange-100 text-[10px] font-bold text-orange-600">
                  {summary?.alerts.active}
                </span>
              )}
            </div>
            <button className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors">
              Voir tout <ArrowRight size={13} />
            </button>
          </div>

          {alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <CheckCircle2 size={32} className="mb-3 text-emerald-400 opacity-60" />
              <p className="text-sm font-medium text-emerald-600">Tout va bien !</p>
              <p className="text-xs mt-1 opacity-70">Aucune alerte active</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {alerts.map((a) => (
                <li key={a.id} className="px-5 py-4 hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{a.server.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">{a.alert_rule.name}</p>
                    </div>
                    <SeverityBadge severity={a.severity} />
                  </div>
                  <div className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                    <Clock size={11} />
                    {timeAgo(a.triggered_at)}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/40">
            <p className="text-center text-xs text-slate-400">
              {summary?.alerts.critical ?? 0} critique(s) · {summary?.alerts.active ?? 0} active(s)
            </p>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Actions rapides</h2>
        <div className="flex flex-wrap gap-3">
          {[
            { label: "Nouveau serveur",    color: "bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-blue-200",    icon: Server },
            { label: "Nouveau projet",     color: "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-indigo-200", icon: FolderKanban },
            { label: "Déployer une appli", color: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",        icon: AppWindow },
            { label: "Créer une alerte",   color: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",        icon: Bell },
          ].map(({ label, color, icon: Icon }) => (
            <button
              key={label}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium shadow-sm transition-all hover:shadow-md ${color}`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
      </div>

    </div>
  );
}
