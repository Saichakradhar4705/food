import { Truck, ShoppingBag } from 'lucide-react';

export default function DeliveryToggle({ value, onChange, deliveryAvailable, deliveryFee }) {
  if (!deliveryAvailable) {
    return (
      <div className="bg-gray-50 rounded-xl p-3 text-center">
        <p className="text-sm text-gray-500 flex items-center justify-center gap-2">
          <ShoppingBag size={16} /> Pickup only for this restaurant
        </p>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => onChange('pickup')}
        className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium border-2 transition-all ${
          value === 'pickup'
            ? 'border-brand-500 bg-brand-50 text-brand-700'
            : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
        }`}
      >
        <ShoppingBag size={18} />
        <div className="text-left">
          <div>Pickup</div>
          <div className="text-xs opacity-70">Free</div>
        </div>
      </button>
      <button
        type="button"
        onClick={() => onChange('delivery')}
        className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium border-2 transition-all ${
          value === 'delivery'
            ? 'border-brand-500 bg-brand-50 text-brand-700'
            : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
        }`}
      >
        <Truck size={18} />
        <div className="text-left">
          <div>Delivery</div>
          <div className="text-xs opacity-70">+₹{deliveryFee}</div>
        </div>
      </button>
    </div>
  );
}
