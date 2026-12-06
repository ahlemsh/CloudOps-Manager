import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import ApplicationsClient, { type Application } from "./applications-client";

function unwrapList<T>(json: unknown): T[] {
  const inner = (json as Record<string, unknown>)?.data;
  if (Array.isArray(inner)) return inner as T[];
  if (inner && Array.isArray((inner as Record<string, unknown>).data))
    return (inner as Record<string, unknown>).data as T[];
  return [];
}

async function fetchApplications(token: string, apiBase: string): Promise<Application[]> {
  try {
    const res = await fetch(`${apiBase}/applications`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    return unwrapList<Application>(await res.json());
  } catch {
    return [];
  }
}

export default async function ApplicationsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.backendToken) redirect("/login");

  const apiBase = getApiBaseUrl(process.env.BACKEND_URL);
  const applications = await fetchApplications(session.backendToken, apiBase);

  return (
    <ApplicationsClient
      initialApplications={applications}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
