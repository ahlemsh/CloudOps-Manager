"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import {
  Bell, Plus, Pencil, Trash2, ChevronDown, Search, X, Loader2,
  AlertTriangle, CheckCircle2, Check, Clock, AlertCircle,
  TrendingUp, Activity, Power,
} from "lucide-react";

export type AlertSeverity = "CRITICAL" | "WARNING" | "INFO";
export type AlertStatus = "TRIGGERED" | "ACKNOWLEDGED" | "RESOLVED" | "CLOSED" | "ESCALATED";
export type MetricType = "CPU" | "RAM" | "DISK" | "NETWORK_IN" | "NETWORK_OUT";
export type AlertOperator = "GT" | "GTE" | "LT" | "LTE";

export interface Alert {
  id: string;
  status: AlertStatus;
  severity: AlertSeverity;
  message: string;
  triggered_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  server: {
    id: string;
    name: string;
  };
  alert_rule: {
    name: string;
    metric_type: MetricType;
  };
}

export interface AlertRule {
  id: string;
  name: string;
  metric_type: MetricType;
  operator: AlertOperator;
  threshold: number;
  severity: AlertSeverity;
  is_active: boolean;
  created_at: string;
  server_id?: string;
}

interface Props {
  initialAlerts: Alert[];
  initialRules: AlertRule[];
  token: string;
  apiBase: string;
}

