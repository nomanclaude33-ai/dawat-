import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  calculateOrderPricing,
  generateOrderNumber,
  normalizePhoneDigits,
} from './src/lib/pricing.ts';
import {
  DEFAULT_SETTINGS,
  SEED_COUPONS,
  SEED_MENU_ITEMS,
  createSampleOrders,
} from './src/data/seedData.ts';
import type {
  Coupon,
  FoodItem,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  RestaurantSettings,
} from './src/types/dawat.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Primary bootstrapped admin + optional comma-separated env list
const PRIMARY_ADMIN_EMAIL = 'nomanclaude33@gmail.com';
const extraAdminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
const ADMIN_EMAIL_SET = new Set([PRIMARY_ADMIN_EMAIL, ...extraAdminEmails]);

// Ephemeral signing secret for optional passcode admin sessions
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Optional one-time admin passcode bootstrap hash (when ADMIN_PASSCODE env var is unset)
let claimedAdminHash: { salt: string; hash: string } | null = null;
const activeAdminSessions = new Set<string>();

function hashPasscode(passcode: string, salt?: string): { salt: string; hash: string } {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(passcode, s, 64).toString('hex');
  return { salt: s, hash: h };
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function createSignedAdminToken(): string {
  const nonce = crypto.randomBytes(18).toString('hex');
  const payload = `${nonce}.${Date.now()}`;
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('hex');
  const token = `${payload}.${sig}`;
  activeAdminSessions.add(token);
  return token;
}

function verifySignedAdminToken(token: string): boolean {
  if (!activeAdminSessions.has(token)) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('hex');
  return safeEqualHex(parts[2], expectedSig);
}

// ─── Server-side Catalog & Order Mirror (for validation, guest tracking & demo) ──
let catalogItems: FoodItem[] = structuredClone(SEED_MENU_ITEMS);
let catalogCoupons: Coupon[] = structuredClone(SEED_COUPONS);
let currentSettings: RestaurantSettings = structuredClone(DEFAULT_SETTINGS);
const serverOrders = new Map<string, Order>();
const processedIdempotencyKeys = new Map<string, Order>();

for (const sample of createSampleOrders()) {
  serverOrders.set(sample.id, sample);
}

// ─── Gemini API Server Client ────────────────────────────────────────────────
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ─── Express Setup ───────────────────────────────────────────────────────────
const app = express();
app.set('trust proxy', 1);

// Preserve raw body for Razorpay webhook signature verification
app.use(
  '/api/payments/razorpay/webhook',
  express.raw({ type: 'application/json', limit: '1mb' })
);
app.use(express.json({ limit: '1mb' }));

interface VerifiedRequest extends Request {
  adminUser?: { email: string; uid: string; authMethod: 'firebase' | 'passcode' };
  firebaseUid?: string;
}

async function requireAdmin(
  req: VerifiedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Missing token.' });
    return;
  }

  // Option 1: Signed passcode session token (held in JS memory only)
  if (verifySignedAdminToken(token)) {
    req.adminUser = {
      email: 'staff@dawathub.in',
      uid: 'staff-passcode',
      authMethod: 'passcode',
    };
    next();
    return;
  }

  // Option 2: Cryptographically verified Firebase ID token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (!decoded.email_verified || !ADMIN_EMAIL_SET.has(email)) {
      res.status(403).json({
        error: 'Forbidden: This account does not have administrator privileges.',
      });
      return;
    }
    req.adminUser = { email, uid: decoded.uid, authMethod: 'firebase' };
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
  }
}

async function optionalFirebaseAuth(
  req: VerifiedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        req.firebaseUid = decoded.uid;
      } catch {
        // Leave anonymous if invalid
      }
    }
  }
  next();
}

// ─── Health & Config Status ──────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'dawat-hub' });
});

app.get('/api/admin/auth-status', (_req, res) => {
  res.json({
    envPasscodeConfigured: Boolean(process.env.ADMIN_PASSCODE?.trim()),
    claimed: Boolean(claimedAdminHash),
    razorpayConfigured: Boolean(
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ),
  });
});

