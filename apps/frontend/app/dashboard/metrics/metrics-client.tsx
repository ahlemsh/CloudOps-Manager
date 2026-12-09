"use client";

import { useState, useEffect } from "react";
import {
  ChartColumn,
  Cpu,
  HardDrive,
  Network,
  Server,
  RefreshCw,
  Activity,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  Minus,
  CircleAlert,
} from "lucide-react";

interface ServerItem {
  id: string;
  name: string;
  status: string;
  provider: string;
  region: string;
}

interface GlobalMetrics {
  total_servers: number;
  running_servers: number;
  avg_cpu: number;
  avg_ram: number;
  avg_disk: number;
  total_alerts: number;
  servers: Array<{
    server_id: string;
    server_name: string;
    latest_cpu: number;
    latest_ram: number;
    latest_disk: number;
  }>;
}

interface Metric {
  id: string;
  server_id: string;
  cpu_percent: number;
  ram_percent: number;
  disk_percent: number;
  network_in_kbps: number;
  network_out_kbps: number;
  recorded_at: string;
}

interface Props {
  servers: ServerItem[];
  globalMetrics: GlobalMetrics | null;
  token: string;
  apiBase: string;
}

type TimeRange = "1h" | "6h" | "24h" | "7d";

const TIME_RANGE_HOURS: Record<TimeRange, number> = {
  "1h": 1,
  "6h": 6,
  "24h": 24,
  "7d": 168,
};

const TIME_RANGE_LABELS: Record<TimeRange, string> = {
  "1h": "1 heure",
  "6h": "6 heures",
  "24h": "24 heures",
  "7d": "7 jours",
};

// Light + dark styles in one place
const card = "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/15 dark:bg-[#0a2550]/90";
const title = "text-slate-900 dark:text-white";
const strong = "text-slate-700 dark:text-blue-200/80";
const soft = "text-slate-600 dark:text-blue-200/70";
const label = "text-slate-500 dark:text-blue-200/60";
const faint = "text-slate-400 dark:text-blue-200/40";
const idleButton =
  "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-[#0a2550]/90 dark:text-blue-200/70 dark:hover:bg-white/5";

const blueBadge = "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-500/10 dark:border-blue-400/30 dark:text-blue-300";
const indigoBadge = "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-500/10 dark:border-indigo-400/30 dark:text-indigo-300";
const emeraldBadge = "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-400/30 dark:text-emerald-300";

