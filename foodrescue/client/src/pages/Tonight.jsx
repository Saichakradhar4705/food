import { useState, useEffect, useMemo } from 'react';
import { Search, Filter, Clock, MapPin, Sparkles, RefreshCw, Radio, Navigation } from 'lucide-react';
import BagCard from '../components/BagCard';
import NearbyBanner from '../components/NearbyBanner';
import { useLiveBags } from '../hooks/useLiveBags';
import { useNotifications } from '../hooks/useNotifications';
import { useLocationContext } from '../contexts/LocationContext';
import { enrichBagsWithDistance } from '../lib/location';
import { fetchBags as fetchBagsData } from '../lib/dataService';

export default function Tonight() {
  const { liveData, connected } = useLiveBags();
  const { permission, requestPermission } = useNotifications();
  const { location, radiusKm, setIsLocationModalOpen } = useLocationContext();

  const [bags, setBags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState(() => (location ? 'nearest' : 'popular'));
  const [deliveryOnly, setDeliveryOnly] = useState(false);
  const [onlyNearby, setOnlyNearby] = useState(false);

  // Auto-sort nearest-first when customer sets or changes their location
  useEffect(() => {
    if (location) {
      setSortBy(prev => (prev === 'nearest' ? prev : 'nearest'));
    } else {
      setSortBy(prev => (prev === 'nearest' ? 'popular' : prev));
      setOnlyNearby(false);
    }
  }, [location]);

  // Load bags from API or Supabase fallback
  useEffect(() => {
    fetchBags();
  }, [sortBy, location?.latitude, location?.longitude]);

  function fetchBags() {
    setLoading(true);
    fetchBagsData({
      sort: sortBy,
      lat: location?.latitude,
      lng: location?.longitude,
    })
      .then(list => {
        setBags(list || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  // Merge live SSE & Supabase Realtime updates and enrich with customer distance
  const updatedBags = useMemo(() => {
    const existingIds = new Set(bags.map(b => b.id));
    const newBagsFromLive = Object.values(liveData).filter(
      b => b && b.restaurant_name && !existingIds.has(b.id) && b.is_active !== 0
    );

    const merged = bags.map(b => {
      const live = liveData[b.id];
      if (live) {
        const rem = live.quantity_remaining !== undefined ? live.quantity_remaining : b.quantity_remaining;
        return {
          ...b,
          ...live,
          quantity_remaining: rem,
          is_limited: rem <= 2 && rem > 0,
          is_sold_out: rem === 0,
        };
      }
      return b;
    }).filter(b => b.is_active !== 0);

    const combined = [...newBagsFromLive, ...merged];
    const enriched = enrichBagsWithDistance(combined, location, radiusKm);

    if (sortBy === 'nearest' && location) {
      return [...enriched].sort((a, b) => {
        const da = a.distance_km ?? Infinity;
        const db = b.distance_km ?? Infinity;
        return da - db;
      });
    }
    return enriched;
  }, [bags, liveData, location, radiusKm, sortBy]);

  // Categories list
  const categories = useMemo(() => {
    const set = new Set(bags.map(b => b.category));
    return ['All', ...Array.from(set)];
  }, [bags]);

  // Filtered bags
  const filteredBags = useMemo(() => {
    return updatedBags.filter(b => {
      const matchesSearch =
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.restaurant_name.toLowerCase().includes(search.toLowerCase()) ||
        (b.locality || '').toLowerCase().includes(search.toLowerCase());

      const matchesCat = selectedCategory === 'All' || b.category === selectedCategory;
      const matchesDelivery = !deliveryOnly || b.delivery_available === 1;
      const matchesNearby = !onlyNearby || !location || b.is_nearby;

      return matchesSearch && matchesCat && matchesDelivery && matchesNearby;
    });
  }, [updatedBags, search, selectedCategory, deliveryOnly, onlyNearby, location]);

  const nearbyMatches = useMemo(
    () => (location ? filteredBags.filter(b => b.is_nearby) : []),
    [filteredBags, location]
  );
  const otherAreaMatches = useMemo(
    () => (location ? filteredBags.filter(b => !b.is_nearby) : filteredBags),
    [filteredBags, location]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-bold text-brand-700 uppercase tracking-widest">
              Live Feed · Hyderabad
            </span>
            {connected && (
              <span className="badge-green text-[10px] py-0 px-1.5 font-mono">
                ⚡ Live Sync Connected
              </span>
            )}
          </div>
          <h1 className="text-3xl font-extrabold text-gray-950 mt-1">Tonight on FoodRescue</h1>
          <p className="text-sm text-gray-500 mt-1">
            Real-time surplus drops from partner bakeries & restaurants across Hyderabad closing tonight.
          </p>
        </div>

        {/* Notifications toggle */}
        {permission !== 'granted' && (
          <button
            onClick={requestPermission}
            className="btn-secondary !py-2 !px-4 text-xs font-semibold self-start md:self-auto"
          >
            🔔 Enable Drop Alerts
          </button>
        )}
      </div>

      {/* Location & Nearby Discovery Banner */}
      <NearbyBanner
        bags={updatedBags}
        onlyNearby={onlyNearby}
        onToggleOnlyNearby={() => setOnlyNearby(v => !v)}
      />

      {/* Filters & Search Controls */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Search input */}
          <div className="sm:col-span-6 relative">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by bakery, food, or area (e.g. Banjara Hills, Doughnuts)..."
              className="input-field !pl-10 !py-2.5 text-sm"
            />
          </div>

          {/* Sort Selector */}
          <div className="sm:col-span-3">
            <select
              value={sortBy}
              onChange={e => {
                const next = e.target.value;
                if (next === 'nearest' && !location) {
                  setIsLocationModalOpen(true);
                  return;
                }
                setSortBy(next);
              }}
              className="input-field !py-2.5 text-sm font-medium"
            >
              <option value="nearest">📍 Nearest to Your Area</option>
              <option value="popular">🔥 Most Popular</option>
              <option value="ending_soon">⏱️ Ending Soonest</option>
              <option value="price_low">💰 Price: Low to High</option>
              <option value="price_high">💎 Price: High to Low</option>
              <option value="rating">⭐ Highest Rated</option>
            </select>
          </div>

          {/* Delivery Toggle Checkbox */}
          <div className="sm:col-span-3 flex items-center">
            <label className="flex items-center gap-2 cursor-pointer select-none text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl px-4 py-2.5 w-full hover:bg-gray-50">
              <input
                type="checkbox"
                checked={deliveryOnly}
                onChange={e => setDeliveryOnly(e.target.checked)}
                className="w-4 h-4 text-brand-600 rounded focus:ring-brand-500"
              />
              🛵 Delivery Available Only
            </label>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-500 hover:text-brand-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of bags */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <div key={i} className="card h-72 animate-pulse bg-gray-100" />
          ))}
        </div>
      ) : filteredBags.length === 0 ? (
        <div className="card p-12 text-center max-w-md mx-auto space-y-4">
          <div className="text-4xl">🔍</div>
          <h3 className="font-bold text-gray-900">No drops match your filters</h3>
          <p className="text-sm text-gray-500">
            {onlyNearby && location
              ? `No drops found within ${radiusKm} km of ${location.area}. Try expanding your distance radius or clearing filters.`
              : 'Try adjusting your search query, locality, or category to find available drops.'}
          </p>
          <button
            onClick={() => { setSearch(''); setSelectedCategory('All'); setDeliveryOnly(false); setOnlyNearby(false); }}
            className="btn-secondary text-xs !py-2 !px-4"
          >
            Clear Filters
          </button>
        </div>
      ) : location && !onlyNearby && nearbyMatches.length > 0 ? (
        <div className="space-y-10">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 flex items-center gap-2">
                <Navigation size={18} className="text-emerald-600" />
                Nearby {location.area} (Within {radiusKm} km)
                <span className="badge-green text-xs">{nearbyMatches.length}</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {nearbyMatches.map(bag => (
                <BagCard key={bag.id} bag={bag} />
              ))}
            </div>
          </div>

          {otherAreaMatches.length > 0 && (
            <div className="space-y-4 pt-6 border-t border-gray-100">
              <h2 className="text-base sm:text-lg font-bold text-gray-700 flex items-center gap-2">
                <MapPin size={17} className="text-gray-400" />
                Other Areas in Hyderabad ({otherAreaMatches.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {otherAreaMatches.map(bag => (
                  <BagCard key={bag.id} bag={bag} />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredBags.map(bag => (
            <BagCard key={bag.id} bag={bag} />
          ))}
        </div>
      )}
    </div>
  );
}
