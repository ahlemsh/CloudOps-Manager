"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface UserProfile {
  email: string;
  first_name: string;
  last_name: string;
  role: string;
}
 
export function getToken(session: unknown): string | null {
  return (session as { backendToken?: string })?.backendToken ?? null;
}

export function useProfile() {
  const { data: session, status } = useSession();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    const token = getToken(session);
    if (!token) return;
    fetch(`${API}/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setProfile)
      .catch(() => null);
  }, [session, status]);

  const fullName = profile
    ? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || profile.email
    : null;

  return { profile, fullName, setProfile };
}
