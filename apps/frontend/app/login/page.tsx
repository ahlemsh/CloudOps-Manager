"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { Eye, EyeOff, LockKeyhole, LogIn, Mail } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && session?.backendToken) router.replace("/dashboard");
  }, [router, session?.backendToken, status]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await signIn("credentials", {
        redirect: false,
        email: email.trim(),
        password,
        callbackUrl: "/dashboard",
      });
      if (result?.error) {
        setError(result.error === "CredentialsSignin" ? "E-mail ou mot de passe incorrect." : "Impossible de joindre le serveur. Vérifiez votre connexion.");
      } else if (result?.url) {
        router.replace(result.url);
      } else {
        setError("La connexion a échoué. Veuillez réessayer.");
      }
    } catch {
      setError("Impossible de joindre le serveur. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "w-full rounded-xl border border-slate-300 bg-white py-4 pl-12 pr-12 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100";

  return (
    <AuthShell
      title="Connexion"
      subtitle="Connectez-vous à votre espace de travail."
      footer={<>Vous n&apos;avez pas de compte ? <Link href="/register" className="font-semibold text-blue-700 hover:text-blue-800">Créer un compte</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {searchParams.get("registered") === "1" && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Compte créé. Connectez-vous avec vos nouveaux identifiants.</p>}
        <div className="space-y-2">
          <label htmlFor="email" className="flex items-center gap-3 text-base font-semibold text-slate-900"><Mail className="size-5 text-slate-700" /> Adresse e-mail</label>
          <div className="relative"><Mail aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" /><input id="email" type="email" autoComplete="email" placeholder="nom@exemple.com" value={email} onChange={(event) => setEmail(event.target.value)} required className={inputClass} /></div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4"><label htmlFor="password" className="flex items-center gap-3 text-base font-semibold text-slate-900"><LockKeyhole className="size-5 text-slate-700" /> Mot de passe</label><Link href="/forgot-password" className="text-sm font-semibold text-blue-700 hover:text-blue-800">Mot de passe oublié ?</Link></div>
          <div className="relative"><LockKeyhole aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" /><input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Votre mot de passe" value={password} onChange={(event) => setPassword(event.target.value)} required className={inputClass} /><button type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">{showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button></div>
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={loading || status === "loading"} className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-4 py-4 text-base font-bold text-white shadow-lg shadow-blue-700/25 transition hover:from-blue-800 hover:to-blue-700 disabled:cursor-not-allowed disabled:opacity-60"><LogIn className="size-5" />{loading ? "Connexion en cours…" : "Se connecter"}</button>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
