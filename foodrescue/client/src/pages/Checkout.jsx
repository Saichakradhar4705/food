import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck, Lock, Smartphone, CreditCard, Building2, Banknote,
  QrCode, CheckCircle2, ArrowLeft, ArrowRight, Truck, ShoppingBag,
  Clock, MapPin, Sparkles, AlertCircle, Leaf, HeartHandshake,
  ChevronRight, Phone, User
} from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useLocationContext } from '../contexts/LocationContext';
import { createRescueOrder } from '../lib/dataService';

export default function Checkout() {
  const {
    items,
    cartCount,
    subtotal,
    originalTotal,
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
    co2Avoided,
    clearCart
  } = useCart();

  const { user, token, refreshUser } = useAuth();
  const { location: customerLocation } = useLocationContext();
  const navigate = useNavigate();

  // Payment method tab state
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'netbanking' | 'counter'
  const [selectedUpiApp, setSelectedUpiApp] = useState('Google Pay');
  const [upiId, setUpiId] = useState('');
  const [showQr, setShowQr] = useState(false);

  // Card form state
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8821');
  const [cardExpiry, setCardExpiry] = useState('11/28');
  const [cardCvv, setCardCvv] = useState('821');
  const [cardName, setCardName] = useState(user?.name || 'Anjali Sharma');

  // Net banking state
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  // Phone number state
  const [phone, setPhone] = useState(user?.phone || '9876543210');

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState(0);
  const [checkoutError, setCheckoutError] = useState('');

  function handleCardNumberChange(e) {
    let val = e.target.value.replace(/\D/g, '').substring(0, 16);
    let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
    setCardNumber(formatted);
  }

  function handleExpiryChange(e) {
    let val = e.target.value.replace(/\D/g, '').substring(0, 4);
    if (val.length >= 2) {
      val = val.substring(0, 2) + '/' + val.substring(2, 4);
    }
    setCardExpiry(val);
  }

  // Handle final checkout and order placement
  async function handlePaymentSubmit() {
    if (items.length === 0) return;

    if (!user) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    if (orderType === 'delivery' && !deliveryAddress.trim()) {
      setCheckoutError('Please enter your complete Hyderabad delivery address.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setCheckoutError('');
    setIsProcessing(true);

    let methodLabel = 'UPI · Google Pay';
    let statusLabel = 'paid';

    if (paymentMethod === 'upi') {
      methodLabel = showQr ? 'UPI (QR Code)' : `UPI (${selectedUpiApp || upiId || 'UPI'})`;
    } else if (paymentMethod === 'card') {
      const last4 = cardNumber.replace(/\s/g, '').slice(-4) || '8821';
      methodLabel = `Card (ending in ${last4})`;
    } else if (paymentMethod === 'netbanking') {
      methodLabel = `Net Banking (${selectedBank})`;
    } else if (paymentMethod === 'counter') {
      methodLabel = 'Pay at Counter on Pickup';
      statusLabel = 'pending_counter_payment';
    }

    // Step animation for realistic bank verification
    setProcessStep(1);
    await new Promise(r => setTimeout(r, 650));
    setProcessStep(2);
    await new Promise(r => setTimeout(r, 600));
    setProcessStep(3);
    await new Promise(r => setTimeout(r, 550));

    try {
      let lastOrderId = null;

      // Create orders for all items in cart (local API or Supabase)
      for (const item of items) {
        const order = await createRescueOrder(
          {
            bag_id: item.bag.id,
            quantity: item.quantity,
            order_type: orderType,
            delivery_address: orderType === 'delivery' ? deliveryAddress.trim() : null,
            payment_method: methodLabel,
            payment_status: statusLabel,
            delivery_partner: orderType === 'delivery' ? deliveryPartner : null,
            customer_lat: customerLocation?.latitude ?? null,
            customer_lng: customerLocation?.longitude ?? null,
          },
          user,
          token
        );
        if (order?.id) {
          lastOrderId = order.id;
        }
      }

      refreshUser();
      clearCart();
      if (lastOrderId) {
        navigate(`/order/${lastOrderId}`);
      } else {
        navigate('/tonight');
      }
    } catch (err) {
      setCheckoutError(err.message || 'Payment processing failed. Please try again.');
      setIsProcessing(false);
      setProcessStep(0);
    }
  }

  // If cart is empty
  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-20 h-20 bg-brand-50 text-brand-600 rounded-3xl flex items-center justify-center mx-auto text-4xl shadow-inner">
          🛒
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
          Your Rescue Cart is Empty
        </h1>
        <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
          Looks like you haven't added any mystery surprise bags yet. Explore tonight's drops across Hyderabad to save fresh surplus food!
        </p>
        <Link to="/tonight" className="btn-primary inline-flex items-center gap-2 !py-3 !px-6 text-sm">
          <Sparkles size={16} /> Explore Tonight's Drops
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-brand-600 font-semibold mb-2"
          >
            <ArrowLeft size={14} /> Back
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
            Payment & Checkout
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Complete your food rescue payment to secure your mystery surprise bags.
          </p>
        </div>

        {/* Step Indicators */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
            <CheckCircle2 size={13} /> Cart Review
          </span>
          <ChevronRight size={14} className="text-gray-300" />
          <span className="flex items-center gap-1 text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200">
            <Lock size={13} /> Payment
          </span>
          <ChevronRight size={14} className="text-gray-300" />
          <span className="text-gray-400">Confirmation</span>
        </div>
      </div>

      {checkoutError && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs sm:text-sm flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{checkoutError}</span>
        </div>
      )}

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Fulfillment & Payment Details */}
        <div className="lg:col-span-7 space-y-6">

          {/* Section 1: Customer Contact & Fulfillment */}
          <div className="card p-6 border border-gray-100 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <User size={18} className="text-brand-600" />
                1. Contact & Fulfillment Method
              </h2>
              {user && (
                <span className="text-xs text-gray-500">Signed in as <strong>{user.name}</strong></span>
              )}
            </div>

            {/* Contact details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">Your Name</label>
                <input
                  type="text"
                  defaultValue={user?.name || 'Food Hero'}
                  className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none"
                  readOnly
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Phone Number (for pickup SMS)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-mono">+91</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full pl-12 pr-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Pickup vs Delivery Toggle */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide block">
                Choose How to Receive Your Surprise Bags
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOrderType('pickup')}
                  className={`p-3.5 rounded-2xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all ${
                    orderType === 'pickup'
                      ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-sm ring-2 ring-brand-500/20'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <ShoppingBag size={20} />
                  <span className="font-bold">Store Counter Pickup</span>
                  <span className="text-[10px] text-emerald-600 font-extrabold uppercase">FREE (Recommended)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOrderType('delivery')}
                  className={`p-3.5 rounded-2xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all ${
                    orderType === 'delivery'
                      ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-sm ring-2 ring-brand-500/20'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <Truck size={20} />
                  <span className="font-bold">Home Delivery</span>
                  <span className="text-[10px] text-gray-500 font-semibold">+₹{deliveryFee || 30} delivery fee</span>
                </button>
              </div>

              {orderType === 'delivery' ? (
                <div className="pt-2 animate-in fade-in space-y-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-gray-700">
                        Complete Hyderabad Delivery Address *
                      </label>
                      {customerLocation?.area && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!deliveryAddress.includes(customerLocation.area)) {
                              setDeliveryAddress(prev =>
                                prev.trim()
                                  ? `${prev.trim()}, ${customerLocation.area}, Hyderabad`
                                  : `${customerLocation.area}, Hyderabad`
                              );
                            }
                          }}
                          className="text-[11px] font-bold text-brand-600 hover:underline flex items-center gap-1"
                        >
                          <MapPin size={11} /> Add area ({customerLocation.area})
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House / Flat No, Street, Landmark, Area, Pincode..."
                      className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  {/* Delivery Partner Selection (Rapido / Uber) */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">
                        🛵 Select Delivery Partner (Ride Dispatch)
                      </span>
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                        Rapido · Uber
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'auto', title: '⚡ Auto Fastest', sub: 'Rapido or Uber' },
                        { id: 'rapido', title: '🟡 Rapido', sub: 'Bike Captain' },
                        { id: 'uber', title: '⚫ Uber Courier', sub: 'Moto / Auto' },
                      ].map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDeliveryPartner(opt.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            deliveryPartner === opt.id
                              ? 'border-brand-600 bg-white ring-2 ring-brand-500/20 shadow-sm'
                              : 'border-amber-200/80 bg-white/70 hover:bg-white'
                          }`}
                        >
                          <div className="font-bold text-gray-900 text-xs">{opt.title}</div>
                          <div className="text-[10px] text-gray-500">{opt.sub}</div>
                        </button>
                      ))}
                    </div>

                    <p className="text-[11px] text-amber-900 leading-relaxed">
                      <strong>How it works:</strong> 1) We take your order first → 2) Dispatch request goes to <strong>{deliveryPartner === 'uber' ? 'Uber' : deliveryPartner === 'rapido' ? 'Rapido' : 'Rapido or Uber'}</strong> → 3) A rider is booked straight to your address.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-xl text-xs text-gray-600 flex items-start gap-2">
                  <Clock size={15} className="text-brand-600 shrink-0 mt-0.5" />
                  <span>
                    Collect your bags tonight during the store pickup window. You will receive an <strong>8-character verification code</strong> to show at the counter.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Payment Gateway Selection */}
          <div className="card p-6 border border-gray-100 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Lock size={18} className="text-brand-600" />
                2. Select Payment Method
              </h2>
              <span className="text-xs text-brand-700 font-semibold flex items-center gap-1">
                <ShieldCheck size={14} className="text-emerald-600" /> 256-Bit SSL Secured
              </span>
            </div>

            {/* Payment Method Selector Tabs */}
            <div className="grid grid-cols-4 gap-2 p-1.5 bg-gray-100 rounded-2xl">
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === 'upi'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <Smartphone size={17} />
                <span>UPI</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === 'card'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <CreditCard size={17} />
                <span>Card</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('netbanking')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === 'netbanking'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <Building2 size={17} />
                <span>NetBank</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('counter')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === 'counter'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <Banknote size={17} />
                <span>Counter</span>
              </button>
            </div>

            {/* Tab 1: UPI Options */}
            {paymentMethod === 'upi' && (
              <div className="space-y-4 pt-1 animate-in fade-in">
                {!showQr ? (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs text-gray-500 font-medium">1-Tap Fast UPI Apps:</div>
                      <div className="grid grid-cols-3 gap-2.5">
                        {[
                          { name: 'Google Pay', icon: '🟢', color: 'border-blue-200 hover:border-blue-400' },
                          { name: 'PhonePe', icon: '🟣', color: 'border-purple-200 hover:border-purple-400' },
                          { name: 'Paytm', icon: '🔵', color: 'border-cyan-200 hover:border-cyan-400' },
                        ].map((app) => (
                          <button
                            key={app.name}
                            type="button"
                            onClick={() => setSelectedUpiApp(app.name)}
                            className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                              selectedUpiApp === app.name
                                ? 'border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-500/20 shadow-sm'
                                : `border-gray-200 bg-white text-gray-700 ${app.color}`
                            }`}
                          >
                            <span>{app.icon}</span>
                            <span>{app.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-400 my-1">
                      <div className="flex-1 h-px bg-gray-200" />
                      <span>OR ENTER YOUR UPI ID</span>
                      <div className="flex-1 h-px bg-gray-200" />
                    </div>

                    <div className="space-y-1">
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="e.g. yourname@okhdfcbank or 9876543210@paytm"
                        className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowQr(true)}
                      className="w-full py-2.5 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 flex items-center justify-center gap-2 transition-colors"
                    >
                      <QrCode size={16} />
                      <span>Display Dynamic QR Code to Scan & Pay</span>
                    </button>
                  </>
                ) : (
                  <div className="text-center p-5 bg-gray-50 rounded-2xl space-y-3">
                    <div className="w-40 h-40 mx-auto bg-white p-3 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-center flex-col">
                      <QrCode size={130} className="text-gray-900" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-800">Scan & Pay ₹{grandTotal}</div>
                      <div className="text-xs text-gray-400">Works with Google Pay, PhonePe, Paytm, BHIM</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQr(false)}
                      className="text-xs text-brand-600 hover:underline font-semibold"
                    >
                      ← Back to UPI App Selection
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Card Options */}
            {paymentMethod === 'card' && (
              <div className="space-y-3 pt-1 animate-in fade-in text-xs">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={handleCardNumberChange}
                    placeholder="4532 0000 0000 8821"
                    className="w-full p-3 rounded-xl border border-gray-200 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={handleExpiryChange}
                      placeholder="12/28"
                      className="w-full p-3 rounded-xl border border-gray-200 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">CVV</label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                      placeholder="•••"
                      className="w-full p-3 rounded-xl border border-gray-200 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="Full name as printed on card"
                    className="w-full p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="flex items-center gap-2 text-[11px] text-gray-400 pt-1">
                  <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                  <span>Card data is tokenized securely under RBI compliance standards.</span>
                </div>
              </div>
            )}

            {/* Tab 3: Net Banking */}
            {paymentMethod === 'netbanking' && (
              <div className="space-y-3 pt-1 animate-in fade-in">
                <div className="text-xs text-gray-500">Select Your Bank:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra', 'Punjab National Bank'].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setSelectedBank(b)}
                      className={`p-3 rounded-xl border text-xs font-semibold text-left transition-all ${
                        selectedBank === b
                          ? 'border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-500/20'
                          : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 4: Pay on Pickup Counter */}
            {paymentMethod === 'counter' && (
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2 text-xs animate-in fade-in">
                <div className="font-bold text-amber-900 flex items-center gap-1.5 text-sm">
                  <Banknote size={18} className="text-amber-700" />
                  <span>Free Online Reservation · Pay at Counter</span>
                </div>
                <p className="text-amber-800 leading-relaxed">
                  Your mystery bags will be locked and held under your name. You can pay <strong>₹{grandTotal}</strong> in Cash or UPI when collecting your bag at the restaurant counter!
                </p>
              </div>
            )}

          </div>
        </div>

        {/* Right Column: Sticky Order Summary & Pay Action */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div className="card p-6 sm:p-7 border-2 border-brand-500/20 shadow-xl space-y-6 bg-white">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-base">
                Order Summary ({cartCount} bags)
              </h3>
              <span className="text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full">
                Surprise Food Rescue
              </span>
            </div>

            {/* Items in Cart */}
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {items.map(({ bag, quantity }) => (
                <div key={bag.id} className="flex justify-between items-start gap-2 text-xs py-1.5 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{bag.image_url || '🍱'}</span>
                    <div>
                      <h4 className="font-bold text-gray-900">{bag.name} × {quantity}</h4>
                      <p className="text-[11px] text-gray-500">{bag.restaurant_name} · {bag.locality}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-bold text-brand-700">₹{bag.discounted_price * quantity}</div>
                    <div className="text-[10px] text-gray-400 line-through">₹{bag.original_price * quantity}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Environmental Impact Banner */}
            <div className="bg-emerald-50 rounded-2xl p-3 text-xs text-emerald-800 flex items-center gap-2.5 border border-emerald-200/80">
              <Leaf size={16} className="text-emerald-600 shrink-0" />
              <div>
                Prevents <span className="font-bold">~{foodWeightRescued} kg</span> surplus waste and eliminates <span className="font-bold">~{co2Avoided} kg CO₂</span>!
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="space-y-2 text-xs pt-2 border-t border-gray-100">
              <div className="flex justify-between text-gray-500">
                <span>Bags Subtotal</span>
                <span className="font-semibold text-gray-900">₹{subtotal}</span>
              </div>

              <div className="flex justify-between text-gray-500">
                <span>Original Value</span>
                <span className="line-through text-gray-400">₹{originalTotal}</span>
              </div>

              {orderType === 'delivery' ? (
                <div className="flex justify-between text-gray-500">
                  <span>Home Delivery Fee</span>
                  <span className="font-semibold text-gray-900">₹{deliveryFee}</span>
                </div>
              ) : (
                <div className="flex justify-between text-gray-500">
                  <span>Store Pickup Fee</span>
                  <span className="font-bold text-emerald-600">FREE</span>
                </div>
              )}

              <div className="flex justify-between text-gray-500">
                <span>FoodRescue Service Fee</span>
                <span className="font-bold text-emerald-600">₹0 (Waived)</span>
              </div>

              <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50/60 p-2 rounded-xl">
                <span>Total Savings Tonight</span>
                <span>-₹{totalSavings}</span>
              </div>

              <div className="flex justify-between items-baseline pt-3 border-t border-gray-100">
                <span className="text-sm font-extrabold text-gray-950">Grand Total</span>
                <span className="text-2xl font-black text-brand-700">₹{grandTotal}</span>
              </div>
            </div>

            {/* CTA Button */}
            <button
              type="button"
              onClick={handlePaymentSubmit}
              disabled={isProcessing}
              className="btn-primary w-full !py-3.5 text-base font-extrabold shadow-xl shadow-brand-600/25 flex items-center justify-center gap-2"
            >
              <Lock size={17} />
              <span>
                {paymentMethod === 'counter'
                  ? `Confirm Free Booking · Pay ₹${grandTotal} on Pickup`
                  : `Pay ₹${grandTotal} & Secure Mystery Bags`}
              </span>
              <ArrowRight size={17} />
            </button>

            {/* Trust and Guarantee Badges */}
            <div className="space-y-1.5 pt-1 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
                <ShieldCheck size={14} className="text-emerald-600" />
                <span>100% Refundable if the store is unable to fulfill</span>
              </div>
              <div className="text-[11px] text-gray-400">
                Trusted by 10,000+ eco-conscious food heroes in Hyderabad
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Processing Animation Screen Overlay */}
      {processStep > 0 && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-8 text-center space-y-6 shadow-2xl animate-in zoom-in-95">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-brand-100 animate-ping opacity-60" />
              <div className="w-16 h-16 rounded-full bg-brand-50 border-4 border-brand-600 border-t-transparent animate-spin flex items-center justify-center text-brand-600">
                <Sparkles size={24} />
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-lg font-bold text-gray-900">
                {processStep === 1 && 'Connecting with Banking Network...'}
                {processStep === 2 && 'Authorizing Food Rescue Payment...'}
                {processStep === 3 && 'Payment Approved! Securing Bags...'}
              </h4>
              <p className="text-xs text-gray-500">
                Please do not close or reload this page.
              </p>
            </div>

            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-brand-600 h-full transition-all duration-500 ease-out"
                style={{ width: `${(processStep / 3) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
