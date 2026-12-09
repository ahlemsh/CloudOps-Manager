import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import Link from "next/link";
import {
  Server,
  AppWindow,
  Bell,
  FolderKanban,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Activity,
  CircleCheck,
  TriangleAlert,
  CircleX,
  Clock,
} from "lucide-react";
import QuickActions from "./quick-actions";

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
    RUNNING:      { label: "En ligne",     cls: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/30", dot: "bg-emerald-500 dark:bg-emerald-400" },
    STOPPED:      { label: "Arrêté",       cls: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/20 dark:text-slate-300 dark:border-slate-400/30",             dot: "bg-slate-400" },
    MAINTENANCE:  { label: "Maintenance",  cls: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30",             dot: "bg-amber-500 dark:bg-amber-400" },
    TERMINATED:   { label: "Terminé",      cls: "bg-red-100 text-red-800 border-red-300 dark:bg-red-500/20 dark:text-red-200 dark:border-red-400/30",                         dot: "bg-red-500 dark:bg-red-400" },
    PROVISIONING: { label: "Provisioning", cls: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-400/30",                   dot: "bg-blue-500 dark:bg-blue-400" },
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
    CRITICAL: { icon: <CircleX size={13} />,       cls: "bg-red-100 text-red-800 border-red-300 dark:bg-red-500/20 dark:text-red-200 dark:border-red-400/30" },
    WARNING:  { icon: <TriangleAlert size={13} />, cls: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30" },
    INFO:     { icon: <CircleCheck size={13} />,   cls: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-400/30" },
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
  if (diff < 60)   return `il y a ${diff} s`;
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
      colorCls: "bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-400/30",
    },
    {
      label: "Applications",
      value: String(summary?.applications.total ?? 0),
      sub: `${summary?.applications.running ?? 0} actives`,
      trend: (summary?.applications.running ?? 0) > 0 ? "up" : "neutral",
      icon: AppWindow,
      colorCls: "bg-indigo-100 text-indigo-700 border-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/30",
    },
    {
      label: "Alertes actives",
      value: String(summary?.alerts.active ?? 0),
      sub: `${summary?.alerts.critical ?? 0} critiques`,
      trend: (summary?.alerts.active ?? 0) > 0 ? "down" : "up",
      icon: Bell,
      colorCls: "bg-orange-100 text-orange-700 border-orange-300 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-400/30",
    },
    {
      label: "Projets",
      value: String(summary?.projects.total ?? 0),
      sub: "projets actifs",
      trend: "neutral",
      icon: FolderKanban,
      colorCls: "bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/30",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line bg-surface p-6 shadow-sm">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-500 dark:text-orange-300">
            CloudOps Manager
          </p>
          <h1 className="mt-1 text-2xl font-bold text-fg">
            Bonjour, <span className="text-blue-600 dark:text-blue-400">{firstName}</span>
          </h1>
          <p className="mt-1 text-sm text-muted">
            Voici l&apos;état de votre infrastructure en temps réel.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-sm text-muted shadow-sm">
          <Activity size={15} className="text-blue-500" />
          Données en direct
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, sub, trend, icon: Icon, colorCls }) => (
          <div key={label} className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted">{label}</p>
                <p className="mt-1.5 text-3xl font-bold text-fg">{value}</p>
              </div>
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl border ${colorCls}`}>
                <Icon size={18} />
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              {trend === "up"      && <TrendingUp   size={13} className="text-emerald-500 dark:text-emerald-400" />}
              {trend === "down"    && <TrendingDown  size={13} className="text-red-500 dark:text-red-400" />}
              {trend === "neutral" && <Activity      size={13} className="text-muted" />}
              <span className={`text-xs font-medium ${
                trend === "up"   ? "text-emerald-700 dark:text-emerald-300" :
                trend === "down" ? "text-red-700 dark:text-red-300" :
                "text-muted"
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
        <div className="lg:col-span-2 rounded-2xl border border-line bg-surface shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-line">
            <div className="flex items-center gap-2.5">
              <Server size={16} className="text-blue-500 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-fg">Serveurs</h2>
              <span className="rounded-full bg-blue-100 border border-blue-300 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-500/20 dark:border-blue-400/30 dark:text-blue-200">
                {summary?.servers.total ?? 0}
              </span>
            </div>
            <Link href="/dashboard/servers" className="flex items-center gap-1.5 text-xs font-medium text-accent-text transition-colors hover:opacity-80">
              Voir tout <ArrowRight size={13} />
            </Link>
          </div>

          {servers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted">
              <Server size={32} className="mb-3 opacity-30" />
              <p className="text-sm">Aucun serveur enregistré</p>
              <p className="text-xs mt-1 opacity-70">Ajoutez votre premier serveur pour commencer</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2">
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">Nom</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">Environnement</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">Statut</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted">Apps</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {servers.map((s) => (
                    <tr key={s.id} className="hover:bg-hover transition-colors">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-fg">{s.name}</p>
                        <p className="text-xs text-muted">{s.provider} · {s.region}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-muted">{s.environment?.name ?? "—"}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-3.5 text-sm text-muted">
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
        <div className="rounded-2xl border border-line bg-surface shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-line">
            <div className="flex items-center gap-2.5">
              <Bell size={16} className="text-orange-500 dark:text-orange-400" />
              <h2 className="text-sm font-semibold text-fg">Alertes récentes</h2>
              {(summary?.alerts.active ?? 0) > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-orange-100 text-[10px] font-bold text-orange-700 dark:bg-orange-500/20 dark:text-orange-200">
                  {summary?.alerts.active}
                </span>
              )}
            </div>
            <Link href="/dashboard/alerts" className="flex items-center gap-1.5 text-xs font-medium text-accent-text transition-colors hover:opacity-80">
              Voir tout <ArrowRight size={13} />
            </Link>
          </div>

          {alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted">
              <CircleCheck size={32} className="mb-3 text-emerald-500 dark:text-emerald-400 opacity-60" />
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Tout va bien !</p>
              <p className="text-xs mt-1 opacity-70">Aucune alerte active</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {alerts.map((a) => (
                <li key={a.id} className="px-5 py-4 hover:bg-hover transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-fg truncate">{a.server.name}</p>
                      <p className="mt-0.5 text-xs text-muted truncate">{a.alert_rule.name}</p>
                    </div>
                    <SeverityBadge severity={a.severity} />
                  </div>
                  <div className="mt-2 flex items-center gap-1 text-xs text-muted">
                    <Clock size={11} />
                    {timeAgo(a.triggered_at)}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="px-5 py-3 border-t border-line bg-surface-2">
            <p className="text-center text-xs text-muted">
              {summary?.alerts.critical ?? 0} critique(s) · {summary?.alerts.active ?? 0} active(s)
            </p>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <QuickActions />
    </div>
  );
}
