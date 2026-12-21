import React, { useMemo, useState } from 'react';
import { Eye, Printer, Search, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatINR, getNextOrderStatus, ORDER_STATUS_META } from '../../lib/pricing';
import type { Order, OrderStatus, PaymentMethod } from '../../types/dawat';

const ORDER_TABS: { key: 'all' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'All Orders' },
  { key: 'placed', label: 'New Orders' },
  { key: 'confirmed', label: 'Accepted Orders' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready / Out for Delivery' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export const AdminOrdersSection: React.FC = () => {
  const { adminOrders, adminUpdateOrderStatus } = useStore();
  const [activeTab, setActiveTab] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adminOrders.filter((o) => {
      if (activeTab !== 'all' && o.status !== activeTab) return false;
      if (paymentFilter !== 'all' && o.paymentMethod !== paymentFilter) return false;
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.customerName.toLowerCase().includes(q) &&
        !o.customerPhone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [adminOrders, activeTab, paymentFilter, searchQuery]);

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    await adminUpdateOrderStatus(cancelTarget.id, 'cancelled', {
      cancellationReason: cancelReason.trim() || 'Cancelled by restaurant staff',
    });
    setCancelTarget(null);
    setCancelReason('');
    if (selectedOrder?.id === cancelTarget.id) setSelectedOrder(null);
  };

  return (
    <div className="space-y-5">
      {/* Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {ORDER_TABS.map((t) => {
          const count =
            t.key === 'all'
              ? adminOrders.length
              : adminOrders.filter((o) => o.status === t.key).length;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === t.key
                  ? 'bg-[#701C2C] text-white'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              {t.label} <span className="tabular-nums opacity-80">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID, customer name, or phone..."
            className="w-full rounded-lg border border-neutral-200 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          aria-label="Filter by payment method"
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as typeof paymentFilter)}
          className="rounded-lg border border-neutral-200 px-3 py-2 text-sm"
        >
          <option value="all">All Payments</option>
          <option value="cod">Cash on Delivery</option>
          <option value="upi">UPI</option>
          <option value="online">Online Gateway</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-left text-xs text-neutral-500">
                <th className="py-3 px-4 font-semibold">Order ID</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Items</th>
                <th className="py-3 px-4 font-semibold text-right">Total</th>
                <th className="py-3 px-4 font-semibold">Payment</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((order) => {
                const nextStatus = getNextOrderStatus(order.status);
                const meta = ORDER_STATUS_META[order.status];
                return (
                  <tr key={order.id} className="hover:bg-neutral-50/70">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#701C2C] whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#242424]">{order.customerName}</p>
                      <p className="text-xs text-neutral-500 tabular-nums">{order.customerPhone}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600 max-w-[200px] truncate">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatINR(order.total)}
                    </td>
                    <td className="py-3 px-4 text-xs uppercase text-neutral-700 whitespace-nowrap">
                      {order.paymentMethod} ·{' '}
                      <span
                        className={
                          order.paymentStatus === 'paid'
                            ? 'text-emerald-700 font-semibold'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded border ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {nextStatus && (
                          <button
                            type="button"
                            onClick={() => adminUpdateOrderStatus(order.id, nextStatus)}
                            className="px-2.5 py-1.5 rounded bg-[#701C2C] text-white text-[11px] font-semibold hover:bg-[#521320] cursor-pointer"
                          >
                            {order.status === 'placed'
                              ? 'Accept'
                              : `Mark ${ORDER_STATUS_META[nextStatus].shortLabel}`}
                          </button>
                        )}
                        {order.status !== 'completed' && order.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(order)}
                            className="px-2.5 py-1.5 rounded border border-rose-200 text-rose-700 text-[11px] font-semibold hover:bg-rose-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          aria-label={`View details for ${order.orderNumber}`}
                          className="p-1.5 rounded border border-neutral-200 text-neutral-600 hover:text-[#242424] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-neutral-500">
                    No orders found for the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Printable Receipt Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-4">
              <div>
                <p className="font-mono text-sm font-bold text-[#701C2C]">
                  {selectedOrder.orderNumber}
                </p>
                <p className="text-xs text-neutral-500">
                  {new Date(selectedOrder.createdAtIso).toLocaleString('en-IN')} ·{' '}
                  {selectedOrder.fulfillmentType}
                </p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close order details"
                  className="p-1.5 rounded-lg hover:bg-neutral-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-sm space-y-1">
              <p className="font-semibold text-[#242424]">{selectedOrder.customerName}</p>
              <p className="text-neutral-600 tabular-nums">{selectedOrder.customerPhone}</p>
              {selectedOrder.deliveryAddress && (
                <p className="text-neutral-600">
                  {selectedOrder.deliveryAddress}
                  {selectedOrder.landmark ? ` (${selectedOrder.landmark})` : ''}
                </p>
              )}
              {selectedOrder.notes && (
                <p className="text-xs text-[#701C2C] pt-1">Note: {selectedOrder.notes}</p>
              )}
            </div>

            <div className="border-t border-b border-neutral-200 py-3 space-y-2">
              {selectedOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between text-sm tabular-nums">
                  <div>
                    <p className="font-medium text-[#242424]">
                      {it.quantity}× {it.name}
                    </p>
                    {it.customizations.length > 0 && (
                      <p className="text-xs text-neutral-500">{it.customizations.join(' · ')}</p>
                    )}
                  </div>
                  <span>{formatINR(it.lineTotal)}</span>
                </div>
              ))}
            </div>

            <dl className="text-sm space-y-1 tabular-nums">
              <div className="flex justify-between text-neutral-600">
                <dt>Subtotal</dt>
                <dd>{formatINR(selectedOrder.subtotal)}</dd>
              </div>
              {selectedOrder.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount</dt>
                  <dd>−{formatINR(selectedOrder.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <dt>Tax</dt>
                <dd>{formatINR(selectedOrder.tax)}</dd>
              </div>
              <div className="flex justify-between text-neutral-600">
                <dt>Delivery</dt>
                <dd>{formatINR(selectedOrder.deliveryCharge)}</dd>
              </div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-neutral-200">
                <dt>Total</dt>
                <dd className="text-[#701C2C]">{formatINR(selectedOrder.total)}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 no-print pt-2">
              <select
                aria-label="Update order status"
                value={selectedOrder.status}
                onChange={(e) => {
                  const next = e.target.value as OrderStatus;
                  adminUpdateOrderStatus(selectedOrder.id, next);
                  setSelectedOrder({ ...selectedOrder, status: next });
                }}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium"
              >
                {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Update payment status"
                value={selectedOrder.paymentStatus}
                onChange={(e) => {
                  const nextPay = e.target.value as Order['paymentStatus'];
                  adminUpdateOrderStatus(selectedOrder.id, selectedOrder.status, {
                    paymentStatus: nextPay,
                  });
                  setSelectedOrder({ ...selectedOrder, paymentStatus: nextPay });
                }}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium"
              >
                <option value="pending">Payment: Pending</option>
                <option value="paid">Payment: Paid</option>
                <option value="failed">Payment: Failed</option>
                <option value="refunded">Payment: Refunded</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Reason Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setCancelTarget(null)}
        >
          <form
            onSubmit={handleConfirmCancel}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-[#242424]">
              Cancel {cancelTarget.orderNumber}
            </h3>
            <label className="block text-xs font-semibold text-neutral-700">
              Cancellation Reason
            </label>
            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Item out of stock, customer requested, delivery area closed..."
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-lg border border-neutral-200 text-xs font-semibold cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 cursor-pointer"
              >
                Confirm Cancellation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
