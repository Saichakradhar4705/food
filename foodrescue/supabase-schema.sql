-- FoodRescue Supabase Database Setup Script
-- Copy and paste this entire script into the Supabase SQL Editor and click RUN.

-- 1. Create Tables
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone TEXT,
  total_rescued_kg NUMERIC DEFAULT 0,
  total_saved_money NUMERIC DEFAULT 0,
  total_co2_saved_kg NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS restaurants (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  address TEXT NOT NULL,
  locality TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  image_url TEXT,
  category TEXT NOT NULL,
  rating NUMERIC DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  pickup_start TEXT NOT NULL,
  pickup_end TEXT NOT NULL,
  delivery_available INTEGER DEFAULT 0,
  delivery_radius_km NUMERIC DEFAULT 5,
  delivery_fee NUMERIC DEFAULT 30,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bags (
  id BIGSERIAL PRIMARY KEY,
  restaurant_id BIGINT REFERENCES restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  original_price NUMERIC NOT NULL,
  discounted_price NUMERIC NOT NULL,
  quantity_total INTEGER NOT NULL,
  quantity_remaining INTEGER NOT NULL,
  pickup_start TEXT NOT NULL,
  pickup_end TEXT NOT NULL,
  category TEXT NOT NULL,
  image_url TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  bag_id BIGINT REFERENCES bags(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  total_price NUMERIC NOT NULL,
  order_type TEXT NOT NULL DEFAULT 'pickup',
  delivery_address TEXT,
  delivery_fee NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'confirmed',
  pickup_code TEXT NOT NULL,
  payment_method TEXT DEFAULT 'UPI',
  payment_status TEXT DEFAULT 'paid',
  delivery_partner TEXT,
  delivery_status TEXT DEFAULT 'none',
  delivery_ride_id TEXT,
  driver_name TEXT,
  driver_phone TEXT,
  driver_vehicle TEXT,
  delivery_eta_mins INTEGER,
  delivery_otp TEXT,
  delivery_distance_km NUMERIC,
  customer_lat DOUBLE PRECISION,
  customer_lng DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Idempotent Migrations for existing orders table:
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'UPI';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'paid';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_partner TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'none';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_ride_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS driver_name TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS driver_phone TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS driver_vehicle TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_eta_mins INTEGER;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_otp TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_distance_km NUMERIC;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_lat DOUBLE PRECISION;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_lng DOUBLE PRECISION;

CREATE TABLE IF NOT EXISTS reviews (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  restaurant_id BIGINT REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Demo Customer User (idempotent)
INSERT INTO users (name, email, password_hash, phone, total_rescued_kg, total_saved_money, total_co2_saved_kg)
VALUES ('Anjali Sharma', 'anjali@demo.com', 'demo:password123', '+91 9876543210', 0, 0, 0)
ON CONFLICT (email) DO NOTHING;

-- 3. Partner Outlets (only insert if table is currently empty)
INSERT INTO restaurants (name, description, address, locality, latitude, longitude, image_url, category, rating, review_count, pickup_start, pickup_end, delivery_available, delivery_radius_km, delivery_fee)
SELECT * FROM (VALUES
  ('Krispy Kreme — GVK One', 'End-of-day surplus mystery bags at rock-bottom prices.', 'GVK One Mall, Road No. 1, Banjara Hills, Hyderabad', 'Banjara Hills', 17.4239, 78.4482, '🍩', 'Bakery & Desserts', 4.8, 0, '21:00', '22:30', 1, 8, 40),
  ('Bakelore', 'Fresh artisan surplus bakes closing out for the night.', 'Jubilee Hills, Road No. 36, Hyderabad', 'Jubilee Hills', 17.4318, 78.4100, '🥐', 'Artisan Bakery', 4.9, 0, '20:00', '21:30', 1, 10, 45),
  ('Bikanervala — Banjara Hills', 'Pure vegetarian sweets, namkeen and snack surplus bags.', 'Road No. 12, Banjara Hills, Hyderabad', 'Banjara Hills', 17.4156, 78.4397, '🍯', 'Sweets & Snacks', 4.5, 0, '20:30', '22:00', 1, 7, 30),
  ('Mère Patisserie', 'French patisserie surplus mystery bags at deep discount.', 'Plot 42, Kondapur, Hyderabad', 'Kondapur', 17.4578, 78.3721, '🧁', 'Artisan Bakery', 4.9, 0, '20:00', '21:00', 1, 8, 40),
  ('The Pizza Zone — Begumpet', 'Fresh pizza and fast-food day-end rescue bags.', 'Sardar Patel Road, Begumpet, Hyderabad', 'Begumpet', 17.4433, 78.4700, '🍕', 'Pizza & Fast Food', 4.4, 0, '21:30', '23:00', 1, 6, 35),
  ('Cafe Niloufer', 'Beloved Hyderabad cafe day-end snacks and bakes.', 'Red Hills, Lakdikapul, Hyderabad', 'Lakdikapul', 17.4044, 78.4572, '☕', 'Cafe & Snacks', 4.7, 0, '21:00', '23:00', 0, 0, 0)
) AS v(name, description, address, locality, latitude, longitude, image_url, category, rating, review_count, pickup_start, pickup_end, delivery_available, delivery_radius_km, delivery_fee)
WHERE NOT EXISTS (SELECT 1 FROM restaurants);

-- 4. Baseline Mystery Surprise Bags (only insert if bags table is currently empty)
INSERT INTO bags (restaurant_id, name, description, original_price, discounted_price, quantity_total, quantity_remaining, pickup_start, pickup_end, category, image_url)
SELECT * FROM (VALUES
  (1, 'Surprise Bag', 'It''s a surprise! The bag contains a mystery assortment of today''s fresh, unsold food. The exact contents are unknown until you pick it up!', 750, 249, 6, 4, '21:00', '22:30', 'Bakery & Desserts', '🛍️'),
  (2, 'Bakery Surprise Bag', 'It''s a surprise! The bag contains a mystery assortment of today''s fresh, artisan bakes. The exact contents are unknown until you pick it up!', 650, 219, 5, 3, '20:00', '21:30', 'Artisan Bakery', '🛍️'),
  (3, 'Veg Surprise Bag', 'It''s a surprise! The bag contains a mystery assortment of today''s fresh, unsold vegetarian food. The exact contents are unknown until you pick it up!', 500, 169, 8, 5, '20:30', '22:00', 'Sweets & Snacks', '🛍️'),
  (4, 'Pastry Surprise Bag', 'It''s a surprise! The bag contains a mystery assortment of today''s fresh French pastries. The exact contents are unknown until you pick it up!', 800, 269, 4, 2, '20:00', '21:00', 'Artisan Bakery', '🛍️'),
  (5, 'Surprise Bag', 'It''s a surprise! The bag contains a mystery assortment of today''s fresh pizzas and sides. The exact contents are unknown until you pick it up!', 700, 249, 6, 4, '21:30', '23:00', 'Pizza & Fast Food', '🛍️'),
  (6, 'Cafe Surprise Bag', 'It''s a surprise! The bag contains a mystery assortment of today''s cafe snacks and bakes. The exact contents are unknown until you pick it up!', 300, 99, 10, 6, '21:00', '23:00', 'Cafe & Snacks', '🛍️')
) AS v(restaurant_id, name, description, original_price, discounted_price, quantity_total, quantity_remaining, pickup_start, pickup_end, category, image_url)
WHERE NOT EXISTS (SELECT 1 FROM bags);

-- 5. Enable Row Level Security (RLS) & Policies for Full App + Web Access
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE bags ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'restaurants' AND policyname = 'Allow public read restaurants') THEN
    CREATE POLICY "Allow public read restaurants" ON restaurants FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'restaurants' AND policyname = 'Allow public update restaurants') THEN
    CREATE POLICY "Allow public update restaurants" ON restaurants FOR UPDATE USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bags' AND policyname = 'Allow public read bags') THEN
    CREATE POLICY "Allow public read bags" ON bags FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bags' AND policyname = 'Allow public insert bags') THEN
    CREATE POLICY "Allow public insert bags" ON bags FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bags' AND policyname = 'Allow public update bags') THEN
    CREATE POLICY "Allow public update bags" ON bags FOR UPDATE USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Allow public read users') THEN
    CREATE POLICY "Allow public read users" ON users FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Allow public insert users') THEN
    CREATE POLICY "Allow public insert users" ON users FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Allow public update users') THEN
    CREATE POLICY "Allow public update users" ON users FOR UPDATE USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow public read orders') THEN
    CREATE POLICY "Allow public read orders" ON orders FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow public insert orders') THEN
    CREATE POLICY "Allow public insert orders" ON orders FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Allow public update orders') THEN
    CREATE POLICY "Allow public update orders" ON orders FOR UPDATE USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'reviews' AND policyname = 'Allow public read reviews') THEN
    CREATE POLICY "Allow public read reviews" ON reviews FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'reviews' AND policyname = 'Allow public insert reviews') THEN
    CREATE POLICY "Allow public insert reviews" ON reviews FOR INSERT WITH CHECK (true);
  END IF;
END $$;

-- 6. Enable Supabase Realtime for live bag stock and delivery ride updates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'bags'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE bags;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE orders;
  END IF;
END $$;

