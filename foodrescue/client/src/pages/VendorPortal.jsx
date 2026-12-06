import { useState, useEffect } from 'react';
import { Store, Plus, CheckCircle2, Clock, Trash2, Tag, ShieldCheck, ShoppingBag, HelpCircle, Bike, Truck, ExternalLink, Phone, MapPin, Database } from 'lucide-react';
import { buildPartnerBookingUrl, getPartnerMeta } from '../lib/deliveryPartners';
import {
  fetchVendorRestaurants,
  fetchVendorDashboard,
  vendorCreateBag,
  vendorUpdateBag,
  vendorDeleteBag,
  vendorVerifyPickupCode,
  vendorDispatchRide,
  vendorUpdateDeliveryStatus
} from '../lib/dataService';

export default function VendorPortal() {
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestId, setSelectedRestId] = useState('');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('add');

  // Vendor Add Mystery Bag form state (no item breakdown!)
  const [bagType, setBagType] = useState('Surprise Bag');
  const [originalPrice, setOriginalPrice] = useState('');
  const [discountedPrice, setDiscountedPrice] = useState('');
  const [quantity, setQuantity] = useState('5');
  const [pickupStart, setPickupStart] = useState('20:30');
  const [pickupEnd, setPickupEnd] = useState('22:30');
  const [dietary, setDietary] = useState('All / Standard');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState(null);

  // Pickup verification code state
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyMsg, setVerifyMsg] = useState(null);
  const [verifying, setVerifying] = useState(false);

  // Delivery partner dispatch state
  const [dispatchingOrderId, setDispatchingOrderId] = useState(null);
  const [dispatchMsg, setDispatchMsg] = useState(null);

  useEffect(() => {
    fetchVendorRestaurants()
      .then(list => {
        setRestaurants(list);
        if (list.length > 0) {
          setSelectedRestId(String(list[0].id));
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedRestId) return;
    loadDashboard(selectedRestId);
  }, [selectedRestId]);

  function loadDashboard(restId) {
    setLoading(true);
    fetchVendorDashboard(restId)
      .then(d => {
        setDashboardData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  const orig = Number(originalPrice) || 0;
  const disc = Number(discountedPrice) || 0;
  const discountPercent = orig > 0 && disc > 0 ? Math.round(((orig - disc) / orig) * 100) : 0;

  async function handleAddBag(e) {
    e.preventDefault();
    if (!originalPrice || !discountedPrice || !quantity) {
      setFormMsg({ type: 'error', text: 'Please fill in original retail value, low price, and quantity' });
      return;
    }

    setSubmitting(true);
    setFormMsg(null);

    const mysteryDescription = "It's a surprise! The bag contains a mystery assortment of today's fresh, unsold food closing out for the night. Contents are curated by the outlet at closing.";
    const fullBagName = `${selectedRest?.name || 'Store'} — ${bagType}`;

    const payload = {
      restaurant_id: selectedRestId,
      name: fullBagName,
      description: mysteryDescription,
      original_price: Number(originalPrice),
      discounted_price: Number(discountedPrice),
      quantity_total: Number(quantity),
      pickup_start: pickupStart,
      pickup_end: pickupEnd,
      category: dietary === 'Pure Veg' ? 'Sweets & Snacks' : 'Bakery & Desserts',
      image_url: '🛍️'
    };

    try {
      await vendorCreateBag(payload);

      setFormMsg({
        type: 'success',
        text: `🎉 Mystery Surprise Bag published! ${quantity} bags listed at lowest price ₹${discountedPrice} (${discountPercent}% OFF).`
      });
      setOriginalPrice('');
      setDiscountedPrice('');
      loadDashboard(selectedRestId);
    } catch (err) {
      setFormMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateStock(bagId, newRemaining) {
    try {
      await vendorUpdateBag(bagId, { quantity_remaining: Math.max(0, newRemaining) });
      loadDashboard(selectedRestId);
    } catch (e) {
      console.error(e);
    }
  }

  async function handleDeleteBag(bagId) {
    if (!confirm('Remove this surprise bag listing?')) return;
    try {
      await vendorDeleteBag(bagId);
      loadDashboard(selectedRestId);
    } catch (e) {
      console.error(e);
    }
  }

  async function handleVerifyCode(e) {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    setVerifying(true);
    setVerifyMsg(null);

    try {
      const data = await vendorVerifyPickupCode(verifyCode.trim(), selectedRestId);
      setVerifyMsg({ type: 'success', text: data.message });
      setVerifyCode('');
      loadDashboard(selectedRestId);
    } catch (err) {
      setVerifyMsg({ type: 'error', text: err.message });
    } finally {
      setVerifying(false);
    }
  }

  async function handleVendorDispatch(orderObj, partner) {
    setDispatchingOrderId(orderObj.id);
    setDispatchMsg(null);
    try {
      const data = await vendorDispatchRide(orderObj, partner, selectedRestId);
      setDispatchMsg({ type: 'success', text: data.message });
      loadDashboard(selectedRestId);
    } catch (err) {
      setDispatchMsg({ type: 'error', text: err.message });
    } finally {
      setDispatchingOrderId(null);
    }
  }

  async function handleUpdateDeliveryStatus(orderId, delivery_status) {
    setDispatchingOrderId(orderId);
    setDispatchMsg(null);
    try {
      const data = await vendorUpdateDeliveryStatus(orderId, delivery_status, selectedRestId);
      setDispatchMsg({ type: 'success', text: data.message });
      loadDashboard(selectedRestId);
    } catch (err) {
      setDispatchMsg({ type: 'error', text: err.message });
    } finally {
      setDispatchingOrderId(null);
    }
  }

  const selectedRest = restaurants.find(r => String(r.id) === selectedRestId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="card p-6 bg-gradient-to-r from-emerald-950 via-gray-900 to-gray-900 text-white border-0 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-800/60 text-emerald-300 text-xs font-semibold">
              <Store size={14} /> Partner Outlet Portal
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Vendor Portal</h1>
            <p className="text-xs sm:text-sm text-gray-300">
              List tonight's mystery bags at your lowest acceptable price. You do not need to list individual items — it is just a surprise bag!
            </p>
          </div>

          {/* Restaurant Selector */}
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 shrink-0">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
              Select Your Store
            </label>
            <select
              value={selectedRestId}
              onChange={e => setSelectedRestId(e.target.value)}
              className="bg-gray-900 text-white text-sm font-semibold rounded-xl px-3 py-2 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500 w-full sm:w-64"
            >
              {restaurants.map(r => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.locality})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Stats */}
        {dashboardData && (
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/10 text-center">
            <div>
              <div className="text-xl sm:text-2xl font-black text-brand-400">
                {dashboardData.stats.total_bags_sold}
              </div>
              <div className="text-[11px] text-gray-400">Bags Claimed</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-white">
                ₹{dashboardData.stats.total_revenue}
              </div>
              <div className="text-[11px] text-gray-400">Revenue Recovered</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-amber-400">
                {dashboardData.bags.filter(b => b.is_active && b.quantity_remaining > 0).length}
              </div>
              <div className="text-[11px] text-gray-400">Active Surprise Bags</div>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-2">
        <button
          onClick={() => setActiveTab('add')}
          className={`py-3 px-5 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'add'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Plus size={16} /> List Surprise Bag
        </button>
        <button
          onClick={() => setActiveTab('listings')}
          className={`py-3 px-5 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'listings'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Tag size={16} /> Active Bags ({dashboardData?.bags?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`py-3 px-5 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'orders'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Bike size={16} /> Orders & Delivery Dispatch ({dashboardData?.orders?.length || 0})
        </button>
      </div>

      {/* TAB 1: ADD SURPRISE BAG (NO ITEM LISTING!) */}
      {activeTab === 'add' && (
        <div className="card p-6 sm:p-8 space-y-6 border border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-950 flex items-center gap-2">
              <ShoppingBag size={20} className="text-brand-600" />
              List Today's Mystery Surprise Bag
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              You do not need to list individual food items! Simply set the bag category, estimated retail value, and your lowest acceptable price. Customers claim it as a pure surprise bag.
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
            <HelpCircle size={18} className="shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-bold">How Mystery Bags Work:</p>
              <p className="mt-0.5 text-amber-800">
                You never need to itemize what is in the bag. At the end of the day, pack whatever surplus high-quality food remains unsold into the bag for the customer to collect!
              </p>
            </div>
          </div>

          {formMsg && (
            <div className={`p-4 rounded-xl text-xs font-semibold ${
              formMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
            }`}>
              {formMsg.text}
            </div>
          )}

          <form onSubmit={handleAddBag} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Bag Type */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Surprise Bag Type
                </label>
                <select
                  value={bagType}
                  onChange={e => setBagType(e.target.value)}
                  className="input-field text-sm !py-2.5 font-semibold"
                >
                  <option value="Mystery Surprise Bag">🛍️ Mystery Surprise Bag (Mixed treats)</option>
                  <option value="Veg Surprise Bag">🥬 Veg Surprise Bag (100% Vegetarian)</option>
                  <option value="Bakery Surprise Bag">🥐 Bakery Surprise Bag (Breads & Bakes)</option>
                  <option value="Sweet Surprise Bag">🍯 Sweet Surprise Bag (Desserts & Sweets)</option>
                </select>
              </div>

              {/* Dietary Tag */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Dietary Preference
                </label>
                <select
                  value={dietary}
                  onChange={e => setDietary(e.target.value)}
                  className="input-field text-sm !py-2.5"
                >
                  <option value="All / Standard">All / Standard (May contain egg/dairy)</option>
                  <option value="Pure Veg">Pure Veg (100% Vegetarian)</option>
                </select>
              </div>

              {/* Estimated Retail Counter Value */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Estimated Counter Value (₹) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={originalPrice}
                  onChange={e => setOriginalPrice(e.target.value)}
                  placeholder="e.g. 600 (Worth of food inside)"
                  className="input-field text-sm !py-2.5"
                />
              </div>

              {/* Lowest Acceptable Price */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-brand-700 uppercase tracking-wider">
                    Lowest Rescue Price Accepted (₹) *
                  </label>
                  {discountPercent > 0 && (
                    <span className="badge-green text-xs font-bold">
                      -{discountPercent}% OFF!
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  required
                  min="1"
                  value={discountedPrice}
                  onChange={e => setDiscountedPrice(e.target.value)}
                  placeholder="e.g. 199"
                  className="input-field text-sm !py-2.5 border-brand-500 font-bold text-brand-800"
                />
              </div>

              {/* Quantity */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Number of Surprise Bags Available Tonight *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                  placeholder="5"
                  className="input-field text-sm !py-2.5"
                />
                <span className="text-[11px] text-gray-400">First-come, first-served</span>
              </div>

              {/* Pickup Window */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Pickup Start
                  </label>
                  <input
                    type="time"
                    value={pickupStart}
                    onChange={e => setPickupStart(e.target.value)}
                    className="input-field text-sm !py-2.5"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Pickup End
                  </label>
                  <input
                    type="time"
                    value={pickupEnd}
                    onChange={e => setPickupEnd(e.target.value)}
                    className="input-field text-sm !py-2.5"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full !py-3.5 text-base font-bold shadow-lg"
            >
              {submitting ? 'Publishing Surprise Bag...' : `🛍️ List Surprise Bag at Lowest Price (₹${discountedPrice || '---'})`}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: ACTIVE LISTINGS */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-950">Active Surprise Bags for {selectedRest?.name}</h2>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map(i => <div key={i} className="card h-24 animate-pulse bg-gray-100" />)}
            </div>
          ) : dashboardData?.bags?.length === 0 ? (
            <div className="card p-12 text-center text-gray-500">
              No surprise bags listed yet for tonight.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dashboardData?.bags?.map(bag => (
                <div key={bag.id} className="card p-5 border border-gray-100 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-3xl">🛍️</span>
                        <div>
                          <h3 className="font-bold text-gray-900">{bag.name}</h3>
                          <p className="text-xs text-gray-400">Pure Mystery Surprise Bag</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteBag(bag.id)}
                        className="text-gray-300 hover:text-red-500 p-1 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-xl font-black text-brand-700">₹{bag.discounted_price}</span>
                      <span className="text-xs text-gray-400 line-through">₹{bag.original_price}</span>
                      <span className="badge-green text-[10px]">Lowest Price</span>
                    </div>

                    <p className="text-xs text-gray-500 mt-2 italic">
                      "Mystery contents curated at store closing from today's surplus."
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                    <div className="text-xs font-semibold text-gray-700">
                      Remaining: <span className="text-brand-700 font-bold">{bag.quantity_remaining}</span> / {bag.quantity_total}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleUpdateStock(bag.id, bag.quantity_remaining - 1)}
                        className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold"
                      >
                        -1
                      </button>
                      <button
                        onClick={() => handleUpdateStock(bag.id, bag.quantity_remaining + 1)}
                        className="w-7 h-7 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VERIFY ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="card p-6 bg-gradient-to-br from-brand-50 to-emerald-50 border border-brand-200 space-y-3">
            <h3 className="font-bold text-brand-950 text-base flex items-center gap-2">
              <ShieldCheck size={20} className="text-brand-600" />
              Counter Pickup Verification
            </h3>
            <p className="text-xs text-brand-800">
              When a customer arrives, verify their 8-digit pickup code to hand over their surprise bag.
            </p>

            <form onSubmit={handleVerifyCode} className="flex gap-2 pt-2">
              <input
                type="text"
                required
                value={verifyCode}
                onChange={e => setVerifyCode(e.target.value.toUpperCase())}
                placeholder="Enter 8-digit code (e.g. 7F3A9B2C)"
                className="input-field font-mono font-bold uppercase tracking-wider text-base !py-2.5 max-w-xs"
              />
              <button
                type="submit"
                disabled={verifying}
                className="btn-primary !py-2.5 !px-6 text-sm font-bold shrink-0"
              >
                {verifying ? 'Checking...' : '✓ Verify & Handover'}
              </button>
            </form>

            {verifyMsg && (
              <div className={`p-3 rounded-xl text-xs font-bold ${
                verifyMsg.type === 'success' ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'
              }`}>
                {verifyMsg.text}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Claimed Surprise Bags & Delivery Partner Dispatch</h3>
                <p className="text-xs text-gray-500">
                  Order workflow: <strong>1. Take Order</strong> → <strong>2. Send to Rapido or Uber</strong> → <strong>3. Book Ride to Customer</strong>
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 self-start sm:self-auto">
                🛵 Rapido / Uber Parcel Integrated
              </span>
            </div>

            {dispatchMsg && (
              <div className={`p-3 rounded-xl text-xs font-bold ${
                dispatchMsg.type === 'success' ? 'bg-emerald-100 text-emerald-900 border border-emerald-200' : 'bg-red-100 text-red-900 border border-red-200'
              }`}>
                {dispatchMsg.text}
              </div>
            )}

            {dashboardData?.orders?.length === 0 ? (
              <div className="card p-8 text-center text-gray-500 text-sm">
                No orders yet tonight.
              </div>
            ) : (
              <div className="space-y-3">
                {dashboardData?.orders?.map(o => {
                  const isDelivery = o.order_type === 'delivery';
                  const partnerMeta = getPartnerMeta(o.delivery_partner);
                  const isBusy = dispatchingOrderId === o.id;
                  const deepLink = buildPartnerBookingUrl(o.delivery_partner || 'rapido', {
                    pickupAddress: o.restaurant_address,
                    pickupLat: o.latitude,
                    pickupLng: o.longitude,
                    dropAddress: o.delivery_address,
                    dropLat: o.customer_lat,
                    dropLng: o.customer_lng,
                  });

                  return (
                    <div key={o.id} className="card p-4 sm:p-5 space-y-3 border border-gray-100">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{isDelivery ? '🛵' : '🛍️'}</span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-bold text-sm text-gray-900">
                                Order #{o.id} · {o.bag_name} × {o.quantity}
                              </h4>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isDelivery ? 'bg-amber-100 text-amber-900' : 'bg-gray-100 text-gray-700'
                              }`}>
                                {isDelivery ? 'Home Delivery' : 'Store Pickup'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500">
                              Customer: <span className="font-medium text-gray-800">{o.customer_name}</span>
                              {o.customer_phone ? ` (${o.customer_phone})` : ''} · {o.created_at}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-xs w-full sm:w-auto justify-between sm:justify-end">
                          <span className="font-mono bg-gray-100 font-bold px-2 py-1 rounded-lg">
                            {o.pickup_code}
                          </span>
                          <span className={`badge ${
                            o.status === 'picked_up' || o.status === 'delivered' ? 'badge-green' : 'badge-orange'
                          }`}>
                            {o.status.replace(/_/g, ' ')}
                          </span>
                          <span className="font-bold text-gray-900">₹{o.total_price}</span>
                        </div>
                      </div>

                      {/* Delivery Partner Dispatch Section */}
                      {isDelivery && (
                        <div className="pt-3 border-t border-gray-100 space-y-3 text-xs">
                          <div className="flex items-start gap-2 text-gray-600 bg-gray-50 rounded-xl p-2.5">
                            <MapPin size={14} className="text-brand-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-semibold text-gray-800">Drop Address: </span>
                              <span>{o.delivery_address}</span>
                            </div>
                          </div>

                          {!o.delivery_ride_id ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                              <span className="font-bold text-amber-950">
                                Step 2: Order taken — book delivery ride via partner:
                              </span>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleVendorDispatch(o, 'rapido')}
                                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-500 text-gray-950 font-bold transition-colors disabled:opacity-50"
                                >
                                  🟡 Book Rapido Ride
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleVendorDispatch(o, 'uber')}
                                  className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white font-bold transition-colors disabled:opacity-50"
                                >
                                  ⚫ Book Uber Ride
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${partnerMeta.badgeClass}`}>
                                    {o.delivery_partner === 'uber' ? '⚫' : '🟡'} {partnerMeta.name}
                                  </span>
                                  <span className="font-mono font-bold text-gray-800 bg-white px-2 py-0.5 rounded border border-gray-200">
                                    {o.delivery_ride_id}
                                  </span>
                                  <span className="text-emerald-800 font-semibold">
                                    Rider: {o.driver_name} ({o.driver_vehicle})
                                  </span>
                                </div>
                                <span className="font-mono font-bold text-brand-700 bg-white px-2 py-0.5 rounded border border-brand-200">
                                  OTP: {o.delivery_otp} · ~{o.delivery_eta_mins}m
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  {o.delivery_status === 'ride_booked' && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleUpdateDeliveryStatus(o.id, 'on_the_way')}
                                        className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-bold transition-colors disabled:opacity-50"
                                      >
                                        🛵 Mark Handed to Rider (On the Way)
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleVendorDispatch(o, o.delivery_partner === 'rapido' ? 'uber' : 'rapido')}
                                        className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 hover:border-brand-500 text-gray-700 font-semibold transition-colors"
                                      >
                                        Switch to {o.delivery_partner === 'rapido' ? 'Uber' : 'Rapido'}
                                      </button>
                                    </>
                                  )}

                                  {o.delivery_status === 'on_the_way' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleUpdateDeliveryStatus(o.id, 'delivered')}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors disabled:opacity-50"
                                    >
                                      ✓ Mark Delivered to Customer
                                    </button>
                                  )}

                                  {o.delivery_status === 'delivered' && (
                                    <span className="text-emerald-700 font-bold">
                                      ✓ Successfully delivered via {partnerMeta.name}
                                    </span>
                                  )}
                                </div>

                                <a
                                  href={deepLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-brand-700 hover:underline font-semibold"
                                >
                                  <span>Open {o.delivery_partner === 'uber' ? 'Uber' : 'Rapido'} App</span>
                                  <ExternalLink size={12} />
                                </a>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
