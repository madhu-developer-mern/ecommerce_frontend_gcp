import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient, extractErrorMessage } from '@/api/client';
import { Pagination, Spinner } from '@/components/ui/Primitives';
import { ENV } from '@/config/env';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, formatDateTime, ORDER_STATUS_COLORS } from '@/utils/format';
import type { OrderSummary, PaginatedData } from '@/types';

export function AdminOrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery<PaginatedData<OrderSummary>>({
    queryKey: ['admin-orders', page, status, search],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), page_size: '20', scope: 'all' });
      if (status) p.set('status', status);
      if (search) p.set('search', search);
      return (await apiClient.get(`/orders/?${p.toString()}`)).data.data;
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Order Management</h1>
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search order # or email..." className="px-3 py-2 rounded-lg border bg-white text-sm w-64" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 rounded-lg border bg-white text-sm">
          <option value="">All Statuses</option>
          {['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {isLoading ? <Spinner /> : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b">
                <tr><th className="px-4 py-3">Order #</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3">Placed</th><th className="px-4 py-3 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y">
                {data?.items.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-semibold">{o.order_number}</td>
                    <td className="px-4 py-3 text-xs">{o.customer_name}<br /><span className="text-slate-400">{o.user_email}</span></td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${ORDER_STATUS_COLORS[o.status] || ''}`}>{o.status}</span></td>
                    <td className="px-4 py-3 text-xs">{o.payment?.payment_method} ({o.payment?.status})</td>
                    <td className="px-4 py-3 text-right font-bold">{formatCurrency(o.total_amount)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(o.placed_at)}</td>
                    <td className="px-4 py-3 text-right"><Link to={`/admin/orders/${o.id}`} className="text-brand-600 font-semibold text-xs hover:underline">Manage</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}

export function AdminOrderDetailPage() {
  const { orderId } = useParams();
  const { showToast } = useToast();
  const [targetStatus, setTargetStatus] = useState('CONFIRMED');
  const [note, setNote] = useState('');

  const { data: order, isLoading, refetch } = useQuery({
    queryKey: ['admin-order-detail', orderId],
    queryFn: async () => (await apiClient.get(`/orders/${orderId}`)).data.data,
    enabled: Boolean(orderId),
  });

  const updateStatus = useMutation({
    mutationFn: () => apiClient.patch(`/orders/${orderId}/status`, { status: targetStatus, note }),
    onSuccess: () => { refetch(); showToast('Order status updated', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const createShipment = useMutation({
    mutationFn: () => apiClient.post('/shipments/', { order_id: orderId }),
    onSuccess: () => { refetch(); showToast('Shipment created!', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (isLoading) return <Spinner />;
  if (!order) return null;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Order {order.order_number}</h1>
          <p className="text-sm text-slate-500">{order.customer_name} ({order.user_email})</p>
        </div>
        <div className="flex gap-2">
          <a href={`${ENV.API_BASE_URL}/orders/${order.id}/invoice`} target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-lg border bg-white text-xs font-semibold">
            Download Invoice PDF
          </a>
          {!order.shipment && order.status !== 'CANCELLED' && (
            <button onClick={() => createShipment.mutate()} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold">
              Create Shipment
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border p-5 flex flex-wrap gap-3 items-center">
        <span className="text-sm font-semibold">Current: {order.status}</span>
        <select value={targetStatus} onChange={(e) => setTargetStatus(e.target.value)} className="px-3 py-2 rounded-lg border text-sm">
          {['CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURNED'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input placeholder="Status note..." value={note} onChange={(e) => setNote(e.target.value)} className="px-3 py-2 rounded-lg border text-sm flex-1" />
        <button onClick={() => updateStatus.mutate()} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold">Update Status</button>
      </div>

      <div className="bg-white rounded-xl border p-6 space-y-3">
        <h2 className="font-bold">Items ({order.items.length})</h2>
        {order.items.map((it: { id: string; product_name: string; sku: string; quantity: number; line_total: string }) => (
          <div key={it.id} className="flex justify-between text-sm border-b pb-2">
            <span>{it.product_name} ({it.sku}) × {it.quantity}</span>
            <span className="font-bold">{formatCurrency(it.line_total)}</span>
          </div>
        ))}
        <div className="text-right font-bold text-base pt-2">Total: {formatCurrency(order.total_amount)}</div>
      </div>
    </div>
  );
}

export function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-payments', page, status],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), page_size: '20' });
      if (status) p.set('status', status);
      return (await apiClient.get(`/payments/?${p.toString()}`)).data.data;
    },
  });

  const refundMutation = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: string }) =>
      apiClient.post(`/payments/${id}/refund`, { amount, reason: 'Admin initiated refund' }),
    onSuccess: () => { refetch(); showToast('Refund processed!', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">Payment Management</h1>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 rounded-lg border bg-white text-sm">
          <option value="">All Statuses</option>
          {['PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {isLoading ? <Spinner /> : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b">
                <tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Order #</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3 text-right">Refunded</th><th className="px-4 py-3 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y">
                {data?.items.map((p: { id: string; reference_id: string; order_number: string; payment_method: string; status: string; amount: string; refunded_amount: string }) => {
                  const remaining = Number(p.amount) - Number(p.refunded_amount);
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs">{p.reference_id}</td>
                      <td className="px-4 py-3 font-medium">{p.order_number}</td>
                      <td className="px-4 py-3 text-xs">{p.payment_method}</td>
                      <td className="px-4 py-3 text-xs font-semibold">{p.status}</td>
                      <td className="px-4 py-3 text-right font-bold">{formatCurrency(p.amount)}</td>
                      <td className="px-4 py-3 text-right text-slate-500">{formatCurrency(p.refunded_amount)}</td>
                      <td className="px-4 py-3 text-right">
                        {(p.status === 'SUCCESS' || p.status === 'PARTIALLY_REFUNDED') && remaining > 0 && (
                          <button
                            onClick={() => refundMutation.mutate({ id: p.id, amount: remaining.toFixed(2) })}
                            className="px-2.5 py-1 rounded bg-amber-600 text-white text-xs font-semibold"
                          >
                            Full Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}

export function AdminShipmentsPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-shipments', page],
    queryFn: async () => (await apiClient.get(`/shipments/?page=${page}`)).data.data,
  });

  const updateShip = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiClient.patch(`/shipments/${id}/status`, { status, location: 'Bengaluru Distribution Hub' }),
    onSuccess: () => { refetch(); showToast('Shipment updated', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Shipment Management</h1>
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b">
              <tr><th className="px-4 py-3">Tracking #</th><th className="px-4 py-3">Order #</th><th className="px-4 py-3">Provider</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Advance Status</th></tr>
            </thead>
            <tbody className="divide-y">
              {data?.items.map((s: { id: string; tracking_number: string; order_number: string; shipping_provider: string; status: string }) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono text-xs">{s.tracking_number}</td>
                  <td className="px-4 py-3 font-medium">{s.order_number}</td>
                  <td className="px-4 py-3 text-xs">{s.shipping_provider}</td>
                  <td className="px-4 py-3 text-xs font-bold">{s.status}</td>
                  <td className="px-4 py-3 flex gap-1.5 flex-wrap">
                    {['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'].map((st) => (
                      <button key={st} onClick={() => updateShip.mutate({ id: s.id, status: st })} className="px-2 py-1 rounded border text-[11px] font-semibold hover:bg-slate-50">
                        {st}
                      </button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
      </div>
    </div>
  );
}

export function AdminReturnsRefundsPage({ focus = 'returns' }: { focus?: 'returns' | 'refunds' }) {
  const { showToast } = useToast();
  const { data: returns, refetch: refetchRet } = useQuery({ queryKey: ['admin-returns'], queryFn: async () => (await apiClient.get('/orders/returns')).data.data });
  const { data: refunds } = useQuery({ queryKey: ['admin-refunds'], queryFn: async () => (await apiClient.get('/payments/refunds')).data.data });

  const reviewReturn = useMutation({
    mutationFn: ({ id, status, issue_refund }: { id: string; status: string; issue_refund: boolean }) =>
      apiClient.patch(`/orders/returns/${id}`, { status, issue_refund, admin_notes: `Marked ${status} by admin` }),
    onSuccess: () => { refetchRet(); showToast('Return request updated', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">{focus === 'refunds' ? 'Refunds Management' : 'Returns & Refunds Management'}</h1>
      <div className="bg-white rounded-xl border p-6 space-y-3">
        <h2 className="font-bold">Return Requests</h2>
        {(returns?.items || []).map((r: { id: string; order_number: string; user_email: string; reason: string; status: string; refund_amount: string }) => (
          <div key={r.id} className="border-b py-3 flex flex-wrap justify-between items-center gap-3 text-sm">
            <div>
              <p className="font-semibold">{r.order_number} · {r.user_email}</p>
              <p className="text-xs text-slate-500">{r.reason} · Status: <b>{r.status}</b></p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => reviewReturn.mutate({ id: r.id, status: 'APPROVED', issue_refund: false })} className="px-3 py-1 rounded bg-blue-600 text-white text-xs font-semibold">Approve</button>
              <button onClick={() => reviewReturn.mutate({ id: r.id, status: 'REFUNDED', issue_refund: true })} className="px-3 py-1 rounded bg-emerald-600 text-white text-xs font-semibold">Receive & Refund</button>
              <button onClick={() => reviewReturn.mutate({ id: r.id, status: 'REJECTED', issue_refund: false })} className="px-3 py-1 rounded bg-rose-600 text-white text-xs font-semibold">Reject</button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border p-6 space-y-3">
        <h2 className="font-bold">Refund Ledger</h2>
        {(refunds?.items || []).map((rf: { id: string; refund_reference: string; order_number: string; amount: string; status: string; reason: string }) => (
          <div key={rf.id} className="border-b py-2.5 flex justify-between text-sm">
            <span>{rf.refund_reference} ({rf.order_number}) — {rf.reason}</span>
            <span className="font-bold text-emerald-700">{formatCurrency(rf.amount)} ({rf.status})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCouponsPage() {
  const { showToast } = useToast();
  const nowIso = new Date().toISOString();
  const nextMonthIso = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
  const [form, setForm] = useState({ code: '', name: '', discount_type: 'PERCENTAGE', discount_value: '15', minimum_order_value: '500', usage_limit: 100 });
  const { data, refetch } = useQuery({ queryKey: ['admin-coupons'], queryFn: async () => (await apiClient.get('/coupons/')).data.data });

  const createCoupon = useMutation({
    mutationFn: () => apiClient.post('/coupons/', { ...form, valid_from: nowIso, valid_until: nextMonthIso }),
    onSuccess: () => { setForm({ ...form, code: '', name: '' }); refetch(); showToast('Coupon created', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const deactivate = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/coupons/${id}`),
    onSuccess: () => { refetch(); showToast('Coupon deactivated', 'info'); },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Coupon Management</h1>
      <form onSubmit={(e) => { e.preventDefault(); createCoupon.mutate(); }} className="bg-white rounded-xl border p-4 grid sm:grid-cols-6 gap-3">
        <input required placeholder="CODE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="px-3 py-2 rounded-lg border text-sm uppercase" />
        <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-lg border text-sm sm:col-span-2" />
        <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className="px-3 py-2 rounded-lg border text-sm">
          <option value="PERCENTAGE">%</option><option value="FIXED">Fixed ₹</option>
        </select>
        <input required type="number" placeholder="Value" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <button className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Create</button>
      </form>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Value</th><th className="px-4 py-3">Used</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
          <tbody className="divide-y">
            {(data?.items || []).map((c: { id: string; code: string; discount_type: string; discount_value: string; times_used: number; usage_limit: number; is_active: boolean }) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-bold">{c.code}</td><td className="px-4 py-3 text-xs">{c.discount_type}</td><td className="px-4 py-3">{c.discount_value}</td>
                <td className="px-4 py-3">{c.times_used}/{c.usage_limit || '∞'}</td><td className="px-4 py-3">{c.is_active ? 'Active' : 'Inactive'}</td>
                <td className="px-4 py-3 text-right">{c.is_active && <button onClick={() => deactivate.mutate(c.id)} className="text-rose-600 text-xs font-semibold">Deactivate</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const { data, refetch } = useQuery({ queryKey: ['admin-reviews', page], queryFn: async () => (await apiClient.get(`/reviews/?page=${page}`)).data.data });
  const moderate = useMutation({
    mutationFn: ({ id, moderation_status }: { id: string; moderation_status: string }) => apiClient.patch(`/reviews/${id}/moderate`, { moderation_status }),
    onSuccess: () => { refetch(); showToast('Review moderated', 'success'); },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Review Moderation</h1>
      <div className="bg-white rounded-xl border divide-y">
        {(data?.items || []).map((r: { id: string; product_name: string; author_name: string; rating: number; title: string; comment: string; moderation_status: string }) => (
          <div key={r.id} className="p-4 flex flex-wrap justify-between items-center gap-4 text-sm">
            <div>
              <p className="font-semibold">{r.product_name} — {r.rating}★ ({r.moderation_status})</p>
              <p className="text-xs text-slate-700 font-medium">{r.title} by {r.author_name}</p>
              <p className="text-xs text-slate-500">{r.comment}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => moderate.mutate({ id: r.id, moderation_status: 'APPROVED' })} className="px-3 py-1 rounded bg-emerald-600 text-white text-xs font-semibold">Approve</button>
              <button onClick={() => moderate.mutate({ id: r.id, moderation_status: 'REJECTED' })} className="px-3 py-1 rounded bg-rose-600 text-white text-xs font-semibold">Reject</button>
            </div>
          </div>
        ))}
        <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
      </div>
    </div>
  );
}

export function AdminCustomersPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const { data, refetch } = useQuery({
    queryKey: ['admin-customers', page, search],
    queryFn: async () => (await apiClient.get(`/customers/?page=${page}&search=${encodeURIComponent(search)}`)).data.data,
  });
  const toggleCustomer = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiClient.patch(`/customers/${id}/status`, { account_status: is_active ? 'ACTIVE' : 'SUSPENDED', is_active }),
    onSuccess: () => { refetch(); showToast('Customer updated', 'success'); },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Customer Management</h1>
      <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search customer name or email..." className="px-3 py-2 rounded-lg border bg-white text-sm w-72" />
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b"><tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3 text-right">Total Spent</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
          <tbody className="divide-y">
            {(data?.items || []).map((c: { id: string; full_name: string; email: string; order_count: number; total_spent: string; is_active: boolean; account_status: string }) => (
              <tr key={c.id}>
                <td className="px-4 py-3"><span className="font-semibold">{c.full_name}</span><br /><span className="text-xs text-slate-500">{c.email}</span></td>
                <td className="px-4 py-3">{c.order_count}</td>
                <td className="px-4 py-3 text-right font-bold">{formatCurrency(c.total_spent)}</td>
                <td className="px-4 py-3 text-xs font-semibold">{c.account_status}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => toggleCustomer.mutate({ id: c.id, is_active: !c.is_active })} className="text-xs font-semibold text-brand-600 hover:underline">
                    {c.is_active ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
      </div>
    </div>
  );
}

export function AdminNotificationsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ title: '', message: '', action_url: '/products', send_email: false });
  const { data } = useQuery({ queryKey: ['admin-my-notifs'], queryFn: async () => (await apiClient.get('/notifications/')).data.data });
  const broadcast = useMutation({
    mutationFn: () => apiClient.post('/notifications/broadcast', form),
    onSuccess: (res) => { setForm({ title: '', message: '', action_url: '/products', send_email: false }); showToast(res.data.message, 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });
  return (
    <div className="space-y-8 max-w-4xl">
      <h1 className="text-2xl font-bold text-slate-900">Notification Management</h1>
      <form onSubmit={(e) => { e.preventDefault(); broadcast.mutate(); }} className="bg-white rounded-xl border p-6 space-y-4">
        <h2 className="font-bold">Broadcast Promotional Notification</h2>
        <input required placeholder="Notification Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
        <textarea required rows={3} placeholder="Message to all active customers..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.send_email} onChange={(e) => setForm({ ...form, send_email: e.target.checked })} /> Also send email (console backend)</label>
        <button className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Send Broadcast</button>
      </form>
      <div className="bg-white rounded-xl border p-6 space-y-2">
        <h2 className="font-bold mb-2">Recent System & Low-Stock Alerts</h2>
        {(data?.items || []).map((n: { id: string; title: string; message: string; created_at: string }) => (
          <div key={n.id} className="border-b py-2 text-sm"><p className="font-semibold">{n.title}</p><p className="text-xs text-slate-500">{n.message}</p></div>
        ))}
      </div>
    </div>
  );
}
