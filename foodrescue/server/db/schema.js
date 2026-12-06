const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'foodrescue.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDb() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      phone TEXT,
      total_rescued_kg REAL DEFAULT 0,
      total_saved_money REAL DEFAULT 0,
      total_co2_saved_kg REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      address TEXT NOT NULL,
      locality TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      image_url TEXT,
      category TEXT NOT NULL,
      rating REAL DEFAULT 0,
      review_count INTEGER DEFAULT 0,
      pickup_start TEXT NOT NULL,
      pickup_end TEXT NOT NULL,
      delivery_available INTEGER DEFAULT 0,
      delivery_radius_km REAL DEFAULT 5,
      delivery_fee REAL DEFAULT 30,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      restaurant_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      original_price REAL NOT NULL,
      discounted_price REAL NOT NULL,
      quantity_total INTEGER NOT NULL,
      quantity_remaining INTEGER NOT NULL,
      pickup_start TEXT NOT NULL,
      pickup_end TEXT NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      bag_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      total_price REAL NOT NULL,
      order_type TEXT NOT NULL DEFAULT 'pickup' CHECK(order_type IN ('pickup', 'delivery')),
      delivery_address TEXT,
      delivery_fee REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','preparing','ready','picked_up','on_the_way','delivered','cancelled')),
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
      delivery_distance_km REAL,
      customer_lat REAL,
      customer_lng REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (bag_id) REFERENCES bags(id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      restaurant_id INTEGER NOT NULL,
      order_id INTEGER,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );

    CREATE INDEX IF NOT EXISTS idx_bags_restaurant ON bags(restaurant_id);
    CREATE INDEX IF NOT EXISTS idx_bags_active ON bags(is_active);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_restaurant ON reviews(restaurant_id);
  `);

  // Ensure new columns exist on already-initialized SQLite databases
  const existingCols = new Set(
    db.prepare('PRAGMA table_info(orders)').all().map(c => c.name)
  );
  const orderMigrations = [
    ['payment_method', "TEXT DEFAULT 'UPI'"],
    ['payment_status', "TEXT DEFAULT 'paid'"],
    ['delivery_partner', 'TEXT'],
    ['delivery_status', "TEXT DEFAULT 'none'"],
    ['delivery_ride_id', 'TEXT'],
    ['driver_name', 'TEXT'],
    ['driver_phone', 'TEXT'],
    ['driver_vehicle', 'TEXT'],
    ['delivery_eta_mins', 'INTEGER'],
    ['delivery_otp', 'TEXT'],
    ['delivery_distance_km', 'REAL'],
    ['customer_lat', 'REAL'],
    ['customer_lng', 'REAL'],
  ];
  for (const [col, def] of orderMigrations) {
    if (!existingCols.has(col)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${col} ${def};`);
    }
  }

  console.log('✅ Database schema initialized');
}

module.exports = { getDb, initDb };
