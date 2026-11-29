import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);
const rules: Record<string, string[]> = {
  "/admin": ["ADMIN"],
  "/kitchen": ["KITCHEN_STAFF", "ADMIN"],
  "/staff": ["WAITER", "ADMIN"],
  "/customer": ["CUSTOMER"],
};

export default auth((req) => {
  const { pathname } = req.nextUrl;
  for (const [prefix, roles] of Object.entries(rules)) {
    if (!pathname.startsWith(prefix)) continue;
    if (!req.auth) return Response.redirect(new URL("/login", req.nextUrl));
    const role = (req.auth.user as { role?: string } | undefined)?.role ?? "";
    if (!roles.includes(role)) return Response.redirect(new URL("/", req.nextUrl));
  }
});

export const config = { matcher: ["/admin/:path*", "/kitchen/:path*", "/staff/:path*", "/customer/:path*"] };
