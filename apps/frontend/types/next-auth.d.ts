import "next-auth";

declare module "next-auth" {
  interface Session {
    backendToken?: string;
    error?: "RefreshAccessTokenError";
    user?: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
      id?: string;
      role?: string;
    };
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
    userId?: string;
    userRole?: string;
    userEmail?: string;
    error?: "RefreshAccessTokenError";
  }
}
