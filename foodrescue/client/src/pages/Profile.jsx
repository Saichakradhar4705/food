import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserOrders } from '../lib/dataService';
import { User, ShoppingBag, Leaf, Coins, CloudFog, Clock, ArrowRight, Truck } from 'lucide-react';

export default function Profile() {
  const { user, token, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    refreshUser();
    fetchUserOrders(user, token)
      .then(list => {
        setOrders(list || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user?.id, token]);

  if (!user) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Profile Header */}
      <div className="card p-6 sm:p-8 border border-gray-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-brand-100 text-brand-700 font-bold text-2xl flex items-center justify-center">
            {user.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-950">{user.name}</h1>
            <p className="text-xs text-gray-500">{user.email} · {user.phone || 'No phone'}</p>
          </div>
        </div>
        <div className="badge-green text-xs font-semibold py-1 px-3">
          🌱 Food Hero Member
        </div>
      </div>

      {/* Impact Dashboard */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
          <Leaf size={18} className="text-brand-600" />
          Your Food Rescue Impact
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-5 bg-gradient-to-br from-brand-50 to-emerald-50 border border-brand-100">
            <div className="flex items-center justify-between text-brand-800 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Food Rescued</span>
              <ShoppingBag size={20} />
            </div>
            <div className="text-3xl font-black text-brand-900">{user.total_rescued_kg || 0} kg</div>
            <p className="text-xs text-brand-700 mt-1">Kept fresh food out of landfills</p>
          </div>

          <div className="card p-5 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100">
            <div className="flex items-center justify-between text-amber-800 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Money Saved</span>
              <Coins size={20} />
            </div>
            <div className="text-3xl font-black text-amber-900">₹{user.total_saved_money || 0}</div>
            <p className="text-xs text-amber-700 mt-1">Compared to retail counter prices</p>
          </div>

          <div className="card p-5 bg-gradient-to-br from-sky-50 to-blue-50 border border-sky-100">
            <div className="flex items-center justify-between text-sky-800 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">CO₂ Prevented</span>
              <CloudFog size={20} />
            </div>
            <div className="text-3xl font-black text-sky-900">{user.total_co2_saved_kg || 0} kg</div>
            <p className="text-xs text-sky-700 mt-1">Greenhouse gas emission avoided</p>
          </div>
        </div>
      </div>

      {/* Orders History */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <ShoppingBag size={18} className="text-brand-600" />
          Order History ({orders.length})
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="card h-24 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="card p-8 text-center space-y-3">
            <p className="text-sm text-gray-500">You haven't placed any rescue orders yet.</p>
            <Link to="/tonight" className="btn-primary text-xs !py-2 !px-4">
              Explore Tonight's Drops
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map(o => (
              <Link
                key={o.id}
                to={`/order/${o.id}`}
                className="card p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-brand-300 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center text-2xl shrink-0">
                    {o.bag_image || '🍱'}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{o.bag_name}</h3>
                    <p className="text-xs text-gray-500">{o.restaurant_name} · {o.created_at}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="badge-green text-[10px] font-mono">
                        Code: {o.pickup_code}
                      </span>
                      {o.order_type === 'delivery' ? (
                        <span className="text-[11px] text-brand-700 flex items-center gap-1 font-medium">
                          <Truck size={12} />
                          {o.delivery_partner
                            ? `${o.delivery_partner === 'uber' ? 'Uber Courier' : 'Rapido Parcel'}${o.delivery_ride_id ? ` · ${o.delivery_ride_id}` : ''}`
                            : 'Delivery'}
                        </span>
                      ) : (
                        <span className="text-[11px] text-gray-500 flex items-center gap-1">
                          <Clock size={12} /> Pickup ({o.pickup_start} – {o.pickup_end})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
                  <span className="text-lg font-bold text-gray-900">₹{o.total_price}</span>
                  <ArrowRight size={16} className="text-gray-400" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
