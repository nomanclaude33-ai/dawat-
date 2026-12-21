import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderPricing,
  canCustomerCancel,
  computeCouponDiscount,
  generateOrderNumber,
  getNextOrderStatus,
  normalizePhoneDigits,
} from './pricing';
import type { Coupon } from '../types/dawat';

const baseSettings = {
  taxRatePercent: 5,
  deliveryCharge: 49,
  freeDeliveryThreshold: 699,
};

const percentCoupon: Coupon = {
  id: 'c1',
  code: 'DAWAT20',
  description: '20% off',
  discountType: 'percentage',
  discountValue: 20,
  minOrderAmount: 400,
  maxDiscount: 150,
  expiresAt: '2099-12-31T23:59:59Z',
  isActive: true,
};

const flatCoupon: Coupon = {
  id: 'c2',
  code: 'FEAST100',
  description: 'Flat 100 off',
  discountType: 'fixed',
  discountValue: 100,
  minOrderAmount: 500,
  isActive: true,
};

test('calculates subtotal, GST tax, and delivery fee below threshold', () => {
  const res = calculateOrderPricing(
    [{ unitPrice: 300, customizationTotal: 40, quantity: 1 }],
    baseSettings,
    'delivery'
  );
  assert.equal(res.subtotal, 340);
  assert.equal(res.discount, 0);
  assert.equal(res.tax, 17);
  assert.equal(res.deliveryCharge, 49);
  assert.equal(res.total, 406);
});

test('waives delivery fee when subtotal meets free delivery threshold or takeaway', () => {
  const delivery = calculateOrderPricing(
    [{ unitPrice: 350, quantity: 2 }],
    baseSettings,
    'delivery'
  );
  assert.equal(delivery.deliveryCharge, 0);
  assert.equal(delivery.total, 735);

  const takeaway = calculateOrderPricing(
    [{ unitPrice: 200, quantity: 1 }],
    baseSettings,
    'takeaway'
  );
  assert.equal(takeaway.deliveryCharge, 0);
  assert.equal(takeaway.total, 210);
});

test('caps percentage coupon discount at maxDiscount and enforces minimum order', () => {
  const capped = computeCouponDiscount(1000, percentCoupon);
  assert.equal(capped.discount, 150);
  assert.equal(capped.appliedCode, 'DAWAT20');
  assert.equal(capped.error, null);

  const belowMin = computeCouponDiscount(300, percentCoupon);
  assert.equal(belowMin.discount, 0);
  assert.equal(belowMin.appliedCode, null);
  assert.ok(belowMin.error?.includes('Minimum order'));
});

test('rejects expired and inactive coupons', () => {
  const expired = computeCouponDiscount(600, {
    ...flatCoupon,
    expiresAt: '2020-01-01T00:00:00Z',
  });
  assert.equal(expired.discount, 0);
  assert.ok(expired.error?.includes('expired'));

  const inactive = computeCouponDiscount(600, { ...flatCoupon, isActive: false });
  assert.equal(inactive.discount, 0);
  assert.ok(inactive.error?.includes('no longer active'));
});

test('advances order status flow sequentially and restricts customer cancellation', () => {
  assert.equal(getNextOrderStatus('placed'), 'confirmed');
  assert.equal(getNextOrderStatus('confirmed'), 'preparing');
  assert.equal(getNextOrderStatus('preparing'), 'ready');
  assert.equal(getNextOrderStatus('ready'), 'completed');
  assert.equal(getNextOrderStatus('completed'), null);
  assert.equal(getNextOrderStatus('cancelled'), null);

  assert.equal(canCustomerCancel('placed'), true);
  assert.equal(canCustomerCancel('confirmed'), true);
  assert.equal(canCustomerCancel('preparing'), false);
  assert.equal(canCustomerCancel('completed'), false);
});

test('normalizes phone digits and generates valid order numbers', () => {
  assert.equal(normalizePhoneDigits('+91 98765-43210'), '9876543210');
  const orderNum = generateOrderNumber(new Date('2026-12-21T00:00:00Z'), 'ab12');
  assert.equal(orderNum, 'DH-20261221-AB12');
});
