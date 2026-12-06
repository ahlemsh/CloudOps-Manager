import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import MetricsClient from "./metrics-client";

interface Server {
  id: string;
  name: string;
  status: string;
  provider: string;
  region: string;
  ram_gb: number;
}

interface GlobalMetrics {
  total_servers: number;
  running_servers: number;
  avg_cpu: number;
  avg_ram: number;
  avg_disk: number;
  total_alerts: number;
  servers: Array<{
    server_id: string;
    server_name: string;
    latest_cpu: number;
    latest_ram: number;
    latest_disk: number;
  }>;
}

function unwrapList<T>(json: unknown): T[] {
  const inner = (json as Record<string, unknown>)?.data;
  if (Array.isArray(inner)) return inner as T[];
  if (inner && Array.isArray((inner as Record<string, unknown>).data))
    return (inner as Record<string, unknown>).data as T[];
  return [];
}

async function fetchServers(token: string, apiBase: string): Promise<Server[]> {
  try {
    const res = await fetch(`${apiBase}/servers`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    return unwrapList<Server>(await res.json());
  } catch {
    return [];
  }
}

async function fetchGlobalMetrics(token: string, apiBase: string): Promise<GlobalMetrics | null> {
  try {
    const res = await fetch(`${apiBase}/dashboard/metrics`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json() as Record<string, unknown>;
    return (json?.data ?? json) as GlobalMetrics;
  } catch {
    return null;
  }
}

export default async function MetricsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.backendToken) redirect("/login");

  const apiBase = getApiBaseUrl(process.env.BACKEND_URL);
  const [servers, globalMetrics] = await Promise.all([
    fetchServers(session.backendToken, apiBase),
    fetchGlobalMetrics(session.backendToken, apiBase),
  ]);

  return (
    <MetricsClient
      servers={servers}
      globalMetrics={globalMetrics}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
