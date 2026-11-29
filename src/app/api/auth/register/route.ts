import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/),
});

export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Use a valid name, email and a password of 8+ characters with letters and numbers");
  if (await db.user.findUnique({ where: { email: p.data.email } })) return fail("Email already registered", 409);
  // Role is always CUSTOMER here; any role sent by the client is ignored.
  const user = await db.user.create({
    data: { name: p.data.name, email: p.data.email, passwordHash: await bcrypt.hash(p.data.password, 12), role: "CUSTOMER" },
    select: { id: true, email: true },
  });
  return ok(user, 201);
}
