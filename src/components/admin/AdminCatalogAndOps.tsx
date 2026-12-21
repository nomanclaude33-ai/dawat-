import React, { useMemo, useState } from 'react';
import {
  Check,
  Database,
  Download,
  Pencil,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { IMG_BIRYANI, IMG_BUTTER_CHICKEN, IMG_DESSERT, IMG_PIZZA, IMG_TANDOORI } from '../../data/seedData';
import { formatINR } from '../../lib/pricing';
import type { Coupon, FoodCategory, FoodItem, RestaurantSettings, SpiceLevel } from '../../types/dawat';

const PRESET_IMAGES = [
  { label: 'Biryani', url: IMG_BIRYANI },
  { label: 'Butter Chicken', url: IMG_BUTTER_CHICKEN },
  { label: 'Tandoori Platter', url: IMG_TANDOORI },
  { label: 'Artisan Pizza', url: IMG_PIZZA },
  { label: 'Dessert & Lassi', url: IMG_DESSERT },
];

export const AdminMenuSection: React.FC = () => {
  const { menuItems, categories, adminUpsertMenuItem, adminDeleteMenuItem } = useStore();
  const [editing, setEditing] = useState<FoodItem | null>(null);
  const [showForm, setShowForm] = useState(false);

  const blankItem: FoodItem = {
    id: `dish-${Date.now()}`,
    name: '',
    description: '',
    categoryId: categories[0]?.id || 'biryani',
    categoryName: categories[0]?.name || 'Biryani',
    price: 299,
    imageUrl: IMG_BIRYANI,
    isVeg: true,
    isAvailable: true,
    isFeatured: false,
    isBestseller: false,
    spiceLevel: 'Medium',
    prepTimeMins: 20,
    rating: 4.7,
  };

  const openAdd = () => {
    setEditing({ ...blankItem, id: `dish-${Date.now()}` });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    const cat = categories.find((c) => c.id === editing.categoryId);
    await adminUpsertMenuItem({
      ...editing,
      categoryName: cat?.name || editing.categoryName,
      price: Number(editing.price),
      discountPrice:
        editing.discountPrice && Number(editing.discountPrice) > 0
          ? Number(editing.discountPrice)
          : undefined,
    });
    setShowForm(false);
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-600">{menuItems.length} dishes on menu</p>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#701C2C] text-white text-xs font-semibold hover:bg-[#521320] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Dish</span>
        </button>
      </div>

      {showForm && editing && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-xl border border-neutral-200 p-5 grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <h3 className="md:col-span-2 font-semibold text-base text-[#242424]">
            {menuItems.some((m) => m.id === editing.id) ? 'Edit Food Item' : 'Add Food Item'}
          </h3>
          <input
            type="text"
            required
            placeholder="Dish name"
            value={editing.name}
            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
          <select
            value={editing.categoryId}
            onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            placeholder="Description"
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="md:col-span-2 rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={1}
            required
            placeholder="Price (INR)"
            value={editing.price}
            onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
          />
          <input
            type="number"
            min={0}
            placeholder="Offer / Discount Price (optional)"
            value={editing.discountPrice ?? ''}
            onChange={(e) =>
              setEditing({
                ...editing,
                discountPrice: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
          />
          <select
            value={editing.spiceLevel}
            onChange={(e) =>
              setEditing({ ...editing, spiceLevel: e.target.value as SpiceLevel })
            }
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          >
            {(['None', 'Mild', 'Medium', 'Spicy', 'Royal Hot'] as SpiceLevel[]).map((s) => (
              <option key={s} value={s}>
                Spice: {s}
              </option>
            ))}
          </select>
          <select
            value={editing.imageUrl}
            onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          >
            {PRESET_IMAGES.map((img) => (
              <option key={img.url} value={img.url}>
                Photo: {img.label}
              </option>
            ))}
          </select>
          <div className="md:col-span-2 flex flex-wrap items-center gap-5 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isVeg}
                onChange={(e) => setEditing({ ...editing, isVeg: e.target.checked })}
                className="accent-emerald-700"
              />
              Vegetarian
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isAvailable}
                onChange={(e) => setEditing({ ...editing, isAvailable: e.target.checked })}
                className="accent-[#701C2C]"
              />
              Available
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isFeatured)}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                className="accent-[#701C2C]"
              />
              Featured on Home
            </label>
          </div>
          <div className="md:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-neutral-200 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#701C2C] text-white text-xs font-semibold cursor-pointer"
            >
              Save Dish
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-neutral-50 border-b border-neutral-200 text-left text-xs text-neutral-500">
              <th className="py-3 px-4 font-semibold">Dish</th>
              <th className="py-3 px-4 font-semibold">Category</th>
              <th className="py-3 px-4 font-semibold text-right">Price</th>
              <th className="py-3 px-4 font-semibold">Type</th>
              <th className="py-3 px-4 font-semibold">Availability</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {menuItems.map((item) => (
              <tr key={item.id}>
                <td className="py-2.5 px-4 font-medium text-[#242424]">{item.name}</td>
                <td className="py-2.5 px-4 text-neutral-600">{item.categoryName}</td>
                <td className="py-2.5 px-4 text-right tabular-nums">
                  {item.discountPrice ? (
                    <span>
                      <strong>{formatINR(item.discountPrice)}</strong>{' '}
                      <span className="line-through text-xs text-neutral-400">
                        {formatINR(item.price)}
                      </span>
                    </span>
                  ) : (
                    formatINR(item.price)
                  )}
                </td>
                <td className="py-2.5 px-4 text-xs">{item.isVeg ? 'Veg' : 'Non-Veg'}</td>
                <td className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() =>
                      adminUpsertMenuItem({ ...item, isAvailable: !item.isAvailable })
                    }
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      item.isAvailable
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-neutral-100 text-neutral-600 border border-neutral-300'
                    }`}
                  >
                    {item.isAvailable ? 'Available' : 'Unavailable'}
                  </button>
                </td>
                <td className="py-2.5 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(item);
                      setShowForm(true);
                    }}
                    aria-label={`Edit ${item.name}`}
                    className="p-1.5 text-neutral-600 hover:text-[#701C2C] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adminDeleteMenuItem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="p-1.5 text-neutral-600 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminCategoriesSection: React.FC = () => {
  const { categories, adminUpsertCategory, adminDeleteCategory } = useStore();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const cat: FoodCategory = {
      id: slug,
      name: name.trim(),
      slug,
      description: desc.trim(),
      sortOrder: categories.length + 1,
      isActive: true,
    };
    await adminUpsertCategory(cat);
    setName('');
    setDesc('');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New category name"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm flex-1"
        />
        <input
          type="text"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Short description"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm flex-1"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#701C2C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          Add Category
        </button>
      </form>

      <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-neutral-50 border-b border-neutral-200 text-left text-xs text-neutral-500">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="py-2.5 px-4 tabular-nums">{cat.sortOrder}</td>
                <td className="py-2.5 px-4 font-medium">{cat.name}</td>
                <td className="py-2.5 px-4 text-xs text-neutral-600">{cat.description}</td>
                <td className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => adminUpsertCategory({ ...cat, isActive: !cat.isActive })}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      cat.isActive
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-neutral-100 text-neutral-600 border border-neutral-300'
                    }`}
                  >
                    {cat.isActive ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="py-2.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => adminDeleteCategory(cat.id)}
                    aria-label={`Delete ${cat.name}`}
                    className="p-1.5 text-neutral-600 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminCustomersSection: React.FC = () => {
  const { adminOrders } = useStore();
  const [search, setSearch] = useState('');

  const customers = useMemo(() => {
    const map = new Map<
      string,
      { name: string; phone: string; email: string; orders: number; totalSpent: number }
    >();
    for (const o of adminOrders) {
      const key = o.customerPhone || o.userId;
      const prev = map.get(key) || {
        name: o.customerName,
        phone: o.customerPhone,
        email: o.customerEmail || '—',
        orders: 0,
        totalSpent: 0,
      };
      prev.orders += 1;
      if (o.status !== 'cancelled') prev.totalSpent += o.total;
      map.set(key, prev);
    }
    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter(
        (c) =>
          !q || c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
      )
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }, [adminOrders, search]);

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search customers by name or phone..."
        className="w-full max-w-sm rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm"
      />
      <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-neutral-50 border-b border-neutral-200 text-left text-xs text-neutral-500">
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4 text-right">Orders</th>
              <th className="py-3 px-4 text-right">Total Spending</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 tabular-nums">
            {customers.map((c) => (
              <tr key={c.phone}>
                <td className="py-2.5 px-4 font-medium">{c.name}</td>
                <td className="py-2.5 px-4 text-neutral-600">{c.phone}</td>
                <td className="py-2.5 px-4 text-neutral-600">{c.email}</td>
                <td className="py-2.5 px-4 text-right">{c.orders}</td>
                <td className="py-2.5 px-4 text-right font-semibold">
                  {formatINR(c.totalSpent)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminPaymentsSection: React.FC = () => {
  const { adminOrders } = useStore();
  const collected = adminOrders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((s, o) => s + o.total, 0);
  const pending = adminOrders
    .filter((o) => o.paymentStatus === 'pending')
    .reduce((s, o) => s + o.total, 0);
  const codCount = adminOrders.filter((o) => o.paymentMethod === 'cod').length;
  const onlineCount = adminOrders.filter((o) => o.paymentMethod !== 'cod').length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Collected Payments</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">{formatINR(collected)}</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Pending Payments</p>
          <p className="text-xl font-bold text-amber-700 mt-1">{formatINR(pending)}</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">COD Orders</p>
          <p className="text-xl font-bold text-[#242424] mt-1">{codCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">UPI / Online Orders</p>
          <p className="text-xl font-bold text-[#242424] mt-1">{onlineCount}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-neutral-50 border-b border-neutral-200 text-left text-xs text-neutral-500">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Reference</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 tabular-nums">
            {adminOrders.map((o) => (
              <tr key={o.id}>
                <td className="py-2.5 px-4 font-mono text-xs">{o.orderNumber}</td>
                <td className="py-2.5 px-4 uppercase text-xs">{o.paymentMethod}</td>
                <td className="py-2.5 px-4 font-mono text-xs text-neutral-500">
                  {o.transactionRef || '—'}
                </td>
                <td className="py-2.5 px-4 capitalize text-xs font-semibold">{o.paymentStatus}</td>
                <td className="py-2.5 px-4 text-right font-semibold">{formatINR(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminCouponsSection: React.FC = () => {
  const { coupons, adminUpsertCoupon, adminDeleteCoupon } = useStore();
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(15);
  const [minOrderAmount, setMinOrderAmount] = useState(400);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const cp: Coupon = {
      id: code.trim().toLowerCase(),
      code: code.trim().toUpperCase(),
      description: description.trim() || 'Special discount offer',
      discountType,
      discountValue: Number(discountValue),
      minOrderAmount: Number(minOrderAmount),
      maxDiscount: discountType === 'percentage' ? 200 : undefined,
      expiresAt: '2028-12-31T23:59:59Z',
      isActive: true,
    };
    await adminUpsertCoupon(cp);
    setCode('');
    setDescription('');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-xl border border-neutral-200 p-4 grid grid-cols-1 md:grid-cols-6 gap-3"
      >
        <input
          type="text"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="CODE (e.g. ROYAL15)"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-xs font-mono uppercase"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          className="md:col-span-2 rounded-lg border border-neutral-300 px-3 py-2 text-xs"
        />
        <select
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value as typeof discountType)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-xs"
        >
          <option value="percentage">% Off</option>
          <option value="fixed">Flat ₹ Off</option>
        </select>
        <input
          type="number"
          min={1}
          value={discountValue}
          onChange={(e) => setDiscountValue(Number(e.target.value))}
          placeholder="Value"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-xs tabular-nums"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#701C2C] text-white text-xs font-semibold px-4 py-2 cursor-pointer"
        >
          Add Coupon
        </button>
      </form>

      <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-neutral-50 border-b border-neutral-200 text-left text-xs text-neutral-500">
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Offer</th>
              <th className="py-3 px-4">Min Order</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 tabular-nums">
            {coupons.map((cp) => (
              <tr key={cp.id}>
                <td className="py-2.5 px-4 font-mono font-semibold text-[#701C2C]">{cp.code}</td>
                <td className="py-2.5 px-4 text-xs text-neutral-700">{cp.description}</td>
                <td className="py-2.5 px-4 text-xs">{formatINR(cp.minOrderAmount)}</td>
                <td className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => adminUpsertCoupon({ ...cp, isActive: !cp.isActive })}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      cp.isActive
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {cp.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="py-2.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => adminDeleteCoupon(cp.id)}
                    aria-label={`Delete coupon ${cp.code}`}
                    className="p-1.5 text-neutral-500 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminReportsSection: React.FC = () => {
  const { adminOrders } = useStore();
  const [aiReport, setAiReport] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const exportCsv = () => {
    const header = ['OrderNumber', 'Date', 'Customer', 'Phone', 'Method', 'PaymentStatus', 'Status', 'Total'];
    const rows = adminOrders.map((o) => [
      o.orderNumber,
      o.createdAtIso,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerPhone,
      o.paymentMethod,
      o.paymentStatus,
      o.status,
      o.total.toFixed(2),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dawat-hub-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runDeepStrategy = async () => {
    setAiLoading(true);
    setAiError('');
    setAiReport('');
    try {
      const res = await fetch('/api/ai/deep-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt:
            'Analyze our recent orders and menu pricing. Provide 3 high-impact actions to increase average order value, reduce cancellations, and promote combos.',
        }),
      });
      const data = await res.json();
      if (!res.ok) setAiError(data.error || 'Could not run report analysis.');
      else setAiReport(data.reply);
    } catch {
      setAiError('Unable to reach strategy analyst.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#701C2C] text-white text-xs font-semibold cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Report</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save PDF</span>
        </button>
        <button
          type="button"
          onClick={runDeepStrategy}
          disabled={aiLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D6A84B] bg-[#FFF9F0] text-[#701C2C] text-xs font-semibold cursor-pointer"
        >
          <span>{aiLoading ? 'Analyzing...' : 'Run Deep Sales Strategy'}</span>
        </button>
      </div>

      {aiError && <p className="text-xs text-rose-700">{aiError}</p>}
      {aiReport && (
        <div className="bg-[#FFF9F0] border border-[#D6A84B]/70 rounded-xl p-5 text-sm leading-relaxed whitespace-pre-line">
          {aiReport}
        </div>
      )}

      <div className="bg-white rounded-xl border border-neutral-200 p-5 grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div>
          <p className="text-xs text-neutral-500">Gross Revenue</p>
          <p className="text-xl font-bold mt-1">
            {formatINR(
              adminOrders
                .filter((o) => o.status !== 'cancelled')
                .reduce((s, o) => s + o.total, 0)
            )}
          </p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Total Discounts Given</p>
          <p className="text-xl font-bold mt-1">
            {formatINR(adminOrders.reduce((s, o) => s + o.discount, 0))}
          </p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Cancelled Orders</p>
          <p className="text-xl font-bold text-rose-700 mt-1">
            {adminOrders.filter((o) => o.status === 'cancelled').length}
          </p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Avg Order Value</p>
          <p className="text-xl font-bold mt-1">
            {(() => {
              const valid = adminOrders.filter((o) => o.status !== 'cancelled');
              const avg = valid.length
                ? valid.reduce((s, o) => s + o.total, 0) / valid.length
                : 0;
              return formatINR(avg);
            })()}
          </p>
        </div>
      </div>
    </div>
  );
};

export const AdminNotificationsSection: React.FC = () => {
  const { notifications, adminMarkNotificationRead, adminMarkAllNotificationsRead } = useStore();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-600">
          {notifications.filter((n) => !n.isRead).length} unread notifications
        </p>
        <button
          type="button"
          onClick={adminMarkAllNotificationsRead}
          className="text-xs font-semibold text-[#701C2C] hover:underline cursor-pointer"
        >
          Mark all read
        </button>
      </div>
      <div className="space-y-2.5">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
              n.isRead ? 'bg-white border-neutral-200' : 'bg-[#FFF9F0] border-[#D6A84B]'
            }`}
          >
            <div>
              <p className="text-sm font-semibold text-[#242424]">{n.title}</p>
              <p className="text-xs text-neutral-600 mt-0.5">{n.message}</p>
              <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">
                {new Date(n.createdAtIso).toLocaleString('en-IN')}
              </p>
            </div>
            {!n.isRead && (
              <button
                type="button"
                onClick={() => adminMarkNotificationRead(n.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 text-xs font-medium bg-white cursor-pointer"
              >
                <Check className="w-3 h-3" />
                Read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminSettingsSection: React.FC = () => {
  const { settings, adminUpdateSettings, adminSeedSampleData } = useStore();
  const [form, setForm] = useState<RestaurantSettings>(settings);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminUpdateSettings(form);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl border border-neutral-200 p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Restaurant Name
            </label>
            <input
              type="text"
              value={form.restaurantName}
              onChange={(e) => setForm({ ...form, restaurantName: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Opening Hours
            </label>
            <input
              type="text"
              value={form.openingHours}
              onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-neutral-600 mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Tax Rate (% GST)
            </label>
            <input
              type="number"
              min={0}
              max={28}
              step={0.5}
              value={form.taxRatePercent}
              onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Delivery Charge (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.deliveryCharge}
              onChange={(e) => setForm({ ...form, deliveryCharge: Number(e.target.value) })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Free Delivery Above (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.freeDeliveryThreshold}
              onChange={(e) =>
                setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Minimum Order Value (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.minOrderValue}
              onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-200 flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isOpen}
              onChange={(e) => setForm({ ...form, isOpen: e.target.checked })}
              className="accent-[#701C2C]"
            />
            Restaurant Open
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.acceptingOnlineOrders}
              onChange={(e) =>
                setForm({ ...form, acceptingOnlineOrders: e.target.checked })
              }
              className="accent-[#701C2C]"
            />
            Accepting Online Orders
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.deliveryAvailable}
              onChange={(e) => setForm({ ...form, deliveryAvailable: e.target.checked })}
              className="accent-[#701C2C]"
            />
            Home Delivery Enabled
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-lg bg-[#701C2C] text-white text-sm font-semibold hover:bg-[#521320] cursor-pointer"
          >
            Save Settings
          </button>

          <button
            type="button"
            onClick={adminSeedSampleData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-300 text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
          >
            <Database className="w-4 h-4 text-[#701C2C]" />
            <span>Seed Sample Catalog to Firestore</span>
          </button>
        </div>
      </form>
    </div>
  );
};