// ─── Admin Passcode Setup & Login (No hardcoded secrets) ─────────────────────
const passcodeSchema = z.object({
  passcode: z.string().min(6, 'Passcode must be at least 6 characters.').max(128),
});

app.post('/api/admin/claim-passcode', (req, res) => {
  if (process.env.ADMIN_PASSCODE?.trim()) {
    res.status(403).json({
      error: 'An admin passcode is already configured via environment settings.',
    });
    return;
  }
  if (claimedAdminHash) {
    res.status(409).json({
      error: 'Admin passcode has already been claimed. Please sign in.',
    });
    return;
  }
  const parsed = passcodeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid passcode.' });
    return;
  }
  claimedAdminHash = hashPasscode(parsed.data.passcode);
  const token = createSignedAdminToken();
  res.json({ token, email: 'owner@dawathub.in', role: 'owner' });
});

app.post('/api/admin/passcode-login', (req, res) => {
  const parsed = passcodeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid passcode.' });
    return;
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const ok = safeEqualHex(
      crypto.createHash('sha256').update(parsed.data.passcode).digest('hex'),
      crypto.createHash('sha256').update(envPass).digest('hex')
    );
    if (!ok) {
      res.status(401).json({ error: 'Incorrect admin passcode.' });
      return;
    }
    const token = createSignedAdminToken();
    res.json({ token, email: 'admin@dawathub.in', role: 'owner' });
    return;
  }
  if (!claimedAdminHash) {
    res.status(400).json({
      error: 'No passcode has been set yet. Please set one first or use Google Sign-In.',
    });
    return;
  }
  const check = hashPasscode(parsed.data.passcode, claimedAdminHash.salt);
  if (!safeEqualHex(check.hash, claimedAdminHash.hash)) {
    res.status(401).json({ error: 'Incorrect admin passcode.' });
    return;
  }
  const token = createSignedAdminToken();
  res.json({ token, email: 'owner@dawathub.in', role: 'owner' });
});

app.post('/api/admin/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    activeAdminSessions.delete(authHeader.slice('Bearer '.length).trim());
  }
  res.json({ ok: true });
});

// ─── Authoritative Order Pricing & Placement ─────────────────────────────────
const orderLineSchema = z.object({
  itemId: z.string().min(1).max(128),
  quantity: z.number().int().min(1).max(50),
  selectedOptions: z
    .array(
      z.object({
        groupTitle: z.string().max(100),
        optionLabel: z.string().max(100),
      })
    )
    .max(20)
    .optional(),
  specialInstructions: z.string().max(300).optional(),
});

const placeOrderSchema = z.object({
  idempotencyKey: z.string().min(8).max(128).optional(),
  customerName: z.string().trim().min(2, 'Please enter your full name.').max(100),
  customerPhone: z.string().trim().min(7, 'Please enter a valid phone number.').max(20),
  customerEmail: z.string().trim().max(160).optional(),
  fulfillmentType: z.enum(['delivery', 'takeaway']),
  deliveryAddress: z.string().trim().max(350).optional(),
  landmark: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(400).optional(),
  couponCode: z.string().trim().max(32).optional(),
  paymentMethod: z.enum(['cod', 'upi', 'online']),
  items: z.array(orderLineSchema).min(1, 'Cart cannot be empty.').max(50),
});

