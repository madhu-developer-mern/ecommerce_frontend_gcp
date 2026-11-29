import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, PackageCheck, RefreshCw, RotateCcw, Truck } from 'lucide-react';
import { apiClient, extractErrorMessage } from '@/api/client';
import { Breadcrumbs, ConfirmDialog, EmptyState, Pagination, Spinner } from '@/components/ui/Primitives';
import { ENV } from '@/config/env';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, formatDateTime, ORDER_STATUS_COLORS } from '@/utils/format';
import type { OrderSummary, PaginatedData } from '@/types';

export function MyOrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  const { data, isLoading } = useQuery<PaginatedData<OrderSummary>>({
    queryKey: ['orders', page, status],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), page_size: '10', scope: 'mine' });
      if (status) p.set('status', status);
      return (await apiClient.get(`/orders/?${p.toString()}`)).data.data;
    },
  });

  if (isLoading) return <Spinner label="Loading your orders..." />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'My Orders' }]} />
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        >
          <option value="">All Statuses</option>
          {['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {!data?.items.length ? (
        <EmptyState title="No orders found" description="Orders you place will appear here." />
      ) : (
        <div className="space-y-4">
          {data.items.map((o) => (
            <div key={o.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <Link to={`/orders/${o.id}`} className="font-bold text-slate-900 hover:text-brand-600">
                    {o.order_number}
                  </Link>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${ORDER_STATUS_COLORS[o.status] || 'bg-slate-100'}`}>
                    {o.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Placed on {formatDateTime(o.placed_at)} · Payment: {o.payment?.payment_method} ({o.payment?.status})
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-base text-slate-900">{formatCurrency(o.total_amount)}</span>
                <Link to={`/orders/${o.id}`} className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50">
                  View Details
                </Link>
                {o.shipment && (
                  <Link to={`/orders/${o.id}/track`} className="px-3.5 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold">
                    Track
                  </Link>
                )}
              </div>
            </div>
          ))}
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [showReturnBox, setShowReturnBox] = useState(false);

  const { data: order, isLoading, refetch } = useQuery({
    queryKey: ['order-detail', orderId],
    queryFn: async () => (await apiClient.get(`/orders/${orderId}`)).data.data,
    enabled: Boolean(orderId),
  });

  const cancelMutation = useMutation({
    mutationFn: () => apiClient.post(`/orders/${orderId}/cancel`, { reason: 'Customer requested cancellation' }),
    onSuccess: () => {
      setConfirmCancel(false);
      refetch();
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      showToast('Order cancelled and inventory released', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const reorderMutation = useMutation({
    mutationFn: () => apiClient.post(`/orders/${orderId}/reorder`),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast(res.data.message, 'success');
      navigate('/cart');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const returnMutation = useMutation({
    mutationFn: () => apiClient.post(`/orders/${orderId}/returns`, { reason: returnReason }),
    onSuccess: () => {
      setShowReturnBox(false);
      refetch();
      showToast('Return request submitted', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (isLoading) return <Spinner label="Loading order details..." />;
  if (!order) return <EmptyState title="Order not found" />;

  const canCancel = ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED'].includes(order.status);
  const canReturn = order.status === 'DELIVERED';
  const needsPayment = order.payment && ['PENDING', 'PROCESSING', 'FAILED'].includes(order.payment.status) && order.payment.payment_method !== 'COD' && order.status !== 'CANCELLED';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'My Orders', to: '/orders' }, { label: order.order_number }]} />

      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{order.order_number}</h1>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${ORDER_STATUS_COLORS[order.status] || ''}`}>
              {order.status}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Placed on {formatDateTime(order.placed_at)}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {needsPayment && (
            <Link to={`/payment/${order.payment.id}`} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
              Complete / Retry Payment
            </Link>
          )}
          <a
            href={`${ENV.API_BASE_URL}/orders/${order.id}/invoice`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
          >
            <FileText className="w-4 h-4" /> Invoice PDF
          </a>
          <Link
            to={`/orders/${order.id}/track`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
          >
            <Truck className="w-4 h-4" /> Track
          </Link>
          <button
            onClick={() => reorderMutation.mutate()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold"
          >
            <RefreshCw className="w-4 h-4" /> Reorder
          </button>
          {canCancel && (
            <button
              onClick={() => setConfirmCancel(true)}
              className="px-3.5 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold"
            >
              Cancel Order
            </button>
          )}
          {canReturn && (
            <button
              onClick={() => setShowReturnBox(!showReturnBox)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold"
            >
              <RotateCcw className="w-4 h-4" /> Request Return
            </button>
          )}
        </div>
      </div>

      {showReturnBox && (
        <div className="bg-white rounded-xl border border-amber-200 p-5 space-y-3">
          <h3 className="font-semibold text-sm">Request Return & Refund</h3>
          <textarea
            rows={2}
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder="Describe reason for return..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <button
            disabled={returnReason.trim().length < 5}
            onClick={() => returnMutation.mutate()}
            className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold disabled:opacity-50"
          >
            Submit Return Request
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="font-bold text-slate-900">Order Items</h2>
          {order.items.map((item: { id: string; product_name: string; variant_name: string; sku: string; quantity: number; unit_price: string; line_total: string }) => (
            <div key={item.id} className="flex justify-between items-center border-b border-slate-100 pb-3 text-sm">
              <div>
                <p className="font-semibold text-slate-900">{item.product_name}</p>
                <p className="text-xs text-slate-500">{item.variant_name} · SKU: {item.sku} · Qty: {item.quantity}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-900">{formatCurrency(item.line_total)}</p>
                <p className="text-xs text-slate-500">{formatCurrency(item.unit_price)} each</p>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2 text-sm">
            <h2 className="font-bold text-slate-900 mb-2">Financial Summary</h2>
            <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatCurrency(order.subtotal_amount)}</span></div>
            <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{formatCurrency(order.discount_amount)}</span></div>
            <div className="flex justify-between text-slate-600"><span>Tax</span><span>{formatCurrency(order.tax_amount)}</span></div>
            <div className="flex justify-between text-slate-600"><span>Shipping</span><span>{formatCurrency(order.shipping_amount)}</span></div>
            <div className="flex justify-between font-bold text-base border-t pt-2"><span>Total</span><span>{formatCurrency(order.total_amount)}</span></div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm space-y-2">
            <h2 className="font-bold text-slate-900">Shipping Address</h2>
            <p className="font-medium">{order.shipping_address?.full_name}</p>
            <p className="text-slate-600 text-xs">
              {order.shipping_address?.address_line_1}, {order.shipping_address?.city}, {order.shipping_address?.state} - {order.shipping_address?.postal_code}
            </p>
            <p className="text-slate-500 text-xs">{order.shipping_address?.phone}</p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel Order"
        message="Are you sure you want to cancel this order? Reserved or committed stock will be released and eligible online payments refunded."
        confirmLabel="Cancel Order"
        danger
        onConfirm={() => cancelMutation.mutate()}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}

export function OrderTrackingPage() {
  const { orderId } = useParams();
  const { data: order, isLoading } = useQuery({
    queryKey: ['order-detail', orderId],
    queryFn: async () => (await apiClient.get(`/orders/${orderId}`)).data.data,
    enabled: Boolean(orderId),
  });

  const { data: shipment } = useQuery({
    queryKey: ['shipment-track', order?.shipment?.tracking_number],
    queryFn: async () => (await apiClient.get(`/shipments/track/${order.shipment.tracking_number}`)).data.data,
    enabled: Boolean(order?.shipment?.tracking_number),
  });

  if (isLoading) return <Spinner label="Loading tracking details..." />;
  if (!order) return <EmptyState title="Order not found" />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'My Orders', to: '/orders' }, { label: order.order_number, to: `/orders/${order.id}` }, { label: 'Track' }]} />
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <PackageCheck className="w-6 h-6 text-brand-600" /> Order Tracking — {order.order_number}
        </h1>
        {shipment ? (
          <div className="mt-4 space-y-4">
            <div className="grid sm:grid-cols-3 gap-4 bg-slate-50 rounded-xl p-4 text-sm">
              <div><span className="text-slate-500 block text-xs">Tracking Number</span><span className="font-bold">{shipment.tracking_number}</span></div>
              <div><span className="text-slate-500 block text-xs">Carrier</span><span className="font-semibold">{shipment.shipping_provider}</span></div>
              <div><span className="text-slate-500 block text-xs">Current Status</span><span className="font-bold text-brand-600">{shipment.status}</span></div>
            </div>
            <div className="space-y-3 pt-2">
              {shipment.history.map((h: { id: string; status: string; location: string; description: string; created_at: string }) => (
                <div key={h.id} className="flex gap-3 border-l-2 border-brand-600 pl-4 py-1">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{h.status} — {h.location}</p>
                    <p className="text-xs text-slate-600">{h.description}</p>
                    <p className="text-[11px] text-slate-400">{formatDateTime(h.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-slate-600">Shipment has not been dispatched yet. Order timeline:</p>
            {order.status_history.map((h: { new_status: string; note: string; created_at: string }, i: number) => (
              <div key={i} className="border-l-2 border-slate-300 pl-4 py-1 text-sm">
                <p className="font-semibold">{h.new_status}</p>
                <p className="text-xs text-slate-500">{h.note} · {formatDateTime(h.created_at)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ReturnRefundPage() {
  const { data: returns, isLoading } = useQuery({
    queryKey: ['my-returns'],
    queryFn: async () => (await apiClient.get('/orders/returns')).data.data,
  });

  const { data: refunds } = useQuery({
    queryKey: ['my-refunds'],
    queryFn: async () => (await apiClient.get('/payments/refunds')).data.data,
  });

  if (isLoading) return <Spinner label="Loading returns & refunds..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'Returns & Refunds' }]} />
      <h1 className="text-2xl font-bold text-slate-900">My Returns & Refunds</h1>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-bold text-slate-900 mb-4">Return Requests</h2>
        {!returns?.items.length ? (
          <p className="text-sm text-slate-500">No return requests submitted.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {returns.items.map((r: { id: string; order_id: string; order_number: string; status: string; reason: string; refund_amount: string; created_at: string }) => (
              <div key={r.id} className="py-3 flex justify-between items-center">
                <div>
                  <Link to={`/orders/${r.order_id}`} className="font-semibold text-brand-600">{r.order_number}</Link>
                  <p className="text-xs text-slate-600">{r.reason}</p>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-xs font-semibold">{r.status}</span>
                  <p className="text-xs text-slate-500 mt-1">{formatCurrency(r.refund_amount)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-bold text-slate-900 mb-4">Refund Transactions</h2>
        {!refunds?.items.length ? (
          <p className="text-sm text-slate-500">No refunds processed yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {refunds.items.map((rf: { id: string; refund_reference: string; order_number: string; amount: string; status: string; reason: string }) => (
              <div key={rf.id} className="py-3 flex justify-between items-center">
                <div>
                  <p className="font-semibold">{rf.refund_reference} ({rf.order_number})</p>
                  <p className="text-xs text-slate-500">{rf.reason}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-700">{formatCurrency(rf.amount)}</p>
                  <span className="text-xs text-slate-500">{rf.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
