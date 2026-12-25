"use client";

import { useState, useEffect } from "react";
import {
  BarChart2,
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
  AlertCircle,
} from "lucide-react";

interface ServerItem {
  id: string;
  name: string;
  status: string;
  provider: string;
  region: string;
  ram_gb: number;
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

function ProgressBar({ value, color }: { value: number; color: string }) {
  const percentage = Math.min(100, Math.max(0, value));
  return (
    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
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
    critical: "bg-red-50 border-red-200 text-red-700",
    warning: "bg-amber-50 border-amber-200 text-amber-700",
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
  if (Math.abs(diff) < 0.5) return <Minus size={14} className="text-blue-200/40" />;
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
      // Handle nested response: {data: {data: [...], meta: {}}} or {data: [...]}
      const raw = json?.data ?? json;
      const data = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : []) as Metric[];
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
      // Guard: prev must be an array
      setMetrics((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        return [data, ...list.filter((m) => m.id !== data.id)];
      });
    } catch {
      // silent fail on auto-refresh
    }
  }

  useEffect(() => {
    if (selectedServer) {
      const timer = window.setTimeout(() => {
        void fetchMetrics(selectedServer, timeRange);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  // Les appels sont volontairement différés pour éviter une mise à jour synchrone dans l'effet.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedServer, timeRange]);

  useEffect(() => {
    if (!autoRefresh || !selectedServer) return;
    const interval = setInterval(() => {
      fetchLatest(selectedServer);
    }, 30000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh, selectedServer]);

  const currentServer = servers.find((s) => s.id === selectedServer);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#0a2550]/90 px-6 py-5 backdrop-blur-sm">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">
            Monitoring
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-white">
            Métriques & Performance
          </h1>
          <p className="mt-1 text-sm text-blue-200/60">
            Visualisation en temps réel des performances de vos serveurs
          </p>
        </div>
      </div>

      {/* Global Metrics Summary */}
      {globalMetrics && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-blue-200/60">Serveurs actifs</p>
                <p className="mt-1.5 text-3xl font-bold text-white">
                  {globalMetrics.running_servers}
                  <span className="text-lg text-blue-200/40">/{globalMetrics.total_servers}</span>
                </p>
              </div>
              <Server size={18} className="text-blue-600" />
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-blue-200/60">
              <Activity size={12} />
              En ligne
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-blue-200/60">CPU moyen</p>
                <p className="mt-1.5 text-3xl font-bold text-white">
                  {globalMetrics.avg_cpu?.toFixed(1) ?? "—"}
                  <span className="text-lg text-blue-200/40">%</span>
                </p>
              </div>
              <Cpu size={18} className="text-indigo-600" />
            </div>
            <div className="mt-3">
              <ProgressBar value={globalMetrics.avg_cpu ?? 0} color="bg-indigo-500" />
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-blue-200/60">RAM moyenne</p>
                <p className="mt-1.5 text-3xl font-bold text-white">
                  {globalMetrics.avg_ram?.toFixed(1) ?? "—"}
                  <span className="text-lg text-blue-200/40">%</span>
                </p>
              </div>
              <Activity size={18} className="text-emerald-600" />
            </div>
            <div className="mt-3">
              <ProgressBar value={globalMetrics.avg_ram ?? 0} color="bg-emerald-500" />
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-blue-200/60">Alertes actives</p>
                <p className="mt-1.5 text-3xl font-bold text-white">
                  {globalMetrics.total_alerts ?? 0}
                </p>
              </div>
              <AlertCircle size={18} className="text-orange-600" />
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-blue-200/60">
              <Activity size={12} />
              En cours
            </div>
          </div>
        </div>
      )}

      {/* Server Selector & Controls */}
      <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-64">
            <label className="block text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-2">
              Sélectionner un serveur
            </label>
            <div className="relative">
              <select
                value={selectedServer}
                onChange={(e) => setSelectedServer(e.target.value)}
                className="w-full appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-4 pr-10 py-2.5 text-sm text-white outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition-all cursor-pointer"
              >
                <option value="">Choisir un serveur...</option>
                {servers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.provider} · {s.region})
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/40" />
            </div>
          </div>

          {selectedServer && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-2">
                  Période
                </label>
                <div className="flex gap-2">
                  {(["1h", "6h", "24h", "7d"] as TimeRange[]).map((range) => (
                    <button
                      key={range}
                      onClick={() => setTimeRange(range)}
                      className={`rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
                        timeRange === range
                          ? "border-blue-500 bg-blue-50 text-blue-700"
                          : "border-white/15 bg-[#0a2550]/90 text-blue-200/70 hover:bg-white/5"
                      }`}
                    >
                      {TIME_RANGE_LABELS[range]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-2">
                  Actualisation
                </label>
                <button
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
                    autoRefresh
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-white/15 bg-[#0a2550]/90 text-blue-200/70 hover:bg-white/5"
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
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center rounded-2xl border border-white/15 bg-[#0a2550]/90 py-16 shadow-sm">
          <div className="flex flex-col items-center gap-3">
            <RefreshCw size={28} className="animate-spin text-blue-500" />
            <p className="text-sm text-blue-200/60">Chargement des métriques...</p>
          </div>
        </div>
      )}

      {/* No Server Selected */}
      {!selectedServer && !loading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-[#0a2550]/90 py-20 shadow-sm">
          <BarChart2 size={48} className="mb-4 text-slate-300" />
          <p className="text-base font-medium text-blue-200/70">
            Sélectionnez un serveur pour voir ses métriques
          </p>
          <p className="mt-1 text-sm text-blue-200/40">
            Choisissez un serveur dans la liste ci-dessus
          </p>
        </div>
      )}

      {/* Metrics Display */}
      {selectedServer && !loading && latestMetric && (
        <>
          {/* Current Metrics Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <Cpu size={20} className="text-blue-600" />
                <h3 className="text-sm font-semibold text-blue-200/80">CPU</h3>
              </div>
              <p className="text-3xl font-bold text-white mb-3">
                {latestMetric.cpu_percent.toFixed(1)}
                <span className="text-lg text-blue-200/40">%</span>
              </p>
              <ProgressBar value={latestMetric.cpu_percent} color="bg-blue-500" />
              <div className="mt-3 flex items-center gap-2">
                {metrics.length > 1 && (
                  <TrendIcon current={latestMetric.cpu_percent} previous={metrics[1]?.cpu_percent ?? 0} />
                )}
                <MetricBadge
                  value={latestMetric.cpu_percent}
                  label="utilisation"
                  color="bg-blue-50 border-blue-200 text-blue-700"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <Activity size={20} className="text-indigo-600" />
                <h3 className="text-sm font-semibold text-blue-200/80">RAM</h3>
              </div>
              <p className="text-3xl font-bold text-white mb-1">
                {latestMetric.ram_percent.toFixed(1)}
                <span className="text-lg text-blue-200/40">%</span>
              </p>
              {currentServer?.ram_gb && (
                <p className="text-sm text-blue-200/50 mb-3">
                  {((latestMetric.ram_percent / 100) * currentServer.ram_gb).toFixed(1)} GB
                  <span className="text-blue-200/30"> / {currentServer.ram_gb} GB</span>
                </p>
              )}
              <ProgressBar value={latestMetric.ram_percent} color="bg-indigo-500" />
              <div className="mt-3 flex items-center gap-2">
                {metrics.length > 1 && (
                  <TrendIcon current={latestMetric.ram_percent} previous={metrics[1]?.ram_percent ?? 0} />
                )}
                <MetricBadge
                  value={latestMetric.ram_percent}
                  label="mémoire"
                  color="bg-indigo-50 border-indigo-200 text-indigo-700"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <HardDrive size={20} className="text-emerald-600" />
                <h3 className="text-sm font-semibold text-blue-200/80">Disque</h3>
              </div>
              <p className="text-3xl font-bold text-white mb-3">
                {latestMetric.disk_percent.toFixed(1)}
                <span className="text-lg text-blue-200/40">%</span>
              </p>
              <ProgressBar value={latestMetric.disk_percent} color="bg-emerald-500" />
              <div className="mt-3 flex items-center gap-2">
                {metrics.length > 1 && (
                  <TrendIcon current={latestMetric.disk_percent} previous={metrics[1]?.disk_percent ?? 0} />
                )}
                <MetricBadge
                  value={latestMetric.disk_percent}
                  label="stockage"
                  color="bg-emerald-50 border-emerald-200 text-emerald-700"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <Network size={20} className="text-orange-600" />
                <h3 className="text-sm font-semibold text-blue-200/80">Réseau</h3>
              </div>
              <div className="mb-3">
                <p className="text-sm text-blue-200/70">↓ {latestMetric.network_in_kbps.toFixed(0)} kbps</p>
                <p className="text-sm text-blue-200/70">↑ {latestMetric.network_out_kbps.toFixed(0)} kbps</p>
              </div>
              <div className="space-y-1.5">
                <ProgressBar value={(latestMetric.network_in_kbps / 1024) * 10} color="bg-orange-500" />
                <ProgressBar value={(latestMetric.network_out_kbps / 1024) * 10} color="bg-orange-400" />
              </div>
            </div>
          </div>

          {/* Historical Data */}
          <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <BarChart2 size={18} className="text-blue-600" />
                <h2 className="text-base font-semibold text-white">Historique des métriques</h2>
                <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                  {metrics.length} points
                </span>
              </div>
              {currentServer && (
                <div className="text-right">
                  <p className="text-sm font-medium text-white">{currentServer.name}</p>
                  <p className="text-xs text-blue-200/40">
                    {currentServer.provider} · {currentServer.region}
                  </p>
                </div>
              )}
            </div>

            {metrics.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-blue-200/40">
                <BarChart2 size={36} className="mb-3 opacity-30" />
                <p className="text-sm">Aucune métrique disponible pour cette période</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {metrics.slice(0, 20).map((m, idx) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-white/15 bg-white/5 p-4 hover:bg-white/8 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 text-xs text-blue-200/60">
                        <Activity size={12} />
                        {new Date(m.recorded_at).toLocaleString("fr-FR")}
                      </div>
                      {idx === 0 && (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          Dernière
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                      <div>
                        <p className="text-xs text-blue-200/60 mb-1">CPU</p>
                        <div className="flex items-center gap-2">
                          <ProgressBar value={m.cpu_percent} color="bg-blue-500" />
                          <span className="text-xs font-medium text-white w-12 text-right">
                            {m.cpu_percent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-blue-200/60 mb-1">RAM</p>
                        <div className="flex items-center gap-2">
                          <ProgressBar value={m.ram_percent} color="bg-indigo-500" />
                          <span className="text-xs font-medium text-white w-20 text-right">
                            {m.ram_percent.toFixed(1)}%
                            {currentServer?.ram_gb && (
                              <span className="block text-blue-200/40 text-[10px]">
                                {((m.ram_percent / 100) * currentServer.ram_gb).toFixed(1)} GB
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-blue-200/60 mb-1">Disque</p>
                        <div className="flex items-center gap-2">
                          <ProgressBar value={m.disk_percent} color="bg-emerald-500" />
                          <span className="text-xs font-medium text-white w-12 text-right">
                            {m.disk_percent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-blue-200/60 mb-1">Réseau</p>
                        <div className="text-xs text-white">
                          <div>↓ {m.network_in_kbps.toFixed(0)} kbps</div>
                          <div>↑ {m.network_out_kbps.toFixed(0)} kbps</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 border-t border-white/15 pt-4 text-center text-xs text-blue-200/40">
              Affichage des {Math.min(20, metrics.length)} dernières mesures sur {TIME_RANGE_LABELS[timeRange]}
            </div>
          </div>
        </>
      )}

      {/* No Metrics for Selected Server */}
      {selectedServer && !loading && !latestMetric && metrics.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-[#0a2550]/90 py-16 shadow-sm">
          <AlertCircle size={48} className="mb-4 text-orange-300" />
          <p className="text-base font-medium text-blue-200/70">
            Aucune métrique disponible pour ce serveur
          </p>
          <p className="mt-1 text-sm text-blue-200/40">
            Les données de monitoring n&apos;ont pas encore été collectées
          </p>
        </div>
      )}
    </div>
  );
}
