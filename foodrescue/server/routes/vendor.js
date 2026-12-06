const express = require('express');
const { getDb } = require('../db/schema');
const { dispatchOrderToPartner } = require('../lib/deliveryPartner');
const { syncBagUpsert, syncBagPatch, syncOrderUpsert } = require('../lib/supabaseSync');
const { broadcastBagUpdate } = require('./bags');

const router = express.Router();

// GET /api/vendor/restaurants — List restaurants for vendor selector
router.get('/restaurants', (req, res) => {
  const db = getDb();
  const restaurants = db.prepare('SELECT id, name, locality, address, category, image_url FROM restaurants ORDER BY name ASC').all();
  res.json({ restaurants });
});

// GET /api/vendor/dashboard/:restaurantId — Overview data for vendor
router.get('/dashboard/:restaurantId', (req, res) => {
  const db = getDb();
  const { restaurantId } = req.params;

  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(restaurantId);
  if (!restaurant) {
    return res.status(404).json({ error: 'Restaurant not found' });
  }

  const bags = db.prepare('SELECT * FROM bags WHERE restaurant_id = ? ORDER BY created_at DESC').all(restaurantId);

  const orders = db.prepare(`
    SELECT o.*, b.name as bag_name, b.image_url as bag_image, b.restaurant_id,
           r.address as restaurant_address, r.latitude, r.longitude,
           u.name as customer_name, u.phone as customer_phone
    FROM orders o
    JOIN bags b ON o.bag_id = b.id
    JOIN restaurants r ON b.restaurant_id = r.id
    JOIN users u ON o.user_id = u.id
    WHERE b.restaurant_id = ?
    ORDER BY o.created_at DESC
    LIMIT 30
  `).all(restaurantId);

  const stats = db.prepare(`
    SELECT
      COUNT(o.id) as total_orders,
      COALESCE(SUM(o.total_price), 0) as total_revenue,
      COALESCE(SUM(o.quantity), 0) as total_bags_sold
    FROM orders o
    JOIN bags b ON o.bag_id = b.id
    WHERE b.restaurant_id = ?
  `).get(restaurantId);

  res.json({ restaurant, bags, orders, stats });
});

// POST /api/vendor/bags — Vendor adds a new surplus item/bag at rock-bottom price
router.post('/bags', (req, res) => {
  const {
    restaurant_id,
    name,
    description,
    original_price,
    discounted_price,
    quantity_total,
    pickup_start,
    pickup_end,
    category,
    image_url
  } = req.body;

  if (!restaurant_id || !name || !original_price || !discounted_price || !quantity_total) {
    return res.status(400).json({ error: 'Restaurant, name, original price, rock-bottom price, and quantity are required' });
  }

  const db = getDb();

  const insert = db.prepare(`
    INSERT INTO bags (
      restaurant_id, name, description, original_price, discounted_price,
      quantity_total, quantity_remaining, pickup_start, pickup_end,
      category, image_url, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const result = insert.run(
    Number(restaurant_id),
    name.trim(),
    description ? description.trim() : 'End-of-day surplus fresh mystery bag.',
    Number(original_price),
    Number(discounted_price),
    Number(quantity_total),
    Number(quantity_total), // initially remaining = total
    pickup_start || '20:30',
    pickup_end || '22:30',
    category || 'Bakery & Desserts',
    image_url || '🍱'
  );

  broadcastBagUpdate(result.lastInsertRowid);

  const newBag = db.prepare('SELECT * FROM bags WHERE id = ?').get(result.lastInsertRowid);
  syncBagUpsert(newBag);
  res.status(201).json({ bag: newBag, message: 'Surprise bag listed successfully at low flash price!' });
});

// PATCH /api/vendor/bags/:id — Update bag status or stock
router.patch('/bags/:id', (req, res) => {
  const { id } = req.params;
  const { quantity_remaining, is_active, discounted_price } = req.body;

  const db = getDb();
  const bag = db.prepare('SELECT * FROM bags WHERE id = ?').get(id);
  if (!bag) {
    return res.status(404).json({ error: 'Bag not found' });
  }

  const updates = [];
  const params = [];

  if (quantity_remaining !== undefined) {
    updates.push('quantity_remaining = ?');
    params.push(Number(quantity_remaining));
  }
  if (is_active !== undefined) {
    updates.push('is_active = ?');
    params.push(is_active ? 1 : 0);
  }
  if (discounted_price !== undefined) {
    updates.push('discounted_price = ?');
    params.push(Number(discounted_price));
  }

  if (updates.length > 0) {
    params.push(id);
    db.prepare(`UPDATE bags SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    broadcastBagUpdate(id);
  }

  const updated = db.prepare('SELECT * FROM bags WHERE id = ?').get(id);
  syncBagPatch(id, {
    quantity_remaining: updated.quantity_remaining,
    is_active: updated.is_active,
    discounted_price: updated.discounted_price,
  });
  res.json({ bag: updated });
});

