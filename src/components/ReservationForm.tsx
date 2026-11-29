"use client";
import { useState } from "react";

export default function ReservationForm({ tables }: { tables: { id: string; label: string; capacity: number }[] }) {
  const [f, setF] = useState({ tableId: tables[0]?.id ?? "", startsAt: "", guests: 2, notes: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    const r = await fetch("/api/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, startsAt: new Date(f.startsAt).toISOString(), guests: Number(f.guests) }) });
    if (r.status === 401) return setMsg({ ok: false, text: "Please log in as a customer to reserve." });
    const j = await r.json();
    setMsg(r.ok ? { ok: true, text: "Reservation confirmed!" } : { ok: false, text: j.error });
  }
  return (
    <form onSubmit={submit} className="card mt-6 max-w-md">
      <label className="block text-sm font-semibold">Table<select className="input" value={f.tableId} onChange={(e) => setF({ ...f, tableId: e.target.value })}>{tables.map((t) => <option key={t.id} value={t.id}>{t.label} · {t.capacity} seats</option>)}</select></label>
      <label className="mt-3 block text-sm font-semibold">Date and time<input required type="datetime-local" className="input" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} /></label>
      <label className="mt-3 block text-sm font-semibold">Guests<input type="number" min={1} max={20} className="input" value={f.guests} onChange={(e) => setF({ ...f, guests: Number(e.target.value) })} /></label>
      <label className="mt-3 block text-sm font-semibold">Special requests<input className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
      <button className="btn mt-4 w-full">Confirm reservation</button>
      {msg && <p role="alert" className={`mt-3 text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p>}
    </form>
  );
}
