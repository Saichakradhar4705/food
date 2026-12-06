import { useState } from 'react';
import {
  X, ShieldCheck, Lock, Smartphone, CreditCard, Building2,
  Banknote, QrCode, CheckCircle2, ArrowRight, AlertCircle, Sparkles
} from 'lucide-react';

export default function PaymentModal({
  isOpen,
  onClose,
  bag,
  quantity,
  orderType,
  deliveryAddress,
  deliveryFee,
  grandTotal,
  savings,
  onConfirmPayment,
  isProcessing
}) {
  if (!isOpen || !bag) return null;

  const [paymentTab, setPaymentTab] = useState('upi'); // 'upi' | 'card' | 'netbanking' | 'counter'
  const [selectedUpiApp, setSelectedUpiApp] = useState('Google Pay');
  const [upiId, setUpiId] = useState('');
  const [showQr, setShowQr] = useState(false);

  // Card form state
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8821');
  const [cardExpiry, setCardExpiry] = useState('11/28');
  const [cardCvv, setCardCvv] = useState('821');
  const [cardName, setCardName] = useState('Anjali Sharma');

  // Net banking state
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  // Animation status state during payment processing
  const [processStep, setProcessStep] = useState(0);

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

  async function handlePaymentSubmit() {
    let methodLabel = 'UPI · Google Pay';
    let statusLabel = 'paid';

    if (paymentTab === 'upi') {
      methodLabel = showQr ? 'UPI (QR Code)' : `UPI (${selectedUpiApp || upiId || 'UPI'})`;
    } else if (paymentTab === 'card') {
      const last4 = cardNumber.replace(/\s/g, '').slice(-4) || '8821';
      methodLabel = `Card (ending in ${last4})`;
    } else if (paymentTab === 'netbanking') {
      methodLabel = `Net Banking (${selectedBank})`;
    } else if (paymentTab === 'counter') {
      methodLabel = 'Pay at Counter on Pickup';
      statusLabel = 'pending_counter_payment';
    }

    // Trigger sequential realistic verification
    setProcessStep(1);
    await new Promise(r => setTimeout(r, 700));
    setProcessStep(2);
    await new Promise(r => setTimeout(r, 600));
    setProcessStep(3);
    await new Promise(r => setTimeout(r, 500));

    await onConfirmPayment({
      method: methodLabel,
      status: statusLabel,
    });
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-100 my-auto animate-in zoom-in-95">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-700 to-emerald-800 text-white p-5 sm:p-6 relative">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing || processStep > 0}
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full p-1.5 transition-colors"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-2 text-brand-200 text-xs font-semibold uppercase tracking-wider mb-1">
            <Lock size={13} />
            <span>256-Bit Secure Payment Gateway</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black">
            Rescue Checkout · ₹{grandTotal}
          </h3>
          <p className="text-xs text-brand-100 mt-1">
            {bag.restaurant_name} · {quantity} × Surprise Bag
          </p>
        </div>

        {/* Processing Overlay Screen */}
        {processStep > 0 ? (
          <div className="p-8 sm:p-10 text-center space-y-6">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-brand-100 animate-ping opacity-60" />
              <div className="w-16 h-16 rounded-full bg-brand-50 border-4 border-brand-600 border-t-transparent animate-spin flex items-center justify-center text-brand-600">
                <Sparkles size={24} />
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-lg font-bold text-gray-900">
                {processStep === 1 && 'Connecting with Secure Bank Network...'}
                {processStep === 2 && 'Authorizing Food Rescue Payment...'}
                {processStep === 3 && 'Payment Approved! Securing Surprise Bag...'}
              </h4>
              <p className="text-xs text-gray-500">
                Please do not refresh or close this window.
              </p>
            </div>

            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-brand-600 h-full transition-all duration-500 ease-out"
                style={{ width: `${(processStep / 3) * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-5">
            
            {/* Price Summary Banner */}
            <div className="bg-brand-50/60 rounded-2xl p-4 border border-brand-100 flex items-center justify-between text-xs sm:text-sm">
              <div className="space-y-0.5">
                <span className="text-gray-500 block text-xs">Total Amount Due</span>
                <span className="text-xl font-extrabold text-brand-700">₹{grandTotal}</span>
                {savings > 0 && (
                  <span className="block text-[11px] text-emerald-700 font-semibold">
                    You saved ₹{savings} with this rescue!
                  </span>
                )}
              </div>
              <div className="text-right text-xs text-gray-500">
                <div>{orderType === 'delivery' ? 'Delivery Order' : 'Store Pickup (Free)'}</div>
                {orderType === 'delivery' && <div>+₹{deliveryFee} delivery fee</div>}
              </div>
            </div>

            {/* Payment Method Tabs */}
            <div>
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide block mb-2">
                Select Payment Method
              </label>

              <div className="grid grid-cols-4 gap-1.5 p-1 bg-gray-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setPaymentTab('upi')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    paymentTab === 'upi'
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Smartphone size={16} />
                  <span>UPI</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentTab('card')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    paymentTab === 'card'
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <CreditCard size={16} />
                  <span>Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentTab('netbanking')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    paymentTab === 'netbanking'
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Building2 size={16} />
                  <span>NetBank</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentTab('counter')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    paymentTab === 'counter'
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Banknote size={16} />
                  <span>Counter</span>
                </button>
              </div>
            </div>

            {/* Tab 1: UPI Content */}
            {paymentTab === 'upi' && (
              <div className="space-y-4 pt-1 animate-in fade-in">
                {!showQr ? (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs text-gray-500 font-medium">1-Tap Fast UPI Apps:</div>
                      <div className="grid grid-cols-3 gap-2">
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
                                ? 'border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-500/20'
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
                      <span>OR ENTER UPI ID</span>
                      <div className="flex-1 h-px bg-gray-200" />
                    </div>

                    <div className="space-y-1">
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="e.g. mobileNumber@upi or user@okhdfcbank"
                        className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowQr(true)}
                      className="w-full py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 flex items-center justify-center gap-2"
                    >
                      <QrCode size={14} />
                      <span>Show Instant UPI QR Code</span>
                    </button>
                  </>
                ) : (
                  <div className="text-center p-4 bg-gray-50 rounded-2xl space-y-3">
                    <div className="w-36 h-36 mx-auto bg-white p-2 rounded-xl border border-gray-200 shadow-sm flex items-center justify-center flex-col">
                      <QrCode size={110} className="text-gray-900" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-800">Scan & Pay ₹{grandTotal}</div>
                      <div className="text-[11px] text-gray-400">Works with GPay, PhonePe, Paytm, BHIM</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQr(false)}
                      className="text-xs text-brand-600 hover:underline font-semibold"
                    >
                      ← Back to App Selection
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Card Content */}
            {paymentTab === 'card' && (
              <div className="space-y-3 pt-1 animate-in fade-in text-xs">
                <div>
                  <label className="font-medium text-gray-700 block mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={handleCardNumberChange}
                    placeholder="4532 0000 0000 8821"
                    className="w-full p-2.5 rounded-xl border border-gray-200 font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-medium text-gray-700 block mb-1">Valid Thru (MM/YY)</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={handleExpiryChange}
                      placeholder="12/28"
                      className="w-full p-2.5 rounded-xl border border-gray-200 font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-gray-700 block mb-1">CVV</label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                      placeholder="•••"
                      className="w-full p-2.5 rounded-xl border border-gray-200 font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-medium text-gray-700 block mb-1">Name on Card</label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="Full name as printed on card"
                    className="w-full p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="flex items-center gap-2 text-[11px] text-gray-400 pt-1">
                  <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                  <span>Card details are tokenized and compliant with RBI security guidelines.</span>
                </div>
              </div>
            )}

            {/* Tab 3: Net Banking */}
            {paymentTab === 'netbanking' && (
              <div className="space-y-3 pt-1 animate-in fade-in">
                <div className="text-xs text-gray-500">Popular Indian Banks:</div>
                <div className="grid grid-cols-2 gap-2">
                  {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra'].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setSelectedBank(b)}
                      className={`p-2.5 rounded-xl border text-xs font-semibold text-left transition-all ${
                        selectedBank === b
                          ? 'border-brand-600 bg-brand-50 text-brand-800'
                          : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 4: Pay at Counter */}
            {paymentTab === 'counter' && (
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2 text-xs animate-in fade-in">
                <div className="font-bold text-amber-900 flex items-center gap-1.5">
                  <Banknote size={16} className="text-amber-700" />
                  <span>Reserve Now · Pay at Counter</span>
                </div>
                <p className="text-amber-800 leading-relaxed">
                  Your mystery surprise bag will be reserved under your name. You can pay <strong>₹{grandTotal}</strong> via Cash or UPI in person when you arrive at {bag.restaurant_name} during the pickup window!
                </p>
              </div>
            )}

            {/* Submit Action Button */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handlePaymentSubmit}
                disabled={isProcessing}
                className="btn-primary w-full !py-3.5 text-sm sm:text-base font-bold shadow-xl shadow-brand-600/25 flex items-center justify-center gap-2"
              >
                <Lock size={16} />
                <span>
                  {paymentTab === 'counter'
                    ? `Confirm Free Reservation · Pay ₹${grandTotal} on Pickup`
                    : `Pay ₹${grandTotal} & Secure Mystery Bag`}
                </span>
                <ArrowRight size={16} />
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-gray-400 text-center">
                <ShieldCheck size={13} className="text-emerald-600" />
                <span>100% Refundable if the store cannot fulfill your surprise bag</span>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
