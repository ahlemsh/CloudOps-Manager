"use client";

import { useState, useTransition } from "react";
import {
  UserPlus, Pencil, Trash2, Shield, CheckCircle2,
  XCircle, Search, X, ChevronDown, Loader2, AlertTriangle,
} from "lucide-react";

export type RoleName = "ADMIN" | "DEVOPS" | "VIEWER";

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: RoleName;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface Props {
  initialUsers: User[];
  token: string;
  apiBase: string;
}

const ROLE_LABELS: Record<RoleName, { label: string; cls: string }> = {
  ADMIN:  { label: "Admin",  cls: "bg-purple-500/20 text-purple-200 border-purple-400/30" },
  DEVOPS: { label: "DevOps", cls: "bg-blue-500/20 text-blue-200 border-blue-400/30" },
  VIEWER: { label: "Viewer", cls: "bg-slate-500/20 text-slate-300 border-slate-400/30" },
};

function RoleBadge({ role }: { role: RoleName }) {
  const { label, cls } = ROLE_LABELS[role] ?? ROLE_LABELS.VIEWER;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <Shield size={10} />
      {label}
    </span>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
      <CheckCircle2 size={10} /> Actif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-red-400/30 bg-red-500/20 px-2.5 py-0.5 text-xs font-medium text-red-300">
      <XCircle size={10} /> Inactif
    </span>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#061a3c] shadow-2xl">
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

export default function UsersClient({ initialUsers, token, apiBase }: Props) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleName | "ALL">("ALL");
  const [isPending, startTransition] = useTransition();

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<User | null>(null);
  const [showRole, setShowRole] = useState<User | null>(null);
  const [showDelete, setShowDelete] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({ email: "", password: "", firstName: "", lastName: "", role: "VIEWER" as RoleName, isActive: true });
  const [editForm, setEditForm] = useState({ firstName: "", lastName: "", password: "", isActive: true });
  const [newRole, setNewRole] = useState<RoleName>("VIEWER");
  const [loading, setLoading] = useState(false);

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch = !q || u.email.toLowerCase().includes(q) || u.first_name.toLowerCase().includes(q) || u.last_name.toLowerCase().includes(q);
    const matchRole = roleFilter === "ALL" || u.role === roleFilter;
    return matchSearch && matchRole;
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
      const user = await apiFetch("/users", "POST", {
        email: form.email, password: form.password,
        firstName: form.firstName, lastName: form.lastName,
        role: form.role, isActive: form.isActive,
      });
      setUsers((prev) => [user, ...prev]);
      setShowCreate(false);
      setForm({ email: "", password: "", firstName: "", lastName: "", role: "VIEWER", isActive: true });
      notify("Utilisateur créé avec succès");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleEdit() {
    if (!showEdit) return;
    setLoading(true); setError(null);
    try {
      const data: Record<string, unknown> = {};
      if (editForm.firstName) data.firstName = editForm.firstName;
      if (editForm.lastName)  data.lastName  = editForm.lastName;
      if (editForm.password)  data.password  = editForm.password;
      data.isActive = editForm.isActive;
      const user = await apiFetch(`/users/${showEdit.id}`, "PATCH", data);
      setUsers((prev) => prev.map((u) => u.id === user.id ? user : u));
      setShowEdit(null);
      notify("Profil mis à jour");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleRole() {
    if (!showRole) return;
    setLoading(true); setError(null);
    try {
      const user = await apiFetch(`/users/${showRole.id}/role`, "PATCH", { role: newRole });
      setUsers((prev) => prev.map((u) => u.id === user.id ? user : u));
      setShowRole(null);
      notify("Rôle mis à jour");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Erreur"); }
    finally { setLoading(false); }
  }

  async function handleDelete() {
    if (!showDelete) return;
    setLoading(true); setError(null);
    try {
      await apiFetch(`/users/${showDelete.id}`, "DELETE");
      setUsers((prev) => prev.filter((u) => u.id !== showDelete.id));
      setShowDelete(null);
      notify("Utilisateur supprimé");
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
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">Administration</p>
          <h1 className="mt-0.5 text-2xl font-bold text-white">Gestion des utilisateurs</h1>
          <p className="mt-1 text-sm text-blue-200/60">{users.length} utilisateur{users.length > 1 ? "s" : ""} enregistré{users.length > 1 ? "s" : ""}</p>
        </div>
        <button
          onClick={() => { setForm({ email: "", password: "", firstName: "", lastName: "", role: "VIEWER", isActive: true }); setShowCreate(true); setError(null); }}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-orange-500 transition-all"
        >
          <UserPlus size={16} /> Nouvel utilisateur
        </button>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-3">
        <div className="flex flex-1 min-w-48 items-center gap-2 rounded-xl border border-white/15 bg-[#0a2550]/90 px-3 py-2 focus-within:border-blue-400 transition-all">
          <Search size={15} className="shrink-0 text-blue-200/40" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email…"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-blue-200/40 outline-none"
          />
          {search && <button onClick={() => setSearch("")} className="text-blue-200/40 hover:text-white"><X size={13} /></button>}
        </div>

        <div className="relative">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as RoleName | "ALL")}
            className="appearance-none rounded-xl border border-white/15 bg-[#0a2550]/90 pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-blue-400 transition-all cursor-pointer"
          >
            <option value="ALL" className="bg-[#061a3c]">Tous les rôles</option>
            <option value="ADMIN"  className="bg-[#061a3c]">Admin</option>
            <option value="DEVOPS" className="bg-[#061a3c]">DevOps</option>
            <option value="VIEWER" className="bg-[#061a3c]">Viewer</option>
          </select>
          <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200/50" />
        </div>
      </div>

      {/* Tableau */}
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0a2550]/90 backdrop-blur-sm shadow-sm">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-blue-200/40">
            <UserPlus size={36} className="mb-3 opacity-30" />
            <p className="text-sm">Aucun utilisateur trouvé</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-[#061a3c]/80">
                  {["Utilisateur", "Rôle", "Statut", "Créé le", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-blue-200/50">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-500/40 to-blue-700/40 border border-blue-400/20 text-sm font-bold text-blue-200">
                          {user.first_name?.[0]?.toUpperCase()}{user.last_name?.[0]?.toUpperCase()}
                        </span>
                        <div>
                          <p className="font-medium text-white">{user.first_name} {user.last_name}</p>
                          <p className="text-xs text-blue-200/50">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><RoleBadge role={user.role} /></td>
                    <td className="px-5 py-4"><StatusBadge active={user.is_active} /></td>
                    <td className="px-5 py-4 text-xs text-blue-200/50">
                      {new Date(user.created_at).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          title="Modifier le profil"
                          onClick={() => { setEditForm({ firstName: user.first_name, lastName: user.last_name, password: "", isActive: user.is_active }); setShowEdit(user); setError(null); }}
                          className="rounded-lg p-1.5 text-blue-200/60 hover:bg-blue-500/20 hover:text-blue-300 transition-colors"
                        ><Pencil size={14} /></button>
                        <button
                          title="Changer le rôle"
                          onClick={() => { setNewRole(user.role); setShowRole(user); setError(null); }}
                          className="rounded-lg p-1.5 text-blue-200/60 hover:bg-purple-500/20 hover:text-purple-300 transition-colors"
                        ><Shield size={14} /></button>
                        <button
                          title="Supprimer"
                          onClick={() => { setShowDelete(user); setError(null); }}
                          className="rounded-lg p-1.5 text-blue-200/60 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                        ><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-white/8 bg-[#061a3c]/60 px-5 py-3 text-xs text-blue-200/40">
          {filtered.length} résultat{filtered.length > 1 ? "s" : ""} · {users.filter(u => u.is_active).length} actifs
        </div>
      </div>

      {/* ── Modal Créer ───────────────────────────────────────────── */}
      {showCreate && (
        <Modal title="Nouvel utilisateur" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Prénom</label>
                <input className={inputCls} placeholder="Alice" value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} />
              </div>
              <div>
                <label className={labelCls}>Nom</label>
                <input className={inputCls} placeholder="Dupont" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input className={inputCls} type="email" placeholder="alice@example.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Mot de passe</label>
              <input className={inputCls} type="password" placeholder="Min. 8 caractères" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Rôle</label>
              <div className="relative">
                <select className={`${inputCls} pr-8 cursor-pointer`} value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as RoleName }))}>
                  <option value="VIEWER"  className="bg-[#061a3c]">Viewer</option>
                  <option value="DEVOPS"  className="bg-[#061a3c]">DevOps</option>
                  <option value="ADMIN"   className="bg-[#061a3c]">Admin</option>
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/50" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))}
                className={`relative h-5 w-9 rounded-full transition-colors ${form.isActive ? "bg-emerald-500" : "bg-white/20"}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${form.isActive ? "left-4" : "left-0.5"}`} />
              </button>
              <span className="text-sm text-blue-200/70">Compte actif</span>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowCreate(false)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors">Annuler</button>
              <button onClick={handleCreate} disabled={loading} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all">
                {loading && <Loader2 size={14} className="animate-spin" />} Créer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Éditer ──────────────────────────────────────────── */}
      {showEdit && (
        <Modal title={`Modifier · ${showEdit.first_name} ${showEdit.last_name}`} onClose={() => setShowEdit(null)}>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Prénom</label>
                <input className={inputCls} value={editForm.firstName} onChange={e => setEditForm(f => ({ ...f, firstName: e.target.value }))} />
              </div>
              <div>
                <label className={labelCls}>Nom</label>
                <input className={inputCls} value={editForm.lastName} onChange={e => setEditForm(f => ({ ...f, lastName: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Nouveau mot de passe <span className="text-blue-200/30 normal-case font-normal">(laisser vide pour ne pas changer)</span></label>
              <input className={inputCls} type="password" placeholder="Min. 8 caractères" value={editForm.password} onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))} />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEditForm(f => ({ ...f, isActive: !f.isActive }))}
                className={`relative h-5 w-9 rounded-full transition-colors ${editForm.isActive ? "bg-emerald-500" : "bg-white/20"}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${editForm.isActive ? "left-4" : "left-0.5"}`} />
              </button>
              <span className="text-sm text-blue-200/70">Compte actif</span>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowEdit(null)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors">Annuler</button>
              <button onClick={handleEdit} disabled={loading} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all">
                {loading && <Loader2 size={14} className="animate-spin" />} Enregistrer
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Modal Rôle ────────────────────────────────────────────── */}
      {showRole && (
        <Modal title={`Rôle · ${showRole.first_name} ${showRole.last_name}`} onClose={() => setShowRole(null)}>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-sm text-red-300">{error}</p>}
            <p className="text-sm text-blue-200/60">Rôle actuel : <RoleBadge role={showRole.role} /></p>
            <div>
              <label className={labelCls}>Nouveau rôle</label>
              <div className="grid grid-cols-3 gap-2">
                {(["VIEWER", "DEVOPS", "ADMIN"] as RoleName[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => setNewRole(r)}
                    className={`rounded-xl border py-3 text-sm font-medium transition-all ${
                      newRole === r
                        ? "border-orange-400/60 bg-orange-500/20 text-orange-300"
                        : "border-white/15 bg-white/5 text-blue-200/70 hover:bg-white/10"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowRole(null)} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors">Annuler</button>
              <button onClick={handleRole} disabled={loading || newRole === showRole.role} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-purple-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all">
                {loading && <Loader2 size={14} className="animate-spin" />} Appliquer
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
                Vous êtes sur le point de supprimer définitivement l'utilisateur{" "}
                <strong className="text-white">{showDelete.first_name} {showDelete.last_name}</strong>{" "}
                ({showDelete.email}). Cette action est irréversible.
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
    </div>
  );
}
