const { calculateDistanceKm } = require('./distance');

const PARTNERS = {
  rapido: {
    id: 'rapido',
    name: 'Rapido Parcel',
    prefix: 'RPD',
    vehicles: [
      'Honda Activa · TS09 EX 4821',
      'TVS Jupiter · TS09 FK 3190',
      'Hero Splendor · TS08 HG 9042',
    ],
    captains: [
      { name: 'Karthik Reddy', phone: '+91 98490 48210' },
      { name: 'Suresh Naik', phone: '+91 97012 31904' },
      { name: 'Ramesh Yadav', phone: '+91 99481 65432' },
    ],
    basePrepMins: 10,
    minsPerKm: 2.6,
  },
  uber: {
    id: 'uber',
    name: 'Uber Courier',
    prefix: 'UBR',
    vehicles: [
      'Uber Moto · TS09 UB 7721',
      'Uber Auto Courier · TS09 UA 5514',
      'Uber Moto · TS07 GQ 8309',
    ],
    captains: [
      { name: 'Syed Imran', phone: '+91 98851 77210' },
      { name: 'Vikram Goud', phone: '+91 96662 55148' },
      { name: 'Manoj Kumar', phone: '+91 95503 83091' },
    ],
    basePrepMins: 12,
    minsPerKm: 2.8,
  },
};

function selectPartnerKey(preferredPartner, distanceKm, orderId = 1) {
  const normalized = String(preferredPartner || '').trim().toLowerCase();
  if (normalized === 'rapido' || normalized === 'uber') {
    return normalized;
  }
  // Auto-select: Rapido for agile short hops (<= 5.5 km), alternate by orderId otherwise
  if (distanceKm !== null && distanceKm <= 5.5) {
    return 'rapido';
  }
  return Number(orderId) % 2 === 0 ? 'uber' : 'rapido';
}

/**
 * Books a simulated Rapido or Uber delivery ride from partner restaurant to customer.
 * Produces deterministic, structured rider, vehicle, OTP, and ETA details.
 */
function bookDeliveryPartnerRide({
  orderId,
  preferredPartner = 'auto',
  pickupLat,
  pickupLng,
  dropLat,
  dropLng,
}) {
  const computedDist = calculateDistanceKm(pickupLat, pickupLng, dropLat, dropLng);
  const distanceKm = computedDist !== null ? Math.max(0.8, computedDist) : 3.6;

  const partnerKey = selectPartnerKey(preferredPartner, distanceKm, orderId);
  const cfg = PARTNERS[partnerKey];

  const idx = Math.abs(Number(orderId) || 1) % cfg.captains.length;
  const captain = cfg.captains[idx];
  const vehicle = cfg.vehicles[idx];
  const randomSuffix = String(Math.floor(100000 + Math.random() * 899999));
  const rideId = `${cfg.prefix}-${randomSuffix}`;
  const etaMins = Math.round(cfg.basePrepMins + distanceKm * cfg.minsPerKm);
  const otp = String(Math.floor(1000 + Math.random() * 9000));

  return {
    delivery_partner: partnerKey,
    delivery_partner_label: cfg.name,
    delivery_status: 'ride_booked',
    delivery_ride_id: rideId,
    driver_name: captain.name,
    driver_phone: captain.phone,
    driver_vehicle: vehicle,
    delivery_eta_mins: etaMins,
    delivery_otp: otp,
    delivery_distance_km: Number(distanceKm.toFixed(1)),
    dispatch_mode: 'simulated',
  };
}

/**
 * Books a Rapido or Uber ride for an existing order row and persists it to SQLite.
 */
function dispatchOrderToPartner(db, order, preferredPartner) {
  const booking = bookDeliveryPartnerRide({
    orderId: order.id,
    preferredPartner: preferredPartner || order.delivery_partner || 'auto',
    pickupLat: order.latitude,
    pickupLng: order.longitude,
    dropLat: order.customer_lat,
    dropLng: order.customer_lng,
  });

  db.prepare(`
    UPDATE orders SET
      status = CASE WHEN status = 'confirmed' THEN 'preparing' ELSE status END,
      delivery_partner = ?,
      delivery_status = ?,
      delivery_ride_id = ?,
      driver_name = ?,
      driver_phone = ?,
      driver_vehicle = ?,
      delivery_eta_mins = ?,
      delivery_otp = ?,
      delivery_distance_km = ?
    WHERE id = ?
  `).run(
    booking.delivery_partner,
    booking.delivery_status,
    booking.delivery_ride_id,
    booking.driver_name,
    booking.driver_phone,
    booking.driver_vehicle,
    booking.delivery_eta_mins,
    booking.delivery_otp,
    booking.delivery_distance_km,
    order.id
  );

  return booking;
}

module.exports = {
  PARTNERS,
  selectPartnerKey,
  bookDeliveryPartnerRide,
  dispatchOrderToPartner,
};
