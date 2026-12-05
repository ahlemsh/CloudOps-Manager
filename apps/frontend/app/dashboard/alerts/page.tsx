import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import AlertsClient, { type Alert, type AlertRule } from "./alerts-client";

async function fetchAlerts(token: string, apiBase: string): Promise<Alert[]> {
  try {
    const res = await fetch(`${apiBase}/alerts?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.data ?? []) as Alert[];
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
    const json = await res.json();
    return (json?.data ?? []) as AlertRule[];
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
      initialAlerts={Array.isArray(alerts) ? alerts : []}
      initialRules={Array.isArray(rules) ? rules : []}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
