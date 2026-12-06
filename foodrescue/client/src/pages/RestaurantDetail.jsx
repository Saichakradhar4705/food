import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MapPin, Clock, Star, Truck, ShoppingBag, ShieldCheck, ArrowLeft, CheckCircle2, Navigation } from 'lucide-react';
import StarRating from '../components/StarRating';
import CountdownTimer from '../components/CountdownTimer';
import DeliveryToggle from '../components/DeliveryToggle';
import ReviewCard from '../components/ReviewCard';
import ReviewForm from '../components/ReviewForm';
import { useAuth } from '../contexts/AuthContext';
import { useLocationContext } from '../contexts/LocationContext';
import { useLiveBags } from '../hooks/useLiveBags';
import { formatDistance } from '../lib/location';
import { fetchRestaurantDetail } from '../lib/dataService';

export default function RestaurantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, authFetch } = useAuth();
  const { location, getDistanceTo, isWithinRadius, setIsLocationModalOpen } = useLocationContext();

  const [restaurant, setRestaurant] = useState(null);
  const [bags, setBags] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBag, setSelectedBag] = useState(null);

  const { liveData } = useLiveBags();

  const liveBags = useMemo(() => {
    return bags.map(b => {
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
  }, [bags, liveData]);

  // Keep modal selected bag synced with live remaining quantity
  const activeSelectedBag = selectedBag ? (liveData[selectedBag.id] ? { ...selectedBag, ...liveData[selectedBag.id] } : selectedBag) : null;
  const [quantity, setQuantity] = useState(1);
  const [orderType, setOrderType] = useState('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    fetchRestaurant();
  }, [id]);

  function fetchRestaurant() {
    setLoading(true);
    fetchRestaurantDetail(id)
      .then(data => {
        setRestaurant(data.restaurant);
        setBags(data.bags || []);
        setReviews(data.reviews || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  function handleOrderClick(bag) {
    if (!user) {
      navigate('/login');
      return;
    }
    setSelectedBag(bag);
    setQuantity(1);
    setOrderType('pickup');
    setDeliveryAddress('');
    setOrderError('');
  }

  async function handleConfirmOrder() {
    if (orderType === 'delivery' && !deliveryAddress.trim()) {
      setOrderError('Please enter your delivery address');
      return;
    }
    setOrdering(true);
    setOrderError('');

    try {
      const res = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          bag_id: selectedBag.id,
          quantity,
          order_type: orderType,
          delivery_address: orderType === 'delivery' ? deliveryAddress.trim() : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Redirect to confirmation page
      navigate(`/order/${data.order.id}`);
    } catch (err) {
      setOrderError(err.message);
      setOrdering(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-48 bg-gray-200 rounded-3xl" />
        <div className="h-24 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <h2 className="text-xl font-bold">Restaurant Not Found</h2>
        <button onClick={() => navigate('/tonight')} className="btn-primary text-sm">
          Back to Tonight's Drops
        </button>
      </div>
    );
  }

  const deliveryFee = restaurant.delivery_available ? restaurant.delivery_fee : 0;
  const bagTotal = activeSelectedBag ? activeSelectedBag.discounted_price * quantity : 0;
  const grandTotal = bagTotal + (orderType === 'delivery' ? deliveryFee : 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-brand-600 transition-colors"
      >
        <ArrowLeft size={16} /> Back
      </button>

      {/* Restaurant Header Banner */}
      <div className="card p-6 sm:p-8 bg-gradient-to-br from-white to-gray-50 border border-gray-100">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="w-24 h-24 rounded-3xl bg-brand-50 border border-brand-100 flex items-center justify-center text-5xl shrink-0 shadow-sm">
            {restaurant.image_url || '🏪'}
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">{restaurant.name}</h1>
              {restaurant.rating >= 4.5 && (
                <span className="badge bg-amber-100 text-amber-800 font-semibold text-xs">
                  ⭐ Top Rated
                </span>
              )}
            </div>

            <p className="text-sm text-gray-600 leading-relaxed max-w-2xl">{restaurant.description}</p>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-gray-500 pt-2">
              <span className="flex items-center gap-1">
                <MapPin size={15} className="text-brand-600" /> {restaurant.address}
              </span>
              {(() => {
                const dist = getDistanceTo(restaurant.latitude, restaurant.longitude);
                const distText = formatDistance(dist);
                if (location && distText) {
                  const nearby = isWithinRadius(restaurant.latitude, restaurant.longitude, restaurant.locality);
                  return (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      nearby ? 'bg-emerald-100 text-emerald-800' : 'bg-brand-50 text-brand-700'
                    }`}>
                      <Navigation size={12} /> {distText} from {location.area}
                    </span>
                  );
                }
                return (
                  <button
                    type="button"
                    onClick={() => setIsLocationModalOpen(true)}
                    className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Navigation size={12} /> Check distance from your area
                  </button>
                );
              })()}
              <span className="flex items-center gap-1">
                <Clock size={15} className="text-brand-600" /> {restaurant.pickup_start} – {restaurant.pickup_end}
              </span>
              <StarRating rating={restaurant.rating} showValue={true} />
              <span className="text-gray-400">({restaurant.review_count} reviews)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Available Surprise Bags Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingBag size={20} className="text-brand-600" />
            Tonight's Surprise Bags ({liveBags.length})
          </h2>
          <span className="text-xs text-brand-600 font-mono font-bold flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" /> Live Sync
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {liveBags.map(bag => {
            const isSoldOut = bag.quantity_remaining === 0;
            const discount = Math.round((1 - bag.discounted_price / bag.original_price) * 100);

            return (
              <div key={bag.id} className="card p-5 border border-gray-100 hover:border-brand-300 transition-colors">
                <div className="flex justify-between items-start gap-3">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{bag.image_url || '🍱'}</span>
                      <h3 className="font-bold text-gray-900">{bag.name}</h3>
                      <span className="badge-orange text-[10px] font-bold">-{discount}%</span>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed">{bag.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-extrabold text-brand-700">₹{bag.discounted_price}</span>
                      <span className="text-xs text-gray-400 line-through">₹{bag.original_price}</span>
                    </div>
                    <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                      <Clock size={11} /> Pickup {bag.pickup_start} – {bag.pickup_end}
                    </div>
                  </div>

                  {isSoldOut ? (
                    <span className="badge-red text-xs">Sold Out</span>
                  ) : (
                    <Link
                      to={`/bag/${bag.id}`}
                      className="btn-primary text-xs !py-2 !px-4"
                    >
                      Reserve Bag ({bag.quantity_remaining} left)
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ratings & Reviews Section */}
      <div className="space-y-6 pt-6 border-t border-gray-100">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Star size={20} className="text-amber-400 fill-amber-400" />
          Customer Ratings & Reviews ({reviews.length})
        </h2>

        {/* Review Form */}
        <ReviewForm
          restaurantId={restaurant.id}
          onSubmitted={newReview => setReviews([newReview, ...reviews])}
        />

        {/* Reviews List */}
        <div className="space-y-2">
          {reviews.length === 0 ? (
            <p className="text-sm text-gray-500 py-4">No reviews yet. Be the first to review this spot!</p>
          ) : (
            reviews.map(r => <ReviewCard key={r.id} review={r} />)
          )}
        </div>
      </div>

      {/* Checkout Modal */}
      {activeSelectedBag && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">Checkout</span>
                <h3 className="text-xl font-bold text-gray-950 mt-0.5">{activeSelectedBag.name}</h3>
                <p className="text-xs text-gray-500">{restaurant.name}</p>
              </div>
              <button
                onClick={() => setSelectedBag(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                ✕
              </button>
            </div>

            {/* Quantity */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
              <div>
                <span className="text-sm font-medium text-gray-700">Quantity</span>
                <div className="text-[11px] text-gray-400">
                  {activeSelectedBag.quantity_remaining} left in real time
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 rounded-lg bg-white border border-gray-200 text-gray-700 font-bold hover:bg-gray-100"
                >
                  -
                </button>
                <span className="font-bold text-gray-900 w-4 text-center">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(activeSelectedBag.quantity_remaining, quantity + 1))}
                  className="w-8 h-8 rounded-lg bg-white border border-gray-200 text-gray-700 font-bold hover:bg-gray-100"
                >
                  +
                </button>
              </div>
            </div>

            {/* Delivery or Pickup Toggle */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Fulfillment Option
              </label>
              <DeliveryToggle
                value={orderType}
                onChange={setOrderType}
                deliveryAvailable={restaurant.delivery_available === 1}
                deliveryFee={deliveryFee}
              />
            </div>

            {/* Address input if delivery */}
            {orderType === 'delivery' && (
              <div className="space-y-1.5 animate-in fade-in">
                <label className="text-xs font-medium text-gray-700">Delivery Address in Hyderabad</label>
                <textarea
                  rows={2}
                  value={deliveryAddress}
                  onChange={e => setDeliveryAddress(e.target.value)}
                  placeholder="Apartment/Flat, Street, Locality (e.g. Jubilee Hills Road 36)..."
                  className="input-field !text-sm !py-2"
                />
              </div>
            )}

            {/* Cost Breakdown */}
            <div className="p-4 bg-gray-50 rounded-2xl space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>{selectedBag.name} × {quantity}</span>
                <span>₹{bagTotal}</span>
              </div>
              {orderType === 'delivery' && (
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Fee</span>
                  <span>₹{deliveryFee}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-900 font-bold pt-2 border-t border-gray-200 text-base">
                <span>Total Amount</span>
                <span className="text-brand-700">₹{grandTotal}</span>
              </div>
            </div>

            {orderError && <p className="text-xs text-red-500 font-medium">{orderError}</p>}

            <button
              onClick={handleConfirmOrder}
              disabled={ordering}
              className="btn-primary w-full !py-3.5 text-base"
            >
              {ordering ? 'Confirming Order...' : `Confirm & Reserve for ₹${grandTotal}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
