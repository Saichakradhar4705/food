const express = require('express');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const { syncReviewCreate } = require('../lib/supabaseSync');

const router = express.Router();

// POST /api/reviews — Submit a review
router.post('/', requireAuth, (req, res) => {
  const { restaurant_id, order_id, rating, comment } = req.body;

  if (!restaurant_id || !rating) {
    return res.status(400).json({ error: 'restaurant_id and rating are required' });
  }

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  const db = getDb();

  // Verify restaurant exists
  const restaurant = db.prepare('SELECT id FROM restaurants WHERE id = ?').get(restaurant_id);
  if (!restaurant) {
    return res.status(404).json({ error: 'Restaurant not found' });
  }

  // Check if user already reviewed this order
  if (order_id) {
    const existingReview = db.prepare(
      'SELECT id FROM reviews WHERE user_id = ? AND order_id = ?'
    ).get(req.user.id, order_id);
    if (existingReview) {
      return res.status(409).json({ error: 'You have already reviewed this order' });
    }
  }

  const createReview = db.transaction(() => {
    const result = db.prepare(
      'INSERT INTO reviews (user_id, restaurant_id, order_id, rating, comment) VALUES (?, ?, ?, ?, ?)'
    ).run(req.user.id, restaurant_id, order_id || null, rating, comment || null);

    // Update restaurant rating
    db.prepare(`
      UPDATE restaurants SET
        rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE restaurant_id = ?),
        review_count = (SELECT COUNT(*) FROM reviews WHERE restaurant_id = ?)
      WHERE id = ?
    `).run(restaurant_id, restaurant_id, restaurant_id);

    return result.lastInsertRowid;
  });

  const reviewId = createReview();
  const review = db.prepare(`
    SELECT r.*, u.name as user_name
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.id = ?
  `).get(reviewId);
  const restStats = db.prepare('SELECT rating, review_count FROM restaurants WHERE id = ?').get(restaurant_id);
  syncReviewCreate(review, restStats);

  res.status(201).json({ review });
});

// GET /api/reviews/restaurant/:id — Reviews for a restaurant
router.get('/restaurant/:id', (req, res) => {
  const db = getDb();
  const { page = 1, limit = 20 } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const reviews = db.prepare(`
    SELECT r.*, u.name as user_name
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.restaurant_id = ?
    ORDER BY r.created_at DESC
    LIMIT ? OFFSET ?
  `).all(req.params.id, Number(limit), offset);

  const total = db.prepare(
    'SELECT COUNT(*) as count FROM reviews WHERE restaurant_id = ?'
  ).get(req.params.id).count;

  const stats = db.prepare(`
    SELECT
      ROUND(AVG(rating), 1) as average,
      COUNT(*) as total,
      SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as five,
      SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as four,
      SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as three,
      SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as two,
      SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as one
    FROM reviews WHERE restaurant_id = ?
  `).get(req.params.id);

  res.json({ reviews, total, stats });
});

module.exports = router;
