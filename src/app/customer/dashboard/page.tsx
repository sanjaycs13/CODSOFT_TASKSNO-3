import Header from "@/components/Header";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CustomerDashboard() {
  const u = await currentUser();
  if (!u) redirect("/login");
  const [orders, reservations] = await Promise.all([
    db.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 20, include: { items: true, payments: true } }),
    db.reservation.findMany({ where: { userId: u.id, startsAt: { gte: new Date() } }, include: { table: true }, orderBy: { startsAt: "asc" } }),
  ]);
  const active = orders.filter((o) => !["COMPLETED", "CANCELLED", "DELIVERED"].includes(o.status)).length;
  const stats: [string, number][] = [["Orders", orders.length], ["Active orders", active], ["Upcoming reservations", reservations.length]];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="text-3xl font-extrabold">Hello, {u.name}</h1>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {stats.map(([l, v]) => <div key={l} className="card"><div className="text-sm text-stone-500">{l}</div><div className="text-3xl font-extrabold">{v}</div></div>)}
        </div>
        <div className="card mt-6"><b>Recent orders (status refreshes when you reload)</b>
          <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-stone-500"><th className="py-2">Order</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th></tr></thead>
            <tbody>{orders.map((o) => <tr key={o.id} className="border-t border-stone-100"><td className="py-2">#{o.number}</td><td>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</td><td>₹{Number(o.total).toFixed(2)}</td><td>{o.status}</td><td>{o.payments[0]?.method === "ONLINE" && o.payments[0]?.status !== "PAID" ? <a className="font-semibold text-brand-dark" href={`/payment/${o.id}`}>Pay now</a> : `${o.payments[0]?.method} · ${o.payments[0]?.status}`}</td></tr>)}</tbody></table>
        </div>
      </main>
    </>
  );
}
