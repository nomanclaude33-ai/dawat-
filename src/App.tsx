/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { Component, useCallback, useEffect, useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import type { FoodItem } from './types/dawat';
import { Navbar, type CustomerRoute } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { HomePage } from './components/customer/HomePage';
import { MenuPage } from './components/customer/MenuPage';
import { FoodDetailModal } from './components/customer/FoodDetailModal';
import { CartDrawer } from './components/customer/CartDrawer';
import { CheckoutPage } from './components/customer/CheckoutPage';
import { OrdersPage } from './components/customer/OrdersPage';
import { AboutPage, ContactPage } from './components/customer/AboutContactPages';
import { PolicyPage } from './components/customer/PolicyPages';
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Uncaught UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9F0] flex items-center justify-center p-6 text-center">
          <div className="max-w-md bg-white border border-[#E7DCCB] rounded-2xl p-8 space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#701C2C]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#6B6258]">
              Please refresh the page to continue ordering from Dawat Hub.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#701C2C] text-white text-sm font-semibold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ToastBanner: React.FC = () => {
  const { toast, clearToast } = useStore();
  if (!toast) return null;

  const styles =
    toast.type === 'error'
      ? 'bg-rose-900 text-white border-rose-700'
      : toast.type === 'info'
      ? 'bg-[#242424] text-[#FFF9F0] border-[#4A433C]'
      : 'bg-[#701C2C] text-[#FFF9F0] border-[#D6A84B]/60';

  const Icon =
    toast.type === 'error' ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 left-5 z-[60] max-w-sm rounded-xl border px-4 py-3 shadow-xl flex items-center gap-3 animate-soft-rise no-print ${styles}`}
    >
      <Icon className="w-4 h-4 text-[#D6A84B] shrink-0" />
      <p className="text-xs sm:text-sm font-medium">{toast.message}</p>
      <button
        type="button"
        onClick={clearToast}
        aria-label="Dismiss notification"
        className="ml-1 opacity-70 hover:opacity-100 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

const AppShell: React.FC = () => {
  const { adminSession, addToCart } = useStore();
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [detailItem, setDetailItem] = useState<FoodItem | null>(null);
  const [checkoutCoupon, setCheckoutCoupon] = useState<string>('');

  const navigate = useCallback((to: string) => {
    const clean = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setPathname(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const handleQuickAdd = useCallback(
    (item: FoodItem, qty: number) => {
      const base =
        typeof item.discountPrice === 'number' && item.discountPrice > 0
          ? item.discountPrice
          : item.price;
      addToCart({
        cartKey: `${item.id}::default::`,
        itemId: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        isVeg: item.isVeg,
        unitPrice: base,
        customizationTotal: 0,
        selectedCustomizations: [],
        specialInstructions: '',
        quantity: qty,
      });
    },
    [addToCart]
  );

  // Admin routes are completely separate from customer storefront
  if (pathname === '/admin/login') {
    return (
      <>
        <AdminLoginPage
          onSuccess={() => navigate('/admin')}
          onBackHome={() => navigate('/')}
        />
        <ToastBanner />
      </>
    );
  }

  if (pathname.startsWith('/admin')) {
    if (!adminSession.isAuthenticated) {
      return (
        <>
          <AdminLoginPage
            onSuccess={() => navigate('/admin')}
            onBackHome={() => navigate('/')}
          />
          <ToastBanner />
        </>
      );
    }
    return (
      <>
        <AdminDashboard
          onBackStorefront={() => navigate('/')}
          onLoggedOut={() => navigate('/admin/login')}
        />
        <ToastBanner />
      </>
    );
  }

  const activeRoute: CustomerRoute =
    pathname === '/menu'
      ? 'menu'
      : pathname === '/about'
      ? 'about'
      : pathname === '/contact'
      ? 'contact'
      : pathname === '/orders'
      ? 'orders'
      : pathname === '/checkout'
      ? 'checkout'
      : pathname === '/terms' || pathname === '/terms-and-conditions'
      ? 'terms'
      : pathname === '/privacy' || pathname === '/privacy-policy'
      ? 'privacy'
      : pathname === '/refund' ||
        pathname === '/refund-policy' ||
        pathname === '/cancellation-and-refund'
      ? 'refund'
      : pathname === '/shipping' ||
        pathname === '/shipping-policy' ||
        pathname === '/delivery-policy'
      ? 'shipping'
      : 'home';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F0] text-[#242424]">
      <Navbar activeRoute={activeRoute} onNavigate={navigate} />

      <main className="flex-1">
        {activeRoute === 'home' && (
          <HomePage
            onNavigate={navigate}
            onSelectCategory={setSelectedCategory}
            onOpenDetails={setDetailItem}
            onQuickAdd={handleQuickAdd}
          />
        )}
        {activeRoute === 'menu' && (
          <MenuPage
            initialCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onOpenDetails={setDetailItem}
            onQuickAdd={handleQuickAdd}
          />
        )}
        {activeRoute === 'checkout' && (
          <CheckoutPage
            initialCoupon={checkoutCoupon}
            onBack={() => navigate('/menu')}
            onOrderPlaced={() => navigate('/orders')}
            onNavigate={navigate}
          />
        )}
        {activeRoute === 'orders' && <OrdersPage />}
        {activeRoute === 'about' && <AboutPage onNavigate={navigate} />}
        {activeRoute === 'contact' && <ContactPage />}
        {(activeRoute === 'terms' ||
          activeRoute === 'privacy' ||
          activeRoute === 'refund' ||
          activeRoute === 'shipping') && (
          <PolicyPage type={activeRoute} onNavigate={navigate} />
        )}
      </main>

      <Footer onNavigate={navigate} />

      <FoodDetailModal item={detailItem} onClose={() => setDetailItem(null)} />

      <CartDrawer
        onBrowseMenu={() => navigate('/menu')}
        onCheckout={(couponCode) => {
          setCheckoutCoupon(couponCode);
          navigate('/checkout');
        }}
      />

      <ToastBanner />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
