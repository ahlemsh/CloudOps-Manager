import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import AlertsClient, { type Alert, type AlertRule } from "./alerts-client";

function unwrapList<T>(json: unknown): T[] {
  const inner = (json as Record<string, unknown>)?.data;
  if (Array.isArray(inner)) return inner as T[];
  if (inner && Array.isArray((inner as Record<string, unknown>).data))
    return (inner as Record<string, unknown>).data as T[];
  return [];
}

async function fetchAlerts(token: string, apiBase: string): Promise<Alert[]> {
  try {
    const res = await fetch(`${apiBase}/alerts?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    return unwrapList<Alert>(await res.json());
  } catch {
    return [];
  }
}

async function fetchAlertRules(token: string, apiBase: string): Promise<AlertRule[]> {
  try {
    const res = await fetch(`${apiBase}/alerts/rules`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    return unwrapList<AlertRule>(await res.json());
  } catch {
    return [];
  }
}

export default async function AlertsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.backendToken) redirect("/login");

  const apiBase = getApiBaseUrl(process.env.BACKEND_URL);
  const [alerts, rules] = await Promise.all([
    fetchAlerts(session.backendToken, apiBase),
    fetchAlertRules(session.backendToken, apiBase),
  ]);

  return (
    <AlertsClient
      initialAlerts={alerts}
      initialRules={rules}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
