import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { getApiBaseUrl } from "@/lib/api";

interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}

function unwrapResponse(payload: unknown): unknown {
  if (typeof payload === "object" && payload !== null && "data" in payload) {
    return payload.data;
  }
  return payload;
}

function isTokenResponse(value: unknown): value is TokenResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "accessToken" in value &&
    typeof value.accessToken === "string" &&
    "refreshToken" in value &&
    typeof value.refreshToken === "string"
  );
}

function getTokenExpiry(token: string): number {
  try {
    const payload = token.split(".")[1];
    if (!payload) return 0;
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      typeof claims === "object" &&
      claims !== null &&
      "exp" in claims &&
      typeof claims.exp === "number"
    ) {
      return claims.exp * 1000;
    }
  } catch {
    return 0;
  }
  return 0;
}

function decodeTokenClaims(token: string): Record<string, unknown> {
  try {
    const payload = token.split(".")[1];
    if (!payload) return {};
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return {};
  }
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  providers: [
    CredentialsProvider({
      name: "Email et mot de passe",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;

        const response = await fetch(`${getApiBaseUrl(process.env.BACKEND_URL)}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: credentials.email,
            password: credentials.password,
          }),
        });
        if (response.status === 401) return null;
        if (!response.ok) {
          throw new Error(`Authentication request failed with status ${response.status}`);
        }

        const payload: unknown = await response.json();
        const tokens = unwrapResponse(payload);
        if (!isTokenResponse(tokens)) {
          throw new Error("Réponse d’authentification invalide");
        }

        return {
          id: credentials.email,
          email: credentials.email,
          backendToken: tokens.accessToken,
          backendRefreshToken: tokens.refreshToken,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.backendToken && user.backendRefreshToken) {
        token.backendToken = user.backendToken;
        token.backendRefreshToken = user.backendRefreshToken;
        token.backendTokenExpiresAt = getTokenExpiry(user.backendToken);
        
        // Decode token to get user info including role
        const claims = decodeTokenClaims(user.backendToken);
        token.userId = claims.sub as string;
        token.userRole = claims.role as string;
        token.userEmail = claims.email as string;
        
        delete token.error;
        return token;
      }

      if (
        token.backendToken &&
        token.backendTokenExpiresAt &&
        Date.now() < token.backendTokenExpiresAt - 30_000
      ) {
        return token;
      }

      if (!token.backendRefreshToken) {
        token.error = "RefreshAccessTokenError";
        return token;
      }

      try {
        const response = await fetch(
          `${getApiBaseUrl(process.env.BACKEND_URL)}/auth/refresh`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken: token.backendRefreshToken }),
          },
        );
        if (!response.ok) throw new Error(`Refresh failed with status ${response.status}`);

        const payload: unknown = await response.json();
        const tokens = unwrapResponse(payload);
        if (!isTokenResponse(tokens)) throw new Error("Invalid refresh response");

        token.backendToken = tokens.accessToken;
        token.backendRefreshToken = tokens.refreshToken;
        token.backendTokenExpiresAt = getTokenExpiry(tokens.accessToken);
        
        // Decode refreshed token to get updated user info
        const claims = decodeTokenClaims(tokens.accessToken);
        token.userId = claims.sub as string;
        token.userRole = claims.role as string;
        token.userEmail = claims.email as string;
        
        delete token.error;
      } catch (error) {
        console.error("[NextAuth] Backend token refresh failed", error);
        delete token.backendToken;
        delete token.backendRefreshToken;
        delete token.backendTokenExpiresAt;
        token.error = "RefreshAccessTokenError";
      }
      return token;
    },
    async session({ session, token }) {
      session.backendToken = token.backendToken;
      session.error = token.error;
      
      // Pass user info to session
      if (token.userId && token.userRole && token.userEmail) {
        session.user = {
          id: token.userId as string,
          email: token.userEmail as string,
          role: token.userRole as string,
        };
      }
      
      return session;
    },
  },
};
