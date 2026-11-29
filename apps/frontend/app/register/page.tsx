"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, Mail, UserPlus, UserRound } from "lucide-react";
import { useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { register } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password !== confirmation) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    try {
      const normalizedEmail = email.trim();
      await register({ email: normalizedEmail, password, firstName: firstName.trim(), lastName: lastName.trim() });
      const result = await signIn("credentials", { redirect: false, email: normalizedEmail, password, callbackUrl: "/dashboard" });
      if (result?.error) {
        router.replace("/login?registered=1");
        return;
      }
      router.replace(result?.url ?? "/dashboard");
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Impossible de créer le compte. Réessayez dans quelques instants.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-11 pr-11 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100";

  return (
    <AuthShell
      title="Créer un compte"
      subtitle="Commencez à gérer votre infrastructure dès maintenant."
      footer={<>Déjà un compte ? <Link href="/login" className="font-semibold text-blue-700 hover:text-blue-800">Se connecter</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><label htmlFor="firstName" className="text-sm font-semibold text-slate-900">Prénom</label><div className="relative"><UserRound aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" /><input id="firstName" type="text" autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} required className={inputClass} /></div></div>
          <div className="space-y-2"><label htmlFor="lastName" className="text-sm font-semibold text-slate-900">Nom</label><div className="relative"><UserRound aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" /><input id="lastName" type="text" autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} required className={inputClass} /></div></div>
        </div>
        <div className="space-y-2"><label htmlFor="email" className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Mail className="size-4" /> Adresse e-mail</label><div className="relative"><Mail aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" /><input id="email" type="email" autoComplete="email" placeholder="nom@exemple.com" value={email} onChange={(event) => setEmail(event.target.value)} required className={inputClass} /></div></div>
        <div className="space-y-2"><label htmlFor="password" className="flex items-center gap-2 text-sm font-semibold text-slate-900"><LockKeyhole className="size-4" /> Mot de passe</label><div className="relative"><LockKeyhole aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" /><input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} placeholder="Au moins 8 caractères" value={password} onChange={(event) => setPassword(event.target.value)} required className={inputClass} /><button type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">{showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button></div></div>
        <div className="space-y-2"><label htmlFor="confirmation" className="flex items-center gap-2 text-sm font-semibold text-slate-900"><LockKeyhole className="size-4" /> Confirmer le mot de passe</label><div className="relative"><LockKeyhole aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" /><input id="confirmation" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} placeholder="Répétez votre mot de passe" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required className={inputClass} /></div></div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-4 py-4 text-base font-bold text-white shadow-lg shadow-blue-700/25 transition hover:from-blue-800 hover:to-blue-700 disabled:cursor-not-allowed disabled:opacity-60"><UserPlus className="size-5" />{loading ? "Création du compte…" : "Créer mon compte"}</button>
      </form>
    </AuthShell>
  );
}
