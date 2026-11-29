import { notFound, redirect } from "next/navigation";
import Header from "@/components/Header";
import PaymentClient from "@/components/PaymentClient";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PaymentPage({ params }: { params: { orderId: string } }) {
  const u = await currentUser();
  if (!u) redirect("/login");
  const o = await db.order.findUnique({ where: { id: params.orderId }, include: { items: true, payments: true } });
  if (!o || o.userId !== u.id) notFound();
  if (o.payments[0]?.status === "PAID") redirect("/customer/dashboard");
  return (
    <>
      <Header />
      <PaymentClient
        orderId={o.id} number={o.number} total={Number(o.total)}
        items={o.items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, price: Number(i.unitPrice) }))}
        onlineEnabled={Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)}
      />
    </>
  );
}
