// Hyderabad areas with coordinates for area matching and distance calculations
export const HYDERABAD_AREAS = [
  { name: 'Banjara Hills', lat: 17.4239, lng: 78.4482 },
  { name: 'Jubilee Hills', lat: 17.4318, lng: 78.4100 },
  { name: 'Kondapur', lat: 17.4578, lng: 78.3721 },
  { name: 'Begumpet', lat: 17.4433, lng: 78.4700 },
  { name: 'Lakdikapul', lat: 17.4044, lng: 78.4572 },
  { name: 'Madhapur', lat: 17.4483, lng: 78.3915 },
  { name: 'HITEC City', lat: 17.4435, lng: 78.3772 },
  { name: 'Gachibowli', lat: 17.4401, lng: 78.3489 },
  { name: 'Ameerpet', lat: 17.4375, lng: 78.4482 },
  { name: 'Somajiguda', lat: 17.4262, lng: 78.4567 },
  { name: 'Panjagutta', lat: 17.4258, lng: 78.4512 },
  { name: 'Secunderabad', lat: 17.4399, lng: 78.4983 },
  { name: 'Kukatpally', lat: 17.4948, lng: 78.3996 },
  { name: 'Masab Tank', lat: 17.4009, lng: 78.4530 },
  { name: 'Kothaguda', lat: 17.4622, lng: 78.3665 },
  { name: 'Abids', lat: 17.3913, lng: 78.4754 },
];

const HYDERABAD_CENTER = { lat: 17.428, lng: 78.435 };

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Computes Haversine distance in kilometers between two coordinate pairs.
 * Returns null if any coordinate is missing or invalid.
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (
    lat1 === null || lat1 === undefined ||
    lon1 === null || lon1 === undefined ||
    lat2 === null || lat2 === undefined ||
    lon2 === null || lon2 === undefined
  ) {
    return null;
  }

  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);

  if ([nLat1, nLon1, nLat2, nLon2].some(Number.isNaN)) {
    return null;
  }

  const R = 6371; // Earth radius in km
  const dLat = toRad(nLat2 - nLat1);
  const dLon = toRad(nLon2 - nLon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(nLat1)) * Math.cos(toRad(nLat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatDistance(km) {
  if (km === null || km === undefined || Number.isNaN(Number(km))) return null;
  const num = Number(km);
  if (num < 0.2) return 'Right nearby (< 0.2 km)';
  return `${num.toFixed(1)} km`;
}

export function findNearestHyderabadArea(lat, lng) {
  let closest = HYDERABAD_AREAS[0];
  let minDistance = Infinity;

  for (const area of HYDERABAD_AREAS) {
    const d = calculateDistanceKm(lat, lng, area.lat, area.lng);
    if (d !== null && d < minDistance) {
      minDistance = d;
      closest = area;
    }
  }

  return { area: closest, distanceKm: minDistance };
}

export function isNearHyderabad(lat, lng) {
  const distFromCenter = calculateDistanceKm(lat, lng, HYDERABAD_CENTER.lat, HYDERABAD_CENTER.lng);
  return distFromCenter !== null && distFromCenter <= 45;
}

/**
 * Resolves GPS coordinates to a friendly area name using reverse geocoding
 * with deterministic fallback to the nearest Hyderabad locality.
 */
export async function resolveAreaNameFromCoords(lat, lng) {
  const nearHyd = isNearHyderabad(lat, lng);
  const nearestHyd = findNearestHyderabadArea(lat, lng);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const areaName =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.city_district ||
        addr.town ||
        addr.city ||
        addr.state_district;

      if (areaName) {
        return {
          area: areaName,
          city: addr.city || addr.state_district || (nearHyd ? 'Hyderabad' : ''),
          nearHyderabad: nearHyd,
          nearestHyderabadArea: nearestHyd.area.name,
        };
      }
    }
  } catch {
    // Fall back silently to coordinate-based matching
  }

  return {
    area: nearHyd ? nearestHyd.area.name : 'Current GPS Location',
    city: nearHyd ? 'Hyderabad' : '',
    nearHyderabad: nearHyd,
    nearestHyderabadArea: nearestHyd.area.name,
  };
}

/**
 * Enriches an array of bags with distanceKm and isNearby flags relative to user location.
 */
export function enrichBagsWithDistance(bags, location, radiusKm = 5) {
  if (!Array.isArray(bags)) return [];
  if (!location) {
    return bags.map(b => ({ ...b, distance_km: null, is_nearby: false }));
  }

  return bags.map(b => {
    const d = calculateDistanceKm(
      location.latitude,
      location.longitude,
      b.latitude,
      b.longitude
    );
    const sameArea =
      b.locality &&
      location.area &&
      b.locality.toLowerCase() === location.area.toLowerCase();

    const isNearby = d !== null ? d <= radiusKm : Boolean(sameArea);

    return {
      ...b,
      distance_km: d,
      is_nearby: isNearby,
    };
  });
}

