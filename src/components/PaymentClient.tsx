"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { orderId: string; number: number; total: number; items: { id: string; name: string; quantity: number; price: number }[]; onlineEnabled: boolean };
type RzpCtor = new (o: Record<string, unknown>) => { open(): void };
const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2 });

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as unknown as { Razorpay?: RzpCtor }).Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function PaymentClient({ orderId, number, total, items, onlineEnabled }: Props) {
  const router = useRouter();
  const [method, setMethod] = useState<"CASH" | "ONLINE">("CASH");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pay() {
    setBusy(true); setErr("");
    try {
      if (method === "CASH") {
        const r = await fetch("/api/payments/cash", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) });
        if (!r.ok) throw new Error((await r.json()).error ?? "Could not confirm");
        return router.push("/customer/dashboard");
      }
      if (!(await loadRazorpay())) throw new Error("Could not load the payment window");
      const c = await fetch("/api/payments/razorpay/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) });
      const cj = await c.json();
      if (!c.ok) throw new Error(cj.error ?? "Could not start payment");
      const Rzp = (window as unknown as { Razorpay: RzpCtor }).Razorpay;
      new Rzp({
        key: cj.data.keyId, amount: cj.data.amount, currency: "INR", name: "DineDesk", order_id: cj.data.razorpayOrderId,
        handler: async (resp: Record<string, string>) => {
          const v = await fetch("/api/payments/razorpay/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, ...resp }) });
          if (v.ok) router.push("/customer/dashboard");
          else { setErr("Payment could not be verified. If money was deducted, contact the restaurant."); setBusy(false); }
        },
        modal: { ondismiss: () => setBusy(false) },
      }).open();
      return;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <h1 className="text-3xl font-extrabold">Payment</h1>
      <p className="mt-1 text-stone-600">Order #{number} is saved. Choose how you want to pay.</p>
      <div className="card mt-6">
        {items.map((i) => <div key={i.id} className="flex justify-between py-1 text-sm"><span>{i.quantity} × {i.name}</span><span>{inr(i.price * i.quantity)}</span></div>)}
        <div className="mt-3 flex justify-between border-t border-stone-100 pt-3 text-lg font-extrabold"><span>Total (incl. tax)</span><span>{inr(total)}</span></div>
      </div>
      <fieldset className="mt-6 space-y-3">
        <legend className="mb-2 font-bold">Payment method</legend>
        <label className={`card flex cursor-pointer items-start gap-3 ${method === "CASH" ? "!border-brand-dark" : ""}`}><input type="radio" name="m" checked={method === "CASH"} onChange={() => setMethod("CASH")} className="mt-1" /><span><b>Pay at restaurant (cash)</b><br /><span className="text-sm text-stone-600">The kitchen starts your order now. Pay when you collect or finish dining.</span></span></label>
        <label className={`card flex items-start gap-3 ${method === "ONLINE" ? "!border-brand-dark" : ""} ${onlineEnabled ? "cursor-pointer" : "opacity-60"}`}><input type="radio" name="m" disabled={!onlineEnabled} checked={method === "ONLINE"} onChange={() => setMethod("ONLINE")} className="mt-1" /><span><b>Pay online (UPI / card / netbanking)</b><br /><span className="text-sm text-stone-600">{onlineEnabled ? "The kitchen starts your order after payment is verified." : "Not available: Razorpay keys are not set in .env yet."}</span></span></label>
      </fieldset>
      {err && <p role="alert" className="mt-4 text-sm text-red-700">{err}</p>}
      <button className="btn mt-6 w-full" disabled={busy} onClick={pay}>{busy ? "Please wait…" : method === "CASH" ? "Confirm order" : `Pay ${inr(total)}`}</button>
    </main>
  );
}
