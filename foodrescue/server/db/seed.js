const { getDb, initDb } = require('./schema');
const bcrypt = require('bcryptjs');

function seed() {
  initDb();
  const db = getDb();

  // Clear existing data cleanly
  db.exec(`
    DELETE FROM reviews;
    DELETE FROM orders;
    DELETE FROM bags;
    DELETE FROM restaurants;
    DELETE FROM users;
    DELETE FROM sqlite_sequence;
  `);

  // ── Customer Demo User ──
  const hash = bcrypt.hashSync('password123', 10);
  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, phone, total_rescued_kg, total_saved_money, total_co2_saved_kg) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  insertUser.run('Anjali Sharma', 'anjali@demo.com', hash, '+91 9876543210', 0, 0, 0);

  // ── Partner Stores / Outlets (Ready for Vendors to List Bags) ──
  const insertRest = db.prepare(`
    INSERT INTO restaurants (name, description, address, locality, latitude, longitude, image_url, category, rating, review_count, pickup_start, pickup_end, delivery_available, delivery_radius_km, delivery_fee, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const restaurants = [
    {
      name: 'Krispy Kreme — GVK One',
      description: 'End-of-day surplus mystery bags at rock-bottom prices.',
      address: 'GVK One Mall, Road No. 1, Banjara Hills, Hyderabad',
      locality: 'Banjara Hills',
      lat: 17.4239, lng: 78.4482,
      image: '🍩', category: 'Bakery & Desserts',
      rating: 4.8, reviews: 0,
      start: '21:00', end: '22:30',
      delivery: 1, radius: 8, fee: 40
    },
    {
      name: 'Bakelore',
      description: 'Fresh artisan surplus bakes closing out for the night.',
      address: 'Jubilee Hills, Road No. 36, Hyderabad',
      locality: 'Jubilee Hills',
      lat: 17.4318, lng: 78.4100,
      image: '🥐', category: 'Artisan Bakery',
      rating: 4.9, reviews: 0,
      start: '20:00', end: '21:30',
      delivery: 1, radius: 10, fee: 45
    },
    {
      name: 'Bikanervala — Banjara Hills',
      description: 'Pure vegetarian sweets, namkeen and snack surplus bags.',
      address: 'Road No. 12, Banjara Hills, Hyderabad',
      locality: 'Banjara Hills',
      lat: 17.4156, lng: 78.4397,
      image: '🍯', category: 'Sweets & Snacks',
      rating: 4.5, reviews: 0,
      start: '20:30', end: '22:00',
      delivery: 1, radius: 7, fee: 30
    },
    {
      name: 'Mère Patisserie',
      description: 'French patisserie surplus mystery bags at deep discount.',
      address: 'Plot 42, Kondapur, Hyderabad',
      locality: 'Kondapur',
      lat: 17.4578, lng: 78.3721,
      image: '🧁', category: 'Artisan Bakery',
      rating: 4.9, reviews: 0,
      start: '20:00', end: '21:00',
      delivery: 1, radius: 8, fee: 40
    },
    {
      name: 'The Pizza Zone — Begumpet',
      description: 'Fresh pizza and fast-food day-end rescue bags.',
      address: 'Sardar Patel Road, Begumpet, Hyderabad',
      locality: 'Begumpet',
      lat: 17.4433, lng: 78.4700,
      image: '🍕', category: 'Pizza & Fast Food',
      rating: 4.4, reviews: 0,
      start: '21:30', end: '23:00',
      delivery: 1, radius: 6, fee: 35
    },
    {
      name: 'Cafe Niloufer',
      description: 'Beloved Hyderabad cafe day-end snacks and bakes.',
      address: 'Red Hills, Lakdikapul, Hyderabad',
      locality: 'Lakdikapul',
      lat: 17.4044, lng: 78.4572,
      image: '☕', category: 'Cafe & Snacks',
      rating: 4.7, reviews: 0,
      start: '21:00', end: '23:00',
      delivery: 0, radius: 0, fee: 0
    }
  ];

  for (const r of restaurants) {
    insertRest.run(
      r.name, r.description, r.address, r.locality,
      r.lat, r.lng, r.image, r.category,
      r.rating, r.reviews, r.start, r.end,
      r.delivery, r.radius, r.fee
    );
  }

  // ── Baseline Mystery Surprise Bags (Pure Bags, No itemized lists) ──
  const insertBag = db.prepare(`
    INSERT INTO bags (restaurant_id, name, description, original_price, discounted_price, quantity_total, quantity_remaining, pickup_start, pickup_end, category, image_url, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const mysteryDesc = "It's a surprise! The bag contains fresh, unsold food from today. The exact contents are unknown until you pick it up!";

  const bagTemplates = [
    { rid: 1, name: 'Surprise Bag', desc: mysteryDesc, orig: 750, disc: 249, total: 6, rem: 4, start: '21:00', end: '22:30', cat: 'Bakery & Desserts', img: '🛍️' },
    { rid: 2, name: 'Bakery Surprise Bag', desc: mysteryDesc, orig: 650, disc: 219, total: 5, rem: 3, start: '20:00', end: '21:30', cat: 'Artisan Bakery', img: '🛍️' },
    { rid: 3, name: 'Veg Surprise Bag', desc: mysteryDesc, orig: 500, disc: 169, total: 8, rem: 5, start: '20:30', end: '22:00', cat: 'Sweets & Snacks', img: '🛍️' },
    { rid: 4, name: 'Pastry Surprise Bag', desc: mysteryDesc, orig: 800, disc: 269, total: 4, rem: 2, start: '20:00', end: '21:00', cat: 'Artisan Bakery', img: '🛍️' },
    { rid: 5, name: 'Surprise Bag', desc: mysteryDesc, orig: 700, disc: 249, total: 6, rem: 4, start: '21:30', end: '23:00', cat: 'Pizza & Fast Food', img: '🛍️' },
    { rid: 6, name: 'Cafe Surprise Bag', desc: mysteryDesc, orig: 300, disc: 99, total: 10, rem: 6, start: '21:00', end: '23:00', cat: 'Cafe & Snacks', img: '🛍️' },
  ];

  for (const b of bagTemplates) {
    insertBag.run(
      b.rid, b.name, b.desc, b.orig, b.disc,
      b.total, b.rem, b.start, b.end, b.cat, b.img
    );
  }

  console.log('🌱 Database seeded cleanly with baseline partner stores and pure mystery surprise bags.');
}

seed();
