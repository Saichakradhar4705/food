import { supabase, isSupabaseConfigured } from './supabase';
import { calculateDistanceKm } from './location';
import { createFallbackPartnerBooking } from './deliveryPartners';

/**
 * Calls local Express API first; falls back automatically to Supabase when
 * deployed serverless (e.g. Vercel SPA rewrite returning HTML or server offline).
 */
async function tryLocalApi(url, options = {}) {
  const res = await fetch(url, options);
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('API_UNAVAILABLE');
  }
  const data = await res.json();
  if (!res.ok) {
    // Distinguish HTTP errors (4xx business validation) from backend proxy failures (5xx)
    if (res.status >= 500) {
      throw new Error('API_UNAVAILABLE');
    }
    const err = new Error(data.error || 'Request failed');
    err.isBusinessError = true;
    throw err;
  }
  return data;
}

function enrichBagRow(bag, rest, userLat, userLng) {
  const r = rest || bag.restaurants || {};
  const distance_km = calculateDistanceKm(userLat, userLng, r.latitude, r.longitude);
  const original = Number(bag.original_price) || 1;
  const discounted = Number(bag.discounted_price) || 0;
  return {
    ...bag,
    restaurant_name: bag.restaurant_name || r.name || 'Partner Store',
    restaurant_description: bag.restaurant_description || r.description,
    locality: bag.locality || r.locality || '',
    address: bag.address || r.address || '',
    latitude: bag.latitude ?? r.latitude,
    longitude: bag.longitude ?? r.longitude,
    restaurant_rating: bag.restaurant_rating ?? r.rating ?? 4.8,
    review_count: bag.review_count ?? r.review_count ?? 0,
    delivery_available: bag.delivery_available ?? r.delivery_available ?? 0,
    delivery_fee: bag.delivery_fee ?? r.delivery_fee ?? 30,
    delivery_radius_km: bag.delivery_radius_km ?? r.delivery_radius_km ?? 5,
    discount_percent: Math.round((1 - discounted / original) * 100),
    is_limited: bag.quantity_remaining <= 2,
    is_sold_out: bag.quantity_remaining === 0,
    ...(distance_km !== null ? { distance_km } : {}),
  };
}

