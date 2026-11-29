import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { ok, fail, requireRole } from "@/lib/api";

const flow: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY"],
  READY: ["COMPLETED"],
};

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const a = await requireRole(["KITCHEN_STAFF", "ADMIN"]);
  if ("error" in a) return a.error;
  const p = z.object({ status: z.nativeEnum(OrderStatus) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Invalid status");
  const next = p.data.status;
  const o = await db.order.findUnique({ where: { id: params.id } });
  if (!o) return fail("Order not found", 404);
  if (!flow[o.status]?.includes(next)) return fail(`Cannot move ${o.status} to ${next}`, 409);
  try {
    await db.$transaction(async (tx) => {
      // Compare-and-set on the old status so a retry can never apply twice.
      const r = await tx.order.updateMany({ where: { id: o.id, status: o.status }, data: { status: next } });
      if (r.count !== 1) throw new Error("STALE");
      await tx.orderStatusHistory.create({ data: { orderId: o.id, status: next, changedById: a.user.id } });
      await tx.notification.create({ data: { userId: o.userId, title: `Order #${o.number}: ${next.toLowerCase()}`, body: "Your order status was updated." } });
    });
  } catch {
    return fail("Order changed, please refresh", 409);
  }
  return ok({ id: o.id, status: next });
}
