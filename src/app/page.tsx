import Link from "next/link";
import Header from "@/components/Header";
import { db } from "@/lib/db";
import { inr } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function Home() {
  const top = await db.menuItem.findMany({ orderBy: { popularity: "desc" }, take: 4 });
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-6 py-14">
        <span className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-brand-dark">Great Food. Easy Ordering. Better Dining.</span>
        <h1 className="mt-6 max-w-3xl text-5xl font-extrabold leading-tight">Delicious Food. Just a Few Clicks Away.</h1>
        <p className="mt-5 max-w-xl text-lg text-stone-600">Explore our menu, discover your favorite dishes, reserve your table, and enjoy a seamless dining experience with DineDesk.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/menu" className="btn">Explore Menu</Link><Link href="/reservations" className="btn2">Book a Table</Link><Link href="/menu" className="btn2">Order Now</Link></div>
        <h2 className="mt-16 text-2xl font-bold">Best sellers</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {top.map((m) => (
            <div key={m.id} className="card">{m.imageUrl ? <img src={m.imageUrl} alt={m.name} className="mb-3 h-32 w-full rounded-xl object-cover" /> : <div aria-hidden="true" className="mb-3 flex h-32 items-center justify-center rounded-xl bg-orange-100 text-3xl font-extrabold text-orange-300">{m.name[0]}</div>}<b>{m.name}</b><p className="mt-1 text-sm text-stone-600">{m.description}</p><b className="mt-2 block">{inr(Number(m.price))}</b></div>
          ))}
        </div>
      </main>
    </>
  );
}
