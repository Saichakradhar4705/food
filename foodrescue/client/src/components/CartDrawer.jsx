import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  X, ShoppingBag, Trash2, Truck, ArrowRight, ShieldCheck,
  Leaf, Sparkles, Clock, Lock, AlertCircle, Plus, Minus
} from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';

export default function CartDrawer() {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
    cartCount,
    subtotal,
    totalSavings,
    deliveryFee,
    grandTotal,
    orderType,
    setOrderType,
    deliveryAddress,
    setDeliveryAddress,
    deliveryPartner,
    setDeliveryPartner,
    foodWeightRescued,
    co2Avoided
  } = useCart();

  const { user, authFetch } = useAuth();
  const navigate = useNavigate();

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [cartError, setCartError] = useState('');

  if (!isCartOpen) return null;

  function handleProceedToPayment() {
    if (items.length === 0) return;
    setIsCartOpen(false);
    navigate('/checkout');
  }

  // Representative primary bag for payment modal metadata
  const primaryBag = items[0]?.bag || {
    restaurant_name: 'FoodRescue Hyderabad',
    discounted_price: grandTotal,
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between border-l border-gray-100 animate-in slide-in-from-right duration-300">
          
          {/* Header */}
          <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-brand-50/50">
            <div className="flex items-center gap-2">
              <ShoppingBag size={20} className="text-brand-600" />
              <h2 className="text-lg font-extrabold text-gray-900">
                Rescue Cart ({cartCount})
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto text-3xl">
                  🛒
                </div>
                <h3 className="font-bold text-gray-800 text-base">Your Cart is Empty</h3>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  Add fresh surplus surprise bags from Hyderabad bakeries & restaurants before tonight's drops end!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/tonight');
                  }}
                  className="btn-primary text-xs !py-2.5 !px-5 mt-2"
                >
                  Explore Tonight's Drops
                </button>
              </div>
            ) : (
              <>
                {/* Environmental Impact Banner */}
                <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Leaf size={16} />
                  </div>
                  <div className="text-xs text-emerald-800 leading-snug">
                    <span className="font-bold">Eco Impact: </span>
                    Rescuing these bags saves <span className="font-bold">~{foodWeightRescued} kg</span> of food and avoids <span className="font-bold">~{co2Avoided} kg CO₂</span>!
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-3">
                  {items.map(({ bag, quantity }) => (
                    <div
                      key={bag.id}
                      className="p-3.5 rounded-2xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:border-brand-200 transition-all space-y-3"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{bag.image_url || '🍱'}</span>
                          <div>
                            <h4 className="font-bold text-sm text-gray-900 leading-tight">
                              {bag.name}
                            </h4>
                            <p className="text-[11px] text-gray-500">
                              {bag.restaurant_name} · {bag.locality}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(bag.id)}
                          className="text-gray-400 hover:text-red-500 p-1 transition-colors"
                          title="Remove from cart"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        {/* Quantity Stepper */}
                        <div className="flex items-center border border-gray-200 rounded-xl bg-white overflow-hidden shadow-sm">
                          <button
                            type="button"
                            onClick={() => updateQuantity(bag.id, quantity - 1)}
                            className="p-1.5 text-gray-600 hover:bg-gray-100 transition-colors"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-8 text-center text-xs font-bold text-gray-900">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(bag.id, quantity + 1)}
                            disabled={quantity >= (bag.quantity_remaining || 10)}
                            className="p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-30 transition-colors"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-extrabold text-sm text-brand-700">
                              ₹{bag.discounted_price * quantity}
                            </span>
                            <span className="text-xs text-gray-400 line-through">
                              ₹{bag.original_price * quantity}
                            </span>
                          </div>
                          <span className="text-[10px] text-emerald-600 font-semibold block">
                            Save ₹{(bag.original_price - bag.discounted_price) * quantity}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Fulfillment Selection */}
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <div className="text-xs font-bold text-gray-700">FULFILLMENT METHOD</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOrderType('pickup')}
                      className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                        orderType === 'pickup'
                          ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-sm'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      <ShoppingBag size={14} />
                      <span>Store Pickup (Free)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOrderType('delivery')}
                      className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                        orderType === 'delivery'
                          ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-sm'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      <Truck size={14} />
                      <span>Delivery (+₹{deliveryFee})</span>
                    </button>
                  </div>

                  {orderType === 'delivery' && (
                    <div className="pt-1 space-y-2">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-gray-600">
                          Delivery Address in Hyderabad *
                        </label>
                        <textarea
                          rows={2}
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="House / Flat No, Street, Landmark, Area..."
                          className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>

                      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-2.5 space-y-1.5">
                        <div className="text-[11px] font-bold text-gray-800">
                          🛵 Book Delivery Ride via Partner:
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: 'auto', label: '⚡ Auto' },
                            { id: 'rapido', label: '🟡 Rapido' },
                            { id: 'uber', label: '⚫ Uber' },
                          ].map(p => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setDeliveryPartner(p.id)}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all ${
                                deliveryPartner === p.id
                                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {cartError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{cartError}</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer Checkout Panel */}
          {items.length > 0 && (
            <div className="p-5 border-t border-gray-100 bg-white space-y-3 shadow-lg">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal ({cartCount} bags)</span>
                  <span className="font-semibold text-gray-900">₹{subtotal}</span>
                </div>

                {orderType === 'delivery' && (
                  <div className="flex justify-between text-gray-500">
                    <span>Delivery Fee</span>
                    <span className="font-semibold text-gray-900">₹{deliveryFee}</span>
                  </div>
                )}

                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Total Discount Saved</span>
                  <span>-₹{totalSavings}</span>
                </div>

                <div className="flex justify-between text-base font-extrabold text-gray-950 pt-2 border-t border-gray-100">
                  <span>Grand Total</span>
                  <span className="text-xl text-brand-700">₹{grandTotal}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleProceedToPayment}
                className="btn-primary w-full !py-3.5 text-sm font-bold shadow-xl shadow-brand-600/25 flex items-center justify-center gap-2"
              >
                <Lock size={15} />
                <span>
                  {!user
                    ? `Sign In to Pay · ₹${grandTotal}`
                    : `Proceed to Payment · ₹${grandTotal}`}
                </span>
                <ArrowRight size={15} />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
                <ShieldCheck size={13} className="text-emerald-600" />
                <span>UPI, Cards & Counter Pay Supported</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
