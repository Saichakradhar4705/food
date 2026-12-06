import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, MapPin, Clock, Truck, ShieldCheck, ArrowLeft, Star, CreditCard, Lock, Printer } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import ReviewForm from '../components/ReviewForm';
import DeliveryPartnerTracker from '../components/DeliveryPartnerTracker';
import { dispatchDeliveryRide, fetchOrderById } from '../lib/dataService';

export default function OrderConfirmation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, refreshUser } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const autoDispatchStartedRef = useRef(false);

  const loadOrder = useCallback(() => {
    return fetchOrderById(id, token)
      .then(orderData => {
        setOrder(orderData);
        setLoading(false);
        return orderData;
      })
      .catch(() => {
        setLoading(false);
        return null;
      });
  }, [id, token]);

  useEffect(() => {
    autoDispatchStartedRef.current = false;
    loadOrder();
    refreshUser();
  }, [id, loadOrder, refreshUser]);

  const handleDispatchPartner = useCallback(async (preferredPartner = 'auto') => {
    if (!order) return;
    setDispatching(true);
    try {
      await new Promise(r => setTimeout(r, 900));
      const updatedOrder = await dispatchDeliveryRide(order, preferredPartner, token);
      setOrder(updatedOrder);
    } finally {
      setDispatching(false);
    }
  }, [order, token]);

  // Step 2: Automatically send taken delivery order to Rapido / Uber right after order confirmation
  useEffect(() => {
    if (
      order &&
      order.order_type === 'delivery' &&
      !order.delivery_ride_id &&
      !autoDispatchStartedRef.current
    ) {
      autoDispatchStartedRef.current = true;
      handleDispatchPartner(order.delivery_partner || 'auto');
    }
  }, [order, handleDispatchPartner]);

  // Live refresh while delivery ride is active
  useEffect(() => {
    if (!order || order.order_type !== 'delivery' || order.delivery_status === 'delivered') {
      return;
    }
    const timer = setInterval(() => {
      loadOrder();
    }, 6000);
    return () => clearInterval(timer);
  }, [order?.id, order?.order_type, order?.delivery_status, loadOrder]);

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center animate-pulse">
        <div className="h-48 bg-gray-100 rounded-3xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <h2 className="text-xl font-bold">Order Not Found</h2>
        <Link to="/tonight" className="btn-primary text-sm">
          Return to Tonight's Drops
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      {/* Success Badge & Header */}
      <div className="card p-8 text-center space-y-4 border-2 border-brand-500/20 bg-gradient-to-b from-brand-50/50 to-white shadow-xl">
        <div className="w-16 h-16 rounded-full bg-brand-100 text-brand-600 mx-auto flex items-center justify-center">
          <CheckCircle2 size={36} />
        </div>

        <div>
          <span className="badge-green text-xs font-semibold py-1 px-3">Order Confirmed</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 mt-2">
            You're a Food Rescue Hero!
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Thank you for preventing fresh food from ending up in a landfill.
          </p>
        </div>

        {/* Pickup Code Box */}
        <div className="p-6 bg-white rounded-2xl border-2 border-dashed border-brand-300 max-w-sm mx-auto space-y-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
            {order.order_type === 'delivery' ? 'Delivery Verification Code' : 'Counter Pickup Code'}
          </span>
          <div className="text-4xl font-mono font-black text-brand-700 tracking-wider">
            {order.pickup_code}
          </div>
          <p className="text-[11px] text-gray-400">
            {order.order_type === 'delivery'
              ? 'Share this code with the delivery partner upon arrival'
              : 'Show this code at the restaurant counter during the collection window'}
          </p>
        </div>
      </div>

      {/* Delivery Partner Dispatch Tracker (Rapido / Uber) */}
      <DeliveryPartnerTracker
        order={order}
        dispatching={dispatching}
        onDispatchPartner={handleDispatchPartner}
      />

      {/* Order Details Card */}
      <div className="card p-6 space-y-4 border border-gray-100">
        <h3 className="font-bold text-gray-900 text-base">Order Details</h3>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500">Item</span>
            <span className="font-semibold text-gray-900">{order.bag_name} × {order.quantity}</span>
          </div>

          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500">Partner Restaurant</span>
            <span className="font-semibold text-gray-900">{order.restaurant_name}</span>
          </div>

          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500">Fulfillment Type</span>
            <span className="font-semibold text-brand-700 capitalize flex items-center gap-1">
              {order.order_type === 'delivery' ? <Truck size={14} /> : <Clock size={14} />}
              {order.order_type}
            </span>
          </div>

          {order.order_type === 'delivery' ? (
            <div className="flex justify-between items-start pb-2 border-b border-gray-100">
              <span className="text-gray-500">Delivery Address</span>
              <span className="font-semibold text-gray-900 text-right max-w-xs">{order.delivery_address}</span>
            </div>
          ) : (
            <div className="flex justify-between items-start pb-2 border-b border-gray-100">
              <span className="text-gray-500">Pickup Address</span>
              <span className="font-semibold text-gray-900 text-right max-w-xs">{order.restaurant_address}</span>
            </div>
          )}

          {/* Payment Details Section */}
          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500">Payment Method</span>
            <span className="font-semibold text-gray-900 flex items-center gap-1.5">
              <CreditCard size={14} className="text-brand-600" />
              {order.payment_method || 'UPI · Google Pay'}
            </span>
          </div>

          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500">Payment Status</span>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
              order.payment_status === 'pending_counter_payment'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}>
              {order.payment_status === 'pending_counter_payment'
                ? '💵 Pay at Counter on Pickup'
                : '✓ Paid & Verified'}
            </span>
          </div>

          <div className="flex justify-between items-center pb-2 border-b border-gray-100 text-xs">
            <span className="text-gray-400">Transaction ID</span>
            <span className="font-mono text-gray-500">TXN-FR{order.id}9824H</span>
          </div>

          <div className="flex justify-between items-center pt-2 text-base font-bold text-gray-950">
            <span>Total {order.payment_status === 'pending_counter_payment' ? 'Payable' : 'Paid'}</span>
            <span className="text-brand-700">₹{order.total_price}</span>
          </div>
        </div>

        {/* Print Receipt Button */}
        <div className="pt-2 text-right">
          <button
            type="button"
            onClick={() => window.print()}
            className="text-xs text-gray-500 hover:text-brand-600 font-semibold inline-flex items-center gap-1.5"
          >
            <Printer size={13} />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>

      {/* Write a review prompt */}
      <div className="card p-6 space-y-3 border border-gray-100">
        <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
          <Star size={18} className="text-amber-400 fill-amber-400" />
          Leave a Quick Review
        </h3>
        {reviewSubmitted ? (
          <div className="badge-green p-3 text-xs w-full text-center">
            ✓ Thank you for your review!
          </div>
        ) : (
          <ReviewForm
            restaurantId={order.restaurant_id}
            orderId={order.id}
            onSubmitted={() => setReviewSubmitted(true)}
          />
        )}
      </div>

      {/* Navigation action */}
      <div className="text-center">
        <Link to="/tonight" className="btn-secondary text-sm">
          ← Back to Tonight's Drops
        </Link>
      </div>
    </div>
  );
}
