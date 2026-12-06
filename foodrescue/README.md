# food

> **FoodRescue Hyderabad** — End-of-Day Surplus Food Rescue Platform inspired by Too Good To Go / Replate.

## 🚀 Features

- **Strict Mystery Surprise Bags:** Fresh daily surplus sold at rock-bottom rescue prices (~65-75% off). Contents remain a genuine surprise.
- **Dedicated Storefront & Vendor Portal:** Customer storefront (`/`, `/tonight`, `/bag/:id`) and separate Partner Outlet hub (`/vendor`).
- **Interactive Cart & Checkout:** Rescue cart drawer and full-fledged payment checkout page (`/checkout`) supporting UPI (GPay, PhonePe, Paytm, QR), Cards, Net Banking, and Counter Pay.
- **Real-Time Live Inventory:** Instant inventory updates across all screens via SSE & Supabase Realtime with zero page reload.
- **Environmental Impact Tracking:** Calculates total food rescued (kg) and greenhouse gas CO₂ prevented.
- **Cloud Ready:** Pre-configured for Supabase (database) and Vercel (frontend).

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Express.js, Better-SQLite3, SSE (Server-Sent Events)
- **Database:** SQLite (local) + Supabase PostgreSQL (cloud)

## 💻 Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   cd client && npm install
   cd ../server && npm install
   ```

2. **Run both backend & frontend:**
   ```bash
   npm run dev
   ```
   - Frontend: [http://localhost:5173](http://localhost:5173)
   - Backend API: [http://localhost:3001](http://localhost:3001)

# food
