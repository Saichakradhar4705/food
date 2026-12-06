const express = require('express');
const { getDb } = require('../db/schema');
const { calculateDistanceKm } = require('../lib/distance');

const router = express.Router();

// SSE clients list for live updates
const sseClients = new Set();

// GET /api/bags — List tonight's bags
router.get('/', (req, res) => {
  const db = getDb();
  const { category, minPrice, maxPrice, sort, lat, lng, radius } = req.query;

  let query = `
    SELECT b.*, r.name as restaurant_name, r.locality, r.address,
           r.latitude, r.longitude, r.rating as restaurant_rating,
           r.delivery_available, r.delivery_fee, r.pickup_start as restaurant_pickup_start,
           r.pickup_end as restaurant_pickup_end
    FROM bags b
    JOIN restaurants r ON b.restaurant_id = r.id
    WHERE b.is_active = 1 AND r.is_active = 1
  `;
  const params = [];

  if (category) {
    query += ' AND b.category = ?';
    params.push(category);
  }
  if (minPrice) {
    query += ' AND b.discounted_price >= ?';
    params.push(Number(minPrice));
  }
  if (maxPrice) {
    query += ' AND b.discounted_price <= ?';
    params.push(Number(maxPrice));
  }

  if (sort === 'price_low') {
    query += ' ORDER BY b.discounted_price ASC';
  } else if (sort === 'price_high') {
    query += ' ORDER BY b.discounted_price DESC';
  } else if (sort === 'rating') {
    query += ' ORDER BY r.rating DESC';
  } else if (sort === 'ending_soon') {
    query += ' ORDER BY b.pickup_end ASC';
  } else {
    query += ' ORDER BY b.quantity_remaining DESC, r.rating DESC';
  }

  const bags = db.prepare(query).all(...params);

  // Add computed fields
  let enrichedBags = bags.map(bag => {
    const distance_km = calculateDistanceKm(lat, lng, bag.latitude, bag.longitude);
    return {
      ...bag,
      discount_percent: Math.round((1 - bag.discounted_price / bag.original_price) * 100),
      is_limited: bag.quantity_remaining <= 2,
      is_sold_out: bag.quantity_remaining === 0,
      ...(distance_km !== null ? { distance_km } : {}),
    };
  });

  if (radius && lat && lng) {
    const maxKm = Number(radius);
    if (!Number.isNaN(maxKm)) {
      enrichedBags = enrichedBags.filter(b => b.distance_km !== undefined && b.distance_km <= maxKm);
    }
  }

  if (sort === 'nearest' && lat && lng) {
    enrichedBags.sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));
  }

  res.json({ bags: enrichedBags });
});

// GET /api/bags/live — SSE stream for live bag updates
router.get('/live', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });

  const clientId = Date.now();
  const client = { id: clientId, res };
  sseClients.add(client);

  // Send initial data
  const db = getDb();
  const bags = db.prepare(`
    SELECT b.id, b.quantity_remaining, b.pickup_end, b.is_active,
           r.name as restaurant_name
    FROM bags b
    JOIN restaurants r ON b.restaurant_id = r.id
    WHERE b.is_active = 1
  `).all();

  res.write(`data: ${JSON.stringify({ type: 'init', bags })}\n\n`);

  // Send heartbeat every 30 seconds
  const heartbeat = setInterval(() => {
    res.write(`data: ${JSON.stringify({ type: 'heartbeat', time: new Date().toISOString() })}\n\n`);
  }, 30000);

  // Cleanup on disconnect
  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(client);
  });
});

// GET /api/bags/:id — Bag detail
router.get('/:id', (req, res) => {
  const db = getDb();
  const bag = db.prepare(`
    SELECT b.*, r.name as restaurant_name, r.description as restaurant_description,
           r.locality, r.address, r.latitude, r.longitude, r.rating as restaurant_rating,
           r.review_count, r.delivery_available, r.delivery_fee, r.delivery_radius_km,
           r.pickup_start as restaurant_pickup_start, r.pickup_end as restaurant_pickup_end
    FROM bags b
    JOIN restaurants r ON b.restaurant_id = r.id
    WHERE b.id = ?
  `).get(req.params.id);

  if (!bag) {
    return res.status(404).json({ error: 'Bag not found' });
  }

  bag.discount_percent = Math.round((1 - bag.discounted_price / bag.original_price) * 100);
  bag.is_limited = bag.quantity_remaining <= 2;
  bag.is_sold_out = bag.quantity_remaining === 0;

  res.json({ bag });
});

// Helper: broadcast bag update to all SSE clients immediately
function broadcastBagUpdate(bagId) {
  const db = getDb();
  const bag = db.prepare(`
    SELECT b.*, r.name as restaurant_name, r.locality, r.address,
           r.latitude, r.longitude, r.rating as restaurant_rating,
           r.delivery_available, r.delivery_fee, r.pickup_start as restaurant_pickup_start,
           r.pickup_end as restaurant_pickup_end
    FROM bags b
    JOIN restaurants r ON b.restaurant_id = r.id
    WHERE b.id = ?
  `).get(bagId);

  if (bag) {
    bag.discount_percent = Math.round((1 - bag.discounted_price / bag.original_price) * 100);
    bag.is_limited = bag.quantity_remaining <= 2;
    bag.is_sold_out = bag.quantity_remaining === 0;

    const data = JSON.stringify({ type: 'update', bag });
    for (const client of sseClients) {
      try {
        client.res.write(`data: ${data}\n\n`);
      } catch (err) {
        sseClients.delete(client);
      }
    }
  }
}

module.exports = router;
module.exports.broadcastBagUpdate = broadcastBagUpdate;
