import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useLocationContext } from '../contexts/LocationContext';
import { Menu, X, User, LogOut, ShoppingBag, ShoppingCart, Store, ArrowRight, ArrowLeft, MapPin, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount, setIsCartOpen } = useCart();
  const { location: customerLoc, setIsLocationModalOpen } = useLocationContext();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const isVendorPortal = location.pathname.startsWith('/vendor');

  return (
    <header className={`sticky top-0 z-50 border-b transition-colors ${
      isVendorPortal
        ? 'bg-gray-900/95 text-white border-gray-800 backdrop-blur-lg'
        : 'bg-white/80 text-gray-900 border-gray-100 backdrop-blur-lg'
    }`}>
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Portal Badge */}
          <div className="flex items-center gap-3">
            <Link to={isVendorPortal ? '/vendor' : '/'} className="flex items-center gap-2">
              <span className="text-2xl">🍽️</span>
              <span className={`text-xl font-bold ${
                isVendorPortal
                  ? 'text-white'
                  : 'bg-gradient-to-r from-brand-600 to-brand-800 bg-clip-text text-transparent'
              }`}>
                FoodRescue
              </span>
            </Link>

            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
              isVendorPortal
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-gray-100 text-gray-600'
            }`}>
              {isVendorPortal ? 'Partner Portal' : 'Customer Store'}
            </span>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-2">
            {!isVendorPortal ? (
              // Customer Nav items
              <>
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    customerLoc
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100'
                  }`}
                  title="Change your area to find nearby drops"
                >
                  <MapPin size={14} className={customerLoc ? 'text-emerald-600' : 'text-brand-600'} />
                  <span className="max-w-[130px] truncate">
                    {customerLoc ? customerLoc.area : 'Set Your Area'}
                  </span>
                  <ChevronDown size={13} className="opacity-70" />
                </button>

                <Link
                  to="/tonight"
                  className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                >
                  Tonight's Drops
                </Link>

                {/* Cart Button */}
                <button
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  className="relative p-2 rounded-xl text-gray-700 hover:text-brand-600 hover:bg-brand-50 transition-colors flex items-center gap-1.5 font-bold text-xs"
                  title="View Rescue Cart"
                >
                  <ShoppingCart size={18} />
                  <span>Cart</span>
                  {cartCount > 0 && (
                    <span className="bg-brand-600 text-white font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center shadow-md animate-in zoom-in-75">
                      {cartCount}
                    </span>
                  )}
                </button>

                {/* Portal Switch Button */}
                <Link
                  to="/vendor"
                  className="ml-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all shadow-sm"
                >
                  <Store size={14} /> Partner / Vendor Portal <ArrowRight size={12} />
                </Link>

                {user ? (
                  <div className="flex items-center gap-2 ml-4">
                    <Link to="/profile" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-gray-600 hover:text-brand-600 hover:bg-brand-50 transition-colors">
                      <User size={16} /> {user.name}
                    </Link>
                    <button
                      onClick={() => { logout(); navigate('/'); }}
                      className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="Logout"
                    >
                      <LogOut size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 ml-4">
                    <Link to="/login" className="btn-secondary text-sm !px-4 !py-2">Log in</Link>
                    <Link to="/signup" className="btn-primary text-sm !px-4 !py-2">Sign up</Link>
                  </div>
                )}
              </>
            ) : (
              // Vendor Portal Nav items
              <>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-gray-300 bg-gray-800 hover:bg-gray-700 hover:text-white border border-gray-700 transition-all"
                >
                  <ArrowLeft size={14} /> Back to Customer Store
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            onClick={() => setOpen(!open)}
            className={`md:hidden p-2 rounded-lg ${isVendorPortal ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className={`md:hidden py-4 border-t space-y-2 ${isVendorPortal ? 'border-gray-800' : 'border-gray-100'}`}>
            {!isVendorPortal ? (
              <>
                <button
                  type="button"
                  onClick={() => { setOpen(false); setIsLocationModalOpen(true); }}
                  className="w-full text-left flex items-center justify-between px-4 py-2 rounded-lg text-sm font-bold text-brand-700 bg-brand-50 hover:bg-brand-100"
                >
                  <span className="flex items-center gap-2">
                    <MapPin size={15} />
                    {customerLoc ? `Area: ${customerLoc.area}` : 'Set Your Location / Area'}
                  </span>
                  <span className="text-xs underline">Change</span>
                </button>
                <Link
                  to="/tonight"
                  onClick={() => setOpen(false)}
                  className="block px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-brand-50 hover:text-brand-600"
                >
                  🕐 Tonight's Drops
                </Link>
                <Link
                  to="/vendor"
                  onClick={() => setOpen(false)}
                  className="block px-4 py-2 rounded-lg text-sm font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                >
                  🏪 Switch to Partner / Vendor Portal →
                </Link>
                {user ? (
                  <>
                    <Link to="/profile" onClick={() => setOpen(false)} className="block px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-brand-50 hover:text-brand-600">
                      👤 {user.name}
                    </Link>
                    <button
                      onClick={() => { logout(); navigate('/'); setOpen(false); }}
                      className="block w-full text-left px-4 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      🚪 Logout
                    </button>
                  </>
                ) : (
                  <div className="flex gap-2 px-4 pt-2">
                    <Link to="/login" onClick={() => setOpen(false)} className="btn-secondary text-sm flex-1 !py-2">Log in</Link>
                    <Link to="/signup" onClick={() => setOpen(false)} className="btn-primary text-sm flex-1 !py-2">Sign up</Link>
                  </div>
                )}
              </>
            ) : (
              <Link
                to="/"
                onClick={() => setOpen(false)}
                className="block px-4 py-2 rounded-lg text-sm font-bold text-gray-300 bg-gray-800 hover:bg-gray-700"
              >
                ← Back to Customer Store
              </Link>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
