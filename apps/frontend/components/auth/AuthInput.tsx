"use client";

import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

const BASE =
  "w-full rounded-xl border border-line bg-surface py-3.5 pl-11 pr-11 text-sm text-fg transition-colors placeholder:text-muted/70 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/25";

export const AuthInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & {
    icon: ReactNode;
    passwordToggle?: boolean;
    invalid?: boolean;
  }
>(function AuthInput({ icon, passwordToggle, invalid, className = "", type, ...rest }, ref) {
  const [visible, setVisible] = useState(false);
  const resolvedType = passwordToggle ? (visible ? "text" : "password") : type;

  return (
    <div className="relative">
      <span
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        aria-hidden="true"
      >
        {icon}
      </span>
      <input
        ref={ref}
        type={resolvedType}
        aria-invalid={invalid || undefined}
        className={`${BASE} ${invalid ? "border-danger/60" : ""} ${className}`}
        {...rest}
      />
      {passwordToggle && (
        <button
          type="button"
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          onClick={() => setVisible((v) => !v)}
          className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          {visible ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
        </button>
      )}
    </div>
  );
});
