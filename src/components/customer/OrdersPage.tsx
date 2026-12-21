import React, { useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  canCustomerCancel,
  formatINR,
  ORDER_STATUS_META,
} from '../../lib/pricing';
import type { Order } from '../../types/dawat';
import { OrderTracker } from './OrderTracker';

export const OrdersPage: React.FC = () => {
  const {
    user,
    profile,
    addresses,
    customerOrders,
    lastPlacedOrder,
    signInCustomer,
    signOutAll,
    updateCustomerProfile,
    saveCustomerAddress,
    deleteCustomerAddress,
    reorderFromOrder,
    cancelCustomerOrder,
  } = useStore();

  const [tab, setTab] = useState<'track' | 'history' | 'profile'>('track');

  // Tracking form state
  const [orderNumber, setOrderNumber] = useState(lastPlacedOrder?.orderNumber || '');
  const [trackPhone, setTrackPhone] = useState(lastPlacedOrder?.customerPhone || '');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(lastPlacedOrder);
  const [trackError, setTrackError] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);

  // Profile form state
  const [profName, setProfName] = useState(profile?.name || user?.displayName || '');
  const [profPhone, setProfPhone] = useState(profile?.phone || '');

  // New address state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine, setAddrLine] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackingLoading(true);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: orderNumber.trim().toUpperCase(),
          phone: trackPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || 'Order not found.');
        setTrackedOrder(null);
      } else {
        setTrackedOrder(data.order);
      }
    } catch {
      setTrackError('Unable to check order status right now.');
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addrLine.trim().length < 5) return;
    await saveCustomerAddress({
      label: addrLabel.trim() || 'Home',
      addressLine: addrLine.trim(),
      landmark: addrLandmark.trim(),
      isDefault: addresses.length === 0,
    });
    setAddrLine('');
    setAddrLandmark('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      {/* Header & Account Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#701C2C] mb-1">Live Fulfillment</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#242424]">
            My Orders & Account
          </h1>
        </div>

        {user ? (
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-[#242424]">{profile?.name || user.displayName}</p>
              <p className="text-xs text-[#6B6258]">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={signOutAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E7DCCB] text-xs font-semibold text-[#443C36] hover:border-[#701C2C] hover:text-[#701C2C] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={signInCustomer}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <UserIcon className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F5ECE0] rounded-lg w-fit">
        {(
          [
            { key: 'track', label: 'Track Order' },
            { key: 'history', label: `Order History (${customerOrders.length})` },
            { key: 'profile', label: 'Profile & Addresses' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              tab === t.key
                ? 'bg-white text-[#701C2C] shadow-sm'
                : 'text-[#574F47] hover:text-[#242424]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Track Order Tab */}
      {tab === 'track' && (
        <div className="space-y-6">
          <form
            onSubmit={handleTrack}
            className="bg-white rounded-xl border border-[#E7DCCB] p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-[#242424]">
              Check Order Status
            </h2>
            <p className="text-xs text-[#6B6258]">
              Enter your unique Order ID and registered mobile number to see live kitchen progress.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="Order ID (e.g. DH-20261221-8A4F)"
                aria-label="Order ID"
                className="sm:col-span-5 rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
              />
              <input
                type="tel"
                required
                value={trackPhone}
                onChange={(e) => setTrackPhone(e.target.value)}
                placeholder="Registered phone number"
                aria-label="Registered phone number"
                className="sm:col-span-4 rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
              />
              <button
                type="submit"
                disabled={trackingLoading}
                className="sm:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{trackingLoading ? 'Checking...' : 'Track'}</span>
              </button>
            </div>
            {trackError && <p className="text-xs text-[#701C2C]">{trackError}</p>}
          </form>

          {trackedOrder && (
            <div className="bg-white rounded-2xl border border-[#E7DCCB] p-6 sm:p-8 space-y-6 animate-soft-rise">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F0E6D8]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-emerald-800 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{ORDER_STATUS_META[trackedOrder.status].label}</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#242424]">
                    Order <span className="font-mono text-[#701C2C]">{trackedOrder.orderNumber}</span>
                  </h3>
                  <p className="text-xs text-[#6B6258] tabular-nums">
                    {new Date(trackedOrder.createdAtIso).toLocaleString('en-IN')} ·{' '}
                    {trackedOrder.fulfillmentType === 'delivery' ? 'Delivery' : 'Takeaway'} ·{' '}
                    Payment: {trackedOrder.paymentMethod.toUpperCase()} ({trackedOrder.paymentStatus})
                  </p>
                </div>

                <div className="text-right tabular-nums">
                  <p className="text-xs text-[#6B6258]">Total Amount</p>
                  <p className="text-2xl font-bold text-[#701C2C]">
                    {formatINR(trackedOrder.total)}
                  </p>
                </div>
              </div>

              <OrderTracker
                status={trackedOrder.status}
                cancellationReason={trackedOrder.cancellationReason}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#F0E6D8]">
                <div>
                  <h4 className="text-sm font-semibold text-[#242424] mb-2">Ordered Items</h4>
                  <ul className="space-y-1.5 text-sm text-[#443C36]">
                    {trackedOrder.items.map((line, i) => (
                      <li key={i} className="flex justify-between gap-3 tabular-nums">
                        <span>
                          {line.quantity}× {line.name}
                        </span>
                        <span className="font-medium">{formatINR(line.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1.5 text-sm text-[#443C36]">
                  <h4 className="text-sm font-semibold text-[#242424] mb-2">Delivery Details</h4>
                  <p>{trackedOrder.customerName} · {trackedOrder.customerPhone}</p>
                  {trackedOrder.deliveryAddress && (
                    <p className="text-[#6B6258]">
                      {trackedOrder.deliveryAddress}
                      {trackedOrder.landmark ? ` (${trackedOrder.landmark})` : ''}
                    </p>
                  )}
                  {trackedOrder.notes && (
                    <p className="text-xs text-[#701C2C]">Note: {trackedOrder.notes}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => reorderFromOrder(trackedOrder)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-xs font-semibold hover:bg-[#521320] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reorder Items</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* History Tab */}
      {tab === 'history' && (
        <div className="space-y-4">
          {!user ? (
            <div className="bg-white rounded-xl border border-[#E7DCCB] p-10 text-center">
              <h3 className="font-display text-xl font-semibold text-[#242424]">
                Sign in to view your past orders
              </h3>
              <p className="text-sm text-[#6B6258] mt-1">
                Access your full order history, saved addresses, and one-click reordering.
              </p>
              <button
                type="button"
                onClick={signInCustomer}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          ) : customerOrders.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#E7DCCB] p-10 text-center">
              <p className="text-sm text-[#6B6258]">You haven’t placed any orders under this account yet.</p>
            </div>
          ) : (
            customerOrders.map((order) => (
              <article
                key={order.id}
                className="bg-white rounded-xl border border-[#E7DCCB] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#701C2C]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#6B6258] tabular-nums">
                      {new Date(order.createdAtIso).toLocaleString('en-IN')} ·{' '}
                      {ORDER_STATUS_META[order.status].label}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-[#242424] tabular-nums">
                      {formatINR(order.total)}
                    </span>
                    <button
                      type="button"
                      onClick={() => reorderFromOrder(order)}
                      className="px-3 py-1.5 rounded-lg bg-[#FFF9F0] border border-[#701C2C] text-[#701C2C] text-xs font-semibold hover:bg-[#701C2C] hover:text-white transition-colors cursor-pointer"
                    >
                      Reorder
                    </button>
                    {canCustomerCancel(order.status) && (
                      <button
                        type="button"
                        onClick={() =>
                          cancelCustomerOrder(order.id, 'Cancelled by customer')
                        }
                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
                <OrderTracker status={order.status} cancellationReason={order.cancellationReason} />
              </article>
            ))
          )}
        </div>
      )}

      {/* Profile & Saved Addresses Tab */}
      {tab === 'profile' && (
        <div className="space-y-6">
          {!user ? (
            <div className="bg-white rounded-xl border border-[#E7DCCB] p-10 text-center">
              <h3 className="font-display text-xl font-semibold text-[#242424]">
                Manage your Dawat Hub profile
              </h3>
              <p className="text-sm text-[#6B6258] mt-1">
                Sign in with Google to save delivery addresses for faster checkout.
              </p>
              <button
                type="button"
                onClick={signInCustomer}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateCustomerProfile({ name: profName, phone: profPhone });
                }}
                className="bg-white rounded-xl border border-[#E7DCCB] p-5 space-y-4"
              >
                <h2 className="font-display text-lg font-semibold text-[#242424]">
                  Account Details
                </h2>
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-semibold text-[#443C36] mb-1">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#443C36] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-xs font-semibold hover:bg-[#521320] cursor-pointer"
                >
                  Save Profile
                </button>
              </form>

              <div className="bg-white rounded-xl border border-[#E7DCCB] p-5 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#242424] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#701C2C]" />
                  <span>Saved Delivery Addresses</span>
                </h2>
                <ul className="space-y-2">
                  {addresses.map((addr) => (
                    <li
                      key={addr.id}
                      className="flex items-start justify-between gap-2 p-3 rounded-lg bg-[#FFF9F0] border border-[#E7DCCB] text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#242424]">{addr.label}</p>
                        <p className="text-[#574F47]">{addr.addressLine}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCustomerAddress(addr.id)}
                        aria-label={`Delete ${addr.label} address`}
                        className="text-[#8A7F73] hover:text-[#701C2C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>

                <form onSubmit={handleSaveAddress} className="space-y-2.5 pt-2 border-t border-[#F0E6D8]">
                  <input
                    type="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home, Office)"
                    className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={addrLine}
                    onChange={(e) => setAddrLine(e.target.value)}
                    placeholder="Full street address"
                    className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={addrLandmark}
                    onChange={(e) => setAddrLandmark(e.target.value)}
                    placeholder="Landmark (optional)"
                    className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-xs font-semibold hover:bg-[#521320] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Address</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
