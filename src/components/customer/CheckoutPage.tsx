import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, CreditCard, MapPin, ShieldCheck, Smartphone, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateOrderPricing, formatINR } from '../../lib/pricing';
import type { FulfillmentType, Order, PaymentMethod } from '../../types/dawat';
import { VegIndicator } from '../common/VegIndicator';

interface CheckoutPageProps {
  initialCoupon: string;
  onBack: () => void;
  onOrderPlaced: (order: Order) => void;
  onNavigate?: (path: string) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  initialCoupon,
  onBack,
  onOrderPlaced,
  onNavigate,
}) => {
  const { cart, coupons, settings, user, profile, addresses, placeOrder, showToast } =
    useStore();

  const [customerName, setCustomerName] = useState(profile?.name || user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || user?.email || '');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState(addresses[0]?.addressLine || '');
  const [landmark, setLandmark] = useState(addresses[0]?.landmark || '');
  const [notes, setNotes] = useState('');
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const idempotencyRef = useRef(
    `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  const activeCoupon = useMemo(
    () =>
      couponCode.trim()
        ? coupons.find((c) => c.code.toUpperCase() === couponCode.trim().toUpperCase()) || null
        : null,
    [coupons, couponCode]
  );

  const pricing = useMemo(
    () =>
      calculateOrderPricing(
        cart.map((c) => ({
          unitPrice: c.unitPrice,
          customizationTotal: c.customizationTotal,
          quantity: c.quantity,
        })),
        settings,
        fulfillmentType,
        activeCoupon
      ),
    [cart, settings, fulfillmentType, activeCoupon]
  );

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#242424]">Your cart is empty</h1>
        <p className="text-sm text-[#6B6258] mt-2">
          Add dishes from our menu before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 px-6 py-3 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (fulfillmentType === 'delivery' && deliveryAddress.trim().length < 5) {
      setError('Please enter your complete delivery address.');
      return;
    }
    if (pricing.subtotal < settings.minOrderValue) {
      setError(`Minimum order value is ${formatINR(settings.minOrderValue)}.`);
      return;
    }

    setSubmitting(true);
    try {
      const { order, couponError } = await placeOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        fulfillmentType,
        deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress.trim() : undefined,
        landmark: fulfillmentType === 'delivery' ? landmark.trim() : undefined,
        notes: notes.trim() || undefined,
        couponCode: couponCode.trim() || undefined,
        paymentMethod,
        idempotencyKey: idempotencyRef.current,
      });

      if (couponError) {
        showToast(couponError, 'info');
      }

      // If customer selected online gateway, check Razorpay configuration cleanly
      if (paymentMethod === 'online') {
        try {
          const rzpRes = await fetch('/api/payments/razorpay/create-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: order.id }),
          });
          const rzpData = await rzpRes.json();
          if (!rzpRes.ok) {
            showToast(
              rzpData.error ||
                'Order placed as payment pending. Online gateway will charge once configured.',
              'info'
            );
          }
        } catch {
          // Leave order as payment pending
        }
      } else {
        showToast(`Order ${order.orderNumber} placed!`);
      }

      onOrderPlaced(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#701C2C] hover:underline mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Menu</span>
      </button>

      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#242424] mb-8">
        Checkout
      </h1>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Fulfillment Mode */}
          <section className="bg-white rounded-xl border border-[#E7DCCB] p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-[#242424] mb-4">
              How would you like your order?
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  {
                    value: 'delivery',
                    title: 'Home Delivery',
                    sub:
                      settings.deliveryAvailable
                        ? pricing.deliveryCharge === 0
                          ? 'Free delivery'
                          : `${formatINR(settings.deliveryCharge)} fee`
                        : 'Currently unavailable',
                  },
                  {
                    value: 'takeaway',
                    title: 'Takeaway Pickup',
                    sub: 'Ready in 20–30 mins · Free',
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  disabled={opt.value === 'delivery' && !settings.deliveryAvailable}
                  onClick={() => setFulfillmentType(opt.value)}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-50 ${
                    fulfillmentType === opt.value
                      ? 'border-[#701C2C] bg-[#FFF9F0]'
                      : 'border-[#E7DCCB] hover:border-[#CBBBA3]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#242424]">{opt.title}</p>
                  <p className="text-xs text-[#6B6258] mt-0.5">{opt.sub}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Customer Details */}
          <section className="bg-white rounded-xl border border-[#E7DCCB] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#242424]">
              Customer Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-semibold text-[#443C36] mb-1">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#443C36] mb-1">
                  Mobile Number *
                </label>
                <input
                  id="chk-phone"
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="chk-email" className="block text-xs font-semibold text-[#443C36] mb-1">
                Email Address (optional)
              </label>
              <input
                id="chk-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="aarav@example.com"
                className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
              />
            </div>

            {fulfillmentType === 'delivery' && (
              <div className="space-y-4 pt-2 border-t border-[#F0E6D8]">
                {addresses.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#443C36] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#701C2C]" />
                      Saved Addresses
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {addresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setDeliveryAddress(addr.addressLine);
                            setLandmark(addr.landmark || '');
                          }}
                          className="text-xs px-3 py-1.5 rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] hover:border-[#701C2C] cursor-pointer"
                        >
                          {addr.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="chk-address" className="block text-xs font-semibold text-[#443C36] mb-1">
                    Delivery Address *
                  </label>
                  <textarea
                    id="chk-address"
                    required
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Flat / House No., Building Name, Street, Area"
                    className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-landmark" className="block text-xs font-semibold text-[#443C36] mb-1">
                    Landmark
                  </label>
                  <input
                    id="chk-landmark"
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Metro Station / Opposite Park"
                    className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="chk-notes" className="block text-xs font-semibold text-[#443C36] mb-1">
                Order Notes
              </label>
              <input
                id="chk-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ring bell twice, leave at gate, extra cutlery..."
                className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
              />
            </div>
          </section>

          {/* Payment Method */}
          <section className="bg-white rounded-xl border border-[#E7DCCB] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#242424]">
              Payment Method
            </h2>
            <div className="space-y-2.5">
              {(
                [
                  {
                    id: 'cod',
                    label: 'Cash on Delivery',
                    desc: 'Pay cash or scan QR upon delivery / pickup.',
                    icon: Wallet,
                  },
                  {
                    id: 'upi',
                    label: 'UPI (GPay, PhonePe, Paytm)',
                    desc: 'Payment status stays pending until verified by our kitchen.',
                    icon: Smartphone,
                  },
                  {
                    id: 'online',
                    label: 'Online Payment (Razorpay)',
                    desc: 'Cards, Netbanking & UPI gateway (requires live Razorpay credentials).',
                    icon: CreditCard,
                  },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <label
                    key={m.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      active
                        ? 'border-[#701C2C] bg-[#FFF9F0]'
                        : 'border-[#E7DCCB] hover:border-[#CBBBA3]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={m.id}
                      checked={active}
                      onChange={() => setPaymentMethod(m.id)}
                      className="mt-1 accent-[#701C2C]"
                    />
                    <Icon className="w-5 h-5 text-[#701C2C] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-[#242424]">{m.label}</p>
                      <p className="text-xs text-[#6B6258]">{m.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-white rounded-xl border border-[#E7DCCB] p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-[#242424]">
            Final Order Summary
          </h2>

          <ul className="divide-y divide-[#F0E6D8]">
            {cart.map((item) => {
              const unit = item.unitPrice + item.customizationTotal;
              return (
                <li key={item.cartKey} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <VegIndicator isVeg={item.isVeg} />
                      <p className="text-sm font-medium text-[#242424] truncate">
                        {item.quantity}× {item.name}
                      </p>
                    </div>
                    {item.selectedCustomizations.length > 0 && (
                      <p className="text-xs text-[#6B6258] mt-0.5">
                        {item.selectedCustomizations.map((c) => c.optionLabel).join(' · ')}
                      </p>
                    )}
                  </div>
                  <span className="text-sm font-semibold text-[#242424] tabular-nums shrink-0">
                    {formatINR(unit * item.quantity)}
                  </span>
                </li>
              );
            })}
          </ul>

          {/* Inline Coupon */}
          <div className="pt-2 border-t border-[#F0E6D8]">
            <label htmlFor="chk-coupon" className="block text-xs font-semibold text-[#443C36] mb-1.5">
              Coupon Code
            </label>
            <input
              id="chk-coupon"
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="DAWAT20"
              className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
            />
            {pricing.couponError && (
              <p className="text-xs text-[#701C2C] mt-1">{pricing.couponError}</p>
            )}
          </div>

          <dl className="space-y-2 text-sm tabular-nums pt-2 border-t border-[#F0E6D8]">
            <div className="flex justify-between text-[#574F47]">
              <dt>Subtotal</dt>
              <dd>{formatINR(pricing.subtotal)}</dd>
            </div>
            {pricing.discount > 0 && (
              <div className="flex justify-between text-emerald-800">
                <dt>Discount ({pricing.couponApplied})</dt>
                <dd>−{formatINR(pricing.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-[#574F47]">
              <dt>GST ({settings.taxRatePercent}%)</dt>
              <dd>{formatINR(pricing.tax)}</dd>
            </div>
            <div className="flex justify-between text-[#574F47]">
              <dt>Delivery</dt>
              <dd>{pricing.deliveryCharge === 0 ? 'Free' : formatINR(pricing.deliveryCharge)}</dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E7DCCB] text-base font-bold text-[#242424]">
              <dt>Total Payable</dt>
              <dd className="text-[#701C2C]">{formatINR(pricing.total)}</dd>
            </div>
          </dl>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !settings.isOpen || !settings.acceptingOnlineOrders}
            className="w-full py-3.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] disabled:bg-[#CFC6BA] disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? 'Placing Order...' : `Place Order · ${formatINR(pricing.total)}`}
          </button>

          <p className="text-[11px] text-[#6B6258] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#701C2C]" />
            <span>Prices and coupons are validated securely on our server.</span>
          </p>

          <p className="text-[11px] text-[#6B6258] text-center leading-relaxed">
            By placing your order, you agree to our{' '}
            <a
              href="/terms"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/terms');
                }
              }}
              className="text-[#701C2C] hover:underline"
            >
              Terms
            </a>
            ,{' '}
            <a
              href="/privacy"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/privacy');
                }
              }}
              className="text-[#701C2C] hover:underline"
            >
              Privacy
            </a>
            ,{' '}
            <a
              href="/refund"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/refund');
                }
              }}
              className="text-[#701C2C] hover:underline"
            >
              Cancellation &amp; Refund
            </a>
            , and{' '}
            <a
              href="/shipping"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/shipping');
                }
              }}
              className="text-[#701C2C] hover:underline"
            >
              Delivery Policy
            </a>
            .
          </p>
        </aside>
      </form>
    </div>
  );
};