function buildAuthoritativeOrder(input: z.infer<typeof placeOrderSchema>) {
  const snapshots: OrderItemSnapshot[] = [];
  const priceLines: { unitPrice: number; customizationTotal: number; quantity: number }[] = [];

  for (const reqLine of input.items) {
    const dish = catalogItems.find((d) => d.id === reqLine.itemId);
    if (!dish) {
      return { error: `Dish not found: ${reqLine.itemId}` };
    }
    if (!dish.isAvailable) {
      return { error: `${dish.name} is currently unavailable.` };
    }

    const baseUnitPrice =
      typeof dish.discountPrice === 'number' && dish.discountPrice > 0
        ? dish.discountPrice
        : dish.price;

    let customizationTotal = 0;
    const chosenLabels: string[] = [];

    if (reqLine.selectedOptions && dish.customizations) {
      for (const chosen of reqLine.selectedOptions) {
        const grp = dish.customizations.find((g) => g.title === chosen.groupTitle);
        const opt = grp?.options.find((o) => o.label === chosen.optionLabel);
        if (opt) {
          customizationTotal += opt.priceDelta;
          chosenLabels.push(opt.label);
        }
      }
    }

    const effectiveUnit = baseUnitPrice + customizationTotal;
    priceLines.push({
      unitPrice: baseUnitPrice,
      customizationTotal,
      quantity: reqLine.quantity,
    });
    snapshots.push({
      itemId: dish.id,
      name: dish.name,
      isVeg: dish.isVeg,
      quantity: reqLine.quantity,
      unitPrice: effectiveUnit,
      lineTotal: Math.round(effectiveUnit * reqLine.quantity * 100) / 100,
      customizations: chosenLabels,
      specialInstructions: reqLine.specialInstructions?.trim() || undefined,
    });
  }

  const coupon = input.couponCode
    ? catalogCoupons.find((c) => c.code.toUpperCase() === input.couponCode!.toUpperCase())
    : null;

  const pricing = calculateOrderPricing(
    priceLines,
    currentSettings,
    input.fulfillmentType,
    coupon
  );

  if (input.couponCode && !coupon) {
    pricing.couponError = `Coupon "${input.couponCode.toUpperCase()}" was not found.`;
  }

  if (pricing.subtotal < currentSettings.minOrderValue) {
    return {
      error: `Minimum order value is ₹${currentSettings.minOrderValue}.`,
    };
  }

  if (input.fulfillmentType === 'delivery' && (!input.deliveryAddress || input.deliveryAddress.length < 5)) {
    return { error: 'Please provide a complete delivery address.' };
  }

  return { snapshots, pricing };
}

app.post('/api/orders/place', optionalFirebaseAuth, (req: VerifiedRequest, res) => {
  if (!currentSettings.isOpen || !currentSettings.acceptingOnlineOrders) {
    res.status(409).json({
      error: 'Online ordering is temporarily paused. Please check back shortly.',
    });
    return;
  }

  const parsed = placeOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order details.' });
    return;
  }

  const data = parsed.data;
  if (data.idempotencyKey && processedIdempotencyKeys.has(data.idempotencyKey)) {
    res.json({
      order: processedIdempotencyKeys.get(data.idempotencyKey),
      duplicatePrevented: true,
    });
    return;
  }

  const computed = buildAuthoritativeOrder(data);
  if ('error' in computed) {
    res.status(400).json({ error: computed.error });
    return;
  }

  const nowIso = new Date().toISOString();
  const orderNumber = generateOrderNumber();
  const id = `ord-${crypto.randomBytes(6).toString('hex')}`;

  // Never mark online payments paid before verified gateway confirmation
  const order: Order = {
    id,
    orderNumber,
    userId: req.firebaseUid || `guest-${normalizePhoneDigits(data.customerPhone)}`,
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    customerEmail: data.customerEmail || undefined,
    fulfillmentType: data.fulfillmentType,
    deliveryAddress: data.fulfillmentType === 'delivery' ? data.deliveryAddress : undefined,
    landmark: data.fulfillmentType === 'delivery' ? data.landmark : undefined,
    notes: data.notes || undefined,
    couponCode: computed.pricing.couponApplied || undefined,
    items: computed.snapshots,
    subtotal: computed.pricing.subtotal,
    discount: computed.pricing.discount,
    tax: computed.pricing.tax,
    deliveryCharge: computed.pricing.deliveryCharge,
    total: computed.pricing.total,
    paymentMethod: data.paymentMethod,
    paymentStatus: 'pending',
    status: 'placed',
    statusHistory: [
      { status: 'placed', atIso: nowIso, note: 'Order validated and placed' },
    ],
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  serverOrders.set(order.id, order);
  if (data.idempotencyKey) {
    processedIdempotencyKeys.set(data.idempotencyKey, order);
  }

  res.status(201).json({
    order,
    couponError: computed.pricing.couponError,
  });
});

