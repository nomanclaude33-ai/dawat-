import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../../context/StoreContext';
import { formatINR, ORDER_STATUS_META } from '../../lib/pricing';
import type { OrderStatus } from '../../types/dawat';

const STATUS_COLORS: Record<OrderStatus, string> = {
  placed: '#D97706',
  confirmed: '#2563EB',
  preparing: '#EA580C',
  ready: '#7C3AED',
  completed: '#16A34A',
  cancelled: '#DC2626',
};

export const AdminOverview: React.FC<{ onGoOrders: () => void }> = ({ onGoOrders }) => {
  const { adminOrders } = useStore();
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);

    let totalOrders = 0;
    let todaysOrders = 0;
    let pendingOrders = 0;
    let completedOrders = 0;
    let totalRevenue = 0;
    let monthlyRevenue = 0;
    const customerSet = new Set<string>();
    const itemMap = new Map<string, { name: string; qty: number; revenue: number }>();

    for (const o of adminOrders) {
      totalOrders += 1;
      customerSet.add(o.customerPhone || o.userId);
      const day = o.createdAtIso.slice(0, 10);
      if (day === todayStr) todaysOrders += 1;
      if (['placed', 'confirmed', 'preparing', 'ready'].includes(o.status)) pendingOrders += 1;
      if (o.status === 'completed') completedOrders += 1;
      if (o.status !== 'cancelled') {
        totalRevenue += o.total;
        if (day.startsWith(monthStr)) monthlyRevenue += o.total;
        for (const it of o.items) {
          const prev = itemMap.get(it.name) || { name: it.name, qty: 0, revenue: 0 };
          prev.qty += it.quantity;
          prev.revenue += it.lineTotal;
          itemMap.set(it.name, prev);
        }
      }
    }

    const bestSellers = Array.from(itemMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return {
      totalOrders,
      todaysOrders,
      pendingOrders,
      completedOrders,
      totalRevenue,
      monthlyRevenue,
      totalCustomers: customerSet.size,
      bestSellers,
    };
  }, [adminOrders]);

  const salesSeries = useMemo(() => {
    const active = adminOrders.filter((o) => o.status !== 'cancelled');
    const bucket = new Map<string, number>();

    for (const o of active) {
      const dt = new Date(o.createdAtIso);
      let label = '';
      if (range === 'daily') {
        label = dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      } else if (range === 'weekly') {
        const wk = Math.ceil(dt.getDate() / 7);
        label = `Wk ${wk} ${dt.toLocaleDateString('en-IN', { month: 'short' })}`;
      } else {
        label = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      }
      bucket.set(label, (bucket.get(label) || 0) + Math.round(o.total));
    }

    const entries = Array.from(bucket.entries()).map(([label, revenue]) => ({
      label,
      revenue,
    }));
    return entries.length > 0 ? entries.reverse() : [{ label: 'Today', revenue: 0 }];
  }, [adminOrders, range]);

  const statusDistribution = useMemo(() => {
    const counts = new Map<OrderStatus, number>();
    for (const o of adminOrders) {
      counts.set(o.status, (counts.get(o.status) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([status, value]) => ({
      status,
      name: ORDER_STATUS_META[status].shortLabel,
      value,
      color: STATUS_COLORS[status],
    }));
  }, [adminOrders]);

  const kpis = [
    { label: 'Total Orders', value: stats.totalOrders.toLocaleString('en-IN'), isText: false },
    { label: "Today's Orders", value: stats.todaysOrders.toLocaleString('en-IN'), isText: false },
    { label: 'Pending Orders', value: stats.pendingOrders.toLocaleString('en-IN'), isText: false },
    { label: 'Completed Orders', value: stats.completedOrders.toLocaleString('en-IN'), isText: false },
    { label: 'Total Revenue', value: formatINR(stats.totalRevenue), isText: false },
    { label: 'Monthly Revenue', value: formatINR(stats.monthlyRevenue), isText: false },
    { label: 'Total Customers', value: stats.totalCustomers.toLocaleString('en-IN'), isText: false },
    {
      label: 'Top Seller',
      value: stats.bestSellers[0]?.name || '—',
      isText: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white rounded-xl border border-neutral-200 p-4 sm:p-5 flex flex-col justify-between"
          >
            <p className="text-xs font-medium text-neutral-500">{k.label}</p>
            <p
              className={
                k.isText
                  ? 'mt-1.5 text-base font-bold leading-snug text-[#242424] line-clamp-2'
                  : 'mt-1.5 text-2xl font-bold text-[#242424] tabular-nums truncate'
              }
            >
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Sales Bar Chart */}
        <div className="xl:col-span-8 bg-white rounded-xl border border-neutral-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold text-[#242424]">Sales Overview (INR)</h2>
            <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
              {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                    range === r
                      ? 'bg-white text-[#701C2C] shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#525252' }} />
                <YAxis tick={{ fontSize: 12, fill: '#525252' }} />
                <Tooltip
                  formatter={(v: unknown) => [formatINR(Number(v)), 'Revenue']}
                />
                <Bar
                  dataKey="revenue"
                  fill="#701C2C"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={56}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution Pie */}
        <div className="xl:col-span-4 bg-white rounded-xl border border-neutral-200 p-5 flex flex-col">
          <h2 className="text-base font-semibold text-[#242424] mb-4">
            Order Status Distribution
          </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-neutral-600">
            {statusDistribution.map((s) => (
              <span key={s.status} className="inline-flex items-center gap-1.5 tabular-nums">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                {s.name}: {s.value}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Best Selling & Quick Link */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-[#242424]">Best-Selling Dishes</h2>
          <button
            type="button"
            onClick={onGoOrders}
            className="text-xs font-semibold text-[#701C2C] hover:underline cursor-pointer"
          >
            Manage Orders
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-left text-xs text-neutral-500">
                <th className="py-2 pr-4 font-medium">Dish</th>
                <th className="py-2 px-4 font-medium text-right">Units Sold</th>
                <th className="py-2 pl-4 font-medium text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 tabular-nums">
              {stats.bestSellers.map((item) => (
                <tr key={item.name}>
                  <td className="py-2.5 pr-4 font-medium text-[#242424]">{item.name}</td>
                  <td className="py-2.5 px-4 text-right text-neutral-600">{item.qty}</td>
                  <td className="py-2.5 pl-4 text-right font-semibold text-[#242424]">
                    {formatINR(item.revenue)}
                  </td>
                </tr>
              ))}
              {stats.bestSellers.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-neutral-500">
                    No completed or active orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