async function hashPasswordClient(password) {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(password);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256:${hex}`;
  }
  return `plain:${password}`;
}

export async function fetchBags({ sort = 'popular', lat, lng, radius } = {}) {
  const params = new URLSearchParams({ sort });
  if (lat !== undefined && lng !== undefined) {
    params.set('lat', String(lat));
    params.set('lng', String(lng));
  }
  if (radius !== undefined) {
    params.set('radius', String(radius));
  }

  try {
    const data = await tryLocalApi(`/api/bags?${params.toString()}`);
    return data.bags || [];
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data, error } = await supabase
    .from('bags')
    .select('*, restaurants(*)')
    .eq('is_active', 1);
  if (error) throw new Error(error.message);

  let bags = (data || [])
    .filter(b => b.restaurants && b.restaurants.is_active !== 0)
    .map(b => enrichBagRow(b, b.restaurants, lat, lng));

  if (radius && lat !== undefined && lng !== undefined) {
    bags = bags.filter(b => b.distance_km !== undefined && b.distance_km <= Number(radius));
  }

  if (sort === 'nearest' && lat !== undefined && lng !== undefined) {
    bags.sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));
  } else if (sort === 'price_low') {
    bags.sort((a, b) => a.discounted_price - b.discounted_price);
  } else if (sort === 'price_high') {
    bags.sort((a, b) => b.discounted_price - a.discounted_price);
  } else if (sort === 'rating') {
    bags.sort((a, b) => (b.restaurant_rating || 0) - (a.restaurant_rating || 0));
  } else if (sort === 'ending_soon') {
    bags.sort((a, b) => String(a.pickup_end).localeCompare(String(b.pickup_end)));
  } else {
    bags.sort((a, b) => b.quantity_remaining - a.quantity_remaining);
  }

  return bags;
}

export async function fetchBagById(id) {
  try {
    const data = await tryLocalApi(`/api/bags/${id}`);
    return data.bag;
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data, error } = await supabase
    .from('bags')
    .select('*, restaurants(*)')
    .eq('id', id)
    .single();
  if (error || !data) throw new Error('Bag not found');
  return enrichBagRow(data, data.restaurants);
}

export async function fetchRestaurantDetail(id) {
  try {
    return await tryLocalApi(`/api/restaurants/${id}`);
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data: restaurant, error } = await supabase
    .from('restaurants')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !restaurant) throw new Error('Restaurant not found');

  const [{ data: bags }, { data: reviews }] = await Promise.all([
    supabase
      .from('bags')
      .select('*')
      .eq('restaurant_id', id)
      .eq('is_active', 1)
      .order('quantity_remaining', { ascending: false }),
    supabase
      .from('reviews')
      .select('*, users(name)')
      .eq('restaurant_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  return {
    restaurant,
    bags: (bags || []).map(b => enrichBagRow(b, restaurant)),
    reviews: (reviews || []).map(r => ({
      ...r,
      user_name: r.users?.name || 'Food Hero',
    })),
  };
}

export async function loginAccount(email, password) {
  try {
    return await tryLocalApi('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { data: existing, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', normalizedEmail)
    .maybeSingle();
  if (error) throw new Error(error.message);

  let userRow = existing;
  if (!userRow && normalizedEmail === 'anjali@demo.com' && password === 'password123') {
    const { data: created } = await supabase
      .from('users')
      .insert({
        name: 'Anjali Sharma',
        email: normalizedEmail,
        password_hash: 'demo:password123',
        phone: '+91 9876543210',
      })
      .select()
      .single();
    userRow = created;
  }

  if (!userRow) throw new Error('Invalid email or password');

  const expectedHash = await hashPasswordClient(password);
  const validDemo = normalizedEmail === 'anjali@demo.com' && password === 'password123';
  const validStored =
    userRow.password_hash === expectedHash ||
    userRow.password_hash === `plain:${password}` ||
    userRow.password_hash === `demo:${password}`;

  if (!validDemo && !validStored) {
    throw new Error('Invalid email or password');
  }

  const { password_hash: _, ...safeUser } = userRow;
  return { token: `sb_user_${safeUser.id}`, user: safeUser };
}

export async function signupAccount(name, email, password, phone) {
  try {
    return await tryLocalApi('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, phone }),
    });
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  if (!name || !email || !password) throw new Error('Name, email and password are required');
  if (password.length < 6) throw new Error('Password must be at least 6 characters');

  const normalizedEmail = email.trim().toLowerCase();
  const password_hash = await hashPasswordClient(password);
  const { data: created, error } = await supabase
    .from('users')
    .insert({ name: name.trim(), email: normalizedEmail, password_hash, phone: phone || null })
    .select()
    .single();
  if (error) {
    if (error.code === '23505') throw new Error('An account with this email already exists');
    throw new Error(error.message);
  }

  const { password_hash: _, ...safeUser } = created;
  return { token: `sb_user_${safeUser.id}`, user: safeUser };
}

export async function fetchCurrentAccount(token) {
  if (!token) throw new Error('No token');

  if (!token.startsWith('sb_user_')) {
    try {
      const data = await tryLocalApi('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.user;
    } catch (err) {
      if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
    }
  }

  if (isSupabaseConfigured && supabase) {
    const id = token.startsWith('sb_user_') ? token.replace('sb_user_', '') : null;
    if (id) {
      const { data } = await supabase
        .from('users')
        .select('id, name, email, phone, total_rescued_kg, total_saved_money, total_co2_saved_kg, created_at')
        .eq('id', id)
        .single();
      if (data) return data;
    }
  }
  throw new Error('Session invalid');
}

export async function createRescueOrder(payload, user, token) {
  try {
    const data = await tryLocalApi('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    return data.order;
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  // Supabase fallback
  const { data: bag, error: bagErr } = await supabase
    .from('bags')
    .select('*, restaurants(*)')
    .eq('id', payload.bag_id)
    .single();
  if (bagErr || !bag) throw new Error('Bag not found');

  const qty = Number(payload.quantity || 1);
  if (bag.quantity_remaining < qty) {
    throw new Error(`Only ${bag.quantity_remaining} bags remaining`);
  }

  const rest = bag.restaurants || {};
  const isDelivery = payload.order_type === 'delivery';
  const fee = isDelivery ? Number(rest.delivery_fee || 30) : 0;
  const totalPrice = Number(bag.discounted_price) * qty + fee;
  const pickupCode = Math.random().toString(36).substring(2, 10).toUpperCase();

  const fullInsert = {
    user_id: user?.id || 1,
    bag_id: bag.id,
    quantity: qty,
    total_price: totalPrice,
    order_type: payload.order_type || 'pickup',
    delivery_address: isDelivery ? payload.delivery_address : null,
    delivery_fee: fee,
    status: 'confirmed',
    pickup_code: pickupCode,
    payment_method: payload.payment_method || 'UPI',
    payment_status: payload.payment_status || 'paid',
    delivery_partner: isDelivery ? payload.delivery_partner : null,
    delivery_status: isDelivery ? 'order_taken' : 'none',
    customer_lat: payload.customer_lat ?? null,
    customer_lng: payload.customer_lng ?? null,
  };

  let { data: created, error: orderErr } = await supabase
    .from('orders')
    .insert(fullInsert)
    .select()
    .single();

  if (orderErr) {
    // Retry with core columns if Supabase SQL migration hasn't been applied yet
    const baseInsert = {
      user_id: user?.id || 1,
      bag_id: bag.id,
      quantity: qty,
      total_price: totalPrice,
      order_type: payload.order_type || 'pickup',
      delivery_address: isDelivery ? payload.delivery_address : null,
      delivery_fee: fee,
      status: 'confirmed',
      pickup_code: pickupCode,
    };
    const retry = await supabase.from('orders').insert(baseInsert).select().single();
    if (retry.error) throw new Error(retry.error.message);
    created = { ...retry.data, ...fullInsert, id: retry.data.id };
  }

  await supabase
    .from('bags')
    .update({ quantity_remaining: Math.max(0, bag.quantity_remaining - qty) })
    .eq('id', bag.id);

  if (user?.id) {
    const foodWeight = qty * 0.8;
    const saved = (Number(bag.original_price) - Number(bag.discounted_price)) * qty;
    const co2 = foodWeight * 2.5;
    await supabase
      .from('users')
      .update({
        total_rescued_kg: Number(user.total_rescued_kg || 0) + foodWeight,
        total_saved_money: Number(user.total_saved_money || 0) + saved,
        total_co2_saved_kg: Number(user.total_co2_saved_kg || 0) + co2,
      })
      .eq('id', user.id);
  }

  return {
    ...created,
    bag_name: bag.name,
    restaurant_name: rest.name,
    restaurant_address: rest.address,
    latitude: rest.latitude,
    longitude: rest.longitude,
  };
}

export async function dispatchDeliveryRide(order, partner = 'auto', token) {
  try {
    const data = await tryLocalApi(`/api/orders/${order.id}/dispatch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ partner }),
    });
    return data.order;
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const booking = createFallbackPartnerBooking({
    orderId: order.id,
    preferredPartner: partner,
    pickupLat: order.latitude,
    pickupLng: order.longitude,
    dropLat: order.customer_lat,
    dropLng: order.customer_lng,
  });

  await supabase
    .from('orders')
    .update({ ...booking, status: 'preparing' })
    .eq('id', order.id);

  return { ...order, ...booking, status: 'preparing' };
}