// Public Order Tracking (requires exact order number + matching phone digits)
const trackSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(7).max(20),
});

app.post('/api/orders/track', (req, res) => {
  const parsed = trackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter both your Order ID and registered phone number.' });
    return;
  }
  const targetOrderNo = parsed.data.orderNumber.toUpperCase();
  const targetPhone = normalizePhoneDigits(parsed.data.phone);

  const match = Array.from(serverOrders.values()).find(
    (o) =>
      o.orderNumber.toUpperCase() === targetOrderNo &&
      normalizePhoneDigits(o.customerPhone) === targetPhone
  );

  if (!match) {
    res.status(404).json({
      error: 'No order found matching that Order ID and phone number.',
    });
    return;
  }
  res.json({ order: match });
});

// ─── Admin API Routes (Protected) ────────────────────────────────────────────
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = Array.from(serverOrders.values()).sort((a, b) =>
    b.createdAtIso.localeCompare(a.createdAtIso)
  );
  res.json({ orders });
});

const statusUpdateSchema = z.object({
  status: z.enum(['placed', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled']),
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
  cancellationReason: z.string().max(240).optional(),
  note: z.string().max(200).optional(),
});

app.patch('/api/admin/orders/:orderId/status', requireAdmin, (req, res) => {
  const orderId = String(req.params.orderId);
  const existingOrder = serverOrders.get(orderId);
  if (!existingOrder) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const parsed = statusUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status update payload.' });
    return;
  }
  const nowIso = new Date().toISOString();
  const updated: Order = {
    ...existingOrder,
    status: parsed.data.status,
    paymentStatus: parsed.data.paymentStatus ?? existingOrder.paymentStatus,
    cancellationReason:
      parsed.data.status === 'cancelled'
        ? parsed.data.cancellationReason || existingOrder.cancellationReason
        : existingOrder.cancellationReason,
    statusHistory: [
      ...existingOrder.statusHistory,
      {
        status: parsed.data.status,
        atIso: nowIso,
        note: parsed.data.note || parsed.data.cancellationReason,
      },
    ],
    updatedAtIso: nowIso,
  };
  serverOrders.set(orderId, updated);
  res.json({ order: updated });
});

app.post('/api/admin/sync-catalog', requireAdmin, (req, res) => {
  if (Array.isArray(req.body?.items)) {
    catalogItems = req.body.items;
  }
  if (Array.isArray(req.body?.coupons)) {
    catalogCoupons = req.body.coupons;
  }
  if (req.body?.settings && typeof req.body.settings === 'object') {
    currentSettings = { ...currentSettings, ...req.body.settings };
  }
  res.json({ ok: true });
});

// ─── Razorpay Payment Integration (when env credentials exist) ───────────────
app.post('/api/payments/razorpay/create-order', async (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    res.status(503).json({
      configured: false,
      error:
        'Online payment gateway credentials are not yet configured. Please use Cash on Delivery or UPI confirmation.',
    });
    return;
  }

  const orderId = String(req.body?.orderId || '');
  const order = serverOrders.get(orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  try {
    const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(order.total * 100),
        currency: 'INR',
        receipt: order.orderNumber,
      }),
    });
    const data = await rzpRes.json();
    if (!rzpRes.ok) {
      res.status(502).json({ error: data?.error?.description || 'Razorpay order creation failed.' });
      return;
    }
    res.json({
      configured: true,
      razorpayOrderId: data.id,
      amount: data.amount,
      currency: data.currency,
      keyId,
    });
  } catch (error) {
    console.error('Razorpay error:', error);
    res.status(500).json({ error: 'Failed to contact payment gateway.' });
  }
});

