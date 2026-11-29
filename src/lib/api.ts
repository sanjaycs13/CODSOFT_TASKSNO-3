import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { currentUser, type SessionUser } from "@/lib/session";

export const ok = (data: unknown, status = 200) => NextResponse.json({ data }, { status });
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

// Server-side authorization: never trust a role sent by the client.
export async function requireRole(roles: Role[]): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await currentUser();
  if (!user) return { error: fail("Unauthorized", 401) };
  if (!roles.includes(user.role)) return { error: fail("Forbidden", 403) };
  return { user };
}
