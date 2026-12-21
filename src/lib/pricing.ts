import type {
  Coupon,
  FulfillmentType,
  OrderPricingBreakdown,
  OrderStatus,
  RestaurantSettings,
} from '../types/dawat';

export const CURRENCY_SYMBOL = '₹';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0;
  return `${CURRENCY_SYMBOL}${safe.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function roundMoney(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
}

export interface PriceLineInput {
  unitPrice: number;
  customizationTotal?: number;
  quantity: number;
}

export function computeCouponDiscount(
  subtotal: number,
  coupon: Coupon | null | undefined,
  nowDate: Date = new Date()
): { discount: number; error: string | null; appliedCode: string | null } {
  if (!coupon) {
    return { discount: 0, error: null, appliedCode: null };
  }
  if (!coupon.isActive) {
    return { discount: 0, error: `Coupon ${coupon.code} is no longer active.`, appliedCode: null };
  }
  if (coupon.expiresAt) {
    const expiry = new Date(coupon.expiresAt);
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < nowDate.getTime()) {
      return { discount: 0, error: `Coupon ${coupon.code} has expired.`, appliedCode: null };
    }
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      discount: 0,
      error: `Minimum order of ${formatINR(coupon.minOrderAmount)} required for ${coupon.code}.`,
      appliedCode: null,
    };
  }

  let rawDiscount = 0;
  if (coupon.discountType === 'percentage') {
    rawDiscount = (subtotal * coupon.discountValue) / 100;
    if (typeof coupon.maxDiscount === 'number' && coupon.maxDiscount > 0) {
      rawDiscount = Math.min(rawDiscount, coupon.maxDiscount);
    }
  } else {
    rawDiscount = coupon.discountValue;
  }

  const clamped = roundMoney(Math.max(0, Math.min(subtotal, rawDiscount)));
  return { discount: clamped, error: null, appliedCode: coupon.code };
}

export function calculateOrderPricing(
  lines: PriceLineInput[],
  settings: Pick<
    RestaurantSettings,
    'taxRatePercent' | 'deliveryCharge' | 'freeDeliveryThreshold'
  >,
  fulfillmentType: FulfillmentType,
  coupon?: Coupon | null,
  nowDate: Date = new Date()
): OrderPricingBreakdown {
  const subtotal = roundMoney(
    lines.reduce((sum, line) => {
      const qty = Math.max(0, Math.floor(line.quantity));
      const unit = Math.max(0, line.unitPrice) + Math.max(0, line.customizationTotal ?? 0);
      return sum + unit * qty;
    }, 0)
  );

  const couponResult = computeCouponDiscount(subtotal, coupon, nowDate);
  const discount = couponResult.discount;
  const taxableAmount = roundMoney(Math.max(0, subtotal - discount));
  const tax = roundMoney((taxableAmount * Math.max(0, settings.taxRatePercent)) / 100);

  let deliveryCharge = 0;
  if (fulfillmentType === 'delivery' && subtotal > 0) {
    const threshold = settings.freeDeliveryThreshold ?? 0;
    deliveryCharge =
      threshold > 0 && subtotal >= threshold ? 0 : roundMoney(Math.max(0, settings.deliveryCharge));
  }

  const total = roundMoney(taxableAmount + tax + deliveryCharge);

  return {
    subtotal,
    discount,
    taxableAmount,
    tax,
    deliveryCharge,
    total,
    couponApplied: couponResult.appliedCode,
    couponError: couponResult.error,
  };
}

export const ORDER_FLOW: OrderStatus[] = ['placed', 'confirmed', 'preparing', 'ready', 'completed'];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; shortLabel: string; adminTab: string; badgeClass: string }
> = {
  placed: {
    label: 'Order Placed',
    shortLabel: 'Placed',
    adminTab: 'New Orders',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  confirmed: {
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    adminTab: 'Accepted Orders',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  preparing: {
    label: 'Preparing',
    shortLabel: 'Preparing',
    adminTab: 'Preparing',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  ready: {
    label: 'Ready / Out for Delivery',
    shortLabel: 'Ready / OOD',
    adminTab: 'Ready / Out for Delivery',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  completed: {
    label: 'Delivered / Completed',
    shortLabel: 'Completed',
    adminTab: 'Completed',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    adminTab: 'Cancelled',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export function getNextOrderStatus(current: OrderStatus): OrderStatus | null {
  const idx = ORDER_FLOW.indexOf(current);
  if (idx === -1 || idx >= ORDER_FLOW.length - 1) return null;
  return ORDER_FLOW[idx + 1];
}

export function canCustomerCancel(status: OrderStatus): boolean {
  return status === 'placed' || status === 'confirmed';
}

export function normalizePhoneDigits(phone: string): string {
  return (phone || '').replace(/\D/g, '').slice(-10);
}

export function generateOrderNumber(now: Date = new Date(), randomSuffix?: string): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = (randomSuffix ?? Math.random().toString(36).slice(2, 6)).toUpperCase();
  return `DH-${y}${m}${d}-${suffix}`;
}
