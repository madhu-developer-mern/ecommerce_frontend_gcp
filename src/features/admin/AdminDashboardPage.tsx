import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  AreaChart, Area, PieChart, Pie, Cell, Legend,
} from 'recharts';
import {
  AlertTriangle, ArrowUpRight, DollarSign, Package, ShoppingCart, TrendingUp, Users, RefreshCcw,
} from 'lucide-react';
import { apiClient } from '@/api/client';
import { Spinner } from '@/components/ui/Primitives';
import { formatCurrency, formatDateTime, ORDER_STATUS_COLORS } from '@/utils/format';

const CHART_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export function AdminDashboardPage({ analyticsMode = false }: { analyticsMode?: boolean }) {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await apiClient.get('/analytics/dashboard')).data.data,
  });

  if (isLoading) return <Spinner label="Loading PostgreSQL analytics..." />;
  if (!data) return null;

  const { kpis, charts, recent_orders, recent_customers } = data;

  const statCards = [
    { label: 'Total Revenue', value: formatCurrency(kpis.total_revenue), icon: DollarSign, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Orders', value: kpis.total_orders, icon: ShoppingCart, tone: 'text-brand-600 bg-brand-50' },
    { label: 'Total Customers', value: kpis.total_customers, icon: Users, tone: 'text-sky-600 bg-sky-50' },
    { label: 'Active Products', value: kpis.total_products, icon: Package, tone: 'text-purple-600 bg-purple-50' },
    { label: "Today's Sales", value: formatCurrency(kpis.today_sales), icon: TrendingUp, tone: 'text-indigo-600 bg-indigo-50' },
    { label: "Today's Orders", value: kpis.today_orders, icon: ShoppingCart, tone: 'text-cyan-600 bg-cyan-50' },
    { label: 'Avg Order Value', value: formatCurrency(kpis.average_order_value), icon: DollarSign, tone: 'text-teal-600 bg-teal-50' },
    { label: '30d Sales Growth', value: `${kpis.sales_growth_percent}%`, icon: ArrowUpRight, tone: 'text-emerald-600 bg-emerald-50' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {analyticsMode ? 'Business Intelligence & Analytics' : 'Executive Dashboard'}
          </h1>
          <p className="text-sm text-slate-500">Real-time metrics computed directly from PostgreSQL.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/reports" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
            Export Reports
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{c.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${c.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Operational Health Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Pending Orders</p>
          <p className="text-lg font-bold text-amber-600 mt-1">{kpis.pending_orders}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Completed Orders</p>
          <p className="text-lg font-bold text-emerald-600 mt-1">{kpis.completed_orders}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Cancelled Orders</p>
          <p className="text-lg font-bold text-rose-600 mt-1">{kpis.cancelled_orders}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Low Stock</p>
          <p className="text-lg font-bold text-amber-600 mt-1">{kpis.low_stock_products}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Out of Stock</p>
          <p className="text-lg font-bold text-rose-600 mt-1">{kpis.out_of_stock_products}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1"><RefreshCcw className="w-3.5 h-3.5" /> Total Refunds</p>
          <p className="text-lg font-bold text-slate-900 mt-1">{formatCurrency(kpis.total_refunds)}</p>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-bold text-slate-900 mb-4">Monthly Revenue Trend (INR)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthly_revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#4f46e5" fill="#c7d2fe" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-bold text-slate-900 mb-4">Sales by Category</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.sales_by_category}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-bold text-slate-900 mb-4">Payment Method Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.payment_method_distribution} dataKey="count" nameKey="method" outerRadius={85} label>
                  {charts.payment_method_distribution.map((_: unknown, idx: number) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-bold text-slate-900 mb-4">Order Status Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.order_status_distribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="status" type="category" width={110} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0ea5e9" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-bold text-slate-900 mb-4">Top-Selling Products</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase border-b">
              <tr>
                <th className="py-2.5">Product</th>
                <th className="py-2.5">SKU</th>
                <th className="py-2.5 text-right">Units Sold</th>
                <th className="py-2.5 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {charts.top_selling_products.map((tp: { name: string; sku: string; units_sold: number; revenue: number }, idx: number) => (
                <tr key={idx}>
                  <td className="py-2.5 font-medium text-slate-900">{tp.name}</td>
                  <td className="py-2.5 text-slate-500">{tp.sku}</td>
                  <td className="py-2.5 text-right font-semibold">{tp.units_sold}</td>
                  <td className="py-2.5 text-right font-bold">{formatCurrency(tp.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {!analyticsMode && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-slate-900">Recent Orders</h2>
              <Link to="/admin/orders" className="text-xs font-semibold text-brand-600">View all</Link>
            </div>
            <div className="divide-y divide-slate-100 text-sm">
              {recent_orders.map((o: { id: string; order_number: string; customer: string; status: string; total_amount: string }) => (
                <div key={o.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <Link to={`/admin/orders/${o.id}`} className="font-semibold text-slate-900 hover:text-brand-600">{o.order_number}</Link>
                    <p className="text-xs text-slate-500">{o.customer}</p>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${ORDER_STATUS_COLORS[o.status] || ''}`}>{o.status}</span>
                    <p className="text-xs font-bold mt-1">{formatCurrency(o.total_amount)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-slate-900">Recent Customers</h2>
              <Link to="/admin/customers" className="text-xs font-semibold text-brand-600">View all</Link>
            </div>
            <div className="divide-y divide-slate-100 text-sm">
              {recent_customers.map((c: { id: string; full_name: string; email: string; created_at: string }) => (
                <div key={c.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-900">{c.full_name}</p>
                    <p className="text-xs text-slate-500">{c.email}</p>
                  </div>
                  <span className="text-xs text-slate-400">{formatDateTime(c.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
