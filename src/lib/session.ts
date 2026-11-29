import { auth } from "@/auth";
import type { Role } from "@prisma/client";

export type SessionUser = { id: string; role: Role; name?: string | null };
export async function currentUser(): Promise<SessionUser | null> {
  const s = await auth();
  return (s?.user as SessionUser | undefined) ?? null;
}