// DELETE /api/vendor/bags/:id — Remove or deactivate a bag
router.delete('/bags/:id', (req, res) => {
  const { id } = req.params;
  const db = getDb();
  db.prepare('UPDATE bags SET is_active = 0, quantity_remaining = 0 WHERE id = ?').run(id);
  broadcastBagUpdate(id);
  syncBagPatch(id, { is_active: 0, quantity_remaining: 0 });
  res.json({ success: true, message: 'Bag removed from live listings' });
});

// POST /api/vendor/orders/verify — Verify counter pickup code
router.post('/orders/verify', (req, res) => {
  const { pickup_code, restaurant_id } = req.body;

  if (!pickup_code) {
    return res.status(400).json({ error: 'Pickup code is required' });
  }

  const db = getDb();
  const order = db.prepare(`
    SELECT o.*, b.name as bag_name, u.name as customer_name
    FROM orders o
    JOIN bags b ON o.bag_id = b.id
    JOIN users u ON o.user_id = u.id
    WHERE UPPER(o.pickup_code) = UPPER(?) AND b.restaurant_id = ?
  `).get(pickup_code.trim(), restaurant_id);

  if (!order) {
    return res.status(404).json({ error: 'Invalid pickup code or order does not belong to your outlet' });
  }

  if (order.status === 'picked_up' || order.status === 'delivered') {
    return res.status(400).json({ error: `This order was already marked as ${order.status}` });
  }

  const newStatus = order.order_type === 'delivery' ? 'delivered' : 'picked_up';
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(newStatus, order.id);
  const verifiedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
  syncOrderUpsert(verifiedOrder);

  res.json({
    success: true,
    message: `Code verified! Order #${order.id} marked as ${newStatus}.`,
    order: { ...order, status: newStatus }
  });
});

// POST /api/vendor/orders/:id/dispatch — Dispatch delivery order to Rapido or Uber & book ride
router.post('/orders/:id/dispatch', (req, res) => {
  const { id } = req.params;
  const { partner, restaurant_id } = req.body;

  const db = getDb();
  const order = db.prepare(`
    SELECT o.*, b.name as bag_name, b.restaurant_id,
           r.address as restaurant_address, r.latitude, r.longitude,
           u.name as customer_name, u.phone as customer_phone
    FROM orders o
    JOIN bags b ON o.bag_id = b.id
    JOIN restaurants r ON b.restaurant_id = r.id
    JOIN users u ON o.user_id = u.id
    WHERE o.id = ? AND b.restaurant_id = ?
  `).get(id, restaurant_id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found for this store' });
  }

  if (order.order_type !== 'delivery') {
    return res.status(400).json({ error: 'Only Home Delivery orders can be dispatched to Rapido or Uber' });
  }

  const booking = dispatchOrderToPartner(db, order, partner);
  const updated = db.prepare(`
    SELECT o.*, b.name as bag_name, b.image_url as bag_image, b.restaurant_id,
           r.address as restaurant_address, r.latitude, r.longitude,
           u.name as customer_name, u.phone as customer_phone
    FROM orders o
    JOIN bags b ON o.bag_id = b.id
    JOIN restaurants r ON b.restaurant_id = r.id
    JOIN users u ON o.user_id = u.id
    WHERE o.id = ?
  `).get(order.id);
  syncOrderUpsert(updated);

  res.json({
    success: true,
    message: `${booking.delivery_partner_label} ride ${booking.delivery_ride_id} booked for ${order.customer_name}!`,
    booking,
    order: updated,
  });
});

// PATCH /api/vendor/orders/:id/delivery-status — Advance delivery stage (on_the_way / delivered)
router.patch('/orders/:id/delivery-status', (req, res) => {
  const { id } = req.params;
  const { delivery_status, restaurant_id } = req.body;

  const allowed = ['on_the_way', 'delivered'];
  if (!allowed.includes(delivery_status)) {
    return res.status(400).json({ error: 'delivery_status must be on_the_way or delivered' });
  }

  const db = getDb();
  const order = db.prepare(`
    SELECT o.id, b.restaurant_id
    FROM orders o
    JOIN bags b ON o.bag_id = b.id
    WHERE o.id = ? AND b.restaurant_id = ?
  `).get(id, restaurant_id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found for this store' });
  }

  db.prepare('UPDATE orders SET delivery_status = ?, status = ? WHERE id = ?')
    .run(delivery_status, delivery_status, order.id);

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
  syncOrderUpsert(updated);
  res.json({
    success: true,
    message: delivery_status === 'on_the_way'
      ? `Rider picked up Order #${order.id} — now on the way to customer.`
      : `Order #${order.id} marked delivered!`,
    order: updated,
  });
});

module.exports = router;
