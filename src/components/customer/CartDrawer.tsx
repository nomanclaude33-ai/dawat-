import React, { useMemo, useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateOrderPricing, formatINR } from '../../lib/pricing';
import { SafeImage } from '../common/SafeImage';
import { VegIndicator } from '../common/VegIndicator';

interface CartDrawerProps {
  onCheckout: (couponCode: string) => void;
  onBrowseMenu: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onCheckout, onBrowseMenu }) => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    coupons,
    settings,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const [localCouponMsg, setLocalCouponMsg] = useState<string | null>(null);

  const activeCoupon = useMemo(
    () =>
      appliedCode
        ? coupons.find((c) => c.code.toUpperCase() === appliedCode.toUpperCase()) || null
        : null,
    [coupons, appliedCode]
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
        'delivery',
        activeCoupon
      ),
    [cart, settings, activeCoupon]
  );

  if (!cartOpen) return null;

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = (codeToApply ?? couponInput).trim().toUpperCase();
    if (!code) {
      setAppliedCode('');
      setLocalCouponMsg(null);
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setAppliedCode('');
      setLocalCouponMsg(`Coupon "${code}" is not valid.`);
      return;
    }
    setCouponInput(code);
    setAppliedCode(code);
    setLocalCouponMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={() => setCartOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="w-full max-w-md bg-[#FFF9F0] h-full flex flex-col shadow-2xl animate-soft-rise"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E7DCCB] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#701C2C]" />
            <h2 className="font-display text-xl font-bold text-[#242424]">Your Cart</h2>
            <span className="text-xs text-[#6B6258] tabular-nums">
              ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping cart"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#443C36] hover:bg-[#F5ECE0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-12 h-12 text-[#CBBBA3] mb-3" strokeWidth={1.3} />
              <h3 className="font-display text-lg font-semibold text-[#242424]">
                Your plate is empty
              </h3>
              <p className="text-sm text-[#6B6258] mt-1 max-w-xs">
                Explore our slow-cooked biryanis, smoky starters, and wood-fired pizzas.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  onBrowseMenu();
                }}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {cart.map((item) => {
                  const unitTotal = item.unitPrice + item.customizationTotal;
                  return (
                    <li
                      key={item.cartKey}
                      className="bg-white border border-[#E7DCCB] rounded-xl p-3 flex gap-3"
                    >
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-[#F5ECE0]">
                        <SafeImage src={item.imageUrl} alt={item.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <VegIndicator isVeg={item.isVeg} />
                            <h3 className="text-sm font-semibold text-[#242424] truncate">
                              {item.name}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.cartKey)}
                            aria-label={`Remove ${item.name}`}
                            className="text-[#8A7F73] hover:text-[#701C2C] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {item.selectedCustomizations.length > 0 && (
                          <p className="text-xs text-[#6B6258] mt-0.5 line-clamp-1">
                            {item.selectedCustomizations.map((c) => c.optionLabel).join(' · ')}
                          </p>
                        )}
                        {item.specialInstructions && (
                          <p className="text-xs text-[#701C2C] mt-0.5 line-clamp-1">
                            Note: {item.specialInstructions}
                          </p>
                        )}

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#E7DCCB] rounded-md bg-[#FFF9F0]">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.cartKey, -1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="w-7 h-7 flex items-center justify-center text-[#242424] hover:text-[#701C2C] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.cartKey, 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="w-7 h-7 flex items-center justify-center text-[#242424] hover:text-[#701C2C] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-sm font-semibold text-[#242424] tabular-nums">
                            {formatINR(unitTotal * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Coupon box */}
              <div className="pt-3 border-t border-[#E7DCCB] space-y-2.5">
                <label
                  htmlFor="cart-coupon-input"
                  className="text-xs font-semibold text-[#443C36] flex items-center gap-1.5"
                >
                  <Tag className="w-3.5 h-3.5 text-[#701C2C]" />
                  Apply Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="cart-coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="e.g. DAWAT20"
                    className="flex-1 rounded-lg border border-[#E7DCCB] bg-white px-3 py-2 text-sm font-mono uppercase text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="px-4 py-2 rounded-lg border border-[#701C2C] text-[#701C2C] text-xs font-semibold hover:bg-[#701C2C] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Apply
                  </button>
                </div>

                {localCouponMsg && (
                  <p className="text-xs text-[#701C2C]">{localCouponMsg}</p>
                )}
                {pricing.couponError && (
                  <p className="text-xs text-[#701C2C]">{pricing.couponError}</p>
                )}
                {pricing.couponApplied && (
                  <div className="flex items-center justify-between text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                    <span>
                      Applied <strong>{pricing.couponApplied}</strong> (−{formatINR(pricing.discount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCode('');
                        setCouponInput('');
                      }}
                      className="underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {coupons
                    .filter((c) => c.isActive)
                    .slice(0, 3)
                    .map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => handleApplyCoupon(cp.code)}
                        className="text-[11px] font-mono text-[#701C2C] underline decoration-[#D6A84B] underline-offset-2 hover:text-[#521320] cursor-pointer"
                      >
                        {cp.code}
                      </button>
                    ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Summary footer */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-[#E7DCCB] bg-white space-y-3">
            <dl className="space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-[#574F47]">
                <dt>Subtotal</dt>
                <dd>{formatINR(pricing.subtotal)}</dd>
              </div>
              {pricing.discount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <dt>Coupon Discount</dt>
                  <dd>−{formatINR(pricing.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#574F47]">
                <dt>Taxes ({settings.taxRatePercent}% GST)</dt>
                <dd>{formatINR(pricing.tax)}</dd>
              </div>
              <div className="flex justify-between text-[#574F47]">
                <dt>Delivery Charges</dt>
                <dd>
                  {pricing.deliveryCharge === 0 ? 'Free' : formatINR(pricing.deliveryCharge)}
                </dd>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-[#EFE5D8] text-base font-bold text-[#242424]">
                <dt>Total</dt>
                <dd className="text-[#701C2C]">{formatINR(pricing.total)}</dd>
              </div>
            </dl>

            {settings.freeDeliveryThreshold > 0 && pricing.subtotal < settings.freeDeliveryThreshold && (
              <p className="text-xs text-[#6B6258]">
                Add {formatINR(settings.freeDeliveryThreshold - pricing.subtotal)} more for free delivery.
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                onCheckout(pricing.couponApplied || '');
              }}
              className="w-full py-3 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] transition-colors cursor-pointer"
            >
              Proceed to Checkout · {formatINR(pricing.total)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
