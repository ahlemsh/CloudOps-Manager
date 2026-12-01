import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import UsersClient, { type User } from "./users-client";

async function fetchUsers(token: string, apiBase: string): Promise<User[]> {
  try {
    const res = await fetch(`${apiBase}/users`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.data ?? []) as User[];
  } catch {
    return [];
  }
}

export default async function UsersPage() {
  const session = await getServerSession(authOptions);

  if (!session?.backendToken) redirect("/login");

  const apiBase = getApiBaseUrl(process.env.BACKEND_URL);
  const users = await fetchUsers(session.backendToken, apiBase);

  return (
    <UsersClient
      initialUsers={users}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
