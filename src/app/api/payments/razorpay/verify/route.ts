import crypto from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, requireRole } from "@/lib/api";

const schema = z.object({ orderId: z.string(), razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() });

// Payment is marked PAID only after the signature is verified on the server.
export async function POST(req: Request) {
  const a = await requireRole(["CUSTOMER", "ADMIN", "WAITER"]);
  if ("error" in a) return a.error;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return fail("Online payments are not configured", 503);
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Invalid request");
  const d = p.data;
  const order = await db.order.findUnique({ where: { id: d.orderId }, include: { payments: true } });
  if (!order || order.userId !== a.user.id) return fail("Order not found", 404);
  const pay = order.payments.find((x) => x.providerOrderId === d.razorpay_order_id);
  if (!pay) return fail("Payment not found", 404);
  const expected = crypto.createHmac("sha256", secret).update(`${d.razorpay_order_id}|${d.razorpay_payment_id}`).digest("hex");
  const sig = d.razorpay_signature;
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return fail("Payment verification failed", 400);
  const r = await db.payment.updateMany({ where: { id: pay.id, status: { not: "PAID" } }, data: { status: "PAID", providerPaymentId: d.razorpay_payment_id } });
  if (r.count === 1) await db.notification.create({ data: { userId: order.userId, title: `Payment received for order #${order.number}`, body: "Thank you!" } });
  return ok({ paid: true });
}
