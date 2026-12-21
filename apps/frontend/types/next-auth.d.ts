import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      role: string;
    };
    backendToken?: string;
    error?: string;
  }

  interface User {
    id: string;
    email: string;
    role?: string;
    backendToken?: string;
    backendRefreshToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    userEmail?: string;
    userRole?: string;
    backendToken?: string;
    backendRefreshToken?: string;
    backendTokenExpiresAt?: number;
    error?: string;
  }
}
