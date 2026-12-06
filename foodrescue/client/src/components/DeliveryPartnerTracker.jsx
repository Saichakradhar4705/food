import {
  Bike, CheckCircle2, Clock, ExternalLink, MapPin,
  Navigation, Phone, RefreshCw, ShieldCheck, Sparkles, Truck
} from 'lucide-react';
import {
  buildPartnerBookingUrl,
  DELIVERY_STAGE_ORDER,
  getPartnerMeta
} from '../lib/deliveryPartners';

export default function DeliveryPartnerTracker({
  order,
  dispatching = false,
  onDispatchPartner,
}) {
  if (!order || order.order_type !== 'delivery') return null;

  const partnerMeta = getPartnerMeta(order.delivery_partner);
  const currentStage = dispatching
    ? 'requesting_partner'
    : (order.delivery_status || 'order_taken');
  const currentIndex = Math.max(0, DELIVERY_STAGE_ORDER.indexOf(currentStage));

  const stages = [
    { key: 'order_taken', label: 'Order Taken' },
    { key: 'requesting_partner', label: 'Sent to Partner' },
    { key: 'ride_booked', label: 'Ride Booked' },
    { key: 'on_the_way', label: 'On the Way' },
    { key: 'delivered', label: 'Delivered' },
  ];

  const externalPartnerUrl = buildPartnerBookingUrl(
    order.delivery_partner || 'rapido',
    {
      pickupAddress: order.restaurant_address,
      pickupLat: order.latitude,
      pickupLng: order.longitude,
      dropAddress: order.delivery_address,
      dropLat: order.customer_lat,
      dropLng: order.customer_lng,
    }
  );

  return (
    <div className="card p-6 border-2 border-amber-300/60 bg-gradient-to-b from-amber-50/40 to-white space-y-5 shadow-md">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Bike size={20} />
          </div>
          <div>
            <h3 className="font-extrabold text-gray-950 text-base">
              Delivery Partner Dispatch (Rapido / Uber)
            </h3>
            <p className="text-xs text-gray-500">
              Order taken → Dispatched to partner → Ride booked to your address
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 self-start sm:self-auto">
          <ShieldCheck size={11} className="text-emerald-600" /> Simulated Partner Dispatch
        </span>
      </div>

      {/* Pipeline Step Progress */}
      <div className="grid grid-cols-5 gap-1.5 text-center">
        {stages.map((st, idx) => {
          const isCompleted = idx <= currentIndex && !(dispatching && idx === 1);
          const isActive = (dispatching && idx === 1) || (!dispatching && idx === currentIndex && currentStage !== 'delivered');
          return (
            <div key={st.key} className="space-y-1.5">
              <div
                className={`h-2 rounded-full transition-all ${
                  isCompleted
                    ? 'bg-emerald-500'
                    : isActive
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-gray-200'
                }`}
              />
              <span
                className={`block text-[10px] sm:text-[11px] font-bold leading-tight ${
                  isCompleted
                    ? 'text-emerald-700'
                    : isActive
                    ? 'text-amber-800'
                    : 'text-gray-400'
                }`}
              >
                {st.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Dispatching State */}
      {dispatching && !order.delivery_ride_id && (
        <div className="p-5 bg-white rounded-2xl border border-amber-200 flex items-center gap-4 animate-pulse">
          <div className="w-11 h-11 rounded-full border-4 border-amber-500 border-t-transparent animate-spin shrink-0" />
          <div className="space-y-0.5">
            <div className="font-bold text-sm text-gray-900">
              Sending order to {order.delivery_partner === 'uber' ? 'Uber Courier' : order.delivery_partner === 'rapido' ? 'Rapido Parcel' : 'Rapido / Uber'}...
            </div>
            <div className="text-xs text-gray-500">
              Assigning nearest captain from {order.restaurant_name} to {order.delivery_address}
            </div>
          </div>
        </div>
      )}

      {/* Awaiting Manual / Auto Dispatch Fallback */}
      {!dispatching && !order.delivery_ride_id && (
        <div className="p-4 bg-white rounded-2xl border border-gray-200 space-y-3">
          <div className="text-xs text-gray-700 font-semibold">
            ✓ Order taken! Choose a delivery partner to book the parcel ride now:
          </div>
          {typeof onDispatchPartner === 'function' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onDispatchPartner('rapido')}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-gray-950 font-bold text-xs shadow-sm transition-colors"
              >
                🟡 Book Rapido Parcel Ride
              </button>
              <button
                type="button"
                onClick={() => onDispatchPartner('uber')}
                className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs shadow-sm transition-colors"
              >
                ⚫ Book Uber Courier Ride
              </button>
            </div>
          )}
        </div>
      )}

      {/* Booked Ride Details Card */}
      {order.delivery_ride_id && (
        <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-extrabold px-3 py-1 rounded-full border ${partnerMeta.badgeClass}`}>
                {order.delivery_partner === 'uber' ? '⚫' : '🟡'} {partnerMeta.name}
              </span>
              <span className="font-mono text-xs font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-lg">
                Ride #{order.delivery_ride_id}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              <Clock size={13} />
              <span>
                {order.delivery_status === 'delivered'
                  ? 'Delivered!'
                  : `ETA ~${order.delivery_eta_mins || 18} mins`}
              </span>
            </div>
          </div>

          {/* Rider / Vehicle / OTP Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-gray-50 rounded-xl p-3 space-y-0.5">
              <span className="text-gray-400 text-[10px] font-bold uppercase">Assigned Captain / Driver</span>
              <div className="font-bold text-gray-900 text-sm">{order.driver_name}</div>
              <div className="text-gray-600 flex items-center gap-1">
                <Phone size={11} /> {order.driver_phone}
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 space-y-0.5">
              <span className="text-gray-400 text-[10px] font-bold uppercase">Vehicle & Distance</span>
              <div className="font-bold text-gray-900">{order.driver_vehicle}</div>
              <div className="text-gray-500 flex items-center gap-1">
                <Navigation size={11} /> Route ~{order.delivery_distance_km || 3.5} km
              </div>
            </div>

            <div className="bg-brand-50 rounded-xl p-3 border border-brand-200 text-center space-y-0.5">
              <span className="text-brand-700 text-[10px] font-bold uppercase">Delivery Handover OTP</span>
              <div className="font-mono font-black text-xl text-brand-800 tracking-widest">
                {order.delivery_otp}
              </div>
              <div className="text-[10px] text-brand-600">Share with rider on arrival</div>
            </div>
          </div>

          {/* Pickup -> Drop Route */}
          <div className="text-xs bg-gray-50/70 rounded-xl p-3 space-y-1.5 border border-gray-100">
            <div className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <div>
                <span className="text-gray-400 font-semibold">Pickup: </span>
                <span className="font-semibold text-gray-800">{order.restaurant_name}</span>
                {order.restaurant_address && <span className="text-gray-500"> · {order.restaurant_address}</span>}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-600 mt-1.5 shrink-0" />
              <div>
                <span className="text-gray-400 font-semibold">Customer Drop: </span>
                <span className="font-semibold text-gray-800">{order.delivery_address}</span>
              </div>
            </div>
          </div>

          {/* Partner Switch & External Deep Link */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            {typeof onDispatchPartner === 'function' && order.delivery_status === 'ride_booked' && (
              <div className="flex items-center gap-2">
                <span className="text-gray-400">Switch partner:</span>
                <button
                  type="button"
                  disabled={dispatching}
                  onClick={() => onDispatchPartner(order.delivery_partner === 'rapido' ? 'uber' : 'rapido')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:border-brand-500 text-gray-700 font-semibold transition-colors"
                >
                  <RefreshCw size={11} className={dispatching ? 'animate-spin' : ''} />
                  {order.delivery_partner === 'rapido' ? 'Rebook via Uber' : 'Rebook via Rapido'}
                </button>
              </div>
            )}

            <a
              href={externalPartnerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand-700 hover:underline font-semibold ml-auto"
            >
              <span>Open in {order.delivery_partner === 'uber' ? 'Uber' : 'Rapido'}</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
