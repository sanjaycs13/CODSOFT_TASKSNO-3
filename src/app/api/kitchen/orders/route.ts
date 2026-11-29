import { db } from "@/lib/db";
import { ok, requireRole } from "@/lib/api";

export async function GET() {
  const a = await requireRole(["KITCHEN_STAFF", "ADMIN"]);
  if ("error" in a) return a.error;
  const orders = await db.order.findMany({
    where: {
      status: { in: ["PENDING", "CONFIRMED", "PREPARING", "READY"] },
      payments: { some: { OR: [{ status: "PAID" }, { method: { in: ["CASH", "COD"] } }] } },
    },
    orderBy: { createdAt: "asc" },
    select: { id: true, number: true, type: true, status: true, createdAt: true, notes: true, table: { select: { label: true } }, items: { select: { id: true, name: true, quantity: true, instructions: true, customizations: true } } },
  });
  return ok(orders);
}
