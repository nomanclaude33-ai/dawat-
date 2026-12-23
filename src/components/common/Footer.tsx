import React from 'react';
import { Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { settings } = useStore();

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="bg-[#242424] text-[#F5ECE0] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#D6A84B]">
              {settings.restaurantName}
            </h3>
            <p className="text-sm text-[#D8CFC2] leading-relaxed max-w-xs">
              {settings.tagline}
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#FFFFFF]">Explore</h4>
            <ul className="space-y-2.5 text-sm text-[#D8CFC2]">
              <li>
                <a href="/" onClick={(e) => go(e, '/')} className="hover:text-[#D6A84B] transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="/menu" onClick={(e) => go(e, '/menu')} className="hover:text-[#D6A84B] transition-colors">
                  Full Menu
                </a>
              </li>
              <li>
                <a href="/orders" onClick={(e) => go(e, '/orders')} className="hover:text-[#D6A84B] transition-colors">
                  Track My Order
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => go(e, '/about')} className="hover:text-[#D6A84B] transition-colors">
                  Our Story
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-[#D6A84B] transition-colors">
                  Contact & Catering
                </a>
              </li>
            </ul>
          </div>

          {/* Policies (Razorpay / Compliance) */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#FFFFFF]">Policies</h4>
            <ul className="space-y-2.5 text-sm text-[#D8CFC2]">
              <li>
                <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-[#D6A84B] transition-colors">
                  Terms &amp; Conditions
                </a>
              </li>
              <li>
                <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-[#D6A84B] transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/refund" onClick={(e) => go(e, '/refund')} className="hover:text-[#D6A84B] transition-colors">
                  Cancellation &amp; Refund
                </a>
              </li>
              <li>
                <a href="/shipping" onClick={(e) => go(e, '/shipping')} className="hover:text-[#D6A84B] transition-colors">
                  Shipping &amp; Delivery
                </a>
              </li>
            </ul>
          </div>

          {/* Hours */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#FFFFFF]">Opening Hours</h4>
            <div className="flex items-start gap-2.5 text-sm text-[#D8CFC2]">
              <Clock className="w-4 h-4 text-[#D6A84B] mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p>{settings.openingHours}</p>
                <p className="text-xs text-[#B5ABA0]">Dine-In · Takeaway · Doorstep Delivery</p>
              </div>
            </div>
            <p className="text-xs text-[#D6A84B] pt-2">
              {settings.isOpen && settings.acceptingOnlineOrders
                ? 'Currently accepting online orders'
                : 'Online ordering paused temporarily'}
            </p>
          </div>

          {/* Contact */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#FFFFFF]">Contact Us</h4>
            <div className="space-y-2.5 text-sm text-[#D8CFC2]">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D6A84B] mt-0.5 shrink-0" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D6A84B] shrink-0" />
                <span className="tabular-nums">{settings.phone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D6A84B] shrink-0" />
                <span>{settings.email}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#3A342F] mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B5ABA0]">
          <p>© {new Date().getFullYear()} {settings.restaurantName}. All rights reserved.</p>
          <a
            href="/admin/login"
            onClick={(e) => go(e, '/admin/login')}
            className="inline-flex items-center gap-1.5 text-[#D8CFC2] hover:text-[#D6A84B] transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Staff Admin Portal</span>
          </a>
        </div>
      </div>
    </footer>
  );
};
