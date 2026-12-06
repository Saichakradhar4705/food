import { Link, useLocation } from 'react-router-dom';
import { Home, Zap, ShoppingCart, Store, User } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';

export default function MobileBottomNav() {
  const location = useLocation();
  const { cartCount, setIsCartOpen } = useCart();
  const { user } = useAuth();

  const path = location.pathname;
  const isVendorPortal = path.startsWith('/vendor');

  if (isVendorPortal) {
    return (
      <nav
        aria-label="Mobile vendor navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-gray-900/95 backdrop-blur-lg border-t border-gray-800 px-4 py-2 flex items-center justify-around text-xs"
      >
        <Link
          to="/vendor"
          className="flex flex-col items-center gap-1 text-emerald-400 font-bold"
        >
          <Store size={19} />
          <span>Vendor Portal</span>
        </Link>
        <Link
          to="/tonight"
          className="flex flex-col items-center gap-1 text-gray-300 hover:text-white font-semibold"
        >
          <Zap size={19} />
          <span>Customer App</span>
        </Link>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Mobile app navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-lg border-t border-gray-200 px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
    >
      <Link
        to="/"
        className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
          path === '/' ? 'text-brand-600' : 'text-gray-500 hover:text-gray-800'
        }`}
      >
        <Home size={19} />
        <span>Home</span>
      </Link>

      <Link
        to="/tonight"
        className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
          path === '/tonight' || path.startsWith('/bag') ? 'text-brand-600' : 'text-gray-500 hover:text-gray-800'
        }`}
      >
        <Zap size={19} />
        <span>Drops</span>
      </Link>

      <button
        type="button"
        onClick={() => setIsCartOpen(true)}
        className="relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold text-gray-600 hover:text-brand-600"
      >
        <div className="relative">
          <ShoppingCart size={19} />
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -right-2 bg-brand-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </div>
        <span>Cart</span>
      </button>

      <Link
        to="/vendor"
        className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
      >
        <Store size={19} />
        <span>Vendor</span>
      </Link>

      <Link
        to={user ? '/profile' : '/login'}
        className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
          path === '/profile' || path === '/login' ? 'text-brand-600' : 'text-gray-500 hover:text-gray-800'
        }`}
      >
        <User size={19} />
        <span>{user ? 'Account' : 'Sign In'}</span>
      </Link>
    </nav>
  );
}
