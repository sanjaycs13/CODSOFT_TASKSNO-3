import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
const PASSWORD = "DineDesk@123"; // development only

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const users: [string, string, Role][] = [
    ["Admin", "admin@dinedesk.test", "ADMIN"],
    ["Kitchen One", "kitchen1@dinedesk.test", "KITCHEN_STAFF"],
    ["Kitchen Two", "kitchen2@dinedesk.test", "KITCHEN_STAFF"],
    ["Waiter One", "waiter1@dinedesk.test", "WAITER"],
    ["Waiter Two", "waiter2@dinedesk.test", "WAITER"],
    ...[1, 2, 3, 4, 5].map((i): [string, string, Role] => [`Customer ${i}`, `customer${i}@dinedesk.test`, "CUSTOMER"]),
  ];
  for (const [name, email, role] of users)
    await db.user.upsert({ where: { email }, update: {}, create: { name, email, role, passwordHash } });

  const cats = ["Starters", "Main Course", "Biryani", "Pizza", "Burgers", "Desserts", "Beverages"];
  const catId: Record<string, string> = {};
  for (const [i, name] of cats.entries())
    catId[name] = (await db.foodCategory.upsert({ where: { name }, update: {}, create: { name, sortOrder: i } })).id;

  const items: [string, string, string, number, boolean, number, number, string | null][] = [
    ["Starters", "Paneer Tikka", "Charred paneer, peppers, mint chutney", 249, true, 20, 80, "/images/paneer-tikka-bowl.jpg"],
    ["Starters", "Chicken 65", "Crisp, spicy, curry leaf", 279, false, 18, 95, null],
    ["Starters", "Tandoori Chicken", "Clay-oven chicken, mint chutney", 339, false, 30, 70, null],
    ["Starters", "Tomato Basil Soup", "Slow-simmered tomato, fresh basil", 149, true, 12, 40, "/images/tomato-basil-soup.jpg"],
    ["Main Course", "Butter Chicken", "Creamy tomato gravy, smoky finish", 329, false, 25, 99, null],
    ["Main Course", "Dal Makhani", "Slow-cooked black lentils", 229, true, 25, 60, null],
    ["Main Course", "Veg Fried Rice", "Wok-tossed rice, vegetables, chilli", 219, true, 15, 58, "/images/veg-fried-rice.jpg"],
    ["Main Course", "Egg Noodle Bowl", "Soy-braised eggs, spring onion", 279, false, 18, 52, "/images/egg-noodle-bowl.jpg"],
    ["Main Course", "Spicy Noodle Soup", "Chilli broth, mushrooms, egg", 299, false, 20, 48, "/images/spicy-noodle-soup.jpg"],
    ["Biryani", "Hyderabadi Chicken Biryani", "Slow-cooked basmati, spiced chicken", 349, false, 35, 120, "/images/chicken-biryani.jpg"],
    ["Biryani", "Mutton Biryani", "Saffron rice, tender mutton", 429, false, 45, 85, null],
    ["Biryani", "Veg Biryani", "Seasonal vegetables, fragrant rice", 299, true, 30, 50, null],
    ["Pizza", "Margherita Pizza", "Basil, mozzarella, tomato", 299, true, 22, 65, null],
    ["Burgers", "Classic Chicken Burger", "Grilled patty, cheddar, house sauce", 219, false, 15, 55, null],
    ["Desserts", "Gulab Jamun", "Warm syrup-soaked dumplings", 129, true, 10, 75, null],
    ["Beverages", "Mango Lassi", "Chilled yogurt and mango", 109, true, 5, 60, null],
  ];
  for (const [c, name, description, price, isVeg, prepMinutes, popularity, imageUrl] of items)
    await db.menuItem.upsert({
      where: { name }, update: { imageUrl },
      create: {
        name, description, price, isVeg, prepMinutes, popularity, imageUrl, categoryId: catId[c],
        ingredients: [], allergens: [],
        groups: c === "Biryani" ? { create: { name: "Portion", required: true, options: { create: [{ name: "Regular" }, { name: "Large", priceDelta: 120 }] } } } : undefined,
      },
    });

  for (const [i, cap] of [2, 4, 4, 6, 2, 4, 8, 2].entries())
    await db.diningTable.upsert({ where: { label: `T${i + 1}` }, update: {}, create: { label: `T${i + 1}`, capacity: cap, location: i < 4 ? "Main hall" : "Window" } });

  await db.coupon.upsert({ where: { code: "WELCOME10" }, update: {}, create: { code: "WELCOME10", type: "PERCENT", value: 10, minOrder: 200 } });
  await db.coupon.upsert({ where: { code: "FLAT50" }, update: {}, create: { code: "FLAT50", type: "FIXED", value: 50, minOrder: 400, maxUses: 100 } });
  for (const [name, unit, stock, minStock] of [["Basmati rice", "kg", 40, 10], ["Chicken", "kg", 25, 8], ["Paneer", "kg", 12, 4]] as const)
    await db.ingredient.upsert({ where: { name }, update: {}, create: { name, unit, stock, minStock } });

  if ((await db.order.count()) === 0) {
    const cust = await db.user.findUniqueOrThrow({ where: { email: "customer1@dinedesk.test" } });
    const m = await db.menuItem.findUniqueOrThrow({ where: { name: "Butter Chicken" } });
    await db.order.create({
      data: {
        userId: cust.id, type: "TAKEAWAY", status: "COMPLETED", subtotal: 329, tax: 16.45, total: 345.45,
        items: { create: { menuItemId: m.id, name: m.name, unitPrice: 329, quantity: 1 } },
        history: { create: [{ status: "PENDING" }, { status: "CONFIRMED" }, { status: "PREPARING" }, { status: "READY" }, { status: "COMPLETED" }] },
        payments: { create: { method: "CASH", status: "PAID", amount: 345.45 } },
      },
    });
  }
  console.log("Seed complete. Dev password for all accounts:", PASSWORD);
}
main().finally(() => db.$disconnect());
