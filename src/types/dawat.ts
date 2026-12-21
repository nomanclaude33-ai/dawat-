export type SpiceLevel = 'Mild' | 'Medium' | 'Spicy' | 'Royal Hot' | 'None';

export type FulfillmentType = 'delivery' | 'takeaway';

export type PaymentMethod = 'cod' | 'upi' | 'online';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface CustomizationOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface CustomizationGroup {
  id: string;
  title: string;
  required: boolean;
  multiSelect: boolean;
  options: CustomizationOption[];
}

export interface FoodCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: number;
  discountPrice?: number;
  imageUrl: string;
  isVeg: boolean;
  isAvailable: boolean;
  isFeatured?: boolean;
  isBestseller?: boolean;
  spiceLevel: SpiceLevel;
  prepTimeMins: number;
  rating: number;
  tags?: string[];
  customizations?: CustomizationGroup[];
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  expiresAt?: string;
  isActive: boolean;
}

export interface CartItem {
  cartKey: string;
  itemId: string;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  unitPrice: number;
  customizationTotal: number;
  selectedCustomizations: { groupTitle: string; optionLabel: string; priceDelta: number }[];
  specialInstructions: string;
  quantity: number;
}

export interface OrderItemSnapshot {
  itemId: string;
  name: string;
  isVeg: boolean;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  customizations: string[];
  specialInstructions?: string;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  atIso: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  landmark?: string;
  notes?: string;
  couponCode?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  tax: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionRef?: string;
  status: OrderStatus;
  cancellationReason?: string;
  statusHistory: StatusHistoryEntry[];
  createdAtIso: string;
  updatedAtIso: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef: string;
  createdAtIso: string;
}

export interface CustomerProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  totalOrders?: number;
  totalSpent?: number;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface CustomerAddress {
  id: string;
  userId: string;
  label: string;
  addressLine: string;
  landmark?: string;
  city?: string;
  pincode?: string;
  isDefault?: boolean;
}

export interface RestaurantSettings {
  restaurantName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  mapsUrl?: string;
  openingHours: string;
  taxRatePercent: number;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  minOrderValue: number;
  isOpen: boolean;
  acceptingOnlineOrders: boolean;
  deliveryAvailable: boolean;
  updatedAtIso?: string;
}

export interface NotificationItem {
  id: string;
  recipientRole: 'admin' | 'customer';
  recipientUid?: string;
  title: string;
  message: string;
  orderNumber?: string;
  isRead: boolean;
  createdAtIso: string;
}

export interface OrderPricingBreakdown {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  tax: number;
  deliveryCharge: number;
  total: number;
  couponApplied: string | null;
  couponError: string | null;
}
