"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import {
  Bell, Plus, Pencil, Trash2, ChevronDown, Search, X, LoaderCircle,
  TriangleAlert, CircleCheck, Check, Clock, CircleAlert,
  TrendingUp, Activity, Power,
} from "lucide-react";

export type AlertSeverity = "CRITICAL" | "WARNING" | "INFO";
export type AlertStatus = "ACTIVE" | "ACKNOWLEDGED" | "RESOLVED";
export type MetricType = "CPU" | "RAM" | "DISK" | "NETWORK_IN" | "NETWORK_OUT";
export type Condition = "GREATER_THAN" | "LESS_THAN" | "EQUALS";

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
  condition: Condition;
  threshold: number;
  severity: AlertSeverity;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
}

interface Props {
  initialAlerts: Alert[];
  initialRules: AlertRule[];
  token: string;
  apiBase: string;
}

interface RuleFormState {
  name: string;
  metric_type: MetricType;
  condition: Condition;
  threshold: number;
  severity: AlertSeverity;
  duration_minutes: number;
  is_active: boolean;
}

const EMPTY_RULE_FORM: RuleFormState = {
  name: "",
  metric_type: "CPU",
  condition: "GREATER_THAN",
  threshold: 80,
  severity: "WARNING",
  duration_minutes: 5,
  is_active: true,
};

// Light + dark styles in one place
const card = "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/15 dark:bg-[#0a2550]/90";
const title = "text-slate-900 dark:text-white";
const strong = "text-slate-700 dark:text-blue-200/80";
const soft = "text-slate-600 dark:text-blue-200/70";
const label = "text-slate-500 dark:text-blue-200/60";
const faint = "text-slate-400 dark:text-blue-200/40";

const selectCls =
  "appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 transition-all cursor-pointer dark:border-white/15 dark:bg-[#0a2550]/90 dark:text-white";
