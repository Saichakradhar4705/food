import { MapPin, LocateFixed, Navigation, Sparkles } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import { formatDistance } from '../lib/location';

const QUICK_AREAS = ['Banjara Hills', 'Jubilee Hills', 'Kondapur', 'Begumpet', 'Lakdikapul'];

export default function NearbyBanner({ bags = [], onlyNearby = false, onToggleOnlyNearby }) {
  const {
    location,
    radiusKm,
    setRadiusKm,
    detecting,
    detectCurrentLocation,
    selectHyderabadArea,
    setIsLocationModalOpen,
    areas,
  } = useLocationContext();

  // Compute nearby summary directly from enriched bags
  const activeBagsWithDist = bags.filter(
    b => b.distance_km !== null && b.distance_km !== undefined && !b.is_sold_out
  );
  const nearbyBags = activeBagsWithDist.filter(b => b.is_nearby);
  const sortedByDist = [...activeBagsWithDist].sort((a, b) => a.distance_km - b.distance_km);
  const closestBag = sortedByDist[0] || null;
  const uniqueNearbyPlaces = Array.from(new Set(nearbyBags.map(b => `${b.restaurant_name} (${b.locality})`)));

  if (!location) {
    return (
      <div className="bg-gradient-to-r from-brand-50 via-emerald-50/80 to-white border border-brand-200/80 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <MapPin size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-sm sm:text-base">
                Share your location to discover surprise bags near your area
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                We'll calculate exact distances to nearby Hyderabad stores and highlight closest pickups first.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={detectCurrentLocation}
              disabled={detecting}
              className="btn-primary !py-2 !px-4 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20"
            >
              <LocateFixed size={14} className={detecting ? 'animate-spin' : ''} />
              <span>{detecting ? 'Locating...' : 'Detect My Location'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="btn-secondary !py-2 !px-3.5 text-xs font-semibold"
            >
              Pick Area
            </button>
          </div>
        </div>

        {/* Quick 1-click Hyderabad area chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          <span className="text-gray-500 font-medium mr-1">Quick select area:</span>
          {QUICK_AREAS.map(name => {
            const areaObj = areas.find(a => a.name === name);
            if (!areaObj) return null;
            return (
              <button
                key={name}
                type="button"
                onClick={() => selectHyderabadArea(areaObj)}
                className="px-2.5 py-1 rounded-full bg-white border border-gray-200 text-gray-700 hover:border-brand-500 hover:text-brand-700 font-medium transition-colors"
              >
                📍 {name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-emerald-50 via-brand-50/60 to-white border border-emerald-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Navigation size={18} />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Your Area: {location.area}
              </span>
              {nearbyBags.length > 0 ? (
                <span className="badge-green text-[11px] font-bold">
                  <Sparkles size={11} className="inline mr-1" />
                  {nearbyBags.length} {nearbyBags.length === 1 ? 'bag' : 'bags'} nearby within {radiusKm} km
                </span>
              ) : (
                <span className="badge-orange text-[11px] font-bold">
                  0 bags within {radiusKm} km
                </span>
              )}
            </div>

            {nearbyBags.length > 0 && closestBag ? (
              <p className="text-xs sm:text-sm text-gray-700">
                Closest to you: <strong>{closestBag.restaurant_name}</strong> ({closestBag.locality}) —{' '}
                <strong className="text-emerald-700">{formatDistance(closestBag.distance_km)}</strong>
                {uniqueNearbyPlaces.length > 1 && (
                  <span className="text-gray-500">
                    {' '}· Also nearby: {uniqueNearbyPlaces.slice(1, 3).join(', ')}
                  </span>
                )}
              </p>
            ) : closestBag ? (
              <p className="text-xs sm:text-sm text-gray-700">
                Closest available drop is <strong>{closestBag.restaurant_name}</strong> in{' '}
                <strong>{closestBag.locality}</strong> ({formatDistance(closestBag.distance_km)} away).{' '}
                <button
                  type="button"
                  onClick={() => setRadiusKm(25)}
                  className="text-brand-700 font-bold underline hover:text-brand-800"
                >
                  Expand to 25 km
                </button>
              </p>
            ) : (
              <p className="text-xs text-gray-600">
                Checking nearby stores near {location.area}...
              </p>
            )}
          </div>
        </div>

        {/* Controls: Radius & Change Area */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {typeof onToggleOnlyNearby === 'function' && (
            <button
              type="button"
              onClick={onToggleOnlyNearby}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                onlyNearby
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-emerald-500'
              }`}
            >
              {onlyNearby ? `✓ Nearby Only (${radiusKm} km)` : `Filter Nearby (${radiusKm} km)`}
            </button>
          )}

          <select
            value={radiusKm}
            onChange={e => setRadiusKm(Number(e.target.value))}
            aria-label="Nearby radius"
            className="bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value={3}>Within 3 km</option>
            <option value={5}>Within 5 km</option>
            <option value={10}>Within 10 km</option>
            <option value={25}>Within 25 km</option>
          </select>

          <button
            type="button"
            onClick={() => setIsLocationModalOpen(true)}
            className="btn-secondary !py-1.5 !px-3 text-xs font-semibold"
          >
            Change Location
          </button>
        </div>
      </div>
    </div>
  );
}
