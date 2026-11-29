# DineDesk – Smart Restaurant Ordering & Table Management (foundation)

Next.js 14 (App Router) + TypeScript + Tailwind + Prisma/PostgreSQL + Auth.js v5 (credentials).

## What works in this build
- Public landing page and menu (data from PostgreSQL), search, veg filter, category and sort
- Cart and checkout (takeaway / dine-in, coupon). **Prices, tax and discounts are recomputed on the server**; order lines keep a price snapshot
- Register (CUSTOMER only), login/logout, role-based redirect and route protection (middleware + server checks on every API)
- Kitchen display: new/accepted/preparing/ready columns, validated status transitions, status history, customer notification rows, sound toggle (polls every 4 s)
- Reservations with capacity, opening-hours, duration + buffer checks and a serializable transaction against double booking
- Customer, admin (stats) and waiter (table layout) dashboards (read-focused)
- Seed data, rerunnable: 1 admin, 2 kitchen, 2 waiters, 5 customers, 7 categories, 12 dishes, 8 tables, coupons, ingredients, 1 sample order

## Not built yet (see roadmap)
Cloudinary uploads, Razorpay payments/webhooks/refunds, admin CRUD screens (menu, tables, staff, coupons, inventory), waiter order entry, reviews UI, notification UI, charts/reports, Socket.IO, dark mode, food photos/size/add-on pickers (the API already supports `optionIds`), `OrderItemCustomization`/`Restaurant`/`InventoryTransaction` tables (customizations are stored as JSON on the order item).

## Run locally
1. Install Node 20+ and PostgreSQL 14+. Create a database: `createdb dinedesk`
2. `npm install`
3. Edit `.env` (DATABASE_URL, and a fresh AUTH_SECRET: `npx auth secret` or `openssl rand -base64 32`)
4. `npx prisma migrate dev --name init`   (or `npm run db:push` for a quick start)
5. `npm run db:seed`
6. `npm run dev` → http://localhost:3000

## Dev logins (password for all: `DineDesk@123`)
| Role | Email |
|---|---|
| Admin | admin@dinedesk.test |
| Kitchen | kitchen1@dinedesk.test, kitchen2@dinedesk.test |
| Waiter | waiter1@dinedesk.test, waiter2@dinedesk.test |
| Customer | customer1@dinedesk.test … customer5@dinedesk.test |

## Try the flow
Log in as a customer → /menu → add dishes → place order → open /kitchen/dashboard in another browser as kitchen1 → accept/prepare/ready → reload the customer dashboard.

## Commands
`npm run typecheck` · `npm run build` · `npm start`

## Real-time and deployment
This build uses polling, which works on serverless hosts (e.g. Vercel). Socket.IO needs a persistent custom Node server, so it cannot run on a standard serverless deployment; use a VPS/container for it, or a hosted real-time service.

## Roadmap (original phases)
2 UI system + landing polish · 3 item details/customization · 5 forgot-password, staff creation · 6 order tracking page · 7 admin CRUD, inventory · 8 waiter order entry, real-time · 9 Razorpay, notifications UI, reports · 10 tests, security review, dark mode.
