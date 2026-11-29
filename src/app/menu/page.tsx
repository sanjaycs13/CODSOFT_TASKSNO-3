import Header from "@/components/Header";
import MenuClient from "@/components/MenuClient";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const [items, tables] = await Promise.all([
    db.menuItem.findMany({ include: { category: true }, orderBy: { popularity: "desc" } }),
    db.diningTable.findMany({ orderBy: { label: "asc" } }),
  ]);
  return (
    <>
      <Header />
      <MenuClient
        items={items.map((i) => ({ id: i.id, name: i.name, description: i.description, price: Number(i.price), isVeg: i.isVeg, prep: i.prepMinutes, available: i.available, image: i.imageUrl, category: i.category.name }))}
        tables={tables.map((t) => ({ id: t.id, label: t.label, capacity: t.capacity }))}
      />
    </>
  );
}
