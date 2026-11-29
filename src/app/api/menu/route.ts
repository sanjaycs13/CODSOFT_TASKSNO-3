import { db } from "@/lib/db";
import { ok } from "@/lib/api";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q") ?? "";
  const veg = sp.get("veg");
  const cat = sp.get("category");
  const items = await db.menuItem.findMany({
    where: {
      ...(q && { name: { contains: q, mode: "insensitive" as const } }),
      ...(cat && { categoryId: cat }),
      ...(veg === "1" && { isVeg: true }),
      ...(veg === "0" && { isVeg: false }),
    },
    orderBy: sp.get("sort") === "price" ? { price: "asc" } : { popularity: "desc" },
    include: { category: true },
    take: Math.min(Number(sp.get("limit") ?? 50), 100),
  });
  return ok(items);
}