const SEVERITY_LABELS: Record<AlertSeverity, { label: string; cls: string }> = {
  CRITICAL: { label: "Critique", cls: "bg-red-500/20 text-red-200 border-red-400/30" },
  WARNING: { label: "Attention", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" },
  INFO: { label: "Info", cls: "bg-blue-500/20 text-blue-200 border-blue-400/30" },
};

const STATUS_LABELS: Record<AlertStatus, { label: string; cls: string; icon: React.ElementType }> = {
  TRIGGERED:    { label: "Déclenchée", cls: "bg-red-500/20 text-red-200 border-red-400/30",         icon: AlertCircle },
  ESCALATED:    { label: "Escaladée",  cls: "bg-orange-500/20 text-orange-200 border-orange-400/30", icon: AlertTriangle },
  ACKNOWLEDGED: { label: "Reconnue",   cls: "bg-amber-500/20 text-amber-200 border-amber-400/30",    icon: Clock },
  RESOLVED:     { label: "Résolue",    cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30", icon: CheckCircle2 },
  CLOSED:       { label: "Fermée",     cls: "bg-slate-500/20 text-slate-300 border-slate-400/30",    icon: Check },
};

const METRIC_LABELS: Record<MetricType, string> = {
  CPU: "CPU",
  RAM: "RAM",
  DISK: "Disque",
  NETWORK_IN: "Réseau (↓)",
  NETWORK_OUT: "Réseau (↑)",
};

const OPERATOR_LABELS: Record<AlertOperator, string> = {
  GT: "Supérieur à (>)",
  GTE: "Supérieur ou égal (≥)",
  LT: "Inférieur à (<)",
  LTE: "Inférieur ou égal (≤)",
};

function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const { label, cls } = SEVERITY_LABELS[severity];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

function StatusBadge({ status }: { status: AlertStatus }) {
  const config = STATUS_LABELS[status] ?? STATUS_LABELS.TRIGGERED;
  const { label, cls, icon: Icon } = config;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <Icon size={12} />
      {label}
    </span>
  );
}

function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-2xl border border-white/15 bg-gradient-to-b from-[#061a3c] to-[#082050] shadow-2xl`}>
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-blue-200/60 hover:bg-white/10 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-white/15 bg-[#0a2550]/90 px-4 py-2.5 text-sm text-white placeholder:text-blue-200/40 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition-all";
const labelCls = "block text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-1.5";

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (seconds < 60) return `Il y a ${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `Il y a ${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Il y a ${days}j`;
}

export default function AlertsClient({ initialAlerts, initialRules, token, apiBase }: Props) {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const userRole = (session?.user as { role?: string })?.role ?? "VIEWER";
  const canModify = userRole === "ADMIN" || userRole === "DEVOPS";
  const canDelete = userRole === "ADMIN";

  // Lire le paramètre 'tab' de l'URL pour ouvrir directement l'onglet Rules
  const tabFromUrl = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<"alerts" | "rules">(
    tabFromUrl === "rules" ? "rules" : "alerts"
  );

  // Alerts state
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);
  const [alertSearch, setAlertSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<AlertStatus | "ALL">("ALL");

  // Rules state
  const [rules, setRules] = useState<AlertRule[]>(initialRules);
  const [ruleSearch, setRuleSearch] = useState("");
  const [metricFilter, setMetricFilter] = useState<MetricType | "ALL">("ALL");

  // Servers (for rule creation)
  const [servers, setServers] = useState<{ id: string; name: string }[]>([]);

  const [showCreateRule, setShowCreateRule] = useState(false);
  const [showEditRule, setShowEditRule] = useState<AlertRule | null>(null);
  const [showDeleteRule, setShowDeleteRule] = useState<AlertRule | null>(null);

  // Ouvrir automatiquement le modal de création si ?create=true
  useEffect(() => {
    if (searchParams.get("create") === "true") {
      const timer = window.setTimeout(() => setShowCreateRule(true), 0);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams]);

  // Load servers on mount
  useEffect(() => {
    fetch(`${apiBase}/servers?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(json => {
        const raw = json?.data ?? json;
        const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : []);
        setServers(list);
      })
      .catch(() => setServers([]));
  }, [apiBase, token]);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [ruleForm, setRuleForm] = useState({
    name: "",
    server_id: "",
    metric_type: "CPU" as MetricType,
    operator: "GT" as AlertOperator,
    threshold: 80,
    severity: "WARNING" as AlertSeverity,
    is_active: true,
  });
  const [loading, setLoading] = useState(false);

  const filteredAlerts = alerts.filter((a) => {
    const q = alertSearch.toLowerCase();
    const matchSearch = !q || a.server.name.toLowerCase().includes(q) || a.message.toLowerCase().includes(q);
    const matchSeverity = severityFilter === "ALL" || a.severity === severityFilter;
    const matchStatus = statusFilter === "ALL" || a.status === statusFilter;
    return matchSearch && matchSeverity && matchStatus;
  });

  const filteredRules = rules.filter((r) => {
    const q = ruleSearch.toLowerCase();
    const matchSearch = !q || r.name.toLowerCase().includes(q);
    const matchMetric = metricFilter === "ALL" || r.metric_type === metricFilter;
    return matchSearch && matchMetric;
  });

  function notify(msg: string) {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  }

  async function apiFetch(path: string, method: string, body?: object) {
    const res = await fetch(`${apiBase}${path}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (!res.ok) {
      const msg = json?.message?.message?.[0] ?? json?.message ?? "Erreur serveur";
      throw new Error(Array.isArray(msg) ? msg[0] : msg);
    }
    return json?.data ?? json;
  }

  async function handleAcknowledge(alertId: string) {
    setLoading(true); setError(null);
    try {
      const updated = await apiFetch(`/alerts/${alertId}/acknowledge`, "PATCH", {});
      // Map response back — backend includes extra fields like acknowledger
      setAlerts((prev) => prev.map((a) => a.id === alertId ? { ...a, ...updated, status: updated.status ?? "ACKNOWLEDGED" } : a));
      notify("Alerte reconnue");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); setTimeout(() => setError(null), 4000); }
    finally { setLoading(false); }
  }

  async function handleResolve(alertId: string) {
    setLoading(true); setError(null);
    try {
      const updated = await apiFetch(`/alerts/${alertId}/resolve`, "PATCH");
      setAlerts((prev) => prev.map((a) => a.id === alertId ? { ...a, ...updated, status: updated.status ?? "RESOLVED" } : a));
      notify("Alerte résolue");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); setTimeout(() => setError(null), 4000); }
    finally { setLoading(false); }
  }

  async function handleCreateRule() {
    setLoading(true); setError(null);
    try {
      const rule = await apiFetch("/alerts/rules", "POST", {
        name: ruleForm.name,
        serverId: ruleForm.server_id,
        metricType: ruleForm.metric_type,
        operator: ruleForm.operator,
        threshold: ruleForm.threshold,
        severity: ruleForm.severity,
        isActive: ruleForm.is_active,
      });
      setRules((prev) => [rule, ...prev]);
      setShowCreateRule(false);
      setRuleForm({
        name: "",
        server_id: "",
        metric_type: "CPU",
        operator: "GT",
        threshold: 80,
        severity: "WARNING",
        is_active: true,
      });
      notify("Règle créée avec succès");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleEditRule() {
    if (!showEditRule) return;
    setLoading(true); setError(null);
    try {
      const rule = await apiFetch(`/alerts/rules/${showEditRule.id}`, "PATCH", {
        name: ruleForm.name,
        metricType: ruleForm.metric_type,
        operator: ruleForm.operator,
        threshold: ruleForm.threshold,
        severity: ruleForm.severity,
        isActive: ruleForm.is_active,
      });
      setRules((prev) => prev.map((r) => r.id === rule.id ? rule : r));
      setShowEditRule(null);
      notify("Règle mise à jour");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleDeleteRule() {
    if (!showDeleteRule) return;
    setLoading(true); setError(null);
    try {
      await apiFetch(`/alerts/rules/${showDeleteRule.id}`, "DELETE");
      setRules((prev) => prev.filter((r) => r.id !== showDeleteRule.id));
      setShowDeleteRule(null);
      notify("Règle supprimée");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleToggleActive(ruleId: string, currentStatus: boolean) {
    setLoading(true); setError(null);
    try {
      const rule = await apiFetch(`/alerts/rules/${ruleId}`, "PATCH", { isActive: !currentStatus });
      setRules((prev) => prev.map((r) => r.id === ruleId ? rule : r));
      notify(rule.is_active ? "Règle activée" : "Règle désactivée");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  return (
    <div className="space-y-5">

      {/* Notifications */}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 size={15} /> {success}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-sm text-red-300">
          <AlertTriangle size={15} /> {error}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#0a2550]/90 px-6 py-5 backdrop-blur-sm">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">Monitoring</p>
          <h1 className="mt-0.5 text-2xl font-bold text-white">Alertes & Règles</h1>
          <p className="mt-1 text-sm text-blue-200/60">
            {alerts.filter(a => a.status === "TRIGGERED" || a.status === "ESCALATED").length} alerte{alerts.filter(a => a.status === "TRIGGERED" || a.status === "ESCALATED").length > 1 ? "s" : ""} active{alerts.filter(a => a.status === "TRIGGERED" || a.status === "ESCALATED").length > 1 ? "s" : ""} · {rules.filter(r => r.is_active).length} règle{rules.filter(r => r.is_active).length > 1 ? "s" : ""} active{rules.filter(r => r.is_active).length > 1 ? "s" : ""}
          </p>
        </div>
        {canModify && activeTab === "rules" && (
          <button
            onClick={() => { 
              setRuleForm({
                name: "",
                server_id: "",
                metric_type: "CPU",
                operator: "GT",
                threshold: 80,
                severity: "WARNING",
                is_active: true,
              }); 
              setShowCreateRule(true); 
              setError(null); 
            }}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-orange-500 transition-all"
          >
            <Plus size={16} /> Nouvelle règle
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 rounded-2xl border border-white/15 bg-[#0a2550]/90 p-1.5">
        <button
          onClick={() => setActiveTab("alerts")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "alerts"
              ? "bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-lg shadow-orange-500/25"
              : "text-blue-200/60 hover:bg-white/5 hover:text-white"
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Bell size={16} />
            Alertes
            {alerts.filter(a => a.status === "TRIGGERED" || a.status === "ESCALATED").length > 0 && (
              <span className="ml-1 rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                {alerts.filter(a => a.status === "TRIGGERED" || a.status === "ESCALATED").length}
              </span>
            )}
          </div>
        </button>
        <button
          onClick={() => setActiveTab("rules")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "rules"
              ? "bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-lg shadow-orange-500/25"
              : "text-blue-200/60 hover:bg-white/5 hover:text-white"
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Activity size={16} />
            Règles d&apos;alerte
          </div>
        </button>
      </div>

      {/* ═══════════════════ TAB: ALERTES ═══════════════════ */}
      {activeTab === "alerts" && (
        <>
          {/* Filtres Alertes */}
          <div className="flex flex-wrap gap-3">
            <div className="flex flex-1 min-w-48 items-center gap-2 rounded-xl border border-white/15 bg-[#0a2550]/90 px-3 py-2 focus-within:border-blue-400 transition-all">
              <Search size={15} className="shrink-0 text-blue-200/40" />
              <input
                type="text" value={alertSearch} onChange={(e) => setAlertSearch(e.target.value)}
                placeholder="Rechercher par serveur, message…"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-blue-200/40 outline-none"
              />
              {alertSearch && <button onClick={() => setAlertSearch("")} className="text-blue-200/40 hover:text-white"><X size={13} /></button>}
            </div>

            <div className="relative">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value as AlertSeverity | "ALL")}
                className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
              >
                <option value="ALL" className="bg-[#061a3c]">Toutes les sévérités</option>
                <option value="CRITICAL" className="bg-[#061a3c]">Critique</option>
                <option value="WARNING" className="bg-[#061a3c]">Attention</option>
                <option value="INFO" className="bg-[#061a3c]">Info</option>
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AlertStatus | "ALL")}
                className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
              >
                <option value="ALL" className="bg-[#061a3c]">Tous les statuts</option>
                <option value="TRIGGERED" className="bg-[#061a3c]">Déclenchée</option>
                <option value="ESCALATED" className="bg-[#061a3c]">Escaladée</option>
                <option value="ACKNOWLEDGED" className="bg-[#061a3c]">Reconnue</option>
                <option value="RESOLVED" className="bg-[#061a3c]">Résolue</option>
                <option value="CLOSED" className="bg-[#061a3c]">Fermée</option>
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
            </div>
          </div>

          {/* Tableau Alertes */}
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0a2550]/90 backdrop-blur-sm shadow-sm">
            {filteredAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-blue-200/40">
                <Bell size={36} className="mb-3 opacity-30" />
                <p className="text-sm">Aucune alerte trouvée</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#061a3c]/80">
                      {["Serveur", "Règle", "Message", "Sévérité", "Statut", "Déclenchée", "Actions"].map((h) => (
                        <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-blue-200/50">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {filteredAlerts.map((alert) => (
                      <tr key={alert.id} className="hover:bg-white/5 transition-colors group">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-500/40 to-blue-700/40 border border-blue-400/20">
                              <TrendingUp size={16} className="text-blue-200" />
                            </span>
                            <p className="font-medium text-white">{alert.server.name}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div>
                            <p className="text-sm font-medium text-white">{alert.alert_rule.name}</p>
                            <p className="text-xs text-blue-200/50">{METRIC_LABELS[alert.alert_rule.metric_type]}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4 max-w-xs">
                          <p className="text-sm text-blue-200/80 truncate">{alert.message}</p>
                        </td>
                        <td className="px-5 py-4"><SeverityBadge severity={alert.severity} /></td>
                        <td className="px-5 py-4"><StatusBadge status={alert.status} /></td>
                        <td className="px-5 py-4">
                          <p className="text-sm text-blue-200/70">{timeAgo(alert.triggered_at)}</p>
                        </td>
                        <td className="px-5 py-4">
                          {canModify && (
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {(alert.status === "TRIGGERED" || alert.status === "ESCALATED") && (
                                <button
                                  title="Reconnaître"
                                  onClick={() => handleAcknowledge(alert.id)}
                                  disabled={loading}
                                  className="rounded-lg p-1.5 text-blue-200/60 hover:bg-amber-500/20 hover:text-amber-300 transition-colors disabled:opacity-50"
                                >
                                  <Clock size={14} />
                                </button>
                              )}
                              {alert.status === "ACKNOWLEDGED" && (
                                <button
                                  title="Résoudre"
                                  onClick={() => handleResolve(alert.id)}
                                  disabled={loading}
                                  className="rounded-lg p-1.5 text-blue-200/60 hover:bg-emerald-500/20 hover:text-emerald-300 transition-colors disabled:opacity-50"
                                >
                                  <Check size={14} />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="border-t border-white/8 bg-[#061a3c]/60 px-5 py-3 text-xs text-blue-200/40">
              {filteredAlerts.length} résultat{filteredAlerts.length > 1 ? "s" : ""} · {alerts.filter(a => a.status === "TRIGGERED" || a.status === "ESCALATED").length} active{alerts.filter(a => a.status === "TRIGGERED" || a.status === "ESCALATED").length > 1 ? "s" : ""}
            </div>
          </div>
        </>
      )}

      {/* ═══════════════════ TAB: RÈGLES ═══════════════════ */}
      {activeTab === "rules" && (
        <>
          {/* Filtres Règles */}
          <div className="flex flex-wrap gap-3">
            <div className="flex flex-1 min-w-48 items-center gap-2 rounded-xl border border-white/15 bg-[#0a2550]/90 px-3 py-2 focus-within:border-blue-400 transition-all">
              <Search size={15} className="shrink-0 text-blue-200/40" />
              <input
                type="text" value={ruleSearch} onChange={(e) => setRuleSearch(e.target.value)}
                placeholder="Rechercher une règle…"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-blue-200/40 outline-none"
              />
              {ruleSearch && <button onClick={() => setRuleSearch("")} className="text-blue-200/40 hover:text-white"><X size={13} /></button>}
            </div>

            <div className="relative">
              <select
                value={metricFilter}
                onChange={(e) => setMetricFilter(e.target.value as MetricType | "ALL")}
                className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
              >
                <option value="ALL" className="bg-[#061a3c]">Toutes les métriques</option>
                <option value="CPU" className="bg-[#061a3c]">CPU</option>
                <option value="RAM" className="bg-[#061a3c]">RAM</option>
                <option value="DISK" className="bg-[#061a3c]">Disque</option>
                <option value="NETWORK_IN" className="bg-[#061a3c]">Réseau (↓)</option>
                <option value="NETWORK_OUT" className="bg-[#061a3c]">Réseau (↑)</option>
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
            </div>
          </div>

          {/* Tableau Règles */}
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0a2550]/90 backdrop-blur-sm shadow-sm">
            {filteredRules.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-blue-200/40">
                <Activity size={36} className="mb-3 opacity-30" />
                <p className="text-sm">Aucune règle trouvée</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#061a3c]/80">
                      {["Nom", "Métrique", "Condition", "Seuil", "Sévérité", "Actif", "Actions"].map((h) => (
                        <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-blue-200/50">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {filteredRules.map((rule) => (
                      <tr key={rule.id} className="hover:bg-white/5 transition-colors group">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-500/40 to-purple-700/40 border border-purple-400/20">
                              <Activity size={16} className="text-purple-200" />
                            </span>
                            <p className="font-medium text-white">{rule.name}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-sm text-blue-200/80">{METRIC_LABELS[rule.metric_type]}</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-sm text-blue-200/70">{OPERATOR_LABELS[rule.operator]}</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-sm font-semibold text-white">{rule.threshold}%</span>
                        </td>
                        <td className="px-5 py-4"><SeverityBadge severity={rule.severity} /></td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => canModify && handleToggleActive(rule.id, rule.is_active)}
                            disabled={!canModify || loading}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                              rule.is_active
                                ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 hover:bg-emerald-500/30"
                                : "bg-slate-500/20 text-slate-300 border border-slate-400/30 hover:bg-slate-500/30"
                            } ${!canModify ? "cursor-not-allowed" : "cursor-pointer"}`}
                          >
                            <Power size={12} />
                            {rule.is_active ? "Actif" : "Inactif"}
                          </button>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {canModify && (
                              <button
                                title="Modifier"
                                onClick={() => { 
                                  setRuleForm({
                                    name: rule.name,
                                    server_id: rule.server_id ?? "",
                                    metric_type: rule.metric_type,
                                    operator: rule.operator,
                                    threshold: rule.threshold,
                                    severity: rule.severity,
                                    is_active: rule.is_active,
                                  }); 
                                  setShowEditRule(rule); 
                                  setError(null); 
                                }}
                                className="rounded-lg p-1.5 text-blue-200/60 hover:bg-blue-500/20 hover:text-blue-300 transition-colors"
                              >
                                <Pencil size={14} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                title="Supprimer"
                                onClick={() => { setShowDeleteRule(rule); setError(null); }}
                                className="rounded-lg p-1.5 text-blue-200/60 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="border-t border-white/8 bg-[#061a3c]/60 px-5 py-3 text-xs text-blue-200/40">
              {filteredRules.length} résultat{filteredRules.length > 1 ? "s" : ""} · {rules.filter(r => r.is_active).length} active{rules.filter(r => r.is_active).length > 1 ? "s" : ""}
            </div>
          </div>
        </>
      )}

      {/* ── Modal Créer Règle ───────────────────────────────────────── */}
      {showCreateRule && (
        <Modal title="Nouvelle règle d'alerte" onClose={() => setShowCreateRule(false)} wide>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div>
              <label className={labelCls}>Nom de la règle</label>
              <input 
                className={inputCls} 
                placeholder="CPU élevé" 
                value={ruleForm.name} 
                onChange={e => setRuleForm(f => ({ ...f, name: e.target.value }))} 
              />
            </div>
            <div>
              <label className={labelCls}>Serveur</label>
              <div className="relative">
                <select
                  className={`${inputCls} pr-8 cursor-pointer`}
                  value={ruleForm.server_id}
                  onChange={e => setRuleForm(f => ({ ...f, server_id: e.target.value }))}
                >
                  <option value="" className="bg-[#061a3c]">Sélectionner un serveur</option>
                  {servers.map(s => (
                    <option key={s.id} value={s.id} className="bg-[#061a3c]">{s.name}</option>
                  ))}
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Métrique</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-8 cursor-pointer`} 
                    value={ruleForm.metric_type} 
                    onChange={e => setRuleForm(f => ({ ...f, metric_type: e.target.value as MetricType }))}
                  >
                    <option value="CPU" className="bg-[#061a3c]">CPU</option>
                    <option value="RAM" className="bg-[#061a3c]">RAM</option>
                    <option value="DISK" className="bg-[#061a3c]">Disque</option>
                    <option value="NETWORK_IN" className="bg-[#061a3c]">Réseau (↓)</option>
                    <option value="NETWORK_OUT" className="bg-[#061a3c]">Réseau (↑)</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
              <div>
                <label className={labelCls}>Opérateur</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-8 cursor-pointer`} 
                    value={ruleForm.operator} 
                    onChange={e => setRuleForm(f => ({ ...f, operator: e.target.value as AlertOperator }))}
                  >
                    <option value="GT" className="bg-[#061a3c]">Supérieur à (&gt;)</option>
                    <option value="GTE" className="bg-[#061a3c]">Supérieur ou égal (≥)</option>
                    <option value="LT" className="bg-[#061a3c]">Inférieur à (&lt;)</option>
                    <option value="LTE" className="bg-[#061a3c]">Inférieur ou égal (≤)</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
            </div>
            <div>
              <label className={labelCls}>Seuil (%)</label>
              <input 
                type="number" 
                min="0" 
                max="100" 
                className={inputCls} 
                value={ruleForm.threshold} 
                onChange={e => setRuleForm(f => ({ ...f, threshold: parseFloat(e.target.value) || 0 }))} 
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Sévérité</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-8 cursor-pointer`} 
                    value={ruleForm.severity} 
                    onChange={e => setRuleForm(f => ({ ...f, severity: e.target.value as AlertSeverity }))}
                  >
                    <option value="INFO" className="bg-[#061a3c]">Info</option>
                    <option value="WARNING" className="bg-[#061a3c]">Attention</option>
                    <option value="CRITICAL" className="bg-[#061a3c]">Critique</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
              <div>
                <label className={labelCls}>État initial</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-8 cursor-pointer`} 
                    value={ruleForm.is_active ? "true" : "false"} 
                    onChange={e => setRuleForm(f => ({ ...f, is_active: e.target.value === "true" }))}
                  >
                    <option value="true" className="bg-[#061a3c]">Actif</option>
                    <option value="false" className="bg-[#061a3c]">Inactif</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setShowCreateRule(false)} 
                className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors"
              >
                Annuler
              </button>
              <button 
                onClick={handleCreateRule} 
                disabled={loading || !ruleForm.name || !ruleForm.server_id} 
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
              >
                {loading && <Loader2 size={14} className="animate-spin" />} Créer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Éditer Règle ──────────────────────────────────────── */}
      {showEditRule && (
        <Modal title={`Modifier · ${showEditRule.name}`} onClose={() => setShowEditRule(null)} wide>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div>
              <label className={labelCls}>Nom de la règle</label>
              <input 
                className={inputCls} 
                value={ruleForm.name} 
                onChange={e => setRuleForm(f => ({ ...f, name: e.target.value }))} 
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Métrique</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-8 cursor-pointer`} 
                    value={ruleForm.metric_type} 
                    onChange={e => setRuleForm(f => ({ ...f, metric_type: e.target.value as MetricType }))}
                  >
                    <option value="CPU" className="bg-[#061a3c]">CPU</option>
                    <option value="RAM" className="bg-[#061a3c]">RAM</option>
                    <option value="DISK" className="bg-[#061a3c]">Disque</option>
                    <option value="NETWORK_IN" className="bg-[#061a3c]">Réseau (↓)</option>
                    <option value="NETWORK_OUT" className="bg-[#061a3c]">Réseau (↑)</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
              <div>
                <label className={labelCls}>Opérateur</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-8 cursor-pointer`} 
                    value={ruleForm.operator} 
                    onChange={e => setRuleForm(f => ({ ...f, operator: e.target.value as AlertOperator }))}
                  >
                    <option value="GT" className="bg-[#061a3c]">Supérieur à (&gt;)</option>
                    <option value="GTE" className="bg-[#061a3c]">Supérieur ou égal (≥)</option>
                    <option value="LT" className="bg-[#061a3c]">Inférieur à (&lt;)</option>
                    <option value="LTE" className="bg-[#061a3c]">Inférieur ou égal (≤)</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
            </div>
            <div>
              <label className={labelCls}>Seuil (%)</label>
              <input 
                type="number" 
                min="0" 
                max="100" 
                className={inputCls} 
                value={ruleForm.threshold} 
                onChange={e => setRuleForm(f => ({ ...f, threshold: parseFloat(e.target.value) || 0 }))} 
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Sévérité</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-8 cursor-pointer`} 
                    value={ruleForm.severity} 
                    onChange={e => setRuleForm(f => ({ ...f, severity: e.target.value as AlertSeverity }))}
                  >
                    <option value="INFO" className="bg-[#061a3c]">Info</option>
                    <option value="WARNING" className="bg-[#061a3c]">Attention</option>
                    <option value="CRITICAL" className="bg-[#061a3c]">Critique</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
              <div>
                <label className={labelCls}>État</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-8 cursor-pointer`} 
                    value={ruleForm.is_active ? "true" : "false"} 
                    onChange={e => setRuleForm(f => ({ ...f, is_active: e.target.value === "true" }))}
                  >
                    <option value="true" className="bg-[#061a3c]">Actif</option>
                    <option value="false" className="bg-[#061a3c]">Inactif</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setShowEditRule(null)} 
                className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors"
              >
                Annuler
              </button>
              <button 
                onClick={handleEditRule} 
                disabled={loading || !ruleForm.name} 
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
              >
                {loading && <Loader2 size={14} className="animate-spin" />} Enregistrer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Supprimer Règle ───────────────────────────────────────── */}
      {showDeleteRule && (
        <Modal title="Confirmer la suppression" onClose={() => setShowDeleteRule(null)}>
          <div className="space-y-5">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-500/10 p-4">
              <AlertTriangle size={18} className="shrink-0 text-red-400 mt-0.5" />
              <p className="text-sm text-red-200">
                Vous êtes sur le point de supprimer définitivement la règle d&apos;alerte{" "}
                <strong className="text-white">{showDeleteRule.name}</strong>.
                Cette action est irréversible.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowDeleteRule(null)} 
                className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors"
              >
                Annuler
              </button>
              <button 
                onClick={handleDeleteRule} 
                disabled={loading} 
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
              >
                {loading && <Loader2 size={14} className="animate-spin" />} Supprimer
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
