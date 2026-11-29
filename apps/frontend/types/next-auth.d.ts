import "next-auth";

declare module "next-auth" {
  interface Session {
    backendToken?: string;
    error?: "RefreshAccessTokenError";
  }

  interface User {
    backendToken?: string;
    backendRefreshToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    backendToken?: string;
    backendRefreshToken?: string;
    backendTokenExpiresAt?: number;
    error?: "RefreshAccessTokenError";
  }
}
