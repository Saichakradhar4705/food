import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400 mt-auto pb-16 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🍽️</span>
              <span className="text-xl font-bold text-white">FoodRescue</span>
            </div>
            <p className="text-sm leading-relaxed max-w-sm">
              Rescue surplus food from your favourite local bakeries, cafes & restaurants at a fraction of the price. Save food, save money, save the planet.
            </p>
            <div className="flex gap-3 mt-6">
              <span className="text-xs bg-gray-800 px-3 py-1.5 rounded-full">🌱 10,000+ kg food rescued</span>
              <span className="text-xs bg-gray-800 px-3 py-1.5 rounded-full">🏪 50+ partner outlets</span>
            </div>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Explore</h4>
            <div className="space-y-2">
              <Link to="/tonight" className="block text-sm hover:text-white transition-colors">Tonight's Drops</Link>
              <Link to="/vendor" className="block text-sm text-emerald-400 hover:text-emerald-300 transition-colors font-semibold">🏪 Partner / Vendor Portal</Link>
              <Link to="/signup" className="block text-sm hover:text-white transition-colors">Create Account</Link>
            </div>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Info</h4>
            <div className="space-y-2">
              <a href="#" className="block text-sm hover:text-white transition-colors">How It Works</a>
              <a href="#" className="block text-sm hover:text-white transition-colors">For Businesses</a>
              <a href="#" className="block text-sm hover:text-white transition-colors">Contact Us</a>
            </div>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs">&copy; {new Date().getFullYear()} FoodRescue. All rights reserved.</p>
          <p className="text-xs flex items-center gap-1">
            Made with <Heart size={12} className="text-red-500 fill-red-500" /> in Hyderabad
          </p>
        </div>
      </div>
    </footer>
  );
}