export async function fetchOrderById(id, token) {
  try {
    const data = await tryLocalApi(`/api/orders/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return data.order;
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*, bags(name, discounted_price, pickup_start, pickup_end, image_url, restaurants(*))')
    .eq('id', id)
    .single();
  if (error || !data) throw new Error('Order not found');

  const bag = data.bags || {};
  const rest = bag.restaurants || {};
  return {
    ...data,
    bag_name: bag.name || 'Surprise Bag',
    bag_price: bag.discounted_price,
    pickup_start: bag.pickup_start,
    pickup_end: bag.pickup_end,
    bag_image: bag.image_url,
    restaurant_id: rest.id,
    restaurant_name: rest.name,
    restaurant_address: rest.address,
    latitude: rest.latitude,
    longitude: rest.longitude,
  };
}

export async function fetchUserOrders(user, token) {
  try {
    const data = await tryLocalApi('/api/orders', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return data.orders || [];
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase || !user) throw err;
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*, bags(name, discounted_price, pickup_start, pickup_end, image_url, restaurants(id, name, address))')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return (data || []).map(o => ({
    ...o,
    bag_name: o.bags?.name || 'Surprise Bag',
    bag_image: o.bags?.image_url,
    pickup_start: o.bags?.pickup_start,
    pickup_end: o.bags?.pickup_end,
    restaurant_id: o.bags?.restaurants?.id,
    restaurant_name: o.bags?.restaurants?.name || 'Partner Store',
    restaurant_address: o.bags?.restaurants?.address || '',
  }));
}

export async function submitReview(payload, user, token) {
  try {
    const data = await tryLocalApi('/api/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    return data.review;
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data: review, error } = await supabase
    .from('reviews')
    .insert({
      user_id: user?.id || 1,
      restaurant_id: payload.restaurant_id,
      order_id: payload.order_id || null,
      rating: payload.rating,
      comment: payload.comment || null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);

  const { data: allReviews } = await supabase
    .from('reviews')
    .select('rating')
    .eq('restaurant_id', payload.restaurant_id);
  if (allReviews && allReviews.length > 0) {
    const avg = Math.round((allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length) * 10) / 10;
    await supabase
      .from('restaurants')
      .update({ rating: avg, review_count: allReviews.length })
      .eq('id', payload.restaurant_id);
  }

  return { ...review, user_name: user?.name || 'Food Hero' };
}

export async function fetchVendorRestaurants() {
  try {
    const data = await tryLocalApi('/api/vendor/restaurants');
    return data.restaurants || [];
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data, error } = await supabase
    .from('restaurants')
    .select('id, name, locality, address, category, image_url')
    .order('name', { ascending: true });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function fetchVendorDashboard(restaurantId) {
  try {
    return await tryLocalApi(`/api/vendor/dashboard/${restaurantId}`);
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const [{ data: restaurant }, { data: bags }, { data: orders }] = await Promise.all([
    supabase.from('restaurants').select('*').eq('id', restaurantId).single(),
    supabase
      .from('bags')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select('*, bags!inner(id, name, image_url, restaurant_id), users(name, phone)')
      .eq('bags.restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  const mappedOrders = (orders || []).map(o => ({
    ...o,
    bag_name: o.bags?.name || 'Surprise Bag',
    bag_image: o.bags?.image_url,
    restaurant_id: o.bags?.restaurant_id,
    restaurant_address: restaurant?.address,
    latitude: restaurant?.latitude,
    longitude: restaurant?.longitude,
    customer_name: o.users?.name || 'Customer',
    customer_phone: o.users?.phone || '',
  }));

  const stats = {
    total_orders: mappedOrders.length,
    total_revenue: mappedOrders.reduce((s, o) => s + Number(o.total_price || 0), 0),
    total_bags_sold: mappedOrders.reduce((s, o) => s + Number(o.quantity || 0), 0),
  };

  return { restaurant, bags: bags || [], orders: mappedOrders, stats };
}

export async function vendorCreateBag(payload) {
  try {
    return await tryLocalApi('/api/vendor/bags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data, error } = await supabase
    .from('bags')
    .insert({
      restaurant_id: Number(payload.restaurant_id),
      name: payload.name,
      description: payload.description,
      original_price: Number(payload.original_price),
      discounted_price: Number(payload.discounted_price),
      quantity_total: Number(payload.quantity_total),
      quantity_remaining: Number(payload.quantity_total),
      pickup_start: payload.pickup_start || '20:30',
      pickup_end: payload.pickup_end || '22:30',
      category: payload.category || 'Bakery & Desserts',
      image_url: payload.image_url || '🛍️',
      is_active: 1,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return { bag: data, message: 'Surprise bag listed successfully!' };
}

export async function vendorUpdateBag(bagId, patch) {
  try {
    return await tryLocalApi(`/api/vendor/bags/${bagId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data, error } = await supabase
    .from('bags')
    .update(patch)
    .eq('id', bagId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return { bag: data };
}

export async function vendorDeleteBag(bagId) {
  try {
    return await tryLocalApi(`/api/vendor/bags/${bagId}`, { method: 'DELETE' });
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { error } = await supabase
    .from('bags')
    .update({ is_active: 0, quantity_remaining: 0 })
    .eq('id', bagId);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function vendorVerifyPickupCode(pickup_code, restaurant_id) {
  try {
    return await tryLocalApi('/api/vendor/orders/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pickup_code, restaurant_id }),
    });
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const { data: order, error } = await supabase
    .from('orders')
    .select('*, bags!inner(restaurant_id, name)')
    .eq('pickup_code', pickup_code.trim().toUpperCase())
    .eq('bags.restaurant_id', restaurant_id)
    .maybeSingle();
  if (error || !order) throw new Error('Invalid pickup code or order does not belong to your outlet');
  if (order.status === 'picked_up' || order.status === 'delivered') {
    throw new Error(`This order was already marked as ${order.status}`);
  }
  const newStatus = order.order_type === 'delivery' ? 'delivered' : 'picked_up';
  await supabase.from('orders').update({ status: newStatus }).eq('id', order.id);
  return { success: true, message: `Code verified! Order #${order.id} marked as ${newStatus}.`, order: { ...order, status: newStatus } };
}

export async function vendorDispatchRide(order, partner, restaurant_id) {
  try {
    return await tryLocalApi(`/api/vendor/orders/${order.id}/dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partner, restaurant_id }),
    });
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  const booking = createFallbackPartnerBooking({
    orderId: order.id,
    preferredPartner: partner,
    pickupLat: order.latitude,
    pickupLng: order.longitude,
    dropLat: order.customer_lat,
    dropLng: order.customer_lng,
  });
  await supabase.from('orders').update({ ...booking, status: 'preparing' }).eq('id', order.id);
  return {
    success: true,
    message: `${booking.delivery_partner === 'uber' ? 'Uber Courier' : 'Rapido Parcel'} ride ${booking.delivery_ride_id} booked!`,
    order: { ...order, ...booking, status: 'preparing' },
  };
}

export async function vendorUpdateDeliveryStatus(orderId, delivery_status, restaurant_id) {
  try {
    return await tryLocalApi(`/api/vendor/orders/${orderId}/delivery-status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delivery_status, restaurant_id }),
    });
  } catch (err) {
    if (err.isBusinessError || !isSupabaseConfigured || !supabase) throw err;
  }

  await supabase
    .from('orders')
    .update({ delivery_status, status: delivery_status })
    .eq('id', orderId);
  return {
    success: true,
    message: delivery_status === 'on_the_way' ? `Rider picked up Order #${orderId}` : `Order #${orderId} delivered!`,
  };
}
