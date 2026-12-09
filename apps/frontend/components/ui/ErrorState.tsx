import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";

export function ErrorState({
  title = "Une erreur est survenue",
  message,
  action,
}: {
  title?: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="fade-up flex flex-col items-center justify-center gap-3 px-6 py-14 text-center"
    >
      <span className="grid size-14 place-items-center rounded-2xl border border-danger/25 bg-danger-soft text-danger" aria-hidden="true">
        <CircleAlert className="size-7" />
      </span>
      <div>
        <p className="text-sm font-semibold text-fg">{title}</p>
        <p className="mt-1 max-w-md text-sm text-muted">
          {message ?? "Impossible de charger les données pour le moment. Veuillez réessayer."}
        </p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
