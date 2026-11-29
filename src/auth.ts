import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { authConfig } from "./auth.config";

const creds = z.object({ email: z.string().email(), password: z.string().min(8) });

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(raw) {
        const p = creds.safeParse(raw);
        if (!p.success) return null;
        const u = await db.user.findUnique({ where: { email: p.data.email.toLowerCase() } });
        if (!u || !u.active) return null;
        if (!(await bcrypt.compare(p.data.password, u.passwordHash))) return null;
        return { id: u.id, name: u.name, email: u.email, role: u.role } as never;
      },
    }),
  ],
});
