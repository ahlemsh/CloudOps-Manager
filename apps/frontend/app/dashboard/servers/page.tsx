import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import ServersClient, { type Server } from "./servers-client";

async function fetchServers(token: string, apiBase: string): Promise<Server[]> {
  try {
    const res = await fetch(`${apiBase}/servers?limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    // L'API retourne { success, data: { data: [...], meta: {...} }, timestamp }
    const inner = json?.data;
    if (Array.isArray(inner)) return inner;
    if (inner?.data && Array.isArray(inner.data)) return inner.data;
    return [];
  } catch {
    return [];
  }
}

export default async function ServersPage() {
  const session = await getServerSession(authOptions);

  if (!session?.backendToken) redirect("/login");

  const apiBase = getApiBaseUrl(process.env.BACKEND_URL);
  const servers = await fetchServers(session.backendToken, apiBase);

  return (
    <ServersClient
      initialServers={Array.isArray(servers) ? servers : []}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
