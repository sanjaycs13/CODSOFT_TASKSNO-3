import type { NextAuthConfig } from "next-auth";

// Edge-safe config (no database imports) shared by auth.ts and middleware.ts
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.role = (user as { role?: string }).role;
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        Object.assign(session.user, { id: token.sub, role: token.role });
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
