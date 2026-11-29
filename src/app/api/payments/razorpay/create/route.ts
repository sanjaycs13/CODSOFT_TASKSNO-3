import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, requireRole } from "@/lib/api";

export async function POST(req: Request) {
  const a = await requireRole(["CUSTOMER", "ADMIN", "WAITER"]);
  if ("error" in a) return a.error;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) return fail("Online payments are not configured", 503);
  const p = z.object({ orderId: z.string() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Invalid request");
  const order = await db.order.findUnique({ where: { id: p.data.orderId }, include: { payments: true } });
  if (!order || order.userId !== a.user.id) return fail("Order not found", 404);
  const pay = order.payments[0];
  if (!pay || pay.status === "PAID") return fail("Payment already completed", 409);
  const amount = Math.round(Number(order.total) * 100); // amount always from the database, in paise
  let rpId = pay.providerOrderId;
  if (!rpId) {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64") },
      body: JSON.stringify({ amount, currency: "INR", receipt: `order_${order.number}` }),
    });
    if (!res.ok) return fail("Could not start online payment", 502);
    rpId = ((await res.json()) as { id: string }).id;
    await db.payment.update({ where: { id: pay.id }, data: { method: "ONLINE", providerOrderId: rpId } });
  }
  return ok({ keyId, razorpayOrderId: rpId, amount });
}
