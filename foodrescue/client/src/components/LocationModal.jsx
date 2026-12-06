import { useState, useMemo } from 'react';
import {
  X, MapPin, LocateFixed, Search, CheckCircle2,
  AlertCircle, Navigation, Trash2
} from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';

const RADIUS_OPTIONS = [3, 5, 10, 25];

export default function LocationModal() {
  const {
    location,
    radiusKm,
    setRadiusKm,
    isLocationModalOpen,
    setIsLocationModalOpen,
    detecting,
    locationError,
    setLocationError,
    detectCurrentLocation,
    selectHyderabadArea,
    clearLocation,
    areas,
  } = useLocationContext();

  const [areaQuery, setAreaQuery] = useState('');

  const filteredAreas = useMemo(() => {
    const q = areaQuery.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter(a => a.name.toLowerCase().includes(q));
  }, [areas, areaQuery]);

  if (!isLocationModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-100 animate-in zoom-in-95">
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-700 to-emerald-800 text-white p-5 sm:p-6 relative">
          <button
            type="button"
            onClick={() => {
              setLocationError('');
              setIsLocationModalOpen(false);
            }}
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full p-1.5 transition-colors"
            aria-label="Close location modal"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-2 text-brand-200 text-xs font-semibold uppercase tracking-wider mb-1">
            <Navigation size={13} />
            <span>Your Area & Nearby Drops</span>
          </div>
          <h3 className="text-xl font-black">Set Your Location</h3>
          <p className="text-xs text-brand-100 mt-1">
            We use your area to show nearby Hyderabad bakeries, cafes, and exact pickup distances.
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Active location status */}
          {location && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-emerald-950">
                    Current Area: {location.area}
                    {location.city ? `, ${location.city}` : ''}
                  </div>
                  <div className="text-emerald-700">
                    {location.source === 'gps' ? 'Detected via GPS' : 'Selected neighborhood'} · Showing nearby within {radiusKm} km
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearLocation();
                  setIsLocationModalOpen(false);
                }}
                className="text-xs text-gray-500 hover:text-red-600 font-semibold flex items-center gap-1 shrink-0"
                title="Clear saved location"
              >
                <Trash2 size={14} /> Clear
              </button>
            </div>
          )}

          {/* Error banner */}
          {locationError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{locationError}</span>
            </div>
          )}

          {/* GPS Detect Button */}
          <button
            type="button"
            onClick={detectCurrentLocation}
            disabled={detecting}
            className="w-full py-3.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-lg shadow-brand-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            <LocateFixed size={18} className={detecting ? 'animate-spin' : ''} />
            <span>
              {detecting ? 'Detecting Your GPS Location...' : 'Use My Current Location (GPS)'}
            </span>
          </button>

          {/* Nearby Radius Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-gray-700">
              <span>NEARBY DISTANCE RADIUS</span>
              <span className="text-brand-700">Within {radiusKm} km</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {RADIUS_OPTIONS.map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    radiusKm === r
                      ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-sm'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {r === 25 ? '25 km+' : `${r} km`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-400">
            <div className="flex-1 h-px bg-gray-200" />
            <span>OR SELECT HYDERABAD AREA</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Manual Area Search & Grid */}
          <div className="space-y-3">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={areaQuery}
                onChange={e => setAreaQuery(e.target.value)}
                placeholder="Search area (e.g. Banjara Hills, Kondapur, Madhapur)..."
                className="input-field !pl-10 !py-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
              {filteredAreas.map(area => {
                const isSelected = location?.area?.toLowerCase() === area.name.toLowerCase();
                return (
                  <button
                    key={area.name}
                    type="button"
                    onClick={() => selectHyderabadArea(area)}
                    className={`p-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-1.5 transition-all ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50 text-brand-800 shadow-sm'
                        : 'border-gray-200 text-gray-700 hover:border-brand-400 hover:bg-brand-50/40'
                    }`}
                  >
                    <MapPin size={13} className={isSelected ? 'text-brand-600 shrink-0' : 'text-gray-400 shrink-0'} />
                    <span className="truncate">{area.name}</span>
                  </button>
                );
              })}
              {filteredAreas.length === 0 && (
                <div className="col-span-full text-center text-xs text-gray-400 py-4">
                  No matching Hyderabad area found. Try Banjara Hills, Jubilee Hills, or Kondapur.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
