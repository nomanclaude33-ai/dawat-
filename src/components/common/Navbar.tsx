import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export type CustomerRoute =
  | 'home'
  | 'menu'
  | 'about'
  | 'contact'
  | 'orders'
  | 'checkout'
  | 'terms'
  | 'privacy'
  | 'refund'
  | 'shipping';

interface NavbarProps {
  activeRoute: CustomerRoute;
  onNavigate: (route: string) => void;
}

const NAV_ITEMS: { key: CustomerRoute; label: string; href: string }[] = [
  { key: 'home', label: 'Home', href: '/' },
  { key: 'menu', label: 'Menu', href: '/menu' },
  { key: 'about', label: 'About Us', href: '/about' },
  { key: 'contact', label: 'Contact', href: '/contact' },
  { key: 'orders', label: 'My Orders', href: '/orders' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeRoute, onNavigate }) => {
  const { cartCount, setCartOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(href);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFF9F0]/95 backdrop-blur-md border-b border-[#E7DCCB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="font-display text-2xl font-bold tracking-tight text-[#701C2C] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A84B] rounded"
        >
          Dawat Hub
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#242424]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.key;
            return (
              <a
                key={item.key}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#701C2C] ${
                  isActive ? 'text-[#701C2C] font-semibold' : 'text-[#443C36]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#D6A84B] rounded-full"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Primary Cart / Order action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-medium hover:bg-[#521320] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A84B] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Cart</span>
            <span className="tabular-nums font-mono text-xs bg-[#D6A84B] text-[#242424] font-semibold px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#242424] hover:bg-[#F5ECE0] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down nav */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E7DCCB] bg-[#FFF9F0] px-4 py-3 space-y-1 animate-soft-rise"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.key;
            return (
              <a
                key={item.key}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#701C2C] text-[#FFF9F0]'
                    : 'text-[#242424] hover:bg-[#F5ECE0]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <a
            href="/admin/login"
            onClick={(e) => handleLink(e, '/admin/login')}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#701C2C] hover:bg-[#F5ECE0]"
          >
            Admin Portal
          </a>
        </nav>
      )}
    </header>
  );
};
