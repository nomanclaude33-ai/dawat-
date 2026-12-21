import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Tag,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdminOverview } from './AdminOverview';
import { AdminOrdersSection } from './AdminOrdersSection';
import {
  AdminCategoriesSection,
  AdminCouponsSection,
  AdminCustomersSection,
  AdminMenuSection,
  AdminNotificationsSection,
  AdminPaymentsSection,
  AdminReportsSection,
  AdminSettingsSection,
} from './AdminCatalogAndOps';

type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'menu'
  | 'categories'
  | 'customers'
  | 'payments'
  | 'coupons'
  | 'reports'
  | 'notifications'
  | 'settings';

const SIDEBAR_ITEMS: { key: AdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'orders', label: 'Orders', icon: ClipboardList },
  { key: 'menu', label: 'Food Menu', icon: UtensilsCrossed },
  { key: 'categories', label: 'Categories', icon: FolderTree },
  { key: 'customers', label: 'Customers', icon: Users },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'coupons', label: 'Coupons', icon: Tag },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'settings', label: 'Restaurant Settings', icon: Settings },
];

export const AdminDashboard: React.FC<{
  onBackStorefront: () => void;
  onLoggedOut: () => void;
}> = ({ onBackStorefront, onLoggedOut }) => {
  const { adminSession, notifications, signOutAll } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileSidebar, setMobileSidebar] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const currentMeta = SIDEBAR_ITEMS.find((i) => i.key === activeTab)!;

  const handleLogout = async () => {
    await signOutAll();
    onLoggedOut();
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-[#1F1B1A] text-[#F5ECE0] shrink-0 no-print">
        <div className="h-16 px-6 flex items-center border-b border-white/10">
          <span className="font-display text-xl font-bold text-[#D6A84B]">Dawat Hub</span>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Admin sidebar">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#701C2C] text-white'
                    : 'text-[#D8CFC2] hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
                {item.key === 'notifications' && unreadCount > 0 && (
                  <span className="text-[11px] font-mono bg-[#D6A84B] text-[#242424] font-bold px-1.5 py-0.5 rounded">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={onBackStorefront}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-[#D8CFC2] hover:bg-white/10 cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View Storefront</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-rose-300 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebar && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 flex"
          onClick={() => setMobileSidebar(false)}
        >
          <aside
            className="w-64 bg-[#1F1B1A] text-[#F5ECE0] flex flex-col h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <span className="font-display text-xl font-bold text-[#D6A84B]">Dawat Hub</span>
              <button
                type="button"
                onClick={() => setMobileSidebar(false)}
                aria-label="Close admin sidebar"
                className="text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileSidebar(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      activeTab === item.key ? 'bg-[#701C2C] text-white' : 'text-[#D8CFC2]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-rose-300"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-neutral-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebar(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg text-neutral-700 hover:bg-neutral-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-neutral-500 truncate">
                Admin Panel / {currentMeta.label}
              </p>
              <h1 className="text-lg font-bold text-[#242424] leading-tight truncate">
                {currentMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              aria-label={`View notifications (${unreadCount} unread)`}
              className="relative p-2 rounded-lg hover:bg-neutral-100 text-neutral-700 cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#701C2C]" />
              )}
            </button>
            <span className="hidden sm:inline text-xs font-medium text-neutral-600 truncate max-w-[180px]">
              {adminSession.email}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          {activeTab === 'dashboard' && (
            <AdminOverview onGoOrders={() => setActiveTab('orders')} />
          )}
          {activeTab === 'orders' && <AdminOrdersSection />}
          {activeTab === 'menu' && <AdminMenuSection />}
          {activeTab === 'categories' && <AdminCategoriesSection />}
          {activeTab === 'customers' && <AdminCustomersSection />}
          {activeTab === 'payments' && <AdminPaymentsSection />}
          {activeTab === 'coupons' && <AdminCouponsSection />}
          {activeTab === 'reports' && <AdminReportsSection />}
          {activeTab === 'notifications' && <AdminNotificationsSection />}
          {activeTab === 'settings' && <AdminSettingsSection />}
        </main>
      </div>
    </div>
  );
};
