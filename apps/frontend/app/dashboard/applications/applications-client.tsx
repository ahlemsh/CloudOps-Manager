"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import {
  AppWindow, Plus, Pencil, Trash2, Search, X, ChevronDown,
  Loader2, AlertTriangle, CheckCircle2, Play, Square, RotateCw,
} from "lucide-react";

export type AppStatus = "DEPLOYING" | "RUNNING" | "STOPPED" | "FAILED" | "ROLLING_BACK";

export interface Application {
  id: string;
  name: string;
  version: string;
  status: AppStatus;
  server_id: string;
  environment_id: string;
  deployed_at: string;
  updated_at: string;
  server?: { id: string; name: string };
  environment?: { id: string; name: string };
}

interface Server {
  id: string;
  name: string;
}

interface Environment {
  id: string;
  name: string;
}

interface Props {
  initialApplications: Application[];
  token: string;
  apiBase: string;
}

const STATUS_CONFIG: Record<AppStatus, { label: string; cls: string; dot: string }> = {
  DEPLOYING: { label: "En déploiement", cls: "bg-blue-500/20 text-blue-200 border-blue-400/30", dot: "bg-blue-400" },
  RUNNING: { label: "Actif", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30", dot: "bg-emerald-400" },
  STOPPED: { label: "Arrêté", cls: "bg-slate-500/20 text-slate-300 border-slate-400/30", dot: "bg-slate-400" },
  FAILED: { label: "Échec", cls: "bg-red-500/20 text-red-200 border-red-400/30", dot: "bg-red-400" },
  ROLLING_BACK: { label: "Rollback", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30", dot: "bg-amber-400" },
};

function StatusBadge({ status }: { status: AppStatus }) {
  const { label, cls, dot } = STATUS_CONFIG[status] ?? STATUS_CONFIG.STOPPED;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-white/15 bg-gradient-to-b from-[#061a3c] to-[#082050] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-blue-200/60 hover:bg-[#0a2550]/90/10 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-white/15 bg-[#061a3c]/90 px-4 py-2.5 text-sm text-white placeholder:text-blue-200/40 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition-all";
const labelCls = "block text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-1.5";

export default function ApplicationsClient({ initialApplications, token, apiBase }: Props) {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const userRole = (session?.user as { role?: string })?.role ?? "VIEWER";
  const isAdmin = userRole === "ADMIN";
  const canModify = userRole === "ADMIN" || userRole === "DEVOPS";
  const hasOpenedModal = useRef(false);

  const [applications, setApplications] = useState<Application[]>(initialApplications);
  const [servers, setServers] = useState<Server[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AppStatus | "ALL">("ALL");
  const [serverFilter, setServerFilter] = useState<string>("ALL");
  const [envFilter, setEnvFilter] = useState<string>("ALL");

  const [showDeploy, setShowDeploy] = useState(false);
  const [showEdit, setShowEdit] = useState<Application | null>(null);
  const [showDelete, setShowDelete] = useState<Application | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [deployForm, setDeployForm] = useState({ name: "", version: "", server_id: "", environment_id: "" });
  const [editForm, setEditForm] = useState({ version: "", status: "RUNNING" as AppStatus });

  // Ouvrir le modal immédiatement si ?create=true (même si servers/environments pas encore chargés)
  useEffect(() => {
    if (!hasOpenedModal.current && searchParams.get("create") === "true" && canModify) {
      console.log("Applications - Ouverture immédiate du modal");
      setShowDeploy(true);
      hasOpenedModal.current = true;
    }
  }, [searchParams, canModify]);

  const filtered = applications.filter((app) => {
    const q = search.toLowerCase();
    const matchSearch = !q || app.name.toLowerCase().includes(q);
    const matchStatus = statusFilter === "ALL" || app.status === statusFilter;
    const matchServer = serverFilter === "ALL" || app.server_id === serverFilter;
    const matchEnv = envFilter === "ALL" || app.environment_id === envFilter;
    return matchSearch && matchStatus && matchServer && matchEnv;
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

  async function fetchServers() {
    try {
      const data = await apiFetch("/servers?limit=100", "GET");
      // Handle nested response format: {data: [], meta: {}}
      const servers = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
      setServers(servers);
    } catch {
      setServers([]);
    }
  }

  async function fetchEnvironments() {
    try {
      // 1. Load all projects
      const projectsResp = await apiFetch("/projects?limit=100", "GET");
      // Handle nested response format: {data: [], meta: {}}
      const projectList: { id: string }[] = Array.isArray(projectsResp)
        ? projectsResp
        : Array.isArray(projectsResp?.data)
        ? projectsResp.data
        : [];

      // 2. For each project, load its environments
      const allEnvs: Environment[] = [];
      await Promise.all(
        projectList.map(async (proj) => {
          try {
            const envResp = await apiFetch(`/projects/${proj.id}/environments`, "GET");
            // envResp can be a direct array or { data: [...] }
            const envs: Environment[] = Array.isArray(envResp)
              ? envResp
              : Array.isArray(envResp?.data)
              ? envResp.data
              : [];
            allEnvs.push(...envs);
          } catch {
            // ignore inaccessible projects
          }
        })
      );

      // Deduplicate by type (DEVELOPMENT, STAGING, PRODUCTION) — keep one per type
      const seen = new Set<string>();
      const unique = allEnvs.filter(e => {
        if (seen.has(e.name)) return false;
        seen.add(e.name);
        return true;
      });
      
      console.log("Applications - Environments chargés:", unique.length);
      setEnvironments(unique);
    } catch (e: unknown) {
      console.error("Failed to load environments:", e);
      setEnvironments([]);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchServers();
      void fetchEnvironments();
    }, 0);
    return () => window.clearTimeout(timer);
    // Les fonctions utilisent les paramètres immuables de cette page au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleDeploy() {
    setLoading(true);
    setError(null);
    try {
      const app = await apiFetch("/applications", "POST", {
        name: deployForm.name,
        version: deployForm.version,
        serverId: deployForm.server_id,
        environmentId: deployForm.environment_id,
      });
      setApplications((prev) => [app, ...prev]);
      setShowDeploy(false);
      setDeployForm({ name: "", version: "", server_id: "", environment_id: "" });
      notify("Application déployée avec succès");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  async function handleEdit() {
    if (!showEdit) return;
    setLoading(true);
    setError(null);
    try {
      const app = await apiFetch(`/applications/${showEdit.id}`, "PATCH", {
        version: editForm.version || undefined,
        status: editForm.status,
      });
      setApplications((prev) => prev.map((a) => (a.id === app.id ? app : a)));
      setShowEdit(null);
      notify("Application mise à jour");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickAction(app: Application, newStatus: AppStatus) {
    try {
      const updated = await apiFetch(`/applications/${app.id}`, "PATCH", { status: newStatus });
      setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
      notify(`Application ${newStatus === "RUNNING" ? "démarrée" : newStatus === "STOPPED" ? "arrêtée" : "redémarrée"}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
      setTimeout(() => setError(null), 3000);
    }
  }

  async function handleDelete() {
    if (!showDelete) return;
    setLoading(true);
    setError(null);
    try {
      await apiFetch(`/applications/${showDelete.id}`, "DELETE");
      setApplications((prev) => prev.filter((a) => a.id !== showDelete.id));
      setShowDelete(null);
      notify("Application supprimée");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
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
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">Déploiements</p>
          <h1 className="mt-0.5 text-2xl font-bold text-white">Gestion des applications</h1>
          <p className="mt-1 text-sm text-blue-200/60">
            {applications.length} application{applications.length > 1 ? "s" : ""} déployée{applications.length > 1 ? "s" : ""}
          </p>
        </div>
        {canModify && (
          <button
            onClick={() => {
              setDeployForm({ name: "", version: "", server_id: "", environment_id: "" });
              setShowDeploy(true);
              setError(null);
            }}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-orange-500 transition-all"
          >
            <Plus size={16} /> Déployer une application
          </button>
        )}
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-3">
        <div className="flex flex-1 min-w-48 items-center gap-2 rounded-xl border border-white/15 bg-[#0a2550]/90 px-3 py-2 focus-within:border-blue-400 transition-all">
          <Search size={15} className="shrink-0 text-blue-200/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom…"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-blue-200/40 outline-none"
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-blue-200/40 hover:text-white">
              <X size={13} />
            </button>
          )}
        </div>

        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AppStatus | "ALL")}
            className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
          >
            <option value="ALL" className="bg-[#061a3c]">Tous les statuts</option>
            <option value="DEPLOYING" className="bg-[#061a3c]">En déploiement</option>
            <option value="RUNNING" className="bg-[#061a3c]">Actif</option>
            <option value="STOPPED" className="bg-[#061a3c]">Arrêté</option>
            <option value="FAILED" className="bg-[#061a3c]">Échec</option>
            <option value="ROLLING_BACK" className="bg-[#061a3c]">Rollback</option>
          </select>
          <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
        </div>

        <div className="relative">
          <select
            value={serverFilter}
            onChange={(e) => setServerFilter(e.target.value)}
            className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
          >
            <option value="ALL" className="bg-[#061a3c]">Tous les serveurs</option>
            {servers.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#061a3c]">
                {s.name}
              </option>
            ))}
          </select>
          <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
        </div>

        <div className="relative">
          <select
            value={envFilter}
            onChange={(e) => setEnvFilter(e.target.value)}
            className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
          >
            <option value="ALL" className="bg-[#061a3c]">Tous les environnements</option>
            {environments.map((env) => (
              <option key={env.id} value={env.id} className="bg-[#061a3c]">
                {env.name}
              </option>
            ))}
          </select>
          <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
        </div>
      </div>

      {/* Tableau */}
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0a2550]/90 shadow-sm">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-blue-200/40">
            <AppWindow size={36} className="mb-3 opacity-30" />
            <p className="text-sm">Aucune application trouvée</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/5/60">
                  {["Application", "Version", "Statut", "Serveur", "Environnement", "Déployé le", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-blue-200/40">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-white/5/60 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-orange-50 border border-orange-100">
                          <AppWindow size={16} className="text-orange-600" />
                        </span>
                        <div>
                          <p className="font-medium text-white">{app.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-xs text-blue-200/60">{app.version}</span>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-5 py-4 text-blue-200/60">{app.server?.name ?? "—"}</td>
                    <td className="px-5 py-4 text-blue-200/60">{app.environment?.name ?? "—"}</td>
                    <td className="px-5 py-4 text-xs text-blue-200/40">
                      {new Date(app.deployed_at).toLocaleString("fr-FR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {canModify && app.status === "STOPPED" && (
                          <button
                            title="Démarrer"
                            onClick={() => handleQuickAction(app, "RUNNING")}
                            className="rounded-lg p-1.5 text-blue-200/40 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                          >
                            <Play size={14} />
                          </button>
                        )}
                        {canModify && app.status === "RUNNING" && (
                          <button
                            title="Arrêter"
                            onClick={() => handleQuickAction(app, "STOPPED")}
                            className="rounded-lg p-1.5 text-blue-200/40 hover:bg-white/8 hover:text-blue-200/70 transition-colors"
                          >
                            <Square size={14} />
                          </button>
                        )}
                        {canModify && app.status !== "DEPLOYING" && (
                          <button
                            title="Redémarrer"
                            onClick={() => handleQuickAction(app, "DEPLOYING")}
                            className="rounded-lg p-1.5 text-blue-200/40 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          >
                            <RotateCw size={14} />
                          </button>
                        )}
                        {canModify && (
                          <button
                            title="Modifier"
                            onClick={() => {
                              setEditForm({ version: app.version, status: app.status });
                              setShowEdit(app);
                              setError(null);
                            }}
                            className="rounded-lg p-1.5 text-blue-200/40 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            title="Supprimer"
                            onClick={() => {
                              setShowDelete(app);
                              setError(null);
                            }}
                            className="rounded-lg p-1.5 text-blue-200/40 hover:bg-red-50 hover:text-red-600 transition-colors"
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
        <div className="border-t border-white/10 bg-white/5/40 px-5 py-3 text-xs text-blue-200/40">
          {filtered.length} résultat{filtered.length > 1 ? "s" : ""} · {applications.filter((a) => a.status === "RUNNING").length}{" "}
          actif{applications.filter((a) => a.status === "RUNNING").length > 1 ? "s" : ""}
        </div>
      </div>

      {/* ── Modal Déployer ───────────────────────────────────────── */}
      {showDeploy && (
        <Modal title="Déployer une application" onClose={() => setShowDeploy(false)}>
          <div className="space-y-4">
            {error && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">{error}</p>
            )}
            <div>
              <label className={labelCls}>Nom de l&apos;application</label>
              <input
                className={inputCls}
                placeholder="mon-api"
                value={deployForm.name}
                onChange={(e) => setDeployForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Version</label>
              <input
                className={inputCls}
                placeholder="1.0.0"
                value={deployForm.version}
                onChange={(e) => setDeployForm((f) => ({ ...f, version: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Serveur</label>
              <div className="relative">
                <select
                  className={`${inputCls} pr-8 cursor-pointer`}
                  value={deployForm.server_id}
                  onChange={(e) => setDeployForm((f) => ({ ...f, server_id: e.target.value }))}
                >
                  <option value="">Sélectionner un serveur</option>
                  {servers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/40" />
              </div>
            </div>
            <div>
              <label className={labelCls}>Environnement</label>
              <div className="relative">
                <select
                  className={`${inputCls} pr-8 cursor-pointer`}
                  value={deployForm.environment_id}
                  onChange={(e) => setDeployForm((f) => ({ ...f, environment_id: e.target.value }))}
                >
                  <option value="">Sélectionner un environnement</option>
                  {environments.map((env) => (
                    <option key={env.id} value={env.id}>
                      {env.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/40" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowDeploy(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/5 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleDeploy}
                disabled={loading || !deployForm.name || !deployForm.version || !deployForm.server_id || !deployForm.environment_id}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all shadow-sm"
              >
                {loading && <Loader2 size={14} className="animate-spin" />} Déployer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Éditer ──────────────────────────────────────────── */}
      {showEdit && (
        <Modal title={`Modifier · ${showEdit.name}`} onClose={() => setShowEdit(null)}>
          <div className="space-y-4">
            {error && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">{error}</p>
            )}
            <div>
              <label className={labelCls}>Version</label>
              <input
                className={inputCls}
                placeholder="1.0.1"
                value={editForm.version}
                onChange={(e) => setEditForm((f) => ({ ...f, version: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Statut</label>
              <div className="relative">
                <select
                  className={`${inputCls} pr-8 cursor-pointer`}
                  value={editForm.status}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as AppStatus }))}
                >
                  <option value="DEPLOYING">En déploiement</option>
                  <option value="RUNNING">Actif</option>
                  <option value="STOPPED">Arrêté</option>
                  <option value="FAILED">Échec</option>
                  <option value="ROLLING_BACK">Rollback</option>
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/40" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowEdit(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/5 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleEdit}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all shadow-sm"
              >
                {loading && <Loader2 size={14} className="animate-spin" />} Enregistrer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Supprimer ───────────────────────────────────────── */}
      {showDelete && (
        <Modal title="Confirmer la suppression" onClose={() => setShowDelete(null)}>
          <div className="space-y-5">
            {error && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">{error}</p>
            )}
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <AlertTriangle size={18} className="shrink-0 text-red-500 mt-0.5" />
              <p className="text-sm text-red-700">
                Vous êtes sur le point de supprimer définitivement l&apos;application{" "}
                <strong className="text-red-900">{showDelete.name}</strong> (v{showDelete.version}). Cette action est irréversible.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDelete(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/5 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleDelete}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all shadow-sm"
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
