import { Link } from 'react-router-dom';
import { MapPin, Clock, Star, Truck, ShoppingCart, Navigation } from 'lucide-react';
import CountdownTimer from './CountdownTimer';
import { useCart } from '../contexts/CartContext';
import { useLocationContext } from '../contexts/LocationContext';
import { formatDistance } from '../lib/location';

export default function BagCard({ bag }) {
  const { addToCart } = useCart();
  const { location, getDistanceTo, isWithinRadius } = useLocationContext();
  const {
    id, name, description, original_price, discounted_price,
    quantity_remaining, pickup_end, category, image_url,
    restaurant_name, locality, latitude, longitude, restaurant_rating,
    delivery_available, discount_percent, is_limited, is_sold_out
  } = bag;

  const computedDist = bag.distance_km !== undefined && bag.distance_km !== null
    ? bag.distance_km
    : getDistanceTo(latitude, longitude);
  const nearby = bag.is_nearby !== undefined && location
    ? bag.is_nearby
    : isWithinRadius(latitude, longitude, locality);
  const distText = formatDistance(computedDist);

  return (
    <Link to={`/bag/${id}`} className="card group cursor-pointer hover:border-brand-400 transition-all hover:shadow-lg">
      {/* Image / Emoji Header */}
      <div className="relative h-40 bg-gradient-to-br from-brand-50 to-brand-100 flex items-center justify-center">
        <span className="text-6xl group-hover:scale-110 transition-transform duration-300">
          {image_url || '🍱'}
        </span>

        {/* Discount badge */}
        <div className="absolute top-3 left-3 bg-accent-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-lg">
          -{discount_percent}%
        </div>

        {/* Status badge */}
        {is_sold_out ? (
          <div className="absolute top-3 right-3 badge-red">Sold Out</div>
        ) : is_limited ? (
          <div className="absolute top-3 right-3 badge-orange">Only {quantity_remaining} left!</div>
        ) : (
          <div className="absolute top-3 right-3 badge-green">{quantity_remaining} available</div>
        )}

        {/* Delivery badge */}
        {delivery_available === 1 && (
          <div className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-sm text-xs font-medium text-gray-700 px-2 py-1 rounded-full flex items-center gap-1">
            <Truck size={12} /> Delivery
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-semibold text-gray-900 group-hover:text-brand-600 transition-colors line-clamp-1">
            {name}
          </h3>
          <div className="flex items-center gap-0.5 shrink-0">
            <Star size={14} className="text-amber-400 fill-amber-400" />
            <span className="text-xs font-medium text-gray-600">{restaurant_rating}</span>
          </div>
        </div>

        <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
          <MapPin size={12} className="shrink-0" />
          <span className="truncate">{restaurant_name} · {locality}</span>
        </p>

        {location && distText && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              nearby
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : 'bg-gray-100 text-gray-600 border-gray-200'
            }`}>
              <Navigation size={10} />
              {distText}{nearby ? ` · Near ${location.area}` : ` from ${location.area}`}
            </span>
          </div>
        )}

        {discount_percent >= 60 && (
          <div className="mb-2 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            ⚡ Lowest Flash Claim Price
          </div>
        )}

        <p className="text-xs text-gray-400 line-clamp-2 mb-3">{description}</p>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-brand-700">₹{discounted_price}</span>
            <span className="text-sm text-gray-400 line-through">₹{original_price}</span>
          </div>

          <div className="flex items-center gap-2">
            {!is_sold_out && (
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Clock size={12} />
                <CountdownTimer endTime={pickup_end} />
              </div>
            )}

            {!is_sold_out && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  addToCart(bag, 1);
                }}
                className="p-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-600 hover:text-white transition-colors shadow-sm"
                title="Add to Rescue Cart"
              >
                <ShoppingCart size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
