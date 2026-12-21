import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  logOut,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  signInWithGoogle,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_MENU_ITEMS,
  createSampleNotifications,
  createSampleOrders,
} from '../data/seedData';
import type {
  CartItem,
  Coupon,
  CustomerAddress,
  CustomerProfile,
  FoodCategory,
  FoodItem,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentStatus,
  RestaurantSettings,
} from '../types/dawat';

const CART_STORAGE_KEY = 'dawat_hub_cart_v1';
const LAST_ORDER_STORAGE_KEY = 'dawat_hub_last_order_v1';

interface AdminSessionState {
  isAuthenticated: boolean;
  email: string;
  method: 'firebase' | 'passcode' | null;
  passcodeToken: string | null;
}

interface StoreContextValue {
  // Auth
  authReady: boolean;
  user: User | null;
  profile: CustomerProfile | null;
  addresses: CustomerAddress[];
  adminSession: AdminSessionState;
  signInCustomer: () => Promise<void>;
  signOutAll: () => Promise<void>;
  setPasscodeAdminSession: (token: string, email: string) => void;
  updateCustomerProfile: (data: { name: string; phone: string }) => Promise<void>;
  saveCustomerAddress: (addr: Omit<CustomerAddress, 'id' | 'userId'> & { id?: string }) => Promise<void>;
  deleteCustomerAddress: (id: string) => Promise<void>;

