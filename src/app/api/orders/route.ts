import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, requireRole, round2 } from "@/lib/api";

const schema = z.object({
  type: z.enum(["DINE_IN", "TAKEAWAY"]),
  tableId: z.string().optional(),
  couponCode: z.string().trim().toUpperCase().optional(),
  notes: z.string().max(300).optional(),
  items: z.array(z.object({
    menuItemId: z.string(),
    quantity: z.number().int().min(1).max(20),
    optionIds: z.array(z.string()).default([]),
    instructions: z.string().max(200).optional(),
  })).min(1).max(40),
});

export async function POST(req: Request) {
  const a = await requireRole(["CUSTOMER", "WAITER", "ADMIN"]);
  if ("error" in a) return a.error;
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Invalid order");
  const d = p.data;

  // Prices always come from the database, never from the client.
  const menu = await db.menuItem.findMany({
    where: { id: { in: d.items.map((i) => i.menuItemId) }, available: true },
    include: { groups: { include: { options: true } } },
  });
  const byId = new Map(menu.map((m) => [m.id, m]));
  let subtotal = 0;
  const lines = [];
  for (const it of d.items) {
    const m = byId.get(it.menuItemId);
    if (!m) return fail("An item is unavailable", 422);
    const all = m.groups.flatMap((g) => g.options);
    const chosen = it.optionIds.map((id) => all.find((o) => o.id === id));
    if (chosen.some((o) => !o)) return fail("Invalid customization", 422);
    const sel = chosen.filter((o): o is NonNullable<typeof o> => !!o);
    const unit = round2(Number(m.price) + sel.reduce((s, o) => s + Number(o.priceDelta), 0));
    subtotal += unit * it.quantity;
    lines.push({
      menuItemId: m.id, name: m.name, unitPrice: unit, quantity: it.quantity, instructions: it.instructions,
      customizations: sel.map((o) => ({ id: o.id, name: o.name, priceDelta: Number(o.priceDelta) })),
    });
  }
  subtotal = round2(subtotal);

  if (d.type === "DINE_IN" && !(d.tableId && (await db.diningTable.findUnique({ where: { id: d.tableId } }))))
    return fail("Select a valid table for dine-in", 422);

  let discount = 0;
  let couponId: string | undefined;
  if (d.couponCode) {
    const c = await db.coupon.findUnique({ where: { code: d.couponCode } });
    if (!c || !c.active || (c.expiresAt && c.expiresAt < new Date()) || (c.maxUses !== null && c.usedCount >= c.maxUses) || subtotal < Number(c.minOrder))
      return fail("Coupon is not valid for this order", 422);
    discount = c.type === "PERCENT" ? round2((subtotal * Number(c.value)) / 100) : Math.min(Number(c.value), subtotal);
    couponId = c.id;
  }
  const tax = round2((subtotal - discount) * 0.05);
  const total = round2(subtotal - discount + tax);

  const order = await db.$transaction(async (tx) => {
    if (couponId) await tx.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } });
    return tx.order.create({
      data: {
        userId: a.user.id, type: d.type, tableId: d.tableId, notes: d.notes, couponId,
        subtotal, tax, discount, total,
        items: { create: lines },
        history: { create: { status: "PENDING", changedById: a.user.id } },
        // Method is chosen on the payment page; until then it stays hidden from the kitchen.
        payments: { create: { method: "ONLINE", amount: total } },
      },
      include: { items: true },
    });
  });
  return ok(order, 201);
}

export async function GET() {
  const a = await requireRole(["CUSTOMER", "WAITER", "ADMIN"]);
  if ("error" in a) return a.error;
  const orders = await db.order.findMany({
    where: a.user.role === "CUSTOMER" ? { userId: a.user.id } : {},
    orderBy: { createdAt: "desc" }, take: 50, include: { items: true },
  });
  return ok(orders);
}
