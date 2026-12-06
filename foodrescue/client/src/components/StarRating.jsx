import { Star } from 'lucide-react';

export default function StarRating({ rating, size = 16, showValue = true, className = '' }) {
  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.3;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div className="flex">
        {Array.from({ length: fullStars }).map((_, i) => (
          <Star key={`full-${i}`} size={size} className="text-amber-400 fill-amber-400" />
        ))}
        {hasHalf && (
          <div className="relative" style={{ width: size, height: size }}>
            <Star size={size} className="text-gray-200 fill-gray-200 absolute" />
            <div className="overflow-hidden absolute" style={{ width: size / 2 }}>
              <Star size={size} className="text-amber-400 fill-amber-400" />
            </div>
          </div>
        )}
        {Array.from({ length: emptyStars }).map((_, i) => (
          <Star key={`empty-${i}`} size={size} className="text-gray-200 fill-gray-200" />
        ))}
      </div>
      {showValue && (
        <span className="text-sm font-medium text-gray-600 ml-0.5">{rating.toFixed(1)}</span>
      )}
    </div>
  );
}
