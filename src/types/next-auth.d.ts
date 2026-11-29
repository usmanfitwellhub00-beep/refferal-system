import type { DefaultSession } from "next-auth";

// Augments NextAuth's Session type with the Mongo profile id, set in the
// session callback in src/auth.ts. loginMode records which credential
// shape authorize() matched this session against - "code" (the 8-char
// referral/login code - see CODE_RE in src/auth.ts) or "credentials"
// (email/phone + password) - so pages can tell a GM-code sign-in apart
// from an employee sign-in for the SAME account (see
// src/lib/auth.ts's requireRole()/requireDashboardAccess() and
// src/app/page.tsx).
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      loginMode?: "code" | "credentials";
    } & DefaultSession["user"];
  }

  interface User {
    loginMode?: "code" | "credentials";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    loginMode?: "code" | "credentials";
  }
}
