"use client";

import { useMemo } from "react";

export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: string; bar: string; text: string };

const LEVELS: Record<number, { label: string; bar: string; text: string }> = {
  0: { label: "Très faible", bar: "bg-danger", text: "text-danger" },
  1: { label: "Faible", bar: "bg-danger", text: "text-danger" },
  2: { label: "Moyen", bar: "bg-warning", text: "text-warning" },
  3: { label: "Bon", bar: "bg-info", text: "text-info" },
  4: { label: "Excellent", bar: "bg-success", text: "text-success" },
};

function computeStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) score++;
  return Math.min(4, score) as 0 | 1 | 2 | 3 | 4;
}

export function PasswordStrength({ password }: { password: string }) {
  const strength = useMemo(() => {
    const score = computeStrength(password);
    return { score, ...LEVELS[score] };
  }, [password]);

  if (!password) return null;

  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-1 gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i <= strength.score ? strength.bar : "bg-surface-2"
              }`}
            />
          ))}
        </div>
        <span className={`text-xs font-medium ${strength.text}`}>{strength.label}</span>
      </div>
      <p className="mt-1.5 text-xs text-muted">
        Utilisez au moins 12 caractères, des majuscules, des chiffres et des symboles.
      </p>
      <span className="sr-only">
        Robustesse du mot de passe : {strength.label}, niveau {strength.score} sur 4.
      </span>
    </div>
  );
}
