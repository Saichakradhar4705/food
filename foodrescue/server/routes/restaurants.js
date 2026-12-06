const express = require('express');
const { getDb } = require('../db/schema');
const { calculateDistanceKm } = require('../lib/distance');

const router = express.Router();

// GET /api/restaurants — List all active restaurants
router.get('/', (req, res) => {
  const db = getDb();
  const { category, locality, sort, lat, lng, radius } = req.query;

  let query = `
    SELECT r.*,
      (SELECT COUNT(*) FROM bags b WHERE b.restaurant_id = r.id AND b.is_active = 1 AND b.quantity_remaining > 0) as available_bags,
      (SELECT MIN(b.discounted_price) FROM bags b WHERE b.restaurant_id = r.id AND b.is_active = 1 AND b.quantity_remaining > 0) as min_price
    FROM restaurants r
    WHERE r.is_active = 1
  `;
  const params = [];

  if (category) {
    query += ' AND r.category = ?';
    params.push(category);
  }
  if (locality) {
    query += ' AND r.locality = ?';
    params.push(locality);
  }

  if (sort === 'rating') {
    query += ' ORDER BY r.rating DESC';
  } else if (sort === 'price') {
    query += ' ORDER BY min_price ASC';
  } else {
    query += ' ORDER BY available_bags DESC, r.rating DESC';
  }

  let restaurants = db.prepare(query).all(...params);

  if (lat && lng) {
    restaurants = restaurants.map(r => ({
      ...r,
      distance_km: calculateDistanceKm(lat, lng, r.latitude, r.longitude),
    }));

    if (radius) {
      const maxKm = Number(radius);
      if (!Number.isNaN(maxKm)) {
        restaurants = restaurants.filter(r => r.distance_km !== null && r.distance_km <= maxKm);
      }
    }

    if (sort === 'nearest') {
      restaurants.sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));
    }
  }

  res.json({ restaurants });
});

// GET /api/restaurants/categories — List unique categories
router.get('/categories', (req, res) => {
  const db = getDb();
  const categories = db.prepare(
    'SELECT DISTINCT category FROM restaurants WHERE is_active = 1 ORDER BY category'
  ).all().map(r => r.category);
  res.json({ categories });
});

// GET /api/restaurants/localities — List unique localities
router.get('/localities', (req, res) => {
  const db = getDb();
  const localities = db.prepare(
    'SELECT DISTINCT locality FROM restaurants WHERE is_active = 1 ORDER BY locality'
  ).all().map(r => r.locality);
  res.json({ localities });
});

// GET /api/restaurants/:id — Restaurant detail with bags and reviews
router.get('/:id', (req, res) => {
  const db = getDb();
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ? AND is_active = 1').get(req.params.id);

  if (!restaurant) {
    return res.status(404).json({ error: 'Restaurant not found' });
  }

  const bags = db.prepare(
    'SELECT * FROM bags WHERE restaurant_id = ? AND is_active = 1 ORDER BY quantity_remaining DESC'
  ).all(req.params.id);

  const reviews = db.prepare(`
    SELECT r.*, u.name as user_name
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.restaurant_id = ?
    ORDER BY r.created_at DESC
    LIMIT 20
  `).all(req.params.id);

  res.json({ restaurant, bags, reviews });
});

module.exports = router;
