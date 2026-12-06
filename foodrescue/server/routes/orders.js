const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/schema');
const { requireAuth } = require('../middleware/auth');
const { dispatchOrderToPartner } = require('../lib/deliveryPartner');
const { syncOrderUpsert, syncBagPatch, syncUserUpsert } = require('../lib/supabaseSync');
const { broadcastBagUpdate } = require('./bags');

const router = express.Router();

function getOrderWithDetails(db, orderId, userId = null) {
  let sql = `
    SELECT o.*, b.name as bag_name, b.description as bag_description,
           b.discounted_price as bag_price, b.original_price, b.pickup_start, b.pickup_end,
           b.image_url as bag_image, b.category,
           r.name as restaurant_name, r.address as restaurant_address, r.locality as restaurant_locality,
           r.latitude, r.longitude, r.id as restaurant_id
    FROM orders o
    JOIN bags b ON o.bag_id = b.id
    JOIN restaurants r ON b.restaurant_id = r.id
    WHERE o.id = ?
  `;
  const params = [orderId];
  if (userId !== null) {
    sql += ' AND o.user_id = ?';
    params.push(userId);
  }
  return db.prepare(sql).get(...params);
}

// POST /api/orders — Place an order (Step 1: Order is taken)
router.post('/', requireAuth, (req, res) => {
  const {
    bag_id,
    quantity = 1,
    order_type = 'pickup',
    delivery_address,
    payment_method = 'UPI',
    payment_status = 'paid',
    delivery_partner = 'auto',
    customer_lat = null,
    customer_lng = null,
  } = req.body;

  if (!bag_id) {
    return res.status(400).json({ error: 'bag_id is required' });
  }

  if (order_type === 'delivery' && !delivery_address) {
    return res.status(400).json({ error: 'Delivery address is required for delivery orders' });
  }

  const db = getDb();

  // Check bag availability
  const bag = db.prepare(`
    SELECT b.*, r.delivery_available, r.delivery_fee, r.name as restaurant_name
    FROM bags b
    JOIN restaurants r ON b.restaurant_id = r.id
    WHERE b.id = ? AND b.is_active = 1
  `).get(bag_id);

  if (!bag) {
    return res.status(404).json({ error: 'Bag not found or no longer available' });
  }

  if (bag.quantity_remaining < quantity) {
    return res.status(400).json({ error: `Only ${bag.quantity_remaining} bags remaining` });
  }

  if (order_type === 'delivery' && !bag.delivery_available) {
    return res.status(400).json({ error: 'Delivery is not available for this restaurant' });
  }

  // Calculate price & delivery partner state
  const delivery_fee = order_type === 'delivery' ? bag.delivery_fee : 0;
  const total_price = (bag.discounted_price * quantity) + delivery_fee;
  const pickup_code = uuidv4().substring(0, 8).toUpperCase();
  const initialDeliveryStatus = order_type === 'delivery' ? 'order_taken' : 'none';
  const normalizedPartner =
    order_type === 'delivery' && ['rapido', 'uber', 'auto'].includes(String(delivery_partner).toLowerCase())
      ? String(delivery_partner).toLowerCase()
      : null;

  // Create order and decrement bag quantity in a transaction
  const createOrder = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO orders (
        user_id, bag_id, quantity, total_price, order_type, delivery_address, delivery_fee,
        status, pickup_code, payment_method, payment_status,
        delivery_partner, delivery_status, customer_lat, customer_lng
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      bag_id,
      quantity,
      total_price,
      order_type,
      delivery_address || null,
      delivery_fee,
      pickup_code,
      payment_method,
      payment_status,
      normalizedPartner,
      initialDeliveryStatus,
      customer_lat !== null ? Number(customer_lat) : null,
      customer_lng !== null ? Number(customer_lng) : null
    );

    db.prepare('UPDATE bags SET quantity_remaining = quantity_remaining - ? WHERE id = ?')
      .run(quantity, bag_id);

    // Update user impact metrics
    const foodWeight = quantity * 0.8; // ~800g per bag
    const moneySaved = (bag.original_price - bag.discounted_price) * quantity;
    const co2Saved = foodWeight * 2.5; // ~2.5kg CO2 per kg food waste
    db.prepare(`
      UPDATE users SET
        total_rescued_kg = total_rescued_kg + ?,
        total_saved_money = total_saved_money + ?,
        total_co2_saved_kg = total_co2_saved_kg + ?
      WHERE id = ?
    `).run(foodWeight, moneySaved, co2Saved, req.user.id);

    return result.lastInsertRowid;
  });

  const orderId = createOrder();

  // Broadcast live update & sync to Supabase
  broadcastBagUpdate(bag_id);

  const order = getOrderWithDetails(db, orderId);
  const updatedBag = db.prepare('SELECT quantity_remaining FROM bags WHERE id = ?').get(bag_id);
  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  syncOrderUpsert(order);
  if (updatedBag) syncBagPatch(bag_id, { quantity_remaining: updatedBag.quantity_remaining });
  if (updatedUser) syncUserUpsert(updatedUser);

  res.status(201).json({ order });
});

// POST /api/orders/:id/dispatch — Step 2: Send taken order to Rapido or Uber and book ride to customer
router.post('/:id/dispatch', requireAuth, (req, res) => {
  const db = getDb();
  const order = getOrderWithDetails(db, req.params.id, req.user.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  if (order.order_type !== 'delivery') {
    return res.status(400).json({ error: 'Only delivery orders can be dispatched to Rapido or Uber' });
  }

  const requestedPartner = req.body?.partner;
  // Idempotent if ride already booked and caller didn't explicitly request a specific switch
  if (order.delivery_ride_id && !requestedPartner) {
    return res.json({ order, already_booked: true });
  }

  const booking = dispatchOrderToPartner(db, order, requestedPartner);
  const updatedOrder = getOrderWithDetails(db, order.id, req.user.id);
  syncOrderUpsert(updatedOrder);

  res.json({ order: updatedOrder, booking });
});

// GET /api/orders — User's order history
router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const orders = db.prepare(`
    SELECT o.*, b.name as bag_name, b.discounted_price as bag_price,
           b.pickup_start, b.pickup_end, b.image_url as bag_image,
           r.name as restaurant_name, r.address as restaurant_address,
           r.id as restaurant_id
    FROM orders o
    JOIN bags b ON o.bag_id = b.id
    JOIN restaurants r ON b.restaurant_id = r.id
    WHERE o.user_id = ?
    ORDER BY o.created_at DESC
  `).all(req.user.id);

  res.json({ orders });
});

// GET /api/orders/:id — Order detail
router.get('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const order = getOrderWithDetails(db, req.params.id, req.user.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  res.json({ order });
});

module.exports = router;
