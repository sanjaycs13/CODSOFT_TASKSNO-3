"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function Register() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    if (!res.ok) { setBusy(false); return setErr((await res.json()).error ?? "Could not register"); }
    await signIn("credentials", { email: f.email, password: f.password, redirect: false });
    router.push("/after-login"); router.refresh();
  }
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-extrabold">Create your account</h1>
      <form onSubmit={submit} className="mt-6">
        {(["name", "email", "password"] as const).map((k) => (
          <label key={k} className="mb-4 block text-sm font-semibold capitalize">{k}<input className="input" required type={k === "password" ? "password" : k === "email" ? "email" : "text"} minLength={k === "password" ? 8 : 2} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
        ))}
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button className="btn mt-2 w-full" disabled={busy}>{busy ? "Creating…" : "Register"}</button>
      </form>
    </main>
  );
}
