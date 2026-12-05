"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  User, Lock, LogOut, AlertTriangle, CheckCircle2,
  Loader2, X, Pencil, Save, Shield, Calendar, Clock,
} from "lucide-react";
import type { UserProfile } from "./page";

interface Props {
  userProfile: UserProfile;
  token: string;
  apiBase: string;
}

const ROLE_BADGES: Record<string, { label: string; cls: string }> = {
  ADMIN: { label: "Admin", cls: "bg-red-500/20 text-red-200 border-red-400/30" },
  DEVOPS: { label: "DevOps", cls: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30" },
  VIEWER: { label: "Viewer", cls: "bg-slate-500/20 text-slate-300 border-slate-400/30" },
};

function RoleBadge({ role }: { role: string }) {
  const { label, cls } = ROLE_BADGES[role] ?? ROLE_BADGES.VIEWER;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${cls}`}>
      <Shield size={12} />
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

export default function SettingsClient({ userProfile, token, apiBase }: Props) {
  const [user, setUser] = useState<UserProfile>(userProfile);
  const [editingName, setEditingName] = useState(false);
  const [nameForm, setNameForm] = useState({
    firstName: user.first_name ?? "",
    lastName: user.last_name ?? "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function notify(msg: string) {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 4000);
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

  async function handleUpdateName() {
    setLoading(true);
    setError(null);
    try {
      const updated = await apiFetch("/auth/me", "PATCH", {
        firstName: nameForm.firstName || undefined,
        lastName: nameForm.lastName || undefined,
      });
      setUser(updated);
      setEditingName(false);
      notify("Nom mis à jour avec succès");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword() {
    setLoading(true);
    setError(null);

    // Validation
    if (passwordForm.newPassword.length < 8) {
      setError("Le nouveau mot de passe doit contenir au moins 8 caractères");
      setLoading(false);
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      setLoading(false);
      return;
    }

    try {
      await apiFetch("/auth/me", "PATCH", {
        password: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      notify("Mot de passe modifié avec succès");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    signOut({ callbackUrl: "/login" });
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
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
      <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 px-6 py-5 backdrop-blur-sm">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">Paramètres</p>
          <h1 className="mt-0.5 text-2xl font-bold text-white">Mon compte</h1>
          <p className="mt-1 text-sm text-blue-200/60">Gérez vos informations personnelles et votre sécurité</p>
        </div>
      </div>

      {/* Section A: Profile Information */}
      <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 backdrop-blur-sm shadow-sm">
        <div className="border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-500/40 to-blue-700/40 border border-blue-400/20">
              <User size={18} className="text-blue-200" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Informations du profil</h2>
              <p className="text-xs text-blue-200/60">Vos données personnelles et votre rôle</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Email (read-only) */}
          <div>
            <label className={labelCls}>Adresse e-mail</label>
            <div className="rounded-xl border border-white/15 bg-[#061a3c]/60 px-4 py-2.5 text-sm text-blue-200/70">
              {user.email}
            </div>
          </div>

          {/* Name (editable) */}
          {editingName ? (
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Prénom</label>
                <input
                  className={inputCls}
                  placeholder="Prénom"
                  value={nameForm.firstName}
                  onChange={(e) => setNameForm((f) => ({ ...f, firstName: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelCls}>Nom</label>
                <input
                  className={inputCls}
                  placeholder="Nom"
                  value={nameForm.lastName}
                  onChange={(e) => setNameForm((f) => ({ ...f, lastName: e.target.value }))}
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleUpdateName}
                  disabled={loading}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-blue-400 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Enregistrer
                </button>
                <button
                  onClick={() => {
                    setEditingName(false);
                    setNameForm({ firstName: user.first_name ?? "", lastName: user.last_name ?? "" });
                    setError(null);
                  }}
                  disabled={loading}
                  className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors disabled:opacity-50"
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <div>
              <label className={labelCls}>Nom complet</label>
              <div className="flex items-center justify-between rounded-xl border border-white/15 bg-[#061a3c]/60 px-4 py-2.5">
                <span className="text-sm text-white">
                  {user.first_name || user.last_name
                    ? `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim()
                    : "Non renseigné"}
                </span>
                <button
                  onClick={() => {
                    setNameForm({ firstName: user.first_name ?? "", lastName: user.last_name ?? "" });
                    setEditingName(true);
                    setError(null);
                  }}
                  className="rounded-lg p-1.5 text-blue-200/60 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Pencil size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Role badge (read-only) */}
          <div>
            <label className={labelCls}>Rôle</label>
            <div>
              <RoleBadge role={user.role} />
            </div>
          </div>
        </div>
      </div>

      {/* Section B: Change Password */}
      <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 backdrop-blur-sm shadow-sm">
        <div className="border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-500/40 to-blue-700/40 border border-blue-400/20">
              <Lock size={18} className="text-blue-200" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Modifier le mot de passe</h2>
              <p className="text-xs text-blue-200/60">Sécurisez votre compte avec un mot de passe fort</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Nouveau mot de passe</label>
            <input
              type="password"
              className={inputCls}
              placeholder="Minimum 8 caractères"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))}
            />
          </div>

          <div>
            <label className={labelCls}>Confirmer le mot de passe</label>
            <input
              type="password"
              className={inputCls}
              placeholder="Retapez votre mot de passe"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))}
            />
          </div>

          <button
            onClick={handleChangePassword}
            disabled={loading || !passwordForm.newPassword || !passwordForm.confirmPassword}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-blue-400 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 transition-all shadow-lg shadow-blue-500/25 hover:from-blue-600 hover:to-blue-500"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
            Changer le mot de passe
          </button>
        </div>
      </div>

      {/* Section C: Account Management */}
      <div className="rounded-2xl border border-white/15 bg-[#0a2550]/90 backdrop-blur-sm shadow-sm">
        <div className="border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-500/40 to-blue-700/40 border border-blue-400/20">
              <Shield size={18} className="text-blue-200" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Gestion du compte</h2>
              <p className="text-xs text-blue-200/60">Déconnexion et informations de sécurité</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Account info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/10 bg-[#061a3c]/60 px-4 py-3">
              <div className="flex items-center gap-2 text-blue-200/60 mb-1">
                <Calendar size={14} />
                <span className="text-xs font-medium uppercase tracking-wider">Compte créé</span>
              </div>
              <p className="text-sm text-white font-medium">{formatDate(user.created_at)}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#061a3c]/60 px-4 py-3">
              <div className="flex items-center gap-2 text-blue-200/60 mb-1">
                <Clock size={14} />
                <span className="text-xs font-medium uppercase tracking-wider">Statut</span>
              </div>
              <p className="text-sm text-white font-medium">
                {user.is_active ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    Actif
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-slate-400">
                    <span className="size-1.5 rounded-full bg-slate-400" />
                    Inactif
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Logout button */}
          <div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#061a3c]/60 px-5 py-2.5 text-sm font-semibold text-blue-200 hover:bg-white/8 hover:text-white transition-colors"
            >
              <LogOut size={16} />
              Se déconnecter
            </button>
          </div>

          {/* Danger zone (ADMIN only) */}
          {user.role === "ADMIN" && (
            <div className="border-t border-red-500/20 pt-5">
              <div className="flex items-start gap-3 mb-3">
                <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-red-300">Zone de danger</h3>
                  <p className="text-xs text-red-200/60 mt-0.5">
                    Cette action est irréversible. Toutes vos données seront supprimées.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="rounded-xl border border-red-400/30 bg-red-500/15 px-5 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-500/25 hover:border-red-400/50 transition-colors"
              >
                Supprimer mon compte
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <Modal title="Supprimer le compte" onClose={() => setShowDeleteConfirm(false)}>
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3">
              <AlertTriangle size={18} className="text-red-300 shrink-0 mt-0.5" />
              <div className="text-sm text-red-200">
                <p className="font-semibold mb-1">Attention : cette action est irréversible</p>
                <p className="text-xs text-red-200/80">
                  Votre compte et toutes les données associées seront définitivement supprimés.
                  Vous ne pourrez pas récupérer ces informations.
                </p>
              </div>
            </div>

            <p className="text-sm text-blue-200/70">
              Êtes-vous certain de vouloir supprimer votre compte ?
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-sm text-blue-200/70 hover:bg-white/8 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  // Note: This would require a DELETE /auth/me endpoint
                  // For now, just close the modal
                  setShowDeleteConfirm(false);
                  notify("Fonctionnalité de suppression non implémentée côté backend");
                }}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-all shadow-lg shadow-red-500/25 hover:from-red-700 hover:to-red-600"
              >
                {loading && <Loader2 size={14} className="animate-spin" />}
                Confirmer la suppression
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
