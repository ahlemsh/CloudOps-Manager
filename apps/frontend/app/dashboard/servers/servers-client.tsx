"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Server as ServerIcon, Plus, Pencil, Trash2, ChevronDown,
  Search, X, Loader2, AlertTriangle, CheckCircle2, Activity,
  Cpu, HardDrive, Network, MemoryStick, Eye,
} from "lucide-react";

export type ServerStatus = "PROVISIONING" | "RUNNING" | "STOPPED" | "MAINTENANCE" | "TERMINATED";

export interface Server {
  id: string;
  name: string;
  provider: string;
  region: string;
  ip_address: string;
  cpu_cores: number;
  ram_gb: number;
  storage_gb: number;
  status: ServerStatus;
  environment_id: string;
  cloud_instance_id?: string;
  cloud_region?: string;
  created_at: string;
  updated_at: string;
  environment?: {
    id: string;
    name: string;
    type: string;
  };
  _count?: {
    applications: number;
  };
}

export interface Environment {
  id: string;
  name: string;
  type: string;
  project_id: string;
}

export interface ServerDetail extends Server {
  latest_metric?: {
    cpu_percent: number;
    ram_percent: number;
    disk_percent: number;
    network_in_kbps: number;
    network_out_kbps: number;
    recorded_at: string;
  };
}

export interface ServerStatus24h {
  availability_percent: number;
  total_checks: number;
  successful_checks: number;
}

interface Props {
  initialServers: Server[];
  token: string;
  apiBase: string;
}

