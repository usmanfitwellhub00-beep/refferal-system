import type { NextAuthConfig } from "next-auth";

// Edge-safe config: no providers/callbacks that touch Mongoose or bcrypt -
// those need Node APIs the Edge middleware runtime doesn't have. Middleware
// (src/proxy.ts) builds its own lightweight NextAuth instance from just
// this config, purely to read the JWT session cookie. The full config with
// the actual Credentials provider lives in src/auth.ts and is used by the
// sign-in route, Server Actions, and Server Components.
export default {
  providers: [],
  pages: { signIn: "/login" },
} satisfies NextAuthConfig;
