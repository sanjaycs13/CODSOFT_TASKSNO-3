"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Item = { id: string; name: string; description: string; price: number; isVeg: boolean; prep: number; available: boolean; category: string; image: string | null };
type Table = { id: string; label: string; capacity: number };
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function MenuClient({ items, tables }: { items: Item[]; tables: Table[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [veg, setVeg] = useState<"all" | "veg" | "non">("all");
  const [sort, setSort] = useState<"popular" | "price">("popular");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [type, setType] = useState<"DINE_IN" | "TAKEAWAY">("TAKEAWAY");
  const [tableId, setTableId] = useState("");
  const [coupon, setCoupon] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const cats = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const shown = useMemo(() => {
    const r = items.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()) && (cat === "All" || i.category === cat) && (veg === "all" || (veg === "veg") === i.isVeg));
    return sort === "price" ? [...r].sort((a, b) => a.price - b.price) : r;
  }, [items, q, cat, veg, sort]);
  const lines = items.filter((i) => cart[i.id]);
  const subtotal = lines.reduce((s, i) => s + i.price * cart[i.id], 0);
  const setQty = (id: string, d: number) =>
    setCart((c) => {
      const n = Math.max(0, Math.min(20, (c[id] ?? 0) + d));
      const rest = { ...c };
      delete rest[id];
      return n ? { ...rest, [id]: n } : rest;
    });

  async function place() {
    setBusy(true); setMsg("");
    const res = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, tableId: type === "DINE_IN" ? tableId : undefined, couponCode: coupon || undefined, items: lines.map((i) => ({ menuItemId: i.id, quantity: cart[i.id] })) }),
    });
    setBusy(false);
    if (res.status === 401) return router.push("/login");
    const j = await res.json();
    if (!res.ok) return setMsg(j.error ?? "Could not place order");
    router.push(`/payment/${j.data.id}`);
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-[1fr_340px]">
      <section>
        <h1 className="text-3xl font-extrabold">Our Menu</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <input aria-label="Search dishes" className="input mt-0 max-w-xs" placeholder="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Diet" className="input mt-0 w-auto" value={veg} onChange={(e) => setVeg(e.target.value as typeof veg)}><option value="all">Veg and non-veg</option><option value="veg">Veg</option><option value="non">Non-veg</option></select>
          <select aria-label="Sort" className="input mt-0 w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="popular">Popular</option><option value="price">Price: low to high</option></select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">{cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-4 py-2 text-sm ${cat === c ? "border-brand-dark bg-brand-dark text-white" : "border-stone-300 bg-white"}`}>{c}</button>)}</div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((i) => (
            <div key={i.id} className="card">
              {i.image ? <img src={i.image} alt={i.name} className="mb-3 h-36 w-full rounded-xl object-cover" /> : <div aria-hidden="true" className="mb-3 flex h-36 items-center justify-center rounded-xl bg-orange-100 text-3xl font-extrabold text-orange-300">{i.name[0]}</div>}
              <div className="flex items-start justify-between"><b>{i.name}</b><span aria-label={i.isVeg ? "Vegetarian" : "Non-vegetarian"} className={`mt-1 inline-block h-3 w-3 rounded-full ${i.isVeg ? "bg-green-600" : "bg-red-600"}`} /></div>
              <p className="mt-1 text-sm text-stone-600">{i.description}</p>
              <div className="mt-3 flex items-center justify-between"><b>{inr(i.price)}</b><span className="text-xs text-stone-500">{i.prep} min</span><button disabled={!i.available} onClick={() => setQty(i.id, 1)} className="btn !min-h-[40px] !px-3">{i.available ? "Add" : "Unavailable"}</button></div>
            </div>
          ))}
        </div>
      </section>
      <aside className="card h-fit lg:sticky lg:top-4">
        <h2 className="text-lg font-bold">Your cart</h2>
        {lines.length === 0 && <p className="mt-3 text-sm text-stone-500">Your cart is empty.</p>}
        {lines.map((i) => (
          <div key={i.id} className="mt-3 flex items-center justify-between border-b border-stone-100 pb-2 text-sm">
            <span>{i.name}</span>
            <span className="flex items-center gap-2"><button aria-label={`Remove one ${i.name}`} className="btn2 !min-h-[36px] !px-2" onClick={() => setQty(i.id, -1)}>−</button>{cart[i.id]}<button aria-label={`Add one ${i.name}`} className="btn2 !min-h-[36px] !px-2" onClick={() => setQty(i.id, 1)}>+</button></span>
          </div>
        ))}
        {lines.length > 0 && (
          <>
            <div className="mt-3 flex justify-between text-sm"><span>Subtotal</span><b>{inr(subtotal)}</b></div>
            <p className="text-xs text-stone-500">Tax and discounts are calculated on the server.</p>
            <label className="mt-3 block text-sm font-semibold">Order type<select className="input" value={type} onChange={(e) => setType(e.target.value as typeof type)}><option value="TAKEAWAY">Takeaway</option><option value="DINE_IN">Dine-in</option></select></label>
            {type === "DINE_IN" && <label className="mt-3 block text-sm font-semibold">Table<select className="input" value={tableId} onChange={(e) => setTableId(e.target.value)}><option value="">Select table</option>{tables.map((t) => <option key={t.id} value={t.id}>{t.label} · {t.capacity} seats</option>)}</select></label>}
            <label className="mt-3 block text-sm font-semibold">Coupon<input className="input" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="WELCOME10" /></label>
            <button className="btn mt-4 w-full" disabled={busy} onClick={place}>{busy ? "Placing…" : "Place order (pay at restaurant)"}</button>
            {msg && <p role="alert" className="mt-2 text-sm text-red-700">{msg}</p>}
          </>
        )}
      </aside>
    </main>
  );
}
