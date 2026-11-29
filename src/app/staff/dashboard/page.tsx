import Header from "@/components/Header";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
const tone: Record<string, string> = { AVAILABLE: "bg-green-100 text-green-900", OCCUPIED: "bg-red-100 text-red-900", RESERVED: "bg-amber-100 text-amber-900", CLEANING: "bg-stone-200", UNAVAILABLE: "bg-stone-300" };

export default async function Staff() {
  const tables = await db.diningTable.findMany({ orderBy: { label: "asc" }, include: { orders: { where: { status: { in: ["PENDING", "CONFIRMED", "PREPARING", "READY"] } } } } });
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="text-3xl font-extrabold">Floor layout</h1>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tables.map((t) => <div key={t.id} className={`rounded-2xl p-4 ${tone[t.status]}`}><b className="text-xl">{t.label}</b><div className="text-sm">{t.capacity} seats</div><div className="mt-2 text-sm font-semibold">{t.orders.length ? `${t.orders.length} open order(s)` : t.status}</div></div>)}
        </div>
      </main>
    </>
  );
}
