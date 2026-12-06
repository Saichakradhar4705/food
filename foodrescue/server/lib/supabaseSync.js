const fs = require('fs');
const path = require('path');

function loadEnvFromClient() {
  const env = {};
  const candidates = [
    path.join(__dirname, '..', '..', '.env'),
    path.join(__dirname, '..', '..', 'client', '.env'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, 'utf8');
        for (const line of raw.split(/\r?\n/)) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const eq = trimmed.indexOf('=');
          if (eq > 0) {
            const k = trimmed.slice(0, eq).trim();
            const v = trimmed.slice(eq + 1).trim();
            if (!env[k]) env[k] = v;
          }
        }
      }
    } catch {
      // ignore read errors
    }
  }
  return env;
}

const fileEnv = loadEnvFromClient();
const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  fileEnv.VITE_SUPABASE_URL ||
  fileEnv.NEXT_PUBLIC_SUPABASE_URL ||
  '';

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  fileEnv.VITE_SUPABASE_ANON_KEY ||
  fileEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  '';

const isConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

async function supabaseRest(endpoint, { method = 'GET', body, prefer } = {}) {
  if (!isConfigured) return { ok: false, status: 0, error: 'Supabase not configured' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
      method,
      signal: controller.signal,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        ...(prefer ? { Prefer: prefer } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    clearTimeout(timeout);
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    clearTimeout(timeout);
    return { ok: false, status: 0, error: err.message };
  }
}

async function checkSupabaseStatus() {
  if (!isConfigured) {
    return { configured: false, reachable: false, ordersExtendedReady: false };
  }
  const bagsCheck = await supabaseRest('bags?select=id&limit=1');
  const ordersExtCheck = await supabaseRest('orders?select=id,payment_method,delivery_partner&limit=1');
  return {
    configured: true,
    reachable: bagsCheck.ok,
    ordersExtendedReady: ordersExtCheck.ok,
  };
}

async function syncBagUpsert(bag) {
  if (!isConfigured || !bag) return;
  try {
    const payload = {
      id: bag.id,
      restaurant_id: bag.restaurant_id,
      name: bag.name,
      description: bag.description,
      original_price: bag.original_price,
      discounted_price: bag.discounted_price,
      quantity_total: bag.quantity_total,
      quantity_remaining: bag.quantity_remaining,
      pickup_start: bag.pickup_start,
      pickup_end: bag.pickup_end,
      category: bag.category,
      image_url: bag.image_url,
      is_active: bag.is_active,
    };
    await supabaseRest('bags', {
      method: 'POST',
      body: payload,
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
  } catch {
    // non-fatal background sync
  }
}

async function syncBagPatch(bagId, fields) {
  if (!isConfigured || !bagId) return;
  try {
    await supabaseRest(`bags?id=eq.${bagId}`, {
      method: 'PATCH',
      body: fields,
      prefer: 'return=minimal',
    });
  } catch {
    // non-fatal background sync
  }
}

async function syncUserUpsert(user) {
  if (!isConfigured || !user) return;
  try {
    await supabaseRest('users', {
      method: 'POST',
      body: {
        id: user.id,
        name: user.name,
        email: user.email,
        password_hash: user.password_hash || 'synced',
        phone: user.phone || null,
        total_rescued_kg: user.total_rescued_kg || 0,
        total_saved_money: user.total_saved_money || 0,
        total_co2_saved_kg: user.total_co2_saved_kg || 0,
      },
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
  } catch {
    // non-fatal background sync
  }
}

async function syncOrderUpsert(order) {
  if (!isConfigured || !order) return;
  try {
    const extendedPayload = {
      id: order.id,
      user_id: order.user_id,
      bag_id: order.bag_id,
      quantity: order.quantity,
      total_price: order.total_price,
      order_type: order.order_type,
      delivery_address: order.delivery_address || null,
      delivery_fee: order.delivery_fee || 0,
      status: order.status,
      pickup_code: order.pickup_code,
      payment_method: order.payment_method || 'UPI',
      payment_status: order.payment_status || 'paid',
      delivery_partner: order.delivery_partner || null,
      delivery_status: order.delivery_status || 'none',
      delivery_ride_id: order.delivery_ride_id || null,
      driver_name: order.driver_name || null,
      driver_phone: order.driver_phone || null,
      driver_vehicle: order.driver_vehicle || null,
      delivery_eta_mins: order.delivery_eta_mins || null,
      delivery_otp: order.delivery_otp || null,
      delivery_distance_km: order.delivery_distance_km || null,
      customer_lat: order.customer_lat || null,
      customer_lng: order.customer_lng || null,
    };

    const res = await supabaseRest('orders', {
      method: 'POST',
      body: extendedPayload,
      prefer: 'resolution=merge-duplicates,return=minimal',
    });

    // If extended columns do not yet exist in Supabase, fall back cleanly to base columns
    if (!res.ok && res.status === 400) {
      const basePayload = {
        id: order.id,
        user_id: order.user_id,
        bag_id: order.bag_id,
        quantity: order.quantity,
        total_price: order.total_price,
        order_type: order.order_type,
        delivery_address: order.delivery_address || null,
        delivery_fee: order.delivery_fee || 0,
        status: order.status,
        pickup_code: order.pickup_code,
      };
      await supabaseRest('orders', {
        method: 'POST',
        body: basePayload,
        prefer: 'resolution=merge-duplicates,return=minimal',
      });
    }
  } catch {
    // non-fatal background sync
  }
}

async function syncReviewCreate(review, restaurantStats) {
  if (!isConfigured || !review) return;
  try {
    await supabaseRest('reviews', {
      method: 'POST',
      body: {
        id: review.id,
        user_id: review.user_id,
        restaurant_id: review.restaurant_id,
        order_id: review.order_id || null,
        rating: review.rating,
        comment: review.comment || null,
      },
      prefer: 'resolution=merge-duplicates,return=minimal',
    });

    if (restaurantStats) {
      await supabaseRest(`restaurants?id=eq.${review.restaurant_id}`, {
        method: 'PATCH',
        body: {
          rating: restaurantStats.rating,
          review_count: restaurantStats.review_count,
        },
        prefer: 'return=minimal',
      });
    }
  } catch {
    // non-fatal background sync
  }
}

module.exports = {
  isConfigured,
  checkSupabaseStatus,
  syncBagUpsert,
  syncBagPatch,
  syncUserUpsert,
  syncOrderUpsert,
  syncReviewCreate,
};
