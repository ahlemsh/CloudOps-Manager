// Maps de statut partagées — classes Tailwind COMPLÈTES uniquement
// (jamais de construction dynamique de noms de classes).

export type ServerStatus = "PROVISIONING" | "RUNNING" | "STOPPED" | "MAINTENANCE" | "TERMINATED";
export type AppStatus = "DEPLOYING" | "RUNNING" | "STOPPED" | "FAILED" | "ROLLING_BACK";
export type ProjectStatus = "ACTIVE" | "ARCHIVED" | "SUSPENDED";
export type EnvironmentType = "DEVELOPMENT" | "STAGING" | "PRODUCTION";
export type AlertSeverity = "CRITICAL" | "WARNING" | "INFO";
export type AlertStatus = "ACTIVE" | "ACKNOWLEDGED" | "RESOLVED";
export type RoleName = "ADMIN" | "DEVOPS" | "VIEWER";

type PillStyle = { label: string; pill: string; dot: string };

export const SERVER_STATUS: Record<ServerStatus, PillStyle> = {
  PROVISIONING: {
    label: "Provisionnement",
    pill: "bg-info-soft text-info border border-info/25",
    dot: "bg-info",
  },
  RUNNING: {
    label: "En ligne",
    pill: "bg-success-soft text-success border border-success/25",
    dot: "bg-success pulse-dot",
  },
  STOPPED: {
    label: "Arrêté",
    pill: "bg-surface-2 text-muted border border-line",
    dot: "bg-muted",
  },
  MAINTENANCE: {
    label: "Maintenance",
    pill: "bg-warning-soft text-warning border border-warning/25",
    dot: "bg-warning",
  },
  TERMINATED: {
    label: "Terminé",
    pill: "bg-danger-soft text-danger border border-danger/25",
    dot: "bg-danger",
  },
};

export const APP_STATUS: Record<AppStatus, PillStyle> = {
  DEPLOYING: {
    label: "Déploiement",
    pill: "bg-info-soft text-info border border-info/25",
    dot: "bg-info pulse-dot",
  },
  RUNNING: {
    label: "En ligne",
    pill: "bg-success-soft text-success border border-success/25",
    dot: "bg-success pulse-dot",
  },
  STOPPED: {
    label: "Arrêtée",
    pill: "bg-surface-2 text-muted border border-line",
    dot: "bg-muted",
  },
  FAILED: {
    label: "Échec",
    pill: "bg-danger-soft text-danger border border-danger/25",
    dot: "bg-danger",
  },
  ROLLING_BACK: {
    label: "Retour arrière",
    pill: "bg-warning-soft text-warning border border-warning/25",
    dot: "bg-warning pulse-dot",
  },
};

export const PROJECT_STATUS: Record<ProjectStatus, PillStyle> = {
  ACTIVE: {
    label: "Actif",
    pill: "bg-success-soft text-success border border-success/25",
    dot: "bg-success pulse-dot",
  },
  ARCHIVED: {
    label: "Archivé",
    pill: "bg-surface-2 text-muted border border-line",
    dot: "bg-muted",
  },
  SUSPENDED: {
    label: "Suspendu",
    pill: "bg-warning-soft text-warning border border-warning/25",
    dot: "bg-warning",
  },
};

export const ENVIRONMENT_TYPE: Record<EnvironmentType, PillStyle> = {
  DEVELOPMENT: {
    label: "Développement",
    pill: "bg-info-soft text-info border border-info/25",
    dot: "bg-info",
  },
  STAGING: {
    label: "Staging",
    pill: "bg-warning-soft text-warning border border-warning/25",
    dot: "bg-warning",
  },
  PRODUCTION: {
    label: "Production",
    pill: "bg-accent-soft text-accent-strong border border-accent/30",
    dot: "bg-accent",
  },
};

export const ALERT_SEVERITY: Record<AlertSeverity, PillStyle> = {
  CRITICAL: {
    label: "Critique",
    pill: "bg-danger-soft text-danger border border-danger/30",
    dot: "bg-danger",
  },
  WARNING: {
    label: "Avertissement",
    pill: "bg-warning-soft text-warning border border-warning/30",
    dot: "bg-warning",
  },
  INFO: {
    label: "Information",
    pill: "bg-info-soft text-info border border-info/30",
    dot: "bg-info",
  },
};

export const ALERT_STATUS: Record<AlertStatus, PillStyle> = {
  ACTIVE: {
    label: "Active",
    pill: "bg-danger-soft text-danger border border-danger/30",
    dot: "bg-danger pulse-dot",
  },
  ACKNOWLEDGED: {
    label: "Acquittée",
    pill: "bg-warning-soft text-warning border border-warning/30",
    dot: "bg-warning",
  },
  RESOLVED: {
    label: "Résolue",
    pill: "bg-success-soft text-success border border-success/30",
    dot: "bg-success",
  },
};

export const USER_ROLE: Record<RoleName, PillStyle> = {
  ADMIN: {
    label: "Administrateur",
    pill: "bg-accent-soft text-accent-strong border border-accent/30",
    dot: "bg-accent",
  },
  DEVOPS: {
    label: "DevOps",
    pill: "bg-info-soft text-info border border-info/30",
    dot: "bg-info",
  },
  VIEWER: {
    label: "Lecteur",
    pill: "bg-surface-2 text-muted border border-line",
    dot: "bg-muted",
  },
};

export function statusPill<T extends string>(map: Record<T, PillStyle>, key: T): PillStyle {
  return map[key] ?? {
    label: key,
    pill: "bg-surface-2 text-muted border border-line",
    dot: "bg-muted",
  };
}
