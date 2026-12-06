import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight, Clock, ShieldCheck, Sparkles, MapPin, Truck, Leaf, HeartHandshake, Store, LocateFixed } from 'lucide-react';
import BagCard from '../components/BagCard';
import StarRating from '../components/StarRating';
import NearbyBanner from '../components/NearbyBanner';
import { useLocationContext } from '../contexts/LocationContext';
import { enrichBagsWithDistance } from '../lib/location';
import { fetchBags } from '../lib/dataService';

export default function Landing() {
  const [bags, setBags] = useState([]);
  const [loading, setLoading] = useState(true);
  const { location, radiusKm, setIsLocationModalOpen } = useLocationContext();

  useEffect(() => {
    fetchBags({ sort: 'rating' })
      .then(list => {
        setBags(list || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const featuredBags = useMemo(() => {
    const enriched = enrichBagsWithDistance(bags, location, radiusKm);
    if (location) {
      return [...enriched]
        .sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity))
        .slice(0, 4);
    }
    return enriched.slice(0, 4);
  }, [bags, location, radiusKm]);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 via-white to-white py-16 md:py-24 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-100 text-brand-800 text-xs sm:text-sm font-semibold tracking-wide">
                <Sparkles size={16} className="text-brand-600" />
                Hyderabad's #1 End-of-Day Surplus Food Rescue
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-950 tracking-tight leading-[1.15]">
                Save delicious food at <span className="bg-gradient-to-r from-brand-600 to-emerald-700 bg-clip-text text-transparent">up to 70% off</span>.
              </h1>

              <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Bakeries, cafes, and restaurants produce fresh food every day. At closing time, whatever is unsold goes into our discounted <strong>Surprise Bags</strong>. Grab yours tonight and prevent food waste!
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <Link to="/tonight" className="btn-primary w-full sm:w-auto text-base !py-3.5 !px-7 shadow-xl shadow-brand-600/20">
                  <ShoppingBag size={20} />
                  Explore Tonight's Drops
                </Link>
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  className="btn-secondary w-full sm:w-auto text-base !py-3.5 !px-6"
                >
                  <LocateFixed size={18} className="text-brand-600" />
                  {location ? `Near ${location.area}` : 'Find Near My Area'}
                </button>
                <Link to="/vendor" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 px-2 py-2">
                  <Store size={16} /> Partner Portal →
                </Link>
              </div>

              {/* Quick highlights */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-gray-100 text-center lg:text-left">
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-gray-900">~67%</div>
                  <div className="text-xs sm:text-sm text-gray-500 font-medium">Average Discount</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-brand-600">12+</div>
                  <div className="text-xs sm:text-sm text-gray-500 font-medium">Hyderabad Outlets</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-gray-900">10,000+ kg</div>
                  <div className="text-xs sm:text-sm text-gray-500 font-medium">Food Rescued</div>
                </div>
              </div>
            </div>

            {/* Visual Hero Card */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 p-6 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-2xl">
                      🍩
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">Krispy Kreme Surprise</h4>
                      <p className="text-xs text-gray-500">GVK One Mall · Banjara Hills</p>
                    </div>
                  </div>
                  <span className="badge-green">Live Now</span>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Bag Type</span>
                    <span className="font-semibold text-gray-800">Mystery Surprise Bag</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">What's Inside?</span>
                    <span className="text-emerald-700 font-semibold italic">Pure Surprise! (Day-end surplus)</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Pickup Window</span>
                    <span className="font-semibold text-gray-800">9:00 PM – 10:30 PM</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Fulfillment Options</span>
                    <span className="text-brand-700 font-medium flex items-center gap-1">
                      <Truck size={14} /> Pickup or Delivery
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-2xl font-black text-brand-700">₹249</span>
                    <span className="text-sm text-gray-400 line-through ml-2">₹750</span>
                  </div>
                  <Link to={`/bag/${featuredBags[0]?.id || 7}`} className="btn-primary !py-2.5 !px-5 text-sm">
                    Claim Mystery Bag
                  </Link>
                </div>
              </div>

              {/* Floating notification badge */}
              <div className="absolute -bottom-4 -left-4 bg-white/95 backdrop-blur-md border border-gray-100 shadow-xl rounded-2xl p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-xs">
                  ✓
                </div>
                <div className="text-xs">
                  <p className="font-bold text-gray-900">Anjali just rescued a bag!</p>
                  <p className="text-gray-400">Bakelore · 2 mins ago</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold text-brand-600 uppercase tracking-widest">Simple & Fast</span>
          <h2 className="text-3xl font-extrabold text-gray-900 mt-2">How FoodRescue Works</h2>
          <p className="text-gray-500 text-sm sm:text-base mt-2">Rescue delicious treats in 3 effortless steps before they go to waste.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="card p-6 text-center space-y-4 hover:-translate-y-1 transition-transform">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 mx-auto flex items-center justify-center text-2xl font-bold">
              1
            </div>
            <h3 className="font-bold text-lg text-gray-900">Browse Live Drops</h3>
            <p className="text-sm text-gray-500 leading-relaxed">
              Every evening, top bakeries and eateries list their surprise bags with what's left unsold for the day.
            </p>
          </div>

          <div className="card p-6 text-center space-y-4 hover:-translate-y-1 transition-transform">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center text-2xl font-bold">
              2
            </div>
            <h3 className="font-bold text-lg text-gray-900">Reserve & Choose Mode</h3>
            <p className="text-sm text-gray-500 leading-relaxed">
              Lock in your bag at 1/3rd the price. Choose in-store pickup or convenient doorstep delivery.
            </p>
          </div>

          <div className="card p-6 text-center space-y-4 hover:-translate-y-1 transition-transform">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center text-2xl font-bold">
              3
            </div>
            <h3 className="font-bold text-lg text-gray-900">Enjoy & Make an Impact</h3>
            <p className="text-sm text-gray-500 leading-relaxed">
              Show your digital pickup code or receive your delivery. Track your kilograms rescued and carbon saved!
            </p>
          </div>
        </div>
      </section>

      {/* Featured Tonight Bags */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <NearbyBanner bags={enrichBagsWithDistance(bags, location, radiusKm)} />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-brand-600 font-bold text-sm">
              <Clock size={16} />
              <span>{location ? `NEARBY · ${location.area.toUpperCase()}` : 'LIVE HYDERABAD INVENTORY'}</span>
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 mt-1">
              {location ? `Drops Closest to ${location.area}` : "Tonight's Top Drops"}
            </h2>
          </div>
          <Link to="/tonight" className="text-brand-600 hover:text-brand-700 font-semibold text-sm flex items-center gap-1 group">
            View all drops <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="card h-72 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredBags.map(bag => (
              <BagCard key={bag.id} bag={bag} />
            ))}
          </div>
        )}
      </section>

      {/* Sustainability Impact Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-brand-900 to-emerald-950 text-white rounded-3xl p-8 sm:p-12 shadow-xl relative overflow-hidden">
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left items-center">
            <div className="md:col-span-2 space-y-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-800/80 text-brand-200 text-xs font-semibold">
                <Leaf size={14} /> Environmental Mission
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold">Food waste is responsible for 10% of global greenhouse gases.</h3>
              <p className="text-brand-200 text-sm leading-relaxed max-w-xl">
                Every surprise bag you order keeps roughly 800 grams of fresh, nutritious food out of landfills, eliminating 2.5 kg of CO₂ equivalents.
              </p>
            </div>
            <div className="text-center md:text-right">
              <Link to="/signup" className="btn-accent text-base !py-3 !px-6 shadow-2xl">
                Join the Movement
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
