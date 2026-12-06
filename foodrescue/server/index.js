const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb, getDb } = require('./db/schema');
const { checkSupabaseStatus } = require('./lib/supabaseSync');

const authRoutes = require('./routes/auth');
const restaurantRoutes = require('./routes/restaurants');
const bagRoutes = require('./routes/bags');
const orderRoutes = require('./routes/orders');
const reviewRoutes = require('./routes/reviews');
const vendorRoutes = require('./routes/vendor');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Initialize database
initDb();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/bags', bagRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/vendor', vendorRoutes);

// Health check (SQLite + Supabase Cloud status)
app.get('/api/health', async (req, res) => {
  let sqliteOk = false;
  let counts = {};
  try {
    const db = getDb();
    counts = {
      restaurants: db.prepare('SELECT COUNT(*) as c FROM restaurants').get().c,
      bags: db.prepare('SELECT COUNT(*) as c FROM bags WHERE is_active = 1').get().c,
      orders: db.prepare('SELECT COUNT(*) as c FROM orders').get().c,
    };
    sqliteOk = true;
  } catch {
    sqliteOk = false;
  }
  const supabaseStatus = await checkSupabaseStatus();
  res.json({
    status: 'ok',
    sqlite: sqliteOk ? 'connected' : 'error',
    counts,
    supabase: supabaseStatus,
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Something went wrong!'
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀 FoodRescue API running on http://localhost:${PORT}`);
  console.log(`📡 Endpoints:`);
  console.log(`   POST /api/auth/signup`);
  console.log(`   POST /api/auth/login`);
  console.log(`   GET  /api/restaurants`);
  console.log(`   GET  /api/bags`);
  console.log(`   GET  /api/bags/live (SSE)`);
  console.log(`   POST /api/orders`);
  console.log(`   GET  /api/reviews/restaurant/:id\n`);
});
