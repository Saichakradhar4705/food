import { calculateDistanceKm } from './location';

export const DELIVERY_PARTNERS = {
  rapido: {
    id: 'rapido',
    name: 'Rapido Parcel',
    tagline: 'Fast Bike Captain · Best for Hyderabad traffic',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    accentBg: 'bg-amber-400 text-gray-950',
  },
  uber: {
    id: 'uber',
    name: 'Uber Courier',
    tagline: 'Uber Moto / Auto Courier · Reliable parcel drop',
    badgeClass: 'bg-gray-900 text-white border-gray-800',
    accentBg: 'bg-gray-950 text-white',
  },
};

export const DELIVERY_STAGE_ORDER = [
  'order_taken',
  'requesting_partner',
  'ride_booked',
  'on_the_way',
  'delivered',
];

export function getPartnerMeta(partnerKey) {
  const key = String(partnerKey || '').toLowerCase();
  return DELIVERY_PARTNERS[key] || {
    id: 'auto',
    name: 'Rapido / Uber Partner',
    tagline: 'Auto-matched fastest ride partner',
    badgeClass: 'bg-brand-100 text-brand-800 border-brand-200',
    accentBg: 'bg-brand-600 text-white',
  };
}

/**
 * Builds an official Uber / Rapido web URL pre-filled with pickup & drop-off where supported.
 */
export function buildPartnerBookingUrl(partnerKey, {
  pickupAddress,
  pickupLat,
  pickupLng,
  dropAddress,
  dropLat,
  dropLng,
} = {}) {
  const key = String(partnerKey || '').toLowerCase();
  if (key === 'uber') {
    const params = new URLSearchParams({ action: 'setPickup' });
    if (pickupLat && pickupLng) {
      params.set('pickup[latitude]', String(pickupLat));
      params.set('pickup[longitude]', String(pickupLng));
    }
    if (pickupAddress) {
      params.set('pickup[formatted_address]', pickupAddress);
    }
    if (dropLat && dropLng) {
      params.set('dropoff[latitude]', String(dropLat));
      params.set('dropoff[longitude]', String(dropLng));
    }
    if (dropAddress) {
      params.set('dropoff[formatted_address]', dropAddress);
    }
    return `https://m.uber.com/ul/?${params.toString()}`;
  }
  return 'https://www.rapido.bike/';
}

/**
 * Client-side fallback ride generator for serverless Supabase mode when local API is offline.
 */
export function createFallbackPartnerBooking({
  orderId,
  preferredPartner = 'auto',
  pickupLat,
  pickupLng,
  dropLat,
  dropLng,
}) {
  const computed = calculateDistanceKm(pickupLat, pickupLng, dropLat, dropLng);
  const distKm = computed !== null ? Math.max(0.8, computed) : 3.6;

  let partnerKey = String(preferredPartner || '').toLowerCase();
  if (partnerKey !== 'rapido' && partnerKey !== 'uber') {
    partnerKey = distKm <= 5.5 ? 'rapido' : 'uber';
  }

  const isRapido = partnerKey === 'rapido';
  return {
    delivery_partner: partnerKey,
    delivery_status: 'ride_booked',
    delivery_ride_id: `${isRapido ? 'RPD' : 'UBR'}-${Math.floor(100000 + Math.random() * 899999)}`,
    driver_name: isRapido ? 'Karthik Reddy' : 'Syed Imran',
    driver_phone: isRapido ? '+91 98490 48210' : '+91 98851 77210',
    driver_vehicle: isRapido ? 'Honda Activa · TS09 EX 4821' : 'Uber Moto · TS09 UB 7721',
    delivery_eta_mins: Math.round((isRapido ? 10 : 12) + distKm * 2.6),
    delivery_otp: String(Math.floor(1000 + Math.random() * 9000)),
    delivery_distance_km: Number(distKm.toFixed(1)),
  };
}