const opt = "bg-white text-slate-900 dark:bg-[#061a3c] dark:text-white";
const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition-all dark:border-white/15 dark:bg-[#0a2550]/90 dark:text-white dark:placeholder:text-blue-200/40";
const labelCls = `block text-xs font-semibold uppercase tracking-wider mb-1.5 ${label}`;
const searchBox =
  "flex flex-1 min-w-48 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-blue-400 transition-all dark:border-white/15 dark:bg-[#0a2550]/90";
const searchInput =
  "flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none dark:text-white dark:placeholder:text-blue-200/40";
const clearBtn = "text-slate-400 hover:text-slate-900 dark:text-blue-200/40 dark:hover:text-white";
const theadRow = "border-b border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-[#061a3c]/80";
const tbody = "divide-y divide-slate-100 dark:divide-white/10";
const rowCls = "group transition-colors hover:bg-slate-50 dark:hover:bg-white/5";
const tableFooter =
  "border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-400 dark:border-white/10 dark:bg-[#061a3c]/60 dark:text-blue-200/40";
const iconBtn = "rounded-lg p-1.5 text-slate-500 transition-colors dark:text-blue-200/60";
const cancelBtn =
  "rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/15 dark:text-blue-200/70 dark:hover:bg-white/10";
const errBox =
  "rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-300";
const idleTab = "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-blue-200/60 dark:hover:bg-white/5 dark:hover:text-white";

const SEVERITY_LABELS: Record<AlertSeverity, { label: string; cls: string }> = {
  CRITICAL: { label: "Critique", cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-200 dark:border-red-400/30" },
  WARNING: { label: "Attention", cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30" },
  INFO: { label: "Info", cls: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-400/30" },
};

const STATUS_LABELS: Record<AlertStatus, { label: string; cls: string; icon: React.ElementType }> = {
  ACTIVE: { label: "Active", cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-200 dark:border-red-400/30", icon: CircleAlert },
  ACKNOWLEDGED: { label: "Reconnue", cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30", icon: Clock },
  RESOLVED: { label: "Résolue", cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/30", icon: CircleCheck },
};

const METRIC_LABELS: Record<MetricType, string> = {
  CPU: "CPU",
  RAM: "RAM",
  DISK: "Disque",
  NETWORK_IN: "Réseau (↓)",
  NETWORK_OUT: "Réseau (↑)",
};

const CONDITION_LABELS: Record<Condition, string> = {
  GREATER_THAN: "Supérieur à",
  LESS_THAN: "Inférieur à",
  EQUALS: "Égal à",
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
  const { label, cls, icon: Icon } = STATUS_LABELS[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <Icon size={12} />
      {label}
    </span>
  );
}

function Modal({ title: heading, onClose, children, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm dark:bg-black/60" onClick={onClose} />
      <div
        className={`relative w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-gradient-to-b dark:from-[#061a3c] dark:to-[#082050]`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-white/10">
          <h3 className={`text-base font-semibold ${title}`}>{heading}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-blue-200/60 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

function RuleFields({
  form,
  setForm,
  placeholder,
  stateLabel,
}: {
  form: RuleFormState;
  setForm: React.Dispatch<React.SetStateAction<RuleFormState>>;
  placeholder?: string;
  stateLabel: string;
}) {
  return (
    <>
      <div>
        <label className={labelCls}>Nom de la règle</label>
        <input
          className={inputCls}
          placeholder={placeholder}
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Métrique</label>
          <div className="relative">
            <select
              className={`${inputCls} pr-8 cursor-pointer`}
              value={form.metric_type}
              onChange={(e) => setForm((f) => ({ ...f, metric_type: e.target.value as MetricType }))}
            >
              <option value="CPU" className={opt}>CPU</option>
              <option value="RAM" className={opt}>RAM</option>
              <option value="DISK" className={opt}>Disque</option>
              <option value="NETWORK_IN" className={opt}>Réseau (↓)</option>
              <option value="NETWORK_OUT" className={opt}>Réseau (↑)</option>
            </select>
            <ChevronDown size={13} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${faint}`} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Condition</label>
          <div className="relative">
            <select
              className={`${inputCls} pr-8 cursor-pointer`}
              value={form.condition}
              onChange={(e) => setForm((f) => ({ ...f, condition: e.target.value as Condition }))}
            >
              <option value="GREATER_THAN" className={opt}>Supérieur à</option>
              <option value="LESS_THAN" className={opt}>Inférieur à</option>
              <option value="EQUALS" className={opt}>Égal à</option>
            </select>
            <ChevronDown size={13} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${faint}`} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Seuil (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            className={inputCls}
            value={form.threshold}
            onChange={(e) => setForm((f) => ({ ...f, threshold: parseFloat(e.target.value) || 0 }))}
          />
        </div>
        <div>
          <label className={labelCls}>Durée (minutes)</label>
          <input
            type="number"
            min="1"
            className={inputCls}
            value={form.duration_minutes}
            onChange={(e) => setForm((f) => ({ ...f, duration_minutes: parseInt(e.target.value) || 1 }))}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Sévérité</label>
          <div className="relative">
            <select
              className={`${inputCls} pr-8 cursor-pointer`}
              value={form.severity}
              onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value as AlertSeverity }))}
            >
              <option value="INFO" className={opt}>Info</option>
              <option value="WARNING" className={opt}>Attention</option>
              <option value="CRITICAL" className={opt}>Critique</option>
            </select>
            <ChevronDown size={13} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${faint}`} />
          </div>
        </div>
        <div>
          <label className={labelCls}>{stateLabel}</label>
          <div className="relative">
            <select
              className={`${inputCls} pr-8 cursor-pointer`}
              value={form.is_active ? "true" : "false"}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.value === "true" }))}
            >
              <option value="true" className={opt}>Actif</option>
              <option value="false" className={opt}>Inactif</option>
            </select>
            <ChevronDown size={13} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${faint}`} />
          </div>
        </div>
      </div>
    </>
  );
}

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

  const [showCreateRule, setShowCreateRule] = useState(false);
  const [showEditRule, setShowEditRule] = useState<AlertRule | null>(null);
  const [showDeleteRule, setShowDeleteRule] = useState<AlertRule | null>(null);

  // Ouvrir automatiquement le modal de création si ?create=true
  useEffect(() => {
    if (searchParams.get("create") === "true") {
      const raf = requestAnimationFrame(() => setShowCreateRule(true));
      return () => cancelAnimationFrame(raf);
    }
  }, [searchParams]);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [ruleForm, setRuleForm] = useState<RuleFormState>(EMPTY_RULE_FORM);
  const [loading, setLoading] = useState(false);

  const activeAlerts = alerts.filter((a) => a.status === "ACTIVE").length;
  const activeRules = rules.filter((r) => r.is_active).length;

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
      const updated = await apiFetch(`/alerts/${alertId}/acknowledge`, "PATCH");
      setAlerts((prev) => prev.map((a) => a.id === alertId ? updated : a));
      notify("Alerte reconnue");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleResolve(alertId: string) {
    setLoading(true); setError(null);
    try {
      const updated = await apiFetch(`/alerts/${alertId}/resolve`, "PATCH");
      setAlerts((prev) => prev.map((a) => a.id === alertId ? updated : a));
      notify("Alerte résolue");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleCreateRule() {
    setLoading(true); setError(null);
    try {
      const rule = await apiFetch("/alerts/rules", "POST", {
        name: ruleForm.name,
        metricType: ruleForm.metric_type,
        condition: ruleForm.condition,
        threshold: ruleForm.threshold,
        severity: ruleForm.severity,
        durationMinutes: ruleForm.duration_minutes,
        isActive: ruleForm.is_active,
      });
      setRules((prev) => [rule, ...prev]);
      setShowCreateRule(false);
      setRuleForm(EMPTY_RULE_FORM);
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
        condition: ruleForm.condition,
        threshold: ruleForm.threshold,
        severity: ruleForm.severity,
        durationMinutes: ruleForm.duration_minutes,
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
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
          <CircleCheck size={15} /> {success}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-300">
          <TriangleAlert size={15} /> {error}
        </div>
      )}

      {/* Header */}
      <div className={`${card} flex flex-wrap items-center justify-between gap-4 px-6 py-5`}>
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-600 dark:text-orange-300">Monitoring</p>
          <h1 className={`mt-0.5 text-2xl font-bold ${title}`}>Alertes & Règles</h1>
          <p className={`mt-1 text-sm ${label}`}>
            {activeAlerts} alerte{activeAlerts > 1 ? "s" : ""} active{activeAlerts > 1 ? "s" : ""} · {activeRules} règle{activeRules > 1 ? "s" : ""} active{activeRules > 1 ? "s" : ""}
          </p>
        </div>
        {canModify && activeTab === "rules" && (
          <button
            onClick={() => {
              setRuleForm(EMPTY_RULE_FORM);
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
      <div className={`${card} flex gap-2 p-1.5`}>
        <button
          onClick={() => setActiveTab("alerts")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "alerts"
              ? "bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-lg shadow-orange-500/25"
              : idleTab
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Bell size={16} />
            Alertes
            {activeAlerts > 0 && (
              <span className="ml-1 rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                {activeAlerts}
              </span>
            )}
          </div>
        </button>
        <button
          onClick={() => setActiveTab("rules")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "rules"
              ? "bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-lg shadow-orange-500/25"
              : idleTab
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
            <div className={searchBox}>
              <Search size={15} className={`shrink-0 ${faint}`} />
              <input
                type="text" value={alertSearch} onChange={(e) => setAlertSearch(e.target.value)}
                placeholder="Rechercher par serveur, message…"
                className={searchInput}
              />
              {alertSearch && <button onClick={() => setAlertSearch("")} className={clearBtn}><X size={13} /></button>}
            </div>

            <div className="relative">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value as AlertSeverity | "ALL")}
                className={selectCls}
              >
                <option value="ALL" className={opt}>Toutes les sévérités</option>
                <option value="CRITICAL" className={opt}>Critique</option>
                <option value="WARNING" className={opt}>Attention</option>
                <option value="INFO" className={opt}>Info</option>
              </select>
              <ChevronDown size={13} className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${faint}`} />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AlertStatus | "ALL")}
                className={selectCls}
              >
                <option value="ALL" className={opt}>Tous les statuts</option>
                <option value="ACTIVE" className={opt}>Active</option>
                <option value="ACKNOWLEDGED" className={opt}>Reconnue</option>
                <option value="RESOLVED" className={opt}>Résolue</option>
              </select>
              <ChevronDown size={13} className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${faint}`} />
            </div>
          </div>

          {/* Tableau Alertes */}
          <div className={`${card} overflow-hidden`}>
            {filteredAlerts.length === 0 ? (
              <div className={`flex flex-col items-center justify-center py-20 ${faint}`}>
                <Bell size={36} className="mb-3 opacity-30" />
                <p className="text-sm">Aucune alerte trouvée</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={theadRow}>
                      {["Serveur", "Règle", "Message", "Sévérité", "Statut", "Déclenchée", "Actions"].map((h) => (
                        <th key={h} className={`px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider ${label}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={tbody}>
                    {filteredAlerts.map((alert) => (
                      <tr key={alert.id} className={rowCls}>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-blue-200 bg-blue-50 dark:border-blue-400/20 dark:bg-blue-500/20">
                              <TrendingUp size={16} className="text-blue-600 dark:text-blue-200" />
                            </span>
                            <p className={`font-medium ${title}`}>{alert.server.name}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div>
                            <p className={`text-sm font-medium ${title}`}>{alert.alert_rule.name}</p>
                            <p className={`text-xs ${label}`}>{METRIC_LABELS[alert.alert_rule.metric_type]}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4 max-w-xs">
                          <p className={`text-sm truncate ${strong}`}>{alert.message}</p>
                        </td>
                        <td className="px-5 py-4"><SeverityBadge severity={alert.severity} /></td>
                        <td className="px-5 py-4"><StatusBadge status={alert.status} /></td>
                        <td className="px-5 py-4">
                          <p className={`text-sm ${soft}`}>{timeAgo(alert.triggered_at)}</p>
                        </td>
                        <td className="px-5 py-4">
                          {canModify && (
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {alert.status === "ACTIVE" && (
                                <button
                                  title="Reconnaître"
                                  onClick={() => handleAcknowledge(alert.id)}
                                  disabled={loading}
                                  className={`${iconBtn} hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/20 dark:hover:text-amber-300 disabled:opacity-50`}
                                >
                                  <Clock size={14} />
                                </button>
                              )}
                              {(alert.status === "ACTIVE" || alert.status === "ACKNOWLEDGED") && (
                                <button
                                  title="Résoudre"
                                  onClick={() => handleResolve(alert.id)}
                                  disabled={loading}
                                  className={`${iconBtn} hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-300 disabled:opacity-50`}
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
            <div className={tableFooter}>
              {filteredAlerts.length} résultat{filteredAlerts.length > 1 ? "s" : ""} · {activeAlerts} active{activeAlerts > 1 ? "s" : ""}
            </div>
          </div>
        </>
      )}

      {/* ═══════════════════ TAB: RÈGLES ═══════════════════ */}
      {activeTab === "rules" && (
        <>
          {/* Filtres Règles */}
          <div className="flex flex-wrap gap-3">
            <div className={searchBox}>
              <Search size={15} className={`shrink-0 ${faint}`} />
              <input
                type="text" value={ruleSearch} onChange={(e) => setRuleSearch(e.target.value)}
                placeholder="Rechercher une règle…"
                className={searchInput}
              />
              {ruleSearch && <button onClick={() => setRuleSearch("")} className={clearBtn}><X size={13} /></button>}
            </div>

            <div className="relative">
              <select
                value={metricFilter}
                onChange={(e) => setMetricFilter(e.target.value as MetricType | "ALL")}
                className={selectCls}
              >
                <option value="ALL" className={opt}>Toutes les métriques</option>
                <option value="CPU" className={opt}>CPU</option>
                <option value="RAM" className={opt}>RAM</option>
                <option value="DISK" className={opt}>Disque</option>
                <option value="NETWORK_IN" className={opt}>Réseau (↓)</option>
                <option value="NETWORK_OUT" className={opt}>Réseau (↑)</option>
              </select>
              <ChevronDown size={13} className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${faint}`} />
            </div>
          </div>

          {/* Tableau Règles */}
          <div className={`${card} overflow-hidden`}>
            {filteredRules.length === 0 ? (
              <div className={`flex flex-col items-center justify-center py-20 ${faint}`}>
                <Activity size={36} className="mb-3 opacity-30" />
                <p className="text-sm">Aucune règle trouvée</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={theadRow}>
                      {["Nom", "Métrique", "Condition", "Seuil", "Sévérité", "Actif", "Actions"].map((h) => (
                        <th key={h} className={`px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider ${label}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={tbody}>
                    {filteredRules.map((rule) => (
                      <tr key={rule.id} className={rowCls}>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-purple-200 bg-purple-50 dark:border-purple-400/20 dark:bg-purple-500/20">
                              <Activity size={16} className="text-purple-600 dark:text-purple-200" />
                            </span>
                            <p className={`font-medium ${title}`}>{rule.name}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`text-sm ${strong}`}>{METRIC_LABELS[rule.metric_type]}</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`text-sm ${soft}`}>{CONDITION_LABELS[rule.condition]}</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`text-sm font-semibold ${title}`}>{rule.threshold}%</span>
                        </td>
                        <td className="px-5 py-4"><SeverityBadge severity={rule.severity} /></td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => canModify && handleToggleActive(rule.id, rule.is_active)}
                            disabled={!canModify || loading}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                              rule.is_active
                                ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30"
                                : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-slate-400/30 dark:bg-slate-500/20 dark:text-slate-300 dark:hover:bg-slate-500/30"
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
                                    metric_type: rule.metric_type,
                                    condition: rule.condition,
                                    threshold: rule.threshold,
                                    severity: rule.severity,
                                    duration_minutes: rule.duration_minutes,
                                    is_active: rule.is_active,
                                  });
                                  setShowEditRule(rule);
                                  setError(null);
                                }}
                                className={`${iconBtn} hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-500/20 dark:hover:text-blue-300`}
                              >
                                <Pencil size={14} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                title="Supprimer"
                                onClick={() => { setShowDeleteRule(rule); setError(null); }}
                                className={`${iconBtn} hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/20 dark:hover:text-red-400`}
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
            <div className={tableFooter}>
              {filteredRules.length} résultat{filteredRules.length > 1 ? "s" : ""} · {activeRules} active{activeRules > 1 ? "s" : ""}
            </div>
          </div>
        </>
      )}

      {/* ── Modal Créer Règle ───────────────────────────────────────── */}
      {showCreateRule && (
        <Modal title="Nouvelle règle d'alerte" onClose={() => setShowCreateRule(false)} wide>
          <div className="space-y-4">
            {error && <p className={errBox}>{error}</p>}
            <RuleFields form={ruleForm} setForm={setRuleForm} placeholder="CPU élevé" stateLabel="État initial" />
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowCreateRule(false)} className={cancelBtn}>
                Annuler
              </button>
              <button
                onClick={handleCreateRule}
                disabled={loading || !ruleForm.name}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
              >
                {loading && <LoaderCircle size={14} className="animate-spin" />} Créer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Éditer Règle ──────────────────────────────────────── */}
      {showEditRule && (
        <Modal title={`Modifier · ${showEditRule.name}`} onClose={() => setShowEditRule(null)} wide>
          <div className="space-y-4">
            {error && <p className={errBox}>{error}</p>}
            <RuleFields form={ruleForm} setForm={setRuleForm} stateLabel="État" />
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowEditRule(null)} className={cancelBtn}>
                Annuler
              </button>
              <button
                onClick={handleEditRule}
                disabled={loading || !ruleForm.name}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
              >
                {loading && <LoaderCircle size={14} className="animate-spin" />} Enregistrer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Supprimer Règle ───────────────────────────────────────── */}
      {showDeleteRule && (
        <Modal title="Confirmer la suppression" onClose={() => setShowDeleteRule(null)}>
          <div className="space-y-5">
            {error && <p className={errBox}>{error}</p>}
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-400/20 dark:bg-red-500/10">
              <TriangleAlert size={18} className="mt-0.5 shrink-0 text-red-500 dark:text-red-400" />
              <p className="text-sm text-red-700 dark:text-red-200">
                Vous êtes sur le point de supprimer définitivement la règle d&apos;alerte{" "}
                <strong className={title}>{showDeleteRule.name}</strong>.
                Cette action est irréversible.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDeleteRule(null)} className={cancelBtn}>
                Annuler
              </button>
              <button
                onClick={handleDeleteRule}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
              >
                {loading && <LoaderCircle size={14} className="animate-spin" />} Supprimer
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}