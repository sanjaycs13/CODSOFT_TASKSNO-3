import Header from "@/components/Header";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [orders, active, customers, pending, revenue, recent] = await Promise.all([
    db.order.count(),
    db.order.count({ where: { status: { in: ["PENDING", "CONFIRMED", "PREPARING", "READY"] } } }),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.reservation.count({ where: { status: "PENDING" } }),
    db.order.aggregate({ _sum: { total: true }, where: { createdAt: { gte: today }, status: { not: "CANCELLED" } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: true } }),
  ]);
  const stats: [string, string | number][] = [["Total orders", orders], ["Today's revenue", "₹" + Number(revenue._sum.total ?? 0).toFixed(2)], ["Active orders", active], ["Customers", customers], ["Pending reservations", pending]];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-3xl font-extrabold">Restaurant overview</h1>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{stats.map(([l, v]) => <div key={l} className="card"><div className="text-sm text-stone-500">{l}</div><div className="text-2xl font-extrabold">{v}</div></div>)}</div>
        <div className="card mt-6"><b>Recent orders</b>
          <table className="mt-3 w-full text-sm"><tbody>{recent.map((o) => <tr key={o.id} className="border-t border-stone-100"><td className="py-2">#{o.number}</td><td>{o.user.name}</td><td>{o.type}</td><td>₹{Number(o.total).toFixed(2)}</td><td>{o.status}</td></tr>)}</tbody></table>
        </div>
      </main>
    </>
  );
}
