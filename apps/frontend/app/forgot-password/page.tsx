"use client";

import { useState } from "react";
import Link from "next/link";
import { getApiBaseUrl, getApiErrorMessage } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) {
        setError(await getApiErrorMessage(response, "Impossible d’envoyer le lien. Réessayez."));
        return;
      }
      setSent(true);
    } catch {
      setError("Impossible de joindre le serveur. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-2xl sm:p-10">
        <h1 className="text-center text-2xl font-bold text-slate-900">Mot de passe oublié</h1>
        <p className="mb-6 mt-2 text-center text-sm text-slate-500">
          Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation.
        </p>

        {sent ? (
          <div className="space-y-4 text-center">
            <p role="status" className="text-sm text-green-700">
              Si un compte correspond à cette adresse, un lien de réinitialisation vient d’être envoyé.
            </p>
            <Link href="/login" className="text-sm font-medium text-blue-700 hover:underline">
              Retour à la connexion
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Adresse e-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nom@exemple.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Envoi en cours…" : "Envoyer le lien"}
            </button>
            <p className="text-center text-sm text-slate-500">
              <Link href="/login" className="font-medium text-blue-700 hover:underline">
                Retour à la connexion
              </Link>
            </p>
          </form>
        )}
      </section>
    </main>
  );
}