  // Catalog
  categories: FoodCategory[];
  menuItems: FoodItem[];
  coupons: Coupon[];
  settings: RestaurantSettings;
  catalogLoadedFromCloud: boolean;

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem) => void;
  updateCartQty: (cartKey: string, delta: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  reorderFromOrder: (order: Order) => void;

  // Orders & Notifications
  customerOrders: Order[];
  adminOrders: Order[];
  notifications: NotificationItem[];
  lastPlacedOrder: Order | null;
  setLastPlacedOrder: (order: Order | null) => void;
  placeOrder: (payload: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    fulfillmentType: 'delivery' | 'takeaway';
    deliveryAddress?: string;
    landmark?: string;
    notes?: string;
    couponCode?: string;
    paymentMethod: 'cod' | 'upi' | 'online';
    idempotencyKey: string;
  }) => Promise<{ order: Order; couponError: string | null }>;
  cancelCustomerOrder: (orderId: string, reason: string) => Promise<void>;

  // Admin Mutations
  adminUpdateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    extra?: { paymentStatus?: PaymentStatus; cancellationReason?: string; note?: string }
  ) => Promise<void>;
  adminUpsertMenuItem: (item: FoodItem) => Promise<void>;
  adminDeleteMenuItem: (id: string) => Promise<void>;
  adminUpsertCategory: (cat: FoodCategory) => Promise<void>;
  adminDeleteCategory: (id: string) => Promise<void>;
  adminUpsertCoupon: (coupon: Coupon) => Promise<void>;
  adminDeleteCoupon: (id: string) => Promise<void>;
  adminUpdateSettings: (next: RestaurantSettings) => Promise<void>;
  adminMarkNotificationRead: (id: string) => Promise<void>;
  adminMarkAllNotificationsRead: () => Promise<void>;
  adminSeedSampleData: () => Promise<void>;
  adminRefreshServerOrders: () => Promise<void>;

  // Toast feedback
  toast: { id: number; message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  clearToast: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadLastOrder(): Order | null {
  try {
    const raw = localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Order) : null;
  } catch {
    return null;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [passcodeToken, setPasscodeToken] = useState<string | null>(null);
  const [passcodeEmail, setPasscodeEmail] = useState<string>('');

  const [categories, setCategories] = useState<FoodCategory[]>(SEED_CATEGORIES);
  const [menuItems, setMenuItems] = useState<FoodItem[]>(SEED_MENU_ITEMS);
  const [coupons, setCoupons] = useState<Coupon[]>(SEED_COUPONS);
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_SETTINGS);
  const [catalogLoadedFromCloud, setCatalogLoadedFromCloud] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(loadStoredCart);
  const [cartOpen, setCartOpen] = useState(false);

  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>(createSampleOrders);
  const [notifications, setNotifications] = useState<NotificationItem[]>(createSampleNotifications);
  const [lastPlacedOrder, setLastPlacedOrderState] = useState<Order | null>(loadLastOrder);

  const [toast, setToast] = useState<{
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      setToast({ id: Date.now(), message, type });
    },
    []
  );

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const setLastPlacedOrder = useCallback((order: Order | null) => {
    setLastPlacedOrderState(order);
    try {
      if (order) localStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order));
      else localStorage.removeItem(LAST_ORDER_STORAGE_KEY);
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  // Initial Firestore connection check + public catalog fetch
  useEffect(() => {
    let active = true;
    testFirestoreConnection();

    async function loadPublicCatalog() {
      try {
        const [catSnap, itemSnap, couponSnap, settingsSnap] = await Promise.all([
          getDocs(query(collection(db, 'categories'), limit(50))),
          getDocs(query(collection(db, 'menuItems'), limit(150))),
          getDocs(query(collection(db, 'coupons'), limit(50))),
          getDocs(query(collection(db, 'settings'), limit(5))),
        ]);
        if (!active) return;

        let anyCloud = false;
        if (!catSnap.empty) {
          const cats = catSnap.docs
            .map((d) => ({ ...(d.data() as FoodCategory), id: d.id }))
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setCategories(cats);
          anyCloud = true;
        }
        if (!itemSnap.empty) {
          const items = itemSnap.docs.map((d) => ({ ...(d.data() as FoodItem), id: d.id }));
          setMenuItems(items);
          anyCloud = true;
        }
        if (!couponSnap.empty) {
          const cps = couponSnap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id }));
          setCoupons(cps);
          anyCloud = true;
        }
        if (!settingsSnap.empty) {
          const s = settingsSnap.docs[0].data() as RestaurantSettings;
          setSettings({ ...DEFAULT_SETTINGS, ...s });
          anyCloud = true;
        }
        setCatalogLoadedFromCloud(anyCloud);
      } catch (err) {
        // Gracefully remain on rich demo catalog until Firestore is seeded/reachable
        console.warn('Using initial catalog state:', err);
      }
    }

    loadPublicCatalog();
    return () => {
      active = false;
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isFirebaseAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()
  );

  const adminSession: AdminSessionState = useMemo(() => {
    if (isFirebaseAdmin && user) {
      return {
        isAuthenticated: true,
        email: user.email || PRIMARY_ADMIN_EMAIL,
        method: 'firebase',
        passcodeToken: null,
      };
    }
    if (passcodeToken) {
      return {
        isAuthenticated: true,
        email: passcodeEmail || 'admin@dawathub.in',
        method: 'passcode',
        passcodeToken,
      };
    }
    return { isAuthenticated: false, email: '', method: null, passcodeToken: null };
  }, [isFirebaseAdmin, user, passcodeToken, passcodeEmail]);

  // Customer profile & addresses sync when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setProfile(null);
      setAddresses([]);
      return;
    }

    let cancelled = false;
    const uid = user.uid;

    async function syncUser() {
      const profileRef = doc(db, 'users', uid);
      try {
        const snap = await getDocs(
          query(collection(db, 'users', uid, 'addresses'), limit(20))
        );
        if (!cancelled) {
          setAddresses(
            snap.docs.map((d) => ({ ...(d.data() as CustomerAddress), id: d.id }))
          );
        }
      } catch {
        // Ignore if empty
      }

      const fallbackProfile: CustomerProfile = {
        uid,
        name: user?.displayName || user?.email?.split('@')[0] || 'Guest',
        email: user?.email || '',
        phone: user?.phoneNumber || '',
        updatedAtIso: new Date().toISOString(),
      };

      if (!cancelled) setProfile(fallbackProfile);

      if (user?.emailVerified && user.email) {
        try {
          await setDoc(
            profileRef,
            {
              uid,
              name: fallbackProfile.name,
              email: fallbackProfile.email,
              updatedAtIso: fallbackProfile.updatedAtIso,
            },
            { merge: true }
          );
        } catch (err) {
          console.warn('Profile sync skipped:', err);
        }
      }
    }

    syncUser();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Live orders listener for signed-in customer
  useEffect(() => {
    if (!authReady || !user) {
      setCustomerOrders([]);
      return;
    }
    const uid = user.uid;
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Order), id: d.id }))
          .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setCustomerOrders(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'orders');
        } catch {
          // Keep UI resilient
        }
      }
    );
    return unsub;
  }, [authReady, user]);

  // Helper to get admin bearer headers
  const getAdminAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    if (adminSession.method === 'passcode' && adminSession.passcodeToken) {
      return {
        Authorization: `Bearer ${adminSession.passcodeToken}`,
        'Content-Type': 'application/json',
      };
    }
    if (auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
    }
    return { 'Content-Type': 'application/json' };
  }, [adminSession.method, adminSession.passcodeToken]);

  // Fetch server-mirrored orders when admin logs in
  const adminRefreshServerOrders = useCallback(async () => {
    if (!adminSession.isAuthenticated) return;
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch('/api/admin/orders', { headers });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          setAdminOrders((prev) => {
            const byId = new Map<string, Order>();
            for (const o of prev) byId.set(o.id, o);
            for (const o of data.orders as Order[]) byId.set(o.id, o);
            return Array.from(byId.values()).sort((a, b) =>
              b.createdAtIso.localeCompare(a.createdAtIso)
            );
          });
        }
      }
    } catch {
      // Non-fatal
    }
  }, [adminSession.isAuthenticated, getAdminAuthHeaders]);

  // Live orders & notifications listeners when authenticated as Firebase admin
  useEffect(() => {
    if (!adminSession.isAuthenticated) return;
    adminRefreshServerOrders();

    if (!isFirebaseAdmin) return;

    const ordersUnsub = onSnapshot(
      query(collection(db, 'orders'), limit(100)),
      (snap) => {
        if (!snap.empty) {
          const cloudOrders = snap.docs
            .map((d) => ({ ...(d.data() as Order), id: d.id }))
            .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
          setAdminOrders((prev) => {
            const byId = new Map<string, Order>();
            for (const o of prev) byId.set(o.id, o);
            for (const o of cloudOrders) byId.set(o.id, o);
            return Array.from(byId.values()).sort((a, b) =>
              b.createdAtIso.localeCompare(a.createdAtIso)
            );
          });
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'orders');
        } catch {
          // Graceful fallback
        }
      }
    );

    const notifUnsub = onSnapshot(
      query(collection(db, 'notifications'), limit(50)),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => ({ ...(d.data() as NotificationItem), id: d.id }))
            .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
          setNotifications(list);
        }
      },
      () => {
        // Non-fatal
      }
    );

    return () => {
      ordersUnsub();
      notifUnsub();
    };
  }, [adminSession.isAuthenticated, isFirebaseAdmin, adminRefreshServerOrders]);

  // Sync admin catalog changes to server validator
  const syncCatalogToServer = useCallback(
    async (nextItems: FoodItem[], nextCoupons: Coupon[], nextSettings: RestaurantSettings) => {
      if (!adminSession.isAuthenticated) return;
      try {
        const headers = await getAdminAuthHeaders();
        await fetch('/api/admin/sync-catalog', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            items: nextItems,
            coupons: nextCoupons,
            settings: nextSettings,
          }),
        });
      } catch {
        // Non-fatal
      }
    },
    [adminSession.isAuthenticated, getAdminAuthHeaders]
  );

  // ─── Auth Actions ───────────────────────────────────────────────────────────
  const signInCustomer = useCallback(async () => {
    try {
      await signInWithGoogle();
      showToast('Welcome to Dawat Hub!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Could not complete Google Sign-In.', 'error');
      }
    }
  }, [showToast]);

  const signOutAll = useCallback(async () => {
    if (passcodeToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${passcodeToken}` },
        });
      } catch {
        // Ignore
      }
      setPasscodeToken(null);
      setPasscodeEmail('');
    }
    if (auth.currentUser) {
      await logOut();
    }
    showToast('Signed out successfully.', 'info');
  }, [passcodeToken, showToast]);

  const setPasscodeAdminSession = useCallback((token: string, email: string) => {
    setPasscodeToken(token);
    setPasscodeEmail(email);
  }, []);

  const updateCustomerProfile = useCallback(
    async (data: { name: string; phone: string }) => {
      if (!user) return;
      const nowIso = new Date().toISOString();
      const updated: CustomerProfile = {
        uid: user.uid,
        name: data.name.trim(),
        email: user.email || '',
        phone: data.phone.trim(),
        updatedAtIso: nowIso,
      };
      setProfile(updated);
      try {
        await setDoc(doc(db, 'users', user.uid), updated, { merge: true });
        showToast('Profile saved.');
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
        } catch {
          showToast('Saved locally; could not sync profile.', 'error');
        }
      }
    },
    [user, showToast]
  );

  const saveCustomerAddress = useCallback(
    async (addr: Omit<CustomerAddress, 'id' | 'userId'> & { id?: string }) => {
      if (!user) return;
      const id = addr.id || `addr-${Date.now()}`;
      const record: CustomerAddress = {
        id,
        userId: user.uid,
        label: addr.label,
        addressLine: addr.addressLine,
        landmark: addr.landmark || '',
        city: addr.city || 'Hyderabad',
        pincode: addr.pincode || '',
        isDefault: Boolean(addr.isDefault),
      };
      setAddresses((prev) => [record, ...prev.filter((a) => a.id !== id)]);
      try {
        await setDoc(doc(db, 'users', user.uid, 'addresses', id), record);
        showToast('Delivery address saved.');
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/addresses/${id}`);
        } catch {
          showToast('Could not save address to cloud.', 'error');
        }
      }
    },
    [user, showToast]
  );

  const deleteCustomerAddress = useCallback(
    async (id: string) => {
      if (!user) return;
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'addresses', id));
        showToast('Address removed.', 'info');
      } catch {
        // Non-fatal
      }
    },
    [user, showToast]
  );

  // ─── Cart Actions ───────────────────────────────────────────────────────────
  const addToCart = useCallback(
    (incoming: CartItem) => {
      setCart((prev) => {
        const idx = prev.findIndex((c) => c.cartKey === incoming.cartKey);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + incoming.quantity };
          return next;
        }
        return [...prev, incoming];
      });
      showToast(`Added ${incoming.name} to cart.`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const reorderFromOrder = useCallback(
    (order: Order) => {
      let added = 0;
      for (const line of order.items) {
        const dish = menuItems.find((d) => d.id === line.itemId);
        if (!dish || !dish.isAvailable) continue;
        addToCart({
          cartKey: `${dish.id}-reorder`,
          itemId: dish.id,
          name: dish.name,
          imageUrl: dish.imageUrl,
          isVeg: dish.isVeg,
          unitPrice: dish.discountPrice ?? dish.price,
          customizationTotal: 0,
          selectedCustomizations: [],
          specialInstructions: line.specialInstructions || '',
          quantity: line.quantity,
        });
        added += 1;
      }
      if (added > 0) {
        setCartOpen(true);
      } else {
        showToast('Those items are currently unavailable.', 'error');
      }
    },
    [menuItems, addToCart, showToast]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  // ─── Order Placement ────────────────────────────────────────────────────────
  const placeOrder = useCallback(
    async (payload: {
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
      fulfillmentType: 'delivery' | 'takeaway';
      deliveryAddress?: string;
      landmark?: string;
      notes?: string;
      couponCode?: string;
      paymentMethod: 'cod' | 'upi' | 'online';
      idempotencyKey: string;
    }) => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (auth.currentUser) {
        const token = await auth.currentUser.getIdToken();
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/orders/place', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...payload,
          items: cart.map((c) => ({
            itemId: c.itemId,
            quantity: c.quantity,
            selectedOptions: c.selectedCustomizations.map((o) => ({
              groupTitle: o.groupTitle,
              optionLabel: o.optionLabel,
            })),
            specialInstructions: c.specialInstructions || undefined,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not place your order.');
      }

      const placed: Order = data.order;

      // Mirror immediately into Firestore if signed in with verified account
      if (auth.currentUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'orders', placed.id), placed);
          await setDoc(doc(db, 'notifications', `notif-${placed.id}`), {
            id: `notif-${placed.id}`,
            recipientRole: 'admin',
            title: 'New Order Received',
            message: `${placed.customerName} placed ${placed.orderNumber} worth ₹${placed.total.toFixed(2)}.`,
            orderNumber: placed.orderNumber,
            isRead: false,
            createdAtIso: placed.createdAtIso,
          });
        } catch (err) {
          console.warn('Firestore order mirror warning:', err);
        }
      }

      setAdminOrders((prev) => [placed, ...prev.filter((o) => o.id !== placed.id)]);
      setNotifications((prev) => [
        {
          id: `notif-${placed.id}`,
          recipientRole: 'admin',
          title: 'New Order Received',
          message: `${placed.customerName} placed ${placed.orderNumber} worth ₹${placed.total.toFixed(2)}.`,
          orderNumber: placed.orderNumber,
          isRead: false,
          createdAtIso: placed.createdAtIso,
        },
        ...prev,
      ]);

      setLastPlacedOrder(placed);
      clearCart();
      return { order: placed, couponError: data.couponError || null };
    },
    [cart, clearCart, setLastPlacedOrder]
  );

  const cancelCustomerOrder = useCallback(
    async (orderId: string, reason: string) => {
      const target = customerOrders.find((o) => o.id === orderId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const history = [
        ...target.statusHistory,
        { status: 'cancelled' as OrderStatus, atIso: nowIso, note: reason },
      ];
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'cancelled',
          cancellationReason: reason,
          statusHistory: history,
          updatedAtIso: nowIso,
        });
        showToast('Order cancelled.', 'info');
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        } catch {
          showToast('Unable to cancel order at this stage.', 'error');
        }
      }
    },
    [customerOrders, showToast]
  );

  // ─── Admin CRUD Actions ─────────────────────────────────────────────────────
  const adminUpdateOrderStatus = useCallback(
    async (
      orderId: string,
      status: OrderStatus,
      extra?: { paymentStatus?: PaymentStatus; cancellationReason?: string; note?: string }
    ) => {
      const existingOrder = adminOrders.find((o) => o.id === orderId);
      if (!existingOrder) return;
      const nowIso = new Date().toISOString();
      const updatedOrder: Order = {
        ...existingOrder,
        status,
        paymentStatus: extra?.paymentStatus ?? existingOrder.paymentStatus,
        cancellationReason:
          status === 'cancelled'
            ? extra?.cancellationReason || existingOrder.cancellationReason
            : existingOrder.cancellationReason,
        statusHistory: [
          ...existingOrder.statusHistory,
          { status, atIso: nowIso, note: extra?.note || extra?.cancellationReason },
        ],
        updatedAtIso: nowIso,
      };

      setAdminOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));
      if (lastPlacedOrder?.id === orderId) {
        setLastPlacedOrder(updatedOrder);
      }

      // Sync to Express server
      try {
        const headers = await getAdminAuthHeaders();
        await fetch(`/api/admin/orders/${orderId}/status`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ status, ...extra }),
        });
      } catch {
        // Non-fatal
      }

      // Sync to Firestore if Firebase Admin
      if (isFirebaseAdmin) {
        try {
          await setDoc(doc(db, 'orders', orderId), updatedOrder, { merge: true });
        } catch {
          // Non-fatal for demo rows
        }
      }
      showToast(`Order ${existingOrder.orderNumber} updated to ${status}.`);
    },
    [adminOrders, lastPlacedOrder, setLastPlacedOrder, getAdminAuthHeaders, isFirebaseAdmin, showToast]
  );

  const adminUpsertMenuItem = useCallback(
    async (item: FoodItem) => {
      const nextItems = [item, ...menuItems.filter((m) => m.id !== item.id)];
      setMenuItems(nextItems);
      await syncCatalogToServer(nextItems, coupons, settings);
      if (isFirebaseAdmin) {
        try {
          await setDoc(doc(db, 'menuItems', item.id), item);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `menuItems/${item.id}`);
        }
      }
      showToast(`Saved "${item.name}".`);
    },
    [menuItems, coupons, settings, isFirebaseAdmin, syncCatalogToServer, showToast]
  );

  const adminDeleteMenuItem = useCallback(
    async (id: string) => {
      const nextItems = menuItems.filter((m) => m.id !== id);
      setMenuItems(nextItems);
      await syncCatalogToServer(nextItems, coupons, settings);
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'menuItems', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `menuItems/${id}`);
        }
      }
      showToast('Dish deleted.', 'info');
    },
    [menuItems, coupons, settings, isFirebaseAdmin, syncCatalogToServer, showToast]
  );

  const adminUpsertCategory = useCallback(
    async (cat: FoodCategory) => {
      setCategories((prev) =>
        [cat, ...prev.filter((c) => c.id !== cat.id)].sort((a, b) => a.sortOrder - b.sortOrder)
      );
      if (isFirebaseAdmin) {
        try {
          await setDoc(doc(db, 'categories', cat.id), cat);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `categories/${cat.id}`);
        }
      }
      showToast(`Saved category "${cat.name}".`);
    },
    [isFirebaseAdmin, showToast]
  );

  const adminDeleteCategory = useCallback(
    async (id: string) => {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'categories', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
        }
      }
      showToast('Category removed.', 'info');
    },
    [isFirebaseAdmin, showToast]
  );

  const adminUpsertCoupon = useCallback(
    async (coupon: Coupon) => {
      const normalized = { ...coupon, code: coupon.code.toUpperCase().trim() };
      const nextCoupons = [normalized, ...coupons.filter((c) => c.id !== normalized.id)];
      setCoupons(nextCoupons);
      await syncCatalogToServer(menuItems, nextCoupons, settings);
      if (isFirebaseAdmin) {
        try {
          await setDoc(doc(db, 'coupons', normalized.id), normalized);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `coupons/${normalized.id}`);
        }
      }
      showToast(`Coupon ${normalized.code} saved.`);
    },
    [coupons, menuItems, settings, isFirebaseAdmin, syncCatalogToServer, showToast]
  );

  const adminDeleteCoupon = useCallback(
    async (id: string) => {
      const nextCoupons = coupons.filter((c) => c.id !== id);
      setCoupons(nextCoupons);
      await syncCatalogToServer(menuItems, nextCoupons, settings);
      if (isFirebaseAdmin) {
        try {
          await deleteDoc(doc(db, 'coupons', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `coupons/${id}`);
        }
      }
      showToast('Coupon deleted.', 'info');
    },
    [coupons, menuItems, settings, isFirebaseAdmin, syncCatalogToServer, showToast]
  );

  const adminUpdateSettings = useCallback(
    async (next: RestaurantSettings) => {
      const stamped = { ...next, updatedAtIso: new Date().toISOString() };
      setSettings(stamped);
      await syncCatalogToServer(menuItems, coupons, stamped);
      if (isFirebaseAdmin) {
        try {
          await setDoc(doc(db, 'settings', 'main'), stamped);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'settings/main');
        }
      }
      showToast('Restaurant settings updated.');
    },
    [menuItems, coupons, isFirebaseAdmin, syncCatalogToServer, showToast]
  );

  const adminMarkNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      if (isFirebaseAdmin) {
        try {
          await updateDoc(doc(db, 'notifications', id), { isRead: true });
        } catch {
          // Non-fatal
        }
      }
    },
    [isFirebaseAdmin]
  );

  const adminMarkAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (isFirebaseAdmin) {
      try {
        const batch = writeBatch(db);
        notifications.forEach((n) => {
          if (!n.isRead) {
            batch.update(doc(db, 'notifications', n.id), { isRead: true });
          }
        });
        await batch.commit();
      } catch {
        // Non-fatal
      }
    }
  }, [isFirebaseAdmin, notifications]);

  const adminSeedSampleData = useCallback(async () => {
    if (!isFirebaseAdmin) {
      showToast('Sign in with your Google Admin account to seed Firestore.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      for (const cat of SEED_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), cat);
      }
      for (const item of SEED_MENU_ITEMS) {
        batch.set(doc(db, 'menuItems', item.id), item);
      }
      for (const cp of SEED_COUPONS) {
        batch.set(doc(db, 'coupons', cp.id), cp);
      }
      batch.set(doc(db, 'settings', 'main'), {
        ...DEFAULT_SETTINGS,
        updatedAtIso: new Date().toISOString(),
      });
      await batch.commit();
      setCatalogLoadedFromCloud(true);
      showToast('Sample menu, categories, coupons & settings saved to Firestore!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed');
    }
  }, [isFirebaseAdmin, showToast]);

  const value: StoreContextValue = {
    authReady,
    user,
    profile,
    addresses,
    adminSession,
    signInCustomer,
    signOutAll,
    setPasscodeAdminSession,
    updateCustomerProfile,
    saveCustomerAddress,
    deleteCustomerAddress,
    categories,
    menuItems,
    coupons,
    settings,
    catalogLoadedFromCloud,
    cart,
    cartCount,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    reorderFromOrder,
    customerOrders,
    adminOrders,
    notifications,
    lastPlacedOrder,
    setLastPlacedOrder,
    placeOrder,
    cancelCustomerOrder,
    adminUpdateOrderStatus,
    adminUpsertMenuItem,
    adminDeleteMenuItem,
    adminUpsertCategory,
    adminDeleteCategory,
    adminUpsertCoupon,
    adminDeleteCoupon,
    adminUpdateSettings,
    adminMarkNotificationRead,
    adminMarkAllNotificationsRead,
    adminSeedSampleData,
    adminRefreshServerOrders,
    toast,
    showToast,
    clearToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
