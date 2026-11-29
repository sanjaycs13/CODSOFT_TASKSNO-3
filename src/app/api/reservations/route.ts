import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ok, fail, requireRole } from "@/lib/api";

const DURATION = Number(process.env.RESERVATION_MINUTES ?? 90);
const BUFFER = Number(process.env.RESERVATION_BUFFER_MINUTES ?? 15);
const OPEN = Number(process.env.OPEN_HOUR ?? 11);
const CLOSE = Number(process.env.CLOSE_HOUR ?? 23);
const schema = z.object({
  tableId: z.string(),
  startsAt: z.coerce.date(),
  guests: z.number().int().min(1).max(20),
  notes: z.string().max(300).optional(),
});

export async function POST(req: Request) {
  const a = await requireRole(["CUSTOMER", "ADMIN"]);
  if ("error" in a) return a.error;
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Invalid reservation");
  const start = p.data.startsAt;
  const end = new Date(start.getTime() + DURATION * 60000);
  if (start.getTime() < Date.now() + 30 * 60000) return fail("Pick a time at least 30 minutes from now");
  if (start.getHours() < OPEN || end.getHours() * 60 + end.getMinutes() > CLOSE * 60) return fail(`We take bookings between ${OPEN}:00 and ${CLOSE}:00`);
  const table = await db.diningTable.findUnique({ where: { id: p.data.tableId } });
  if (!table || table.status === "UNAVAILABLE") return fail("Table not available", 422);
  if (p.data.guests > table.capacity) return fail(`This table seats ${table.capacity}`, 422);
  try {
    // Serializable transaction: two overlapping bookings cannot both commit.
    const r = await db.$transaction(async (tx) => {
      const clash = await tx.reservation.findFirst({
        where: {
          tableId: table.id, status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
          startsAt: { lt: new Date(end.getTime() + BUFFER * 60000) },
          endsAt: { gt: new Date(start.getTime() - BUFFER * 60000) },
        },
      });
      if (clash) return null;
      return tx.reservation.create({ data: { userId: a.user.id, tableId: table.id, startsAt: start, endsAt: end, guests: p.data.guests, notes: p.data.notes } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (!r) return fail("That table is already booked for this time", 409);
    return ok(r, 201);
  } catch {
    return fail("That table was just booked, please try another", 409);
  }
}

export async function GET() {
  const a = await requireRole(["CUSTOMER", "ADMIN", "WAITER"]);
  if ("error" in a) return a.error;
  return ok(await db.reservation.findMany({
    where: a.user.role === "CUSTOMER" ? { userId: a.user.id } : {},
    orderBy: { startsAt: "asc" }, take: 100, include: { table: true },
  }));
}
