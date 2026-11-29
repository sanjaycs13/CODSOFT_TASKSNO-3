import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";

const home = { CUSTOMER: "/customer/dashboard", ADMIN: "/admin/dashboard", KITCHEN_STAFF: "/kitchen/dashboard", WAITER: "/staff/dashboard" } as const;
export default async function AfterLogin() {
  const u = await currentUser();
  redirect(u ? home[u.role] : "/login");
}
