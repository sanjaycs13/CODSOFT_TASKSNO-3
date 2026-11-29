import Link from "next/link";
import { currentUser } from "@/lib/session";
import { signOut } from "@/auth";

export default async function Header() {
  const u = await currentUser();
  return (
    <header className="flex items-center justify-between border-b border-orange-100 bg-white px-6 py-4">
      <Link href="/" className="text-xl font-extrabold">Dine<span className="text-brand">Desk</span></Link>
      <nav className="flex gap-6 text-sm font-medium"><Link href="/menu">Menu</Link><Link href="/reservations">Reservations</Link></nav>
      <div className="flex items-center gap-3 text-sm">
        {u ? (
          <>
            <Link href="/after-login" className="font-semibold">Dashboard</Link>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}><button className="text-stone-600">Logout</button></form>
          </>
        ) : (
          <><Link href="/login">Login</Link><Link href="/register" className="rounded-lg bg-brand-dark px-3 py-1.5 text-white">Sign up</Link></>
        )}
      </div>
    </header>
  );
}
