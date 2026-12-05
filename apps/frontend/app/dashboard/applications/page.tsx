import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import ApplicationsClient, { type Application } from "./applications-client";

async function fetchApplications(token: string, apiBase: string): Promise<Application[]> {
  try {
    const res = await fetch(`${apiBase}/applications`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.data ?? []) as Application[];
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
      initialApplications={Array.isArray(applications) ? applications : []}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
