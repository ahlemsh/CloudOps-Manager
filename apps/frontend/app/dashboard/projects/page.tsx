import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import ProjectsClient, { type Project } from "./projects-client";

async function fetchProjects(token: string, apiBase: string): Promise<Project[]> {
  try {
    const res = await fetch(`${apiBase}/projects`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    const inner = json?.data;
    if (Array.isArray(inner)) return inner;
    if (inner?.data && Array.isArray(inner.data)) return inner.data;
    return [];
  } catch {
    return [];
  }
}

export default async function ProjectsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.backendToken) redirect("/login");

  const apiBase = getApiBaseUrl(process.env.BACKEND_URL);
  const projects = await fetchProjects(session.backendToken, apiBase);

  return (
    <ProjectsClient
      initialProjects={Array.isArray(projects) ? projects : []}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