app.post('/api/payments/razorpay/verify', (req, res) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    res.status(503).json({ error: 'Payment gateway secret is not configured.' });
    return;
  }
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    res.status(400).json({ error: 'Missing payment verification parameters.' });
    return;
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (!safeEqualHex(expected, String(razorpay_signature))) {
    res.status(400).json({ error: 'Invalid payment signature verification.' });
    return;
  }

  const order = serverOrders.get(String(orderId));
  if (order) {
    order.paymentStatus = 'paid';
    order.transactionRef = String(razorpay_payment_id);
    order.updatedAtIso = new Date().toISOString();
    serverOrders.set(order.id, order);
  }
  res.json({ verified: true, transactionRef: razorpay_payment_id });
});

app.post('/api/payments/razorpay/webhook', (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    res.status(503).json({ error: 'Webhook secret not configured.' });
    return;
  }
  const sig = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = req.body as Buffer;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');
  if (!safeEqualHex(expected, sig)) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }
  try {
    const event = JSON.parse(rawBody.toString('utf8'));
    const receipt = event?.payload?.payment?.entity?.notes?.receipt;
    if (event?.event === 'payment.captured' && receipt) {
      const target = Array.from(serverOrders.values()).find((o) => o.orderNumber === receipt);
      if (target) {
        target.paymentStatus = 'paid';
        target.transactionRef = String(event.payload.payment.entity.id || '');
        target.updatedAtIso = new Date().toISOString();
        serverOrders.set(target.id, target);
      }
    }
    res.json({ received: true });
  } catch {
    res.status(400).json({ error: 'Malformed webhook payload.' });
  }
});

// ─── Server-Side Gemini AI Features ──────────────────────────────────────────
// 1. Low-latency menu concierge using gemini-3.5-flash-lite
const aiPromptSchema = z.object({
  prompt: z.string().trim().min(2).max(1200),
});

app.post('/api/ai/concierge', async (req, res) => {
  const parsed = aiPromptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please ask a short question about our menu.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const menuSummary = catalogItems
      .filter((item) => item.isAvailable)
      .map(
        (item) =>
          `${item.name} (${item.isVeg ? 'Veg' : 'Non-Veg'}, ${item.categoryName}, ₹${item.discountPrice ?? item.price}, Spice: ${item.spiceLevel})`
      )
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: `You are Dawat Hub's warm, concise dining concierge. Recommend specific dishes strictly from this live menu with prices in ₹, keeping answers under 90 words and friendly:\n${menuSummary}`,
      input: parsed.data.prompt,
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
    });

    res.json({
      reply: interaction.output_text ?? 'I recommend our Hyderabadi Chicken Dum Biryani paired with Mango Kesar Lassi.',
      model: 'gemini-3.5-flash-lite',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to reach dining concierge.';
    res.status(500).json({ error: message });
  }
});

// 2. Deep reasoning planner using gemini-4-carbon (ThinkingLevel.HIGH, no max_output_tokens)
app.post('/api/ai/deep-plan', async (req, res) => {
  const parsed = aiPromptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please describe your event, guest count, or strategy question.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const menuSummary = catalogItems
      .map(
        (item) =>
          `${item.name} | ${item.categoryName} | ${item.isVeg ? 'Veg' : 'Non-Veg'} | ₹${item.discountPrice ?? item.price} | Available: ${item.isAvailable}`
      )
      .join('\n');

    const ordersSummary = Array.from(serverOrders.values())
      .map((o) => `${o.orderNumber}: ₹${o.total} (${o.status}, ${o.paymentMethod})`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-carbon',
      system_instruction: `You are Dawat Hub's senior culinary & operations strategist. Provide thoughtful, structured, practical plans for catering feasts, dietary balancing, and revenue optimization using only our actual menu and orders below.\n\nMenu:\n${menuSummary}\n\nRecent Orders:\n${ordersSummary}`,
      input: parsed.data.prompt,
      generation_config: {
        thinking_level: 'high',
      },
      store: false,
    });

    res.json({
      reply: interaction.output_text ?? 'Unable to generate strategic plan.',
      model: 'gemini-4-carbon',
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Deep planning requires a configured Gemini API key.';
    res.status(500).json({ error: message });
  }
});

// ─── Vite Dev Middleware / Production Static Assets ──────────────────────────
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dawat Hub server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Dawat Hub server:', err);
  process.exit(1);
});
