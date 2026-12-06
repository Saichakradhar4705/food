import { Link } from 'react-router-dom';
import { MapPin, Clock, Star, ShoppingBag, Truck } from 'lucide-react';

export default function RestaurantCard({ restaurant }) {
  const {
    id, name, description, locality, category, image_url,
    rating, review_count, pickup_start, pickup_end,
    available_bags, min_price, delivery_available
  } = restaurant;

  return (
    <Link to={`/restaurant/${id}`} className="card group cursor-pointer">
      <div className="relative h-36 bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <span className="text-5xl group-hover:scale-110 transition-transform duration-300">
          {image_url || '🏪'}
        </span>
        {rating >= 4.5 && (
          <div className="absolute top-3 left-3 bg-amber-400 text-amber-900 text-xs font-bold px-2.5 py-1 rounded-full">
            ⭐ Top Rated
          </div>
        )}
        {available_bags > 0 && (
          <div className="absolute bottom-3 right-3 badge-green">
            <ShoppingBag size={12} className="mr-1" /> {available_bags} bag{available_bags > 1 ? 's' : ''}
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-semibold text-gray-900 group-hover:text-brand-600 transition-colors line-clamp-1">{name}</h3>
          <div className="flex items-center gap-0.5 shrink-0">
            <Star size={14} className="text-amber-400 fill-amber-400" />
            <span className="text-xs font-medium">{rating}</span>
            <span className="text-xs text-gray-400">({review_count})</span>
          </div>
        </div>

        <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
          <MapPin size={12} /> {locality}
        </p>
        <p className="text-xs text-gray-400 mb-3">{category}</p>

        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <Clock size={12} /> {pickup_start} – {pickup_end}
          </span>
          <div className="flex items-center gap-2">
            {delivery_available === 1 && (
              <span className="flex items-center gap-0.5 text-brand-600">
                <Truck size={12} /> Delivery
              </span>
            )}
            {min_price && (
              <span className="font-semibold text-brand-700">from ₹{min_price}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
