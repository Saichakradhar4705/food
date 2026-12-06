import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { submitReview } from '../lib/dataService';

export default function ReviewForm({ restaurantId, orderId, onSubmitted }) {
  const { user, token } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (rating === 0) {
      setError('Please select a rating');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const review = await submitReview(
        {
          restaurant_id: restaurantId,
          order_id: orderId,
          rating,
          comment: comment.trim() || null,
        },
        user,
        token
      );
      setRating(0);
      setComment('');
      if (onSubmitted) onSubmitted(review);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!user) {
    return (
      <div className="bg-gray-50 rounded-xl p-4 text-center text-sm text-gray-500">
        <Link to="/login" className="text-brand-600 font-medium hover:underline">Log in</Link> to leave a review
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-gray-50 rounded-xl p-4 space-y-3">
      <h4 className="font-medium text-sm text-gray-700">Write a Review</h4>

      {/* Star selector */}
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map(star => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            className="p-0.5 transition-transform hover:scale-110"
          >
            <Star
              size={24}
              className={`transition-colors ${
                (hover || rating) >= star
                  ? 'text-amber-400 fill-amber-400'
                  : 'text-gray-300 fill-gray-300'
              }`}
            />
          </button>
        ))}
      </div>

      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        placeholder="Tell others about your experience..."
        className="input-field !py-2 !text-sm h-20 resize-none"
      />

      {error && <p className="text-xs text-red-500">{error}</p>}

      <button type="submit" disabled={loading} className="btn-primary text-sm !px-4 !py-2">
        {loading ? 'Submitting...' : 'Submit Review'}
      </button>
    </form>
  );
}
