import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, requireRole } from "@/lib/api";

// Customer chooses "pay at restaurant": the order now becomes visible to the kitchen.
export async function POST(req: Request) {
  const a = await requireRole(["CUSTOMER", "ADMIN", "WAITER"]);
  if ("error" in a) return a.error;
  const p = z.object({ orderId: z.string() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Invalid request");
  const order = await db.order.findUnique({ where: { id: p.data.orderId }, include: { payments: true } });
  if (!order || order.userId !== a.user.id) return fail("Order not found", 404);
  const pay = order.payments[0];
  if (!pay || pay.status === "PAID") return fail("Payment already completed", 409);
  await db.payment.update({ where: { id: pay.id }, data: { method: "CASH" } });
  return ok({ method: "CASH", status: "PENDING" });
}
