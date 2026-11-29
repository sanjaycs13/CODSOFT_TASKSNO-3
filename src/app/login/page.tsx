"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await signIn("credentials", { email, password, redirect: false });
    setBusy(false);
    if (r?.error) return setErr("Invalid email or password");
    router.push("/after-login"); router.refresh();
  }
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-extrabold">Welcome back</h1>
      <form onSubmit={submit} className="mt-6">
        <label className="block text-sm font-semibold">Email<input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="mt-4 block text-sm font-semibold">Password<input className="input" type={show ? "text" : "password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
        {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
        <button className="btn mt-5 w-full" disabled={busy}>{busy ? "Signing in…" : "Login"}</button>
      </form>
      <p className="mt-4 text-sm text-stone-600">New here? <Link className="font-semibold text-brand-dark" href="/register">Create an account</Link></p>
    </main>
  );
}
