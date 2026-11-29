import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "DineDesk", description: "Great Food. Easy Ordering. Better Dining." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