const STATUS_LABELS: Record<ServerStatus, { label: string; cls: string }> = {
  PROVISIONING: { label: "Provisioning", cls: "bg-blue-500/20 text-blue-200 border-blue-400/30" },
  RUNNING: { label: "Running", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" },
  STOPPED: { label: "Stopped", cls: "bg-slate-500/20 text-slate-300 border-slate-400/30" },
  MAINTENANCE: { label: "Maintenance", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" },
  TERMINATED: { label: "Terminated", cls: "bg-red-500/20 text-red-200 border-red-400/30" },
};

const PROVIDERS = ["AWS", "Azure", "GCP", "OVH", "Hetzner"];

function StatusBadge({ status }: { status: ServerStatus }) {
  const { label, cls } = STATUS_LABELS[status] ?? STATUS_LABELS.PROVISIONING;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <span className="size-1.5 rounded-full bg-current" />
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

function MetricBar({ label, value, icon: Icon }: { label: string; value: number; icon: React.ElementType }) {
  const colorClass = value > 90 ? "bg-red-500" : value > 70 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Icon size={14} className="text-blue-300" />
          <span className="text-blue-200/70">{label}</span>
        </div>
        <span className="font-semibold text-white">{value.toFixed(1)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${colorClass} transition-all`} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-white/15 bg-[#0a2550]/90 px-4 py-2.5 text-sm text-white placeholder:text-blue-200/40 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition-all";
const labelCls = "block text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-1.5";

export default function ServersClient({ initialServers, token, apiBase }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const userRole = (session?.user as { role?: string })?.role ?? "VIEWER";
  const canWrite = userRole === "ADMIN" || userRole === "DEVOPS";
  const canDelete = userRole === "ADMIN";
  const hasOpenedModal = useRef(false);

  const [servers, setServers] = useState<Server[]>(initialServers);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<ServerStatus | "ALL">("ALL");
  const [envFilter, setEnvFilter] = useState<string>("ALL");

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<Server | null>(null);
  const [showDelete, setShowDelete] = useState<Server | null>(null);
  const [showDetail, setShowDetail] = useState<Server | null>(null);
  const [serverDetail, setServerDetail] = useState<ServerDetail | null>(null);
  const [serverStatus24h, setServerStatus24h] = useState<ServerStatus24h | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    provider: "AWS",
    region: "",
    ip_address: "",
    cpu_cores: 2,
    ram_gb: 4,
    storage_gb: 50,
    status: "PROVISIONING" as ServerStatus,
    environment_id: "",
    cloud_instance_id: "",
    cloud_region: "",
  });
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  // Ouvrir le modal immédiatement si ?create=true (même si environments pas encore chargés)
  useEffect(() => {
    if (!hasOpenedModal.current && searchParams.get("create") === "true" && canWrite) {
      console.log("Servers - Ouverture immédiate du modal");
      setShowCreate(true);
      hasOpenedModal.current = true;
    }
  }, [searchParams, canWrite]);

  const filtered = servers.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch = !q || s.name.toLowerCase().includes(q) || s.ip_address.toLowerCase().includes(q);
    const matchProvider = providerFilter === "ALL" || s.provider === providerFilter;
    const matchStatus = statusFilter === "ALL" || s.status === statusFilter;
    const matchEnv = envFilter === "ALL" || s.environment_id === envFilter;
    return matchSearch && matchProvider && matchStatus && matchEnv;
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

  async function loadEnvironments() {
    try {
      // 1. Charger tous les projets
      const projectsResp = await apiFetch("/projects?limit=100", "GET");
      // apiFetch enlève le premier wrapper → on a { data: [...], meta: {...} }
      const projectList: { id: string }[] = Array.isArray(projectsResp)
        ? projectsResp
        : Array.isArray(projectsResp?.data)
        ? projectsResp.data
        : [];

      // 2. Pour chaque projet, charger ses environnements
      const allEnvs: Environment[] = [];
      await Promise.all(
        projectList.map(async (proj) => {
          try {
            const envResp = await apiFetch(`/projects/${proj.id}/environments`, "GET");
            // envResp peut être un tableau direct ou { data: [...] }
            const envs: Environment[] = Array.isArray(envResp)
              ? envResp
              : Array.isArray(envResp?.data)
              ? envResp.data
              : [];
            allEnvs.push(...envs);
          } catch {
            // projet inaccessible, on ignore
          }
        })
      );

      setEnvironments(allEnvs);
      // Dédupliquer par type (DEVELOPMENT, STAGING, PRODUCTION) — garder un seul par type
      const seen = new Set<string>();
      const unique = allEnvs.filter(e => {
        if (seen.has(e.type)) return false;
        seen.add(e.type);
        return true;
      });
      setEnvironments(unique);
      if (unique.length > 0) {
        setForm(prev => ({ ...prev, environment_id: unique[0].id }));
      }
    } catch (e: unknown) {
      console.error("Failed to load environments:", e);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadEnvironments();
    }, 0);
    return () => window.clearTimeout(timer);
    // Chargement initial uniquement : apiBase et token sont les props de session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate() {
    setLoading(true); setError(null);
    try {
      const server = await apiFetch("/servers", "POST", {
        name: form.name,
        provider: form.provider,
        region: form.region,
        ipAddress: form.ip_address,
        cpuCores: form.cpu_cores,
        ramGb: form.ram_gb,
        storageGb: form.storage_gb,
        status: form.status,
        environmentId: form.environment_id,
        ...(form.cloud_instance_id && { cloudInstanceId: form.cloud_instance_id }),
        ...(form.cloud_region && { cloudRegion: form.cloud_region }),
      });
      setServers((prev) => [server, ...prev]);
      setShowCreate(false);
      setForm({
        name: "",
        provider: "AWS",
        region: "",
        ip_address: "",
        cpu_cores: 2,
        ram_gb: 4,
        storage_gb: 50,
        status: "PROVISIONING",
        environment_id: "",
        cloud_instance_id: "",
        cloud_region: "",
      });
      notify("Serveur créé avec succès");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleEdit() {
    if (!showEdit) return;
    setLoading(true); setError(null);
    try {
      const data: Record<string, unknown> = {
        name: form.name,
        ipAddress: form.ip_address,
        cpuCores: form.cpu_cores,
        ramGb: form.ram_gb,
        storageGb: form.storage_gb,
        status: form.status,
        environmentId: form.environment_id,
        cloudInstanceId: form.cloud_instance_id || null,
        cloudRegion: form.cloud_region || null,
      };
      const server = await apiFetch(`/servers/${showEdit.id}`, "PATCH", data);
      setServers((prev) => prev.map((s) => s.id === server.id ? server : s));
      setShowEdit(null);
      notify("Serveur mis à jour");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleDelete() {
    if (!showDelete) return;
    setLoading(true); setError(null);
    try {
      await apiFetch(`/servers/${showDelete.id}`, "DELETE");
      setServers((prev) => prev.filter((s) => s.id !== showDelete.id));
      setShowDelete(null);
      notify("Serveur supprimé");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  // Conservé pour la fenêtre de détail, activée lors de l'ouverture depuis la liste.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async function loadServerDetail(server: Server) {
    setShowDetail(server);
    setServerDetail(null);
    setServerStatus24h(null);
    setDetailLoading(true);
    try {
      const [detail, status] = await Promise.all([
        apiFetch(`/servers/${server.id}`, "GET"),
        apiFetch(`/servers/${server.id}/status`, "GET").catch(() => null),
      ]);
      setServerDetail(detail);
      setServerStatus24h(status);
    } catch (e: unknown) {
      console.error("Failed to load server detail:", e);
    } finally {
      setDetailLoading(false);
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

      {/* Header + actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#0a2550]/90 px-6 py-5 backdrop-blur-sm">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">Infrastructure</p>
          <h1 className="mt-0.5 text-2xl font-bold text-white">Gestion des serveurs</h1>
          <p className="mt-1 text-sm text-blue-200/60">{servers.length} serveur{servers.length > 1 ? "s" : ""} enregistré{servers.length > 1 ? "s" : ""}</p>
        </div>
        {canWrite && (
          <button
            onClick={() => { 
              setForm({
                name: "",
                provider: "AWS",
                region: "",
                ip_address: "",
                cpu_cores: 2,
                ram_gb: 4,
                storage_gb: 50,
                status: "PROVISIONING",
                environment_id: environments[0]?.id ?? "",
                cloud_instance_id: "",
                cloud_region: "",
              }); 
              setShowCreate(true); 
              setError(null); 
            }}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-orange-500 transition-all"
          >
            <Plus size={16} /> Nouveau serveur
          </button>
        )}
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-3">
        <div className="flex flex-1 min-w-48 items-center gap-2 rounded-xl border border-white/15 bg-[#0a2550]/90 px-3 py-2 focus-within:border-blue-400 transition-all">
          <Search size={15} className="shrink-0 text-blue-200/40" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, IP…"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-blue-200/40 outline-none"
          />
          {search && <button onClick={() => setSearch("")} className="text-blue-200/40 hover:text-white"><X size={13} /></button>}
        </div>

        <div className="relative">
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
          >
            <option value="ALL" className="bg-[#061a3c]">Tous les providers</option>
            {PROVIDERS.map(p => <option key={p} value={p} className="bg-[#061a3c]">{p}</option>)}
          </select>
          <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
        </div>

        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ServerStatus | "ALL")}
            className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
          >
            <option value="ALL" className="bg-[#061a3c]">Tous les statuts</option>
            <option value="RUNNING" className="bg-[#061a3c]">Running</option>
            <option value="PROVISIONING" className="bg-[#061a3c]">Provisioning</option>
            <option value="STOPPED" className="bg-[#061a3c]">Stopped</option>
            <option value="MAINTENANCE" className="bg-[#061a3c]">Maintenance</option>
            <option value="TERMINATED" className="bg-[#061a3c]">Terminated</option>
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
            {environments.map(env => <option key={env.id} value={env.id} className="bg-[#061a3c]">{env.name}</option>)}
          </select>
          <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
        </div>
      </div>

      {/* Tableau */}
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0a2550]/90 backdrop-blur-sm shadow-sm">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-blue-200/40">
            <ServerIcon size={36} className="mb-3 opacity-30" />
            <p className="text-sm">Aucun serveur trouvé</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-[#061a3c]/80">
                  {["Serveur", "Provider", "Région", "IP", "Ressources", "Statut", "Environnement", "Apps", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-blue-200/50">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filtered.map((server) => (
                  <tr key={server.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-500/40 to-blue-700/40 border border-blue-400/20">
                          <ServerIcon size={16} className="text-blue-200" />
                        </span>
                        <div>
                          <p className="font-medium text-white">{server.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-blue-200/80">{server.provider}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-blue-200/70">{server.region}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-xs text-blue-200/80">{server.ip_address}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-xs text-blue-200/70">
                        <div>{server.cpu_cores} vCPU</div>
                        <div>{server.ram_gb} GB RAM</div>
                        <div>{server.storage_gb} GB</div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={server.status} /></td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-blue-200/80">{server.environment?.name ?? "—"}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-white">{server._count?.applications ?? 0}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          title="Voir les métriques"
                          onClick={() => router.push(`/dashboard/metrics?server=${server.id}`)}
                          className="rounded-lg p-1.5 text-blue-200/60 hover:bg-blue-500/20 hover:text-blue-300 transition-colors"
                        ><Eye size={14} /></button>
                        {canWrite && (
                          <button
                            title="Modifier"
                            onClick={() => { 
                              setForm({
                                name: server.name,
                                provider: server.provider,
                                region: server.region,
                                ip_address: server.ip_address,
                                cpu_cores: server.cpu_cores,
                                ram_gb: server.ram_gb,
                                storage_gb: server.storage_gb,
                                status: server.status,
                                environment_id: server.environment_id,
                                cloud_instance_id: server.cloud_instance_id ?? "",
                                cloud_region: server.cloud_region ?? "",
                              }); 
                              setShowEdit(server); 
                              setError(null); 
                            }}
                            className="rounded-lg p-1.5 text-blue-200/60 hover:bg-blue-500/20 hover:text-blue-300 transition-colors"
                          ><Pencil size={14} /></button>
                        )}
                        {canDelete && (
                          <button
                            title="Supprimer"
                            onClick={() => { setShowDelete(server); setError(null); }}
                            className="rounded-lg p-1.5 text-blue-200/60 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                          ><Trash2 size={14} /></button>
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
          {filtered.length} résultat{filtered.length > 1 ? "s" : ""} · {servers.filter(s => s.status === "RUNNING").length} running
        </div>
      </div>

      {/* ── Modal Créer ───────────────────────────────────────────── */}
      {showCreate && (
        <Modal title="Nouveau serveur" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div>
              <label className={labelCls}>Nom du serveur</label>
              <input className={inputCls} placeholder="web-server-01" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Provider</label>
                <div className="relative">
                  <select className={`${inputCls} pr-8 cursor-pointer`} value={form.provider} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))}>
                    {PROVIDERS.map(p => <option key={p} value={p} className="bg-[#061a3c]">{p}</option>)}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
              <div>
                <label className={labelCls}>Région</label>
                <input className={inputCls} placeholder="eu-west-1" value={form.region} onChange={e => setForm(f => ({ ...f, region: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Adresse IP</label>
              <input className={inputCls} placeholder="192.168.1.100" value={form.ip_address} onChange={e => setForm(f => ({ ...f, ip_address: e.target.value }))} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>vCPU</label>
                <input type="number" min="1" className={inputCls} value={form.cpu_cores} onChange={e => setForm(f => ({ ...f, cpu_cores: parseInt(e.target.value) || 1 }))} />
              </div>
              <div>
                <label className={labelCls}>RAM (GB)</label>
                <input type="number" min="1" step="0.5" className={inputCls} value={form.ram_gb} onChange={e => setForm(f => ({ ...f, ram_gb: parseFloat(e.target.value) || 1 }))} />
              </div>
              <div>
                <label className={labelCls}>Stockage (GB)</label>
                <input type="number" min="1" className={inputCls} value={form.storage_gb} onChange={e => setForm(f => ({ ...f, storage_gb: parseFloat(e.target.value) || 10 }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Statut</label>
                <div className="relative">
                  <select className={`${inputCls} pr-8 cursor-pointer`} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ServerStatus }))}>
                    <option value="PROVISIONING" className="bg-[#061a3c]">Provisioning</option>
                    <option value="RUNNING" className="bg-[#061a3c]">Running</option>
                    <option value="STOPPED" className="bg-[#061a3c]">Stopped</option>
                    <option value="MAINTENANCE" className="bg-[#061a3c]">Maintenance</option>
                    <option value="TERMINATED" className="bg-[#061a3c]">Terminated</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
              <div>
                <label className={labelCls}>Environnement</label>
                <div className="relative">
                  <select className={`${inputCls} pr-8 cursor-pointer`} value={form.environment_id} onChange={e => setForm(f => ({ ...f, environment_id: e.target.value }))}>
                    {environments.length === 0 ? (
                      <option value="" className="bg-[#061a3c]">Aucun environnement</option>
                    ) : (
                      environments.map(env => (
                        <option key={env.id} value={env.id} className="bg-[#061a3c]">
                          {env.name}
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
            </div>
            {/* AWS CloudWatch Integration */}
            {form.provider === "AWS" && (
              <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-300/80">☁️ AWS CloudWatch (optionnel)</p>
                <p className="text-xs text-blue-200/50">Ajoutez l&apos;Instance ID EC2 pour collecter les vraies métriques CPU et réseau.</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Instance ID</label>
                    <input className={inputCls} placeholder="i-0123456789abcdef0" value={form.cloud_instance_id} onChange={e => setForm(f => ({ ...f, cloud_instance_id: e.target.value }))} />
                  </div>
                  <div>
                    <label className={labelCls}>Région AWS</label>
                    <input className={inputCls} placeholder="us-east-1" value={form.cloud_region} onChange={e => setForm(f => ({ ...f, cloud_region: e.target.value }))} />
                  </div>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowCreate(false)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors">Annuler</button>
              <button 
                onClick={handleCreate} 
                disabled={loading || !form.name || !form.region || !form.ip_address || !form.environment_id} 
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
              >
                {loading && <Loader2 size={14} className="animate-spin" />} Créer
              </button>
            </div>
          </div>
        </Modal>
      )}
      {showEdit && (
        <Modal title={`Modifier · ${showEdit.name}`} onClose={() => setShowEdit(null)}>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div>
              <label className={labelCls}>Nom du serveur</label>
              <input className={inputCls} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Adresse IP</label>
              <input className={inputCls} value={form.ip_address} onChange={e => setForm(f => ({ ...f, ip_address: e.target.value }))} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>vCPU</label>
                <input type="number" min="1" className={inputCls} value={form.cpu_cores} onChange={e => setForm(f => ({ ...f, cpu_cores: parseInt(e.target.value) || 1 }))} />
              </div>
              <div>
                <label className={labelCls}>RAM (GB)</label>
                <input type="number" min="1" step="0.5" className={inputCls} value={form.ram_gb} onChange={e => setForm(f => ({ ...f, ram_gb: parseFloat(e.target.value) || 1 }))} />
              </div>
              <div>
                <label className={labelCls}>Stockage (GB)</label>
                <input type="number" min="1" className={inputCls} value={form.storage_gb} onChange={e => setForm(f => ({ ...f, storage_gb: parseFloat(e.target.value) || 10 }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Statut</label>
                <div className="relative">
                  <select className={`${inputCls} pr-8 cursor-pointer`} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ServerStatus }))}>
                    <option value="PROVISIONING" className="bg-[#061a3c]">Provisioning</option>
                    <option value="RUNNING" className="bg-[#061a3c]">Running</option>
                    <option value="STOPPED" className="bg-[#061a3c]">Stopped</option>
                    <option value="MAINTENANCE" className="bg-[#061a3c]">Maintenance</option>
                    <option value="TERMINATED" className="bg-[#061a3c]">Terminated</option>
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
              <div>
                <label className={labelCls}>Environnement</label>
                <div className="relative">
                  <select className={`${inputCls} pr-8 cursor-pointer`} value={form.environment_id} onChange={e => setForm(f => ({ ...f, environment_id: e.target.value }))}>
                    {environments.map(env => <option key={env.id} value={env.id} className="bg-[#061a3c]">{env.name}</option>)}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
                </div>
              </div>
            </div>
            {/* AWS CloudWatch Integration */}
            {showEdit?.provider === "AWS" && (
              <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-300/80">☁️ AWS CloudWatch (optionnel)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Instance ID</label>
                    <input className={inputCls} placeholder="i-0123456789abcdef0" value={form.cloud_instance_id} onChange={e => setForm(f => ({ ...f, cloud_instance_id: e.target.value }))} />
                  </div>
                  <div>
                    <label className={labelCls}>Région AWS</label>
                    <input className={inputCls} placeholder="us-east-1" value={form.cloud_region} onChange={e => setForm(f => ({ ...f, cloud_region: e.target.value }))} />
                  </div>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowEdit(null)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors">Annuler</button>
              <button 
                onClick={handleEdit} 
                disabled={loading || !form.name || !form.ip_address || !form.environment_id} 
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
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
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-500/10 p-4">
              <AlertTriangle size={18} className="shrink-0 text-red-400 mt-0.5" />
              <p className="text-sm text-red-200">
                Vous êtes sur le point de supprimer définitivement le serveur{" "}
                <strong className="text-white">{showDelete.name}</strong>.
                {(showDelete._count?.applications ?? 0) > 0 && (
                  <> Ce serveur héberge {showDelete._count?.applications} application{(showDelete._count?.applications ?? 0) > 1 ? "s" : ""}.</>
                )} Cette action est irréversible.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDelete(null)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors">Annuler</button>
              <button onClick={handleDelete} disabled={loading} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all">
                {loading && <Loader2 size={14} className="animate-spin" />} Supprimer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Détails serveur ─────────────────────────────────── */}
      {showDetail && (
        <Modal title={`Détails · ${showDetail.name}`} onClose={() => setShowDetail(null)} wide>
          <div className="space-y-5">
            {detailLoading ? (
              <div className="flex items-center justify-center py-12 text-blue-200/40">
                <Loader2 size={24} className="animate-spin" />
              </div>
            ) : (
              <>
                {/* Info générale */}
                <div className="grid grid-cols-2 gap-4 rounded-xl border border-white/10 bg-[#0a2550]/50 p-4">
                  <div>
                    <p className="text-xs text-blue-200/50 mb-1">Provider</p>
                    <p className="text-sm font-medium text-white">{showDetail.provider}</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-200/50 mb-1">Région</p>
                    <p className="text-sm font-medium text-white">{showDetail.region}</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-200/50 mb-1">Adresse IP</p>
                    <p className="text-sm font-mono font-medium text-white">{showDetail.ip_address}</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-200/50 mb-1">Statut</p>
                    <StatusBadge status={showDetail.status} />
                  </div>
                </div>

                {/* Ressources */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-3">Ressources allouées</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-white/10 bg-[#0a2550]/50 p-3 text-center">
                      <Cpu size={16} className="mx-auto mb-1.5 text-blue-300" />
                      <p className="text-lg font-bold text-white">{showDetail.cpu_cores}</p>
                      <p className="text-xs text-blue-200/50">vCPU</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#0a2550]/50 p-3 text-center">
                      <MemoryStick size={16} className="mx-auto mb-1.5 text-blue-300" />
                      <p className="text-lg font-bold text-white">{showDetail.ram_gb}</p>
                      <p className="text-xs text-blue-200/50">GB RAM</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#0a2550]/50 p-3 text-center">
                      <HardDrive size={16} className="mx-auto mb-1.5 text-blue-300" />
                      <p className="text-lg font-bold text-white">{showDetail.storage_gb}</p>
                      <p className="text-xs text-blue-200/50">GB</p>
                    </div>
                  </div>
                </div>

                {/* Métriques actuelles */}
                {serverDetail?.latest_metric && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-3 flex items-center gap-2">
                      <Activity size={12} /> Métriques actuelles
                    </h4>
                    <div className="space-y-3 rounded-xl border border-white/10 bg-[#0a2550]/50 p-4">
                      <MetricBar label="CPU" value={serverDetail.latest_metric.cpu_percent} icon={Cpu} />
                      <MetricBar label="RAM" value={serverDetail.latest_metric.ram_percent} icon={MemoryStick} />
                      <MetricBar label="Disque" value={serverDetail.latest_metric.disk_percent} icon={HardDrive} />
                      <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                        <div className="flex items-center gap-2">
                          <Network size={14} className="text-blue-300" />
                          <span className="text-blue-200/70">Réseau</span>
                        </div>
                        <div className="flex gap-4 font-semibold text-white">
                          <span>↓ {serverDetail.latest_metric.network_in_kbps.toFixed(1)} KB/s</span>
                          <span>↑ {serverDetail.latest_metric.network_out_kbps.toFixed(1)} KB/s</span>
                        </div>
                      </div>
                      <p className="text-xs text-blue-200/40 text-right pt-1">
                        Dernière mise à jour: {new Date(serverDetail.latest_metric.recorded_at).toLocaleString("fr-FR")}
                      </p>
                    </div>
                  </div>
                )}

                {/* Disponibilité 24h */}
                {serverStatus24h && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-200/60 mb-3">Disponibilité (24h)</h4>
                    <div className="rounded-xl border border-white/10 bg-[#0a2550]/50 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-blue-200/70">Taux de disponibilité</span>
                        <span className="text-2xl font-bold text-white">{serverStatus24h.availability_percent.toFixed(2)}%</span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-white/10">
                        <div 
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all" 
                          style={{ width: `${serverStatus24h.availability_percent}%` }} 
                        />
                      </div>
                      <p className="text-xs text-blue-200/40 mt-2">
                        {serverStatus24h.successful_checks} / {serverStatus24h.total_checks} checks réussis
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
