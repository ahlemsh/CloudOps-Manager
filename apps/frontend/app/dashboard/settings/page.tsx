import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { getApiBaseUrl } from "@/lib/api";
import SettingsClient from "./settings-client";

export interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

async function fetchUserProfile(token: string, apiBase: string): Promise<UserProfile | null> {
  try {
    const res = await fetch(`${apiBase}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? json;
  } catch {
    return null;
  }
}

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.backendToken) redirect("/login");

  const apiBase = getApiBaseUrl(process.env.BACKEND_URL);
  const userProfile = await fetchUserProfile(session.backendToken, apiBase);

  if (!userProfile) {
    redirect("/login");
  }

  return (
    <SettingsClient
      userProfile={userProfile}
      token={session.backendToken}
      apiBase={apiBase}
    />
  );
}
