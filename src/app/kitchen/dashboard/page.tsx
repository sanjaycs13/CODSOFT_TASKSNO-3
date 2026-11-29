"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type KOrder = { id: string; number: number; type: string; status: string; table: { label: string } | null; items: { id: string; name: string; quantity: number; instructions: string | null; customizations: { name: string }[] | null }[] };
const cols = [["PENDING", "New", "CONFIRMED", "Accept"], ["CONFIRMED", "Accepted", "PREPARING", "Start preparing"], ["PREPARING", "Preparing", "READY", "Mark ready"], ["READY", "Ready", "COMPLETED", "Handed over"]] as const;

export default function Kitchen() {
  const [orders, setOrders] = useState<KOrder[]>([]);
  const [muted, setMuted] = useState(false);
  const [err, setErr] = useState("");
  const seen = useRef(0);

  const beep = useCallback(() => {
    try { const c = new AudioContext(); const o = c.createOscillator(); o.connect(c.destination); o.frequency.value = 880; o.start(); o.stop(c.currentTime + 0.2); } catch { /* audio blocked */ }
  }, []);
  const load = useCallback(async () => {
    const r = await fetch("/api/kitchen/orders", { cache: "no-store" });
    if (!r.ok) return setErr("Could not load orders");
    setErr("");
    const list: KOrder[] = (await r.json()).data;
    const fresh = list.filter((o) => o.status === "PENDING").length;
    if (fresh > seen.current && !muted) beep();
    seen.current = fresh;
    setOrders(list);
  }, [beep, muted]);
  // Polling works on any host (including serverless). Swap for Socket.IO/SSE later if needed.
  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [load]);

  async function move(id: string, status: string) {
    const r = await fetch(`/api/kitchen/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (!r.ok) setErr((await r.json()).error ?? "Update failed");
    load();
  }
  return (
    <main className="min-h-screen bg-gray-900 p-4 text-white">
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-extrabold">Kitchen</h1><button className="btn2 !text-ink" onClick={() => setMuted(!muted)}>{muted ? "Sound off" : "Sound on"}</button></div>
      {err && <p role="alert" className="mb-3 text-red-300">{err}</p>}
      <div className="grid gap-4 md:grid-cols-4">
        {cols.map(([st, label, next, action]) => (
          <section key={st}><h2 className="mb-3 font-bold">{label} ({orders.filter((o) => o.status === st).length})</h2>
            {orders.filter((o) => o.status === st).map((o) => (
              <div key={o.id} className="mb-3 rounded-xl border-t-8 border-accent bg-gray-800 p-4">
                <div className="flex justify-between"><b className="text-2xl">#{o.number}</b><span className="text-sm text-gray-300">{o.type.replace("_", " ")}{o.table ? ` · ${o.table.label}` : ""}</span></div>
                <ul className="my-3 space-y-1">{o.items.map((i) => <li key={i.id}>{i.quantity} × {i.name}{i.customizations?.length ? ` (${i.customizations.map((c) => c.name).join(", ")})` : ""}{i.instructions && <div className="text-sm text-amber-300">Note: {i.instructions}</div>}</li>)}</ul>
                <button onClick={() => move(o.id, next)} className="min-h-[48px] w-full rounded-lg bg-accent font-bold text-gray-900">{action}</button>
              </div>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
