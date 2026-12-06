import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Landing from './pages/Landing';
import Tonight from './pages/Tonight';
import BagDetail from './pages/BagDetail';
import RestaurantDetail from './pages/RestaurantDetail';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Profile from './pages/Profile';
import OrderConfirmation from './pages/OrderConfirmation';
import VendorPortal from './pages/VendorPortal';
import Checkout from './pages/Checkout';
import CartDrawer from './components/CartDrawer';
import LocationModal from './components/LocationModal';
import MobileBottomNav from './components/MobileBottomNav';
import InstallAppBanner from './components/InstallAppBanner';
import { CartProvider } from './contexts/CartContext';
import { LocationProvider } from './contexts/LocationContext';

export default function App() {
  return (
    <LocationProvider>
      <CartProvider>
        <div className="min-h-screen flex flex-col">
          <InstallAppBanner />
          <Navbar />
          <CartDrawer />
          <LocationModal />
          <main className="flex-1 pb-16 md:pb-0">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/tonight" element={<Tonight />} />
              <Route path="/bag/:id" element={<BagDetail />} />
              <Route path="/restaurant/:id" element={<RestaurantDetail />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/payment" element={<Checkout />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/order/:id" element={<OrderConfirmation />} />
              <Route path="/vendor" element={<VendorPortal />} />
            </Routes>
          </main>
          <Footer />
          <MobileBottomNav />
        </div>
      </CartProvider>
    </LocationProvider>
  );
}
