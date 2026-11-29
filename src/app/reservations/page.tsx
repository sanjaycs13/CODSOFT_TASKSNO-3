import Header from "@/components/Header";
import ReservationForm from "@/components/ReservationForm";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export default async function Reservations() {
  const tables = await db.diningTable.findMany({ where: { status: { not: "UNAVAILABLE" } }, orderBy: { label: "asc" } });
  return (<><Header /><main className="mx-auto max-w-5xl px-6 py-8"><h1 className="text-3xl font-extrabold">Reserve a table</h1><p className="mt-1 text-stone-600">Bookings last {process.env.RESERVATION_MINUTES ?? 90} minutes.</p><ReservationForm tables={tables.map((t) => ({ id: t.id, label: t.label, capacity: t.capacity }))} /></main></>);
}
