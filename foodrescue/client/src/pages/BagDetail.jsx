import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin, Clock, Star, Truck, ShoppingBag, ShoppingCart, ShieldCheck,
  ArrowLeft, CheckCircle2, AlertTriangle, Leaf, Sparkles,
  HelpCircle, Store, HeartHandshake, ChevronRight, Lock, Navigation
} from 'lucide-react';
import StarRating from '../components/StarRating';
import CountdownTimer from '../components/CountdownTimer';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useLocationContext } from '../contexts/LocationContext';
import { useLiveBags } from '../hooks/useLiveBags';
import { formatDistance } from '../lib/location';
import { fetchBagById } from '../lib/dataService';

export default function BagDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { liveData } = useLiveBags();
  const { addToCart } = useCart();
  const { location, getDistanceTo, isWithinRadius, setIsLocationModalOpen } = useLocationContext();

  const [rawBag, setRawBag] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [orderType, setOrderType] = useState('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState('');

  // Load bag data from API or Supabase fallback
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    fetchBagById(id)
      .then(bagData => {
        if (isMounted) {
          setRawBag(bagData);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [id]);

  // Merge real-time inventory updates
  const bag = useMemo(() => {
    if (!rawBag) return null;
    const live = liveData[rawBag.id];
    if (live) {
      const rem = live.quantity_remaining !== undefined ? live.quantity_remaining : rawBag.quantity_remaining;
      return {
        ...rawBag,
        ...live,
        quantity_remaining: rem,
        is_limited: rem <= 2 && rem > 0,
        is_sold_out: rem === 0,
        discount_percent: Math.round((1 - (live.discounted_price || rawBag.discounted_price) / (live.original_price || rawBag.original_price)) * 100)
      };
    }
    const rem = rawBag.quantity_remaining;
    return {
      ...rawBag,
      is_limited: rem <= 2 && rem > 0,
      is_sold_out: rem === 0,
      discount_percent: Math.round((1 - rawBag.discounted_price / rawBag.original_price) * 100)
    };
  }, [rawBag, liveData]);

  // Adjust quantity if remaining stock is less than selected
  useEffect(() => {
    if (bag && bag.quantity_remaining > 0 && quantity > bag.quantity_remaining) {
      setQuantity(bag.quantity_remaining);
    }
  }, [bag?.quantity_remaining]);

  // Proceed to dedicated Payment Page
  function handleProceedToPayment() {
    if (bag.is_sold_out) {
      setOrderError('Sorry, this bag just sold out!');
      return;
    }

    addToCart(bag, quantity, orderType, deliveryAddress);
    navigate('/checkout');
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
        <div className="h-6 w-48 bg-gray-200 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 h-96 bg-gray-200 rounded-3xl" />
          <div className="lg:col-span-5 h-96 bg-gray-100 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!bag) {
    return (
      <div className="max-w-md mx-auto text-center py-20 px-4 space-y-4">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
          !
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Surprise Bag Not Found</h2>
        <p className="text-sm text-gray-500">
          This surprise bag may have expired or is no longer listed by the store.
        </p>
        <Link to="/tonight" className="btn-primary inline-flex items-center gap-2 text-sm !py-2.5 !px-5 mt-2">
          <ArrowLeft size={16} /> Return to Tonight's Drops
        </Link>
      </div>
    );
  }

  const deliveryFee = bag.delivery_available ? (bag.delivery_fee || 30) : 0;
  const bagSubtotal = bag.discounted_price * quantity;
  const originalSubtotal = bag.original_price * quantity;
  const savings = originalSubtotal - bagSubtotal;
  const grandTotal = bagSubtotal + (orderType === 'delivery' ? deliveryFee : 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Breadcrumb & Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-gray-500 hover:text-brand-600 font-medium transition-colors"
        >
          <ArrowLeft size={16} /> Back to Listings
        </button>

        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Link to="/tonight" className="hover:underline">Tonight's Drops</Link>
          <ChevronRight size={12} />
          <Link to={`/restaurant/${bag.restaurant_id}`} className="hover:underline font-semibold text-gray-700">
            {bag.restaurant_name}
          </Link>
          <ChevronRight size={12} />
          <span className="text-brand-700 font-bold">Surprise Bag</span>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Bag Showcase & Store Info */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Hero Showcase Card */}
          <div className="card overflow-hidden border border-gray-100 shadow-md">
            <div className="relative h-64 sm:h-72 bg-gradient-to-br from-brand-50 via-emerald-50 to-brand-100 flex items-center justify-center">
              <span className="text-8xl sm:text-9xl transform hover:scale-110 transition-transform duration-300 drop-shadow-md select-none">
                {bag.image_url || '🍱'}
              </span>

              {/* Discount Tag */}
              <div className="absolute top-4 left-4 bg-accent-500 text-white font-extrabold text-sm sm:text-base px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-1">
                <span>-{bag.discount_percent}% OFF</span>
              </div>

              {/* Live stock counter badge */}
              <div className="absolute top-4 right-4">
                {bag.is_sold_out ? (
                  <span className="badge-red text-xs sm:text-sm font-bold py-1 px-3 shadow">
                    Sold Out for Tonight
                  </span>
                ) : bag.is_limited ? (
                  <span className="badge-orange text-xs sm:text-sm font-bold py-1 px-3 shadow animate-pulse">
                    ⚡ Only {bag.quantity_remaining} Left!
                  </span>
                ) : (
                  <span className="badge-green text-xs sm:text-sm font-bold py-1 px-3 shadow">
                    ✓ {bag.quantity_remaining} Available Now
                  </span>
                )}
              </div>

              {/* Live Status indicator */}
              <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-gray-700 flex items-center gap-1.5 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Live Flash Rescue</span>
              </div>
            </div>

            {/* Store & Bag Header Details */}
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100">
                <div>
                  <span className="text-xs font-bold text-brand-700 uppercase tracking-widest">
                    {bag.category || 'Surprise Bag'}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 mt-1">
                    {bag.name}
                  </h1>
                </div>

                <div className="flex items-center gap-2 sm:self-end">
                  <StarRating rating={bag.restaurant_rating || 4.8} showValue={true} />
                  <span className="text-xs text-gray-400">({bag.review_count || 12} reviews)</span>
                </div>
              </div>

              {/* Partner Store Link Card */}
              <div className="bg-gray-50 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Store size={18} className="text-brand-600" />
                    <span className="font-bold text-gray-900 text-sm sm:text-base">
                      {bag.restaurant_name}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <MapPin size={13} className="text-gray-400 shrink-0" />
                    {bag.address || bag.locality}
                  </p>
                  {(() => {
                    const dist = getDistanceTo(bag.latitude, bag.longitude);
                    const distText = formatDistance(dist);
                    if (location && distText) {
                      const nearby = isWithinRadius(bag.latitude, bag.longitude, bag.locality);
                      return (
                        <p className={`text-xs font-bold flex items-center gap-1 pt-0.5 ${nearby ? 'text-emerald-700' : 'text-brand-700'}`}>
                          <Navigation size={12} />
                          <span>
                            {distText} from your area ({location.area})
                            {nearby ? ' · Nearby Pickup!' : ''}
                          </span>
                        </p>
                      );
                    }
                    return (
                      <button
                        type="button"
                        onClick={() => setIsLocationModalOpen(true)}
                        className="text-xs text-brand-600 hover:underline font-semibold flex items-center gap-1 pt-0.5"
                      >
                        <Navigation size={12} /> Set your area to see distance from you
                      </button>
                    );
                  })()}
                </div>

                <Link
                  to={`/restaurant/${bag.restaurant_id}`}
                  className="btn-secondary !py-1.5 !px-3 text-xs font-semibold shrink-0"
                >
                  View Store
                </Link>
              </div>

              {/* Strict Mystery Surprise Bag Rule Card */}
              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                  <Sparkles size={18} className="text-emerald-600" />
                  <span>The Surprise Mystery Bag Experience</span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-800 leading-relaxed">
                  <strong>What's inside? It's a genuine surprise!</strong> This bag is packed directly by {bag.restaurant_name} with today's unsold, fresh bakery/kitchen surplus. Contents are not individually itemized in advance—enjoy the thrill of high-quality food rescue at a fraction of the cost!
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-emerald-700 font-medium">
                  <span className="flex items-center gap-1">
                    ✓ Packed fresh today
                  </span>
                  <span className="flex items-center gap-1">
                    ✓ Lowest rock-bottom price
                  </span>
                  <span className="flex items-center gap-1">
                    ✓ Zero edible food wasted
                  </span>
                  <span className="flex items-center gap-1">
                    ✓ Verified food safety
                  </span>
                </div>
              </div>

              {/* Environmental Impact Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="bg-brand-50/60 rounded-xl p-3 text-center border border-brand-100">
                  <Leaf size={16} className="text-brand-600 mx-auto mb-1" />
                  <div className="text-base sm:text-lg font-extrabold text-brand-900">~0.8 kg</div>
                  <div className="text-[11px] text-gray-500">Food Rescued</div>
                </div>
                <div className="bg-emerald-50/60 rounded-xl p-3 text-center border border-emerald-100">
                  <Sparkles size={16} className="text-emerald-600 mx-auto mb-1" />
                  <div className="text-base sm:text-lg font-extrabold text-emerald-900">~2.0 kg</div>
                  <div className="text-[11px] text-gray-500">CO₂ Avoided</div>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-amber-50/60 rounded-xl p-3 text-center border border-amber-100">
                  <HeartHandshake size={16} className="text-amber-600 mx-auto mb-1" />
                  <div className="text-base sm:text-lg font-extrabold text-amber-900">₹{savings}</div>
                  <div className="text-[11px] text-gray-500">Money Saved</div>
                </div>
              </div>

              {/* Pickup Timing and Instructions */}
              <div className="space-y-3 pt-4 border-t border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                  <Clock size={16} className="text-brand-600" />
                  Pickup Window & Instructions
                </h3>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gray-50 p-4 rounded-2xl">
                  <div>
                    <div className="text-xs text-gray-500">Collection Hours</div>
                    <div className="font-bold text-gray-900 text-sm sm:text-base">
                      Tonight: {bag.pickup_start || '9:00 PM'} – {bag.pickup_end || '10:30 PM'}
                    </div>
                  </div>
                  {!bag.is_sold_out && (
                    <div className="text-xs bg-white px-3 py-1.5 rounded-xl border border-gray-200 text-gray-700 font-semibold self-start sm:self-auto">
                      Closes in: <CountdownTimer endTime={bag.pickup_end} />
                    </div>
                  )}
                </div>

                <div className="text-xs text-gray-500 space-y-1.5 pl-1">
                  <p>• Once reserved, you will get an <strong>8-character verification code</strong>.</p>
                  <p>• Head to the store during the pickup window and show your code to counter staff.</p>
                  <p>• Help the planet: Bring your own reusable bag or container if possible!</p>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Right Column: Sticky Reservation & Claim Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          <div className="card p-6 sm:p-7 border-2 border-brand-500/20 shadow-xl space-y-6 bg-white">
            
            {/* Price Header */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-gray-500 mb-1">
                <span>Rescue Claim Price</span>
                <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                  ⚡ Lowest Rock-Bottom Price
                </span>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-black text-brand-700">
                  ₹{bag.discounted_price}
                </span>
                <span className="text-lg text-gray-400 line-through">
                  ₹{bag.original_price}
                </span>
                <span className="text-xs font-bold text-accent-500 bg-accent-50 px-2 py-0.5 rounded-full">
                  Save ₹{bag.original_price - bag.discounted_price}
                </span>
              </div>
            </div>

            {/* Error Message */}
            {orderError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span>{orderError}</span>
              </div>
            )}

            {!bag.is_sold_out ? (
              <div className="space-y-5">
                
                {/* Quantity Selector */}
                <div>
                  <div className="flex justify-between items-center text-xs font-bold text-gray-700 mb-2">
                    <span>SELECT QUANTITY</span>
                    <span className="text-gray-500 font-normal">
                      Max {bag.quantity_remaining} available
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                        className="px-3.5 py-2 text-gray-600 hover:bg-gray-200 disabled:opacity-30 font-bold transition-colors"
                      >
                        -
                      </button>
                      <span className="w-12 text-center font-bold text-sm text-gray-900">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.min(bag.quantity_remaining, quantity + 1))}
                        disabled={quantity >= bag.quantity_remaining}
                        className="px-3.5 py-2 text-gray-600 hover:bg-gray-200 disabled:opacity-30 font-bold transition-colors"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-xs text-gray-500">
                      {quantity === 1 ? '1 Surprise Bag' : `${quantity} Surprise Bags`}
                    </span>
                  </div>
                </div>

                {/* Fulfillment Selection: Pickup or Delivery */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-gray-700">FULFILLMENT METHOD</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOrderType('pickup')}
                      className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-all ${
                        orderType === 'pickup'
                          ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-sm'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      <ShoppingBag size={18} />
                      <span>Store Pickup</span>
                      <span className="text-[10px] text-emerald-600 font-bold">FREE</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (bag.delivery_available) setOrderType('delivery');
                      }}
                      disabled={!bag.delivery_available}
                      className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-all ${
                        !bag.delivery_available
                          ? 'opacity-40 border-gray-200 bg-gray-50 cursor-not-allowed text-gray-400'
                          : orderType === 'delivery'
                          ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-sm'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      <Truck size={18} />
                      <span>Delivery</span>
                      <span className="text-[10px] text-gray-500">
                        {bag.delivery_available ? `+₹${deliveryFee}` : 'Not Available'}
                      </span>
                    </button>
                  </div>

                  {/* Delivery Address Field */}
                  {orderType === 'delivery' && (
                    <div className="pt-2 animate-in fade-in space-y-1">
                      <label className="text-xs font-medium text-gray-700">
                        Enter your delivery address in Hyderabad *
                      </label>
                      <textarea
                        rows={2}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="House / Flat No, Street, Landmark, Area..."
                        className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                        🛵 After your order is taken, we dispatch a <strong>Rapido / Uber</strong> parcel ride directly to your address.
                      </p>
                    </div>
                  )}
                </div>

                {/* Price Summary Breakdown */}
                <div className="space-y-2 pt-3 border-t border-gray-100 text-xs">
                  <div className="flex justify-between text-gray-500">
                    <span>Surprise Bag ({quantity} × ₹{bag.discounted_price})</span>
                    <span className="font-semibold text-gray-900">₹{bagSubtotal}</span>
                  </div>

                  {orderType === 'delivery' && (
                    <div className="flex justify-between text-gray-500">
                      <span>Delivery Fee</span>
                      <span className="font-semibold text-gray-900">₹{deliveryFee}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Total Savings</span>
                    <span>-₹{savings}</span>
                  </div>

                  <div className="flex justify-between text-sm font-extrabold text-gray-950 pt-2 border-t border-gray-100">
                    <span>Total Amount</span>
                    <span className="text-lg text-brand-700">₹{grandTotal}</span>
                  </div>
                </div>

                {/* Action Buttons: Add to Cart & Proceed to Payment */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => addToCart(bag, quantity, orderType, deliveryAddress)}
                    className="btn-secondary w-full !py-3 text-xs sm:text-sm font-bold border-2 border-brand-600 text-brand-700 hover:bg-brand-50 flex items-center justify-center gap-2 shadow-sm transition-all"
                  >
                    <ShoppingCart size={17} />
                    <span>Add to Cart · ₹{grandTotal}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleProceedToPayment}
                    disabled={ordering}
                    className="btn-primary w-full !py-3.5 text-sm sm:text-base font-bold shadow-lg shadow-brand-600/25 flex items-center justify-center gap-2"
                  >
                    {!user ? (
                      <span>Sign In to Claim · ₹{grandTotal}</span>
                    ) : (
                      <>
                        <Lock size={16} />
                        <span>Proceed to Payment · ₹{grandTotal}</span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            ) : (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400 text-xl font-bold">
                  ✕
                </div>
                <h4 className="font-bold text-gray-900">All Bags Claimed Tonight!</h4>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  All surprise surplus bags for this store have been rescued. Check back tomorrow evening for the next fresh drop!
                </p>
                <Link to="/tonight" className="btn-secondary inline-block text-xs !py-2 !px-4 mt-2">
                  Browse Other Live Drops
                </Link>
              </div>
            )}

            {/* Trust and safety badge */}
            <div className="pt-2 border-t border-gray-100 flex items-center justify-center gap-2 text-[11px] text-gray-400 text-center">
              <ShieldCheck size={14} className="text-emerald-600" />
              <span>100% Guaranteed Fresh Surplus · FoodRescue Hyderabad</span>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
