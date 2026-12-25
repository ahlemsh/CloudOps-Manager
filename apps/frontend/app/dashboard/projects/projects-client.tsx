"use client";

import { useState, useEffect, Fragment } from "react";
import { useSearchParams } from "next/navigation";
import {
  FolderKanban, Plus, Pencil, Trash2, ChevronDown, ChevronUp,
  Search, X, Loader2, AlertTriangle, CheckCircle2, Server,
} from "lucide-react";

export type ProjectStatus = "ACTIVE" | "ARCHIVED" | "SUSPENDED";
export type EnvironmentType = "DEVELOPMENT" | "STAGING" | "PRODUCTION";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  owner_id: string;
  created_at: string;
  updated_at: string;
  owner?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  _count?: {
    environments: number;
    members: number;
  };
}

export interface Environment {
  id: string;
  name: string;
  type: EnvironmentType;
  project_id: string;
  created_at: string;
  _count?: {
    servers: number;
  };
}

interface Props {
  initialProjects: Project[];
  token: string;
  apiBase: string;
}

const STATUS_LABELS: Record<ProjectStatus, { label: string; cls: string }> = {
  ACTIVE: { label: "Actif", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" },
  ARCHIVED: { label: "Archivé", cls: "bg-slate-500/20 text-slate-300 border-slate-400/30" },
  SUSPENDED: { label: "Suspendu", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" },
};

const ENV_TYPE_LABELS: Record<EnvironmentType, { label: string; cls: string }> = {
  DEVELOPMENT: { label: "Dev", cls: "bg-blue-500/20 text-blue-200 border-blue-400/30" },
  STAGING: { label: "Staging", cls: "bg-purple-500/20 text-purple-200 border-purple-400/30" },
  PRODUCTION: { label: "Prod", cls: "bg-red-500/20 text-red-200 border-red-400/30" },
};

function StatusBadge({ status }: { status: ProjectStatus }) {
  const { label, cls } = STATUS_LABELS[status] ?? STATUS_LABELS.ACTIVE;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

function EnvTypeBadge({ type }: { type: EnvironmentType }) {
  const { label, cls } = ENV_TYPE_LABELS[type] ?? ENV_TYPE_LABELS.DEVELOPMENT;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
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

export default function ProjectsClient({ initialProjects, token, apiBase }: Props) {
  const searchParams = useSearchParams();
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "ALL">("ALL");
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [environments, setEnvironments] = useState<Record<string, Environment[]>>({});

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<Project | null>(null);
  const [showDelete, setShowDelete] = useState<Project | null>(null);
  const [showCreateEnv, setShowCreateEnv] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({ name: "", description: "", status: "ACTIVE" as ProjectStatus });
  const [envForm, setEnvForm] = useState({ name: "", type: "DEVELOPMENT" as EnvironmentType });
  const [loading, setLoading] = useState(false);

  // Ouvrir automatiquement le modal de création si ?create=true
  useEffect(() => {
    if (searchParams.get("create") === "true") {
      const timer = window.setTimeout(() => setShowCreate(true), 0);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams]);

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q);
    const matchStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchSearch && matchStatus;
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

  async function handleCreate() {
    setLoading(true); setError(null);
    try {
      const project = await apiFetch("/projects", "POST", {
        name: form.name,
        description: form.description || undefined,
        status: form.status,
      });
      setProjects((prev) => [project, ...prev]);
      setShowCreate(false);
      setForm({ name: "", description: "", status: "ACTIVE" });
      notify("Projet créé avec succès");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleEdit() {
    if (!showEdit) return;
    setLoading(true); setError(null);
    try {
      const data: Record<string, unknown> = {};
      if (form.name) data.name = form.name;
      if (form.description) data.description = form.description;
      data.status = form.status;
      const project = await apiFetch(`/projects/${showEdit.id}`, "PATCH", data);
      setProjects((prev) => prev.map((p) => p.id === project.id ? project : p));
      setShowEdit(null);
      notify("Projet mis à jour");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleDelete() {
    if (!showDelete) return;
    setLoading(true); setError(null);
    try {
      await apiFetch(`/projects/${showDelete.id}`, "DELETE");
      setProjects((prev) => prev.filter((p) => p.id !== showDelete.id));
      setShowDelete(null);
      notify("Projet supprimé");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function loadEnvironments(projectId: string) {
    if (expandedProject === projectId) {
      setExpandedProject(null);
      return;
    }
    setExpandedProject(projectId);
    if (environments[projectId]) return;

    try {
      const envs = await apiFetch(`/projects/${projectId}/environments`, "GET");
      setEnvironments((prev) => ({ ...prev, [projectId]: envs }));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    }
  }

  async function handleCreateEnvironment() {
    if (!showCreateEnv) return;
    setLoading(true); setError(null);
    try {
      const env = await apiFetch(`/projects/${showCreateEnv.id}/environments`, "POST", {
        name: envForm.name,
        type: envForm.type,
      });
      setEnvironments((prev) => ({
        ...prev,
        [showCreateEnv.id]: [...(prev[showCreateEnv.id] ?? []), env],
      }));
      setShowCreateEnv(null);
      setEnvForm({ name: "", type: "DEVELOPMENT" });
      notify("Environnement créé");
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

      {/* Header + actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#0a2550]/90 px-6 py-5 backdrop-blur-sm">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">Gestion</p>
          <h1 className="mt-0.5 text-2xl font-bold text-white">Projets</h1>
          <p className="mt-1 text-sm text-blue-200/60">{projects.length} projet{projects.length > 1 ? "s" : ""} enregistré{projects.length > 1 ? "s" : ""}</p>
        </div>
        <button
          onClick={() => { setForm({ name: "", description: "", status: "ACTIVE" }); setShowCreate(true); setError(null); }}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-orange-500 transition-all"
        >
          <Plus size={16} /> Nouveau projet
        </button>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-3">
        <div className="flex flex-1 min-w-48 items-center gap-2 rounded-xl border border-white/15 bg-[#0a2550]/90 px-3 py-2 focus-within:border-blue-400 transition-all">
          <Search size={15} className="shrink-0 text-blue-200/40" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom…"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-blue-200/40 outline-none"
          />
          {search && <button onClick={() => setSearch("")} className="text-blue-200/40 hover:text-white"><X size={13} /></button>}
        </div>

        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | "ALL")}
            className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
          >
            <option value="ALL" className="bg-[#061a3c]">Tous les statuts</option>
            <option value="ACTIVE" className="bg-[#061a3c]">Actif</option>
            <option value="ARCHIVED" className="bg-[#061a3c]">Archivé</option>
            <option value="SUSPENDED" className="bg-[#061a3c]">Suspendu</option>
          </select>
          <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
        </div>
      </div>

      {/* Tableau */}
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0a2550]/90 backdrop-blur-sm shadow-sm">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-blue-200/40">
            <FolderKanban size={36} className="mb-3 opacity-30" />
            <p className="text-sm">Aucun projet trouvé</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-[#061a3c]/80">
                  {["", "Projet", "Statut", "Propriétaire", "Environnements", "Membres", "Actions"].map((h, idx) => (
                    <th key={`header-${idx}`} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-blue-200/50">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filtered.map((project) => (
                  <Fragment key={project.id}>
                    <tr className="hover:bg-[#0a2550]/90/5 transition-colors group">
                      <td className="px-5 py-4">
                        <button
                          onClick={() => loadEnvironments(project.id)}
                          className="text-blue-200/60 hover:text-white transition-colors"
                        >
                          {expandedProject === project.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-orange-500/40 to-orange-700/40 border border-orange-400/20">
                            <FolderKanban size={16} className="text-orange-200" />
                          </span>
                          <div>
                            <p className="font-medium text-white">{project.name}</p>
                            {project.description && <p className="text-xs text-blue-200/60">{project.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={project.status} /></td>
                      <td className="px-5 py-4">
                        {project.owner ? (
                          <div>
                            <p className="text-xs text-white">{project.owner.first_name} {project.owner.last_name}</p>
                            <p className="text-xs text-blue-200/40">{project.owner.email}</p>
                          </div>
                        ) : (
                          <span className="text-xs text-blue-200/40">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-white">{project._count?.environments ?? 0}</span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-white">{project._count?.members ?? 0}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            title="Modifier"
                            onClick={() => { setForm({ name: project.name, description: project.description ?? "", status: project.status }); setShowEdit(project); setError(null); }}
                            className="rounded-lg p-1.5 text-blue-200/60 hover:bg-blue-500/20 hover:text-blue-300 transition-colors"
                          ><Pencil size={14} /></button>
                          <button
                            title="Supprimer"
                            onClick={() => { setShowDelete(project); setError(null); }}
                            className="rounded-lg p-1.5 text-blue-200/60 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                          ><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded row for environments */}
                    {expandedProject === project.id && (
                      <tr>
                        <td colSpan={7} className="bg-[#061a3c]/60 px-5 py-4">
                          <div className="ml-10 space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-200/60">Environnements</h4>
                              <button
                                onClick={() => { setEnvForm({ name: "", type: "DEVELOPMENT" }); setShowCreateEnv(project); setError(null); }}
                                className="flex items-center gap-1.5 rounded-lg bg-blue-500/20 border border-blue-400/30 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-blue-500/30 transition-colors"
                              >
                                <Plus size={12} /> Ajouter
                              </button>
                            </div>
                            {!environments[project.id] ? (
                              <div className="flex items-center gap-2 text-blue-200/40 text-sm">
                                <Loader2 size={14} className="animate-spin" /> Chargement…
                              </div>
                            ) : environments[project.id].length === 0 ? (
                              <p className="text-sm text-blue-200/40">Aucun environnement configuré</p>
                            ) : (
                              <div className="grid gap-2">
                                {environments[project.id].map((env) => (
                                  <div key={env.id} className="flex items-center justify-between rounded-xl border border-white/15 bg-[#0a2550]/80 px-4 py-3">
                                    <div className="flex items-center gap-3">
                                      <Server size={14} className="text-blue-300" />
                                      <div>
                                        <p className="text-sm font-medium text-white">{env.name}</p>
                                        <p className="text-xs text-blue-200/60">{env._count?.servers ?? 0} serveur{(env._count?.servers ?? 0) > 1 ? "s" : ""}</p>
                                      </div>
                                    </div>
                                    <EnvTypeBadge type={env.type} />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-white/8 bg-[#061a3c]/60 px-5 py-3 text-xs text-blue-200/40">
          {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
        </div>
      </div>

      {/* ── Modal Créer Projet ────────────────────────────────────── */}
      {showCreate && (
        <Modal title="Nouveau projet" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div>
              <label className={labelCls}>Nom du projet</label>
              <input className={inputCls} placeholder="Mon Projet" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <textarea
                className={inputCls}
                placeholder="Description du projet…"
                rows={3}
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Statut</label>
              <div className="relative">
                <select className={`${inputCls} pr-8 cursor-pointer`} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}>
                  <option value="ACTIVE" className="bg-[#061a3c]">Actif</option>
                  <option value="ARCHIVED" className="bg-[#061a3c]">Archivé</option>
                  <option value="SUSPENDED" className="bg-[#061a3c]">Suspendu</option>
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowCreate(false)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-[#0a2550]/90/8 transition-colors">Annuler</button>
              <button onClick={handleCreate} disabled={loading || !form.name} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all">
                {loading && <Loader2 size={14} className="animate-spin" />} Créer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Éditer Projet ────────────────────────────────────── */}
      {showEdit && (
        <Modal title={`Modifier · ${showEdit.name}`} onClose={() => setShowEdit(null)}>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div>
              <label className={labelCls}>Nom du projet</label>
              <input className={inputCls} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <textarea
                className={inputCls}
                rows={3}
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Statut</label>
              <div className="relative">
                <select className={`${inputCls} pr-8 cursor-pointer`} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}>
                  <option value="ACTIVE" className="bg-[#061a3c]">Actif</option>
                  <option value="ARCHIVED" className="bg-[#061a3c]">Archivé</option>
                  <option value="SUSPENDED" className="bg-[#061a3c]">Suspendu</option>
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowEdit(null)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-[#0a2550]/90/8 transition-colors">Annuler</button>
              <button onClick={handleEdit} disabled={loading || !form.name} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all">
                {loading && <Loader2 size={14} className="animate-spin" />} Enregistrer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Supprimer Projet ────────────────────────────────── */}
      {showDelete && (
        <Modal title="Confirmer la suppression" onClose={() => setShowDelete(null)}>
          <div className="space-y-5">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div className="flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-500/15 p-4">
              <AlertTriangle size={18} className="shrink-0 text-red-400 mt-0.5" />
              <p className="text-sm text-red-200">
                Vous êtes sur le point de supprimer définitivement le projet{" "}
                <strong className="text-white">{showDelete.name}</strong>.
                Cette action supprimera également tous les environnements associés. Cette action est irréversible.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDelete(null)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-[#0a2550]/90/8 transition-colors">Annuler</button>
              <button onClick={handleDelete} disabled={loading} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all">
                {loading && <Loader2 size={14} className="animate-spin" />} Supprimer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Créer Environnement ──────────────────────────────── */}
      {showCreateEnv && (
        <Modal title={`Nouvel environnement · ${showCreateEnv.name}`} onClose={() => setShowCreateEnv(null)}>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div>
              <label className={labelCls}>Nom de l&apos;environnement</label>
              <input className={inputCls} placeholder="Production" value={envForm.name} onChange={e => setEnvForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Type</label>
              <div className="relative">
                <select className={`${inputCls} pr-8 cursor-pointer`} value={envForm.type} onChange={e => setEnvForm(f => ({ ...f, type: e.target.value as EnvironmentType }))}>
                  <option value="DEVELOPMENT" className="bg-[#061a3c]">Development</option>
                  <option value="STAGING" className="bg-[#061a3c]">Staging</option>
                  <option value="PRODUCTION" className="bg-[#061a3c]">Production</option>
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowCreateEnv(null)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-[#0a2550]/90/8 transition-colors">Annuler</button>
              <button onClick={handleCreateEnvironment} disabled={loading || !envForm.name} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all">
                {loading && <Loader2 size={14} className="animate-spin" />} Créer
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