function ProgressBar({ value, color }: { value: number; color: string }) {
  const percentage = Math.min(100, Math.max(0, value));
  return (
    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

function MetricBadge({ value, label, color }: { value: number; label: string; color: string }) {
  let level = "normal";
  if (value >= 90) level = "critical";
  else if (value >= 75) level = "warning";

  const bgColors: Record<string, string> = {
    critical: "bg-red-50 border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-400/30 dark:text-red-300",
    warning: "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-500/10 dark:border-amber-400/30 dark:text-amber-300",
    normal: color,
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${bgColors[level]}`}>
      {value.toFixed(1)}% {label}
    </span>
  );
}

function TrendIcon({ current, previous }: { current: number; previous: number }) {
  const diff = current - previous;
  if (Math.abs(diff) < 0.5) return <Minus size={14} className={faint} />;
  if (diff > 0) return <TrendingUp size={14} className="text-red-500" />;
  return <TrendingDown size={14} className="text-emerald-500" />;
}

export default function MetricsClient({ servers, globalMetrics, token, apiBase }: Props) {
  const [selectedServer, setSelectedServer] = useState<string>("");
  const [timeRange, setTimeRange] = useState<TimeRange>("1h");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [latestMetric, setLatestMetric] = useState<Metric | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchMetrics(serverId: string, range: TimeRange) {
    if (!serverId) return;
    setLoading(true);
    setError(null);
    try {
      const hours = TIME_RANGE_HOURS[range];
      const from = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
      const res = await fetch(`${apiBase}/servers/${serverId}/metrics?from=${from}&limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Erreur lors du chargement des métriques");
      const json = await res.json();
      const data = (json?.data ?? []) as Metric[];
      setMetrics(data);
      if (data.length > 0) setLatestMetric(data[0]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  async function fetchLatest(serverId: string) {
    if (!serverId) return;
    try {
      const res = await fetch(`${apiBase}/servers/${serverId}/metrics/latest`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const json = await res.json();
      const data = (json?.data ?? json) as Metric;
      setLatestMetric(data);
      setMetrics((prev) => [data, ...prev.filter((m) => m.id !== data.id)]);
    } catch {
      // silent fail on auto-refresh
    }
  }

  useEffect(() => {
    if (selectedServer) {
      const raf = requestAnimationFrame(() => fetchMetrics(selectedServer, timeRange));
      return () => cancelAnimationFrame(raf);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedServer, timeRange]);

  useEffect(() => {
    if (!autoRefresh || !selectedServer) return;
    const interval = setInterval(() => {
      fetchLatest(selectedServer);
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, selectedServer]);

  const currentServer = servers.find((s) => s.id === selectedServer);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className={`${card} flex flex-wrap items-center justify-between gap-4 px-6 py-5`}>
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-600 dark:text-orange-300">
            Monitoring
          </p>
          <h1 className={`mt-0.5 text-2xl font-bold ${title}`}>
            Métriques & Performance
          </h1>
          <p className={`mt-1 text-sm ${label}`}>
            Visualisation en temps réel des performances de vos serveurs
          </p>
        </div>
      </div>

      {/* Global Metrics Summary */}
      {globalMetrics && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className={`${card} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-xs font-medium ${label}`}>Serveurs actifs</p>
                <p className={`mt-1.5 text-3xl font-bold ${title}`}>
                  {globalMetrics.running_servers}
                  <span className={`text-lg ${faint}`}>/{globalMetrics.total_servers}</span>
                </p>
              </div>
              <Server size={18} className="text-blue-600 dark:text-blue-400" />
            </div>
            <div className={`mt-3 flex items-center gap-1.5 text-xs ${label}`}>
              <Activity size={12} />
              En ligne
            </div>
          </div>

          <div className={`${card} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-xs font-medium ${label}`}>CPU moyen</p>
                <p className={`mt-1.5 text-3xl font-bold ${title}`}>
                  {globalMetrics.avg_cpu?.toFixed(1) ?? "—"}
                  <span className={`text-lg ${faint}`}>%</span>
                </p>
              </div>
              <Cpu size={18} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="mt-3">
              <ProgressBar value={globalMetrics.avg_cpu ?? 0} color="bg-indigo-500" />
            </div>
          </div>

          <div className={`${card} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-xs font-medium ${label}`}>RAM moyenne</p>
                <p className={`mt-1.5 text-3xl font-bold ${title}`}>
                  {globalMetrics.avg_ram?.toFixed(1) ?? "—"}
                  <span className={`text-lg ${faint}`}>%</span>
                </p>
              </div>
              <Activity size={18} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-3">
              <ProgressBar value={globalMetrics.avg_ram ?? 0} color="bg-emerald-500" />
            </div>
          </div>

          <div className={`${card} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-xs font-medium ${label}`}>Alertes actives</p>
                <p className={`mt-1.5 text-3xl font-bold ${title}`}>
                  {globalMetrics.total_alerts ?? 0}
                </p>
              </div>
              <CircleAlert size={18} className="text-orange-600 dark:text-orange-400" />
            </div>
            <div className={`mt-3 flex items-center gap-1.5 text-xs ${label}`}>
              <Activity size={12} />
              En cours
            </div>
          </div>
        </div>
      )}

      {/* Server Selector & Controls */}
      <div className={`${card} p-5`}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-64">
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${label}`}>
              Sélectionner un serveur
            </label>
            <div className="relative">
              <select
                value={selectedServer}
                onChange={(e) => setSelectedServer(e.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white pl-4 pr-10 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition-all cursor-pointer dark:border-white/15 dark:bg-[#0a2550] dark:text-white"
              >
                <option value="">Choisir un serveur...</option>
                {servers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.provider} · {s.region})
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${faint}`} />
            </div>
          </div>

          {selectedServer && (
            <>
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${label}`}>
                  Période
                </label>
                <div className="flex gap-2">
                  {(["1h", "6h", "24h", "7d"] as TimeRange[]).map((range) => (
                    <button
                      key={range}
                      onClick={() => setTimeRange(range)}
                      className={`rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
                        timeRange === range
                          ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                          : idleButton
                      }`}
                    >
                      {TIME_RANGE_LABELS[range]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${label}`}>
                  Actualisation
                </label>
                <button
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
                    autoRefresh
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                      : idleButton
                  }`}
                >
                  <RefreshCw size={14} className={autoRefresh ? "animate-spin" : ""} />
                  {autoRefresh ? "Actif (30s)" : "Manuel"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className={`${card} flex items-center justify-center py-16`}>
          <div className="flex flex-col items-center gap-3">
            <RefreshCw size={28} className="animate-spin text-blue-500" />
            <p className={`text-sm ${label}`}>Chargement des métriques...</p>
          </div>
        </div>
      )}

      {/* No Server Selected */}
      {!selectedServer && !loading && (
        <div className={`${card} flex flex-col items-center justify-center py-20`}>
          <ChartColumn size={48} className="mb-4 text-slate-300 dark:text-white/20" />
          <p className={`text-base font-medium ${soft}`}>
            Sélectionnez un serveur pour voir ses métriques
          </p>
          <p className={`mt-1 text-sm ${faint}`}>
            Choisissez un serveur dans la liste ci-dessus
          </p>
        </div>
      )}

      {/* Metrics Display */}
      {selectedServer && !loading && latestMetric && (
        <>
          {/* Current Metrics Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className={`${card} p-5`}>
              <div className="flex items-center gap-3 mb-3">
                <Cpu size={20} className="text-blue-600 dark:text-blue-400" />
                <h3 className={`text-sm font-semibold ${strong}`}>CPU</h3>
              </div>
              <p className={`text-3xl font-bold mb-3 ${title}`}>
                {latestMetric.cpu_percent.toFixed(1)}
                <span className={`text-lg ${faint}`}>%</span>
              </p>
              <ProgressBar value={latestMetric.cpu_percent} color="bg-blue-500" />
              <div className="mt-3 flex items-center gap-2">
                {metrics.length > 1 && (
                  <TrendIcon current={latestMetric.cpu_percent} previous={metrics[1]?.cpu_percent ?? 0} />
                )}
                <MetricBadge value={latestMetric.cpu_percent} label="utilisation" color={blueBadge} />
              </div>
            </div>

            <div className={`${card} p-5`}>
              <div className="flex items-center gap-3 mb-3">
                <Activity size={20} className="text-indigo-600 dark:text-indigo-400" />
                <h3 className={`text-sm font-semibold ${strong}`}>RAM</h3>
              </div>
              <p className={`text-3xl font-bold mb-3 ${title}`}>
                {latestMetric.ram_percent.toFixed(1)}
                <span className={`text-lg ${faint}`}>%</span>
              </p>
              <ProgressBar value={latestMetric.ram_percent} color="bg-indigo-500" />
              <div className="mt-3 flex items-center gap-2">
                {metrics.length > 1 && (
                  <TrendIcon current={latestMetric.ram_percent} previous={metrics[1]?.ram_percent ?? 0} />
                )}
                <MetricBadge value={latestMetric.ram_percent} label="mémoire" color={indigoBadge} />
              </div>
            </div>

            <div className={`${card} p-5`}>
              <div className="flex items-center gap-3 mb-3">
                <HardDrive size={20} className="text-emerald-600 dark:text-emerald-400" />
                <h3 className={`text-sm font-semibold ${strong}`}>Disque</h3>
              </div>
              <p className={`text-3xl font-bold mb-3 ${title}`}>
                {latestMetric.disk_percent.toFixed(1)}
                <span className={`text-lg ${faint}`}>%</span>
              </p>
              <ProgressBar value={latestMetric.disk_percent} color="bg-emerald-500" />
              <div className="mt-3 flex items-center gap-2">
                {metrics.length > 1 && (
                  <TrendIcon current={latestMetric.disk_percent} previous={metrics[1]?.disk_percent ?? 0} />
                )}
                <MetricBadge value={latestMetric.disk_percent} label="stockage" color={emeraldBadge} />
              </div>
            </div>

            <div className={`${card} p-5`}>
              <div className="flex items-center gap-3 mb-3">
                <Network size={20} className="text-orange-600 dark:text-orange-400" />
                <h3 className={`text-sm font-semibold ${strong}`}>Réseau</h3>
              </div>
              <div className="mb-3">
                <p className={`text-sm ${soft}`}>↓ {latestMetric.network_in_kbps.toFixed(0)} kbps</p>
                <p className={`text-sm ${soft}`}>↑ {latestMetric.network_out_kbps.toFixed(0)} kbps</p>
              </div>
              <div className="space-y-1.5">
                <ProgressBar value={(latestMetric.network_in_kbps / 1024) * 10} color="bg-orange-500" />
                <ProgressBar value={(latestMetric.network_out_kbps / 1024) * 10} color="bg-orange-400" />
              </div>
            </div>
          </div>

          {/* Historical Data */}
          <div className={`${card} p-6`}>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <ChartColumn size={18} className="text-blue-600 dark:text-blue-400" />
                <h2 className={`text-base font-semibold ${title}`}>Historique des métriques</h2>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${blueBadge}`}>
                  {metrics.length} points
                </span>
              </div>
              {currentServer && (
                <div className="text-right">
                  <p className={`text-sm font-medium ${title}`}>{currentServer.name}</p>
                  <p className={`text-xs ${faint}`}>
                    {currentServer.provider} · {currentServer.region}
                  </p>
                </div>
              )}
            </div>

            {metrics.length === 0 ? (
              <div className={`flex flex-col items-center justify-center py-12 ${faint}`}>
                <ChartColumn size={36} className="mb-3 opacity-30" />
                <p className="text-sm">Aucune métrique disponible pour cette période</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {metrics.slice(0, 20).map((m, idx) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className={`flex items-center gap-2 text-xs ${label}`}>
                        <Activity size={12} />
                        {new Date(m.recorded_at).toLocaleString("fr-FR")}
                      </div>
                      {idx === 0 && (
                        <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${emeraldBadge}`}>
                          Dernière
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                      <div>
                        <p className={`text-xs mb-1 ${label}`}>CPU</p>
                        <div className="flex items-center gap-2">
                          <ProgressBar value={m.cpu_percent} color="bg-blue-500" />
                          <span className={`text-xs font-medium w-12 text-right ${title}`}>
                            {m.cpu_percent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className={`text-xs mb-1 ${label}`}>RAM</p>
                        <div className="flex items-center gap-2">
                          <ProgressBar value={m.ram_percent} color="bg-indigo-500" />
                          <span className={`text-xs font-medium w-12 text-right ${title}`}>
                            {m.ram_percent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className={`text-xs mb-1 ${label}`}>Disque</p>
                        <div className="flex items-center gap-2">
                          <ProgressBar value={m.disk_percent} color="bg-emerald-500" />
                          <span className={`text-xs font-medium w-12 text-right ${title}`}>
                            {m.disk_percent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className={`text-xs mb-1 ${label}`}>Réseau</p>
                        <div className={`text-xs ${title}`}>
                          <div>↓ {m.network_in_kbps.toFixed(0)} kbps</div>
                          <div>↑ {m.network_out_kbps.toFixed(0)} kbps</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className={`mt-4 border-t border-slate-200 pt-4 text-center text-xs dark:border-white/15 ${faint}`}>
              Affichage des {Math.min(20, metrics.length)} dernières mesures sur {TIME_RANGE_LABELS[timeRange]}
            </div>
          </div>
        </>
      )}

      {/* No Metrics for Selected Server */}
      {selectedServer && !loading && !latestMetric && metrics.length === 0 && (
        <div className={`${card} flex flex-col items-center justify-center py-16`}>
          <CircleAlert size={48} className="mb-4 text-orange-300" />
          <p className={`text-base font-medium ${soft}`}>
            Aucune métrique disponible pour ce serveur
          </p>
          <p className={`mt-1 text-sm ${faint}`}>
            Les données de monitoring n&apos;ont pas encore été collectées
          </p>
        </div>
      )}
    </div>
  );
}