import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, MapPin, ShieldCheck, Truck, XCircle } from 'lucide-react';
import { apiClient, extractErrorMessage } from '@/api/client';
import { Breadcrumbs, EmptyState, Spinner } from '@/components/ui/Primitives';
import { ENV } from '@/config/env';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency } from '@/utils/format';
import type { Address, CartData } from '@/types';

const STEPS = ['Cart Review', 'Shipping', 'Billing', 'Delivery', 'Coupon', 'Payment', 'Summary'];

export function CheckoutPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(0);
  const [shippingId, setShippingId] = useState('');
  const [billingId, setBillingId] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState('MOCK_UPI');
  const [couponCode, setCouponCode] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home', full_name: '', phone: '', address_line_1: '', city: '', state: '', postal_code: '',
  });
  const idempotencyKey = useMemo(() => `chk-${Date.now()}-${Math.random().toString(36).slice(2)}`, []);

  const { data: addresses, refetch: refetchAddresses } = useQuery<Address[]>({
    queryKey: ['addresses'],
    queryFn: async () => (await apiClient.get('/addresses/')).data.data,
  });

  const { data: preview, isLoading } = useQuery<CartData>({
    queryKey: ['checkout-preview', deliveryMethod, couponCode],
    queryFn: async () =>
      (await apiClient.post('/checkout/preview', { delivery_method: deliveryMethod, coupon_code: couponCode || null })).data.data,
  });

  useEffect(() => {
    if (addresses?.length && !shippingId) {
      const defShip = addresses.find((a) => a.is_default_shipping) || addresses[0];
      const defBill = addresses.find((a) => a.is_default_billing) || defShip;
      setShippingId(defShip.id);
      setBillingId(defBill.id);
    }
  }, [addresses, shippingId]);

  const addAddressMutation = useMutation({
    mutationFn: () => apiClient.post('/addresses/', { ...newAddr, is_default_shipping: true, is_default_billing: true }),
    onSuccess: async (res) => {
      await refetchAddresses();
      setShippingId(res.data.data.id);
      setBillingId(res.data.data.id);
      setShowNewAddr(false);
      showToast('Address saved', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const placeOrderMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/checkout/place-order', {
        shipping_address_id: shippingId,
        billing_address_id: billingId || shippingId,
        delivery_method: deliveryMethod,
        payment_method: paymentMethod,
        coupon_code: couponCode || null,
        idempotency_key: idempotencyKey,
        customer_notes: customerNotes,
        auto_capture_mock_payment: false,
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      const order = res.data.data.order;
      if (paymentMethod === 'COD') {
        navigate(`/order-confirmation/${order.id}`);
      } else {
        navigate(`/payment/${order.payment.id}?orderId=${order.id}`);
      }
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (isLoading) return <Spinner label="Preparing checkout..." />;
  if (!preview?.items.length) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <EmptyState
          title="Your cart is empty"
          action={<Link to="/products" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Shop Now</Link>}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }]} />
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Secure Checkout</h1>

      {/* Multi-step stepper */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            onClick={() => setStep(idx)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${
              step === idx
                ? 'bg-brand-600 text-white border-brand-600'
                : idx < step
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {idx + 1}. {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">1. Review Shopping Cart</h2>
              {preview.items.map((i) => (
                <div key={i.id} className="flex justify-between items-center border-b border-slate-100 pb-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{i.product_name}</p>
                    <p className="text-xs text-slate-500">{i.variant_name} × {i.quantity}</p>
                  </div>
                  <span className="font-bold">{formatCurrency(i.line_subtotal)}</span>
                </div>
              ))}
              <button onClick={() => setStep(1)} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                Continue to Shipping Address
              </button>
            </div>
          )}

          {(step === 1 || step === 2) && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-brand-600" />
                  {step === 1 ? '2. Select Shipping Address' : '3. Select Billing Address'}
                </h2>
                <button onClick={() => setShowNewAddr(!showNewAddr)} className="text-xs font-semibold text-brand-600 hover:underline">
                  + Add New Address
                </button>
              </div>

              {showNewAddr && (
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <input placeholder="Full Name" value={newAddr.full_name} onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
                    <input placeholder="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
                  </div>
                  <input placeholder="Address Line 1" value={newAddr.address_line_1} onChange={(e) => setNewAddr({ ...newAddr, address_line_1: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
                  <div className="grid grid-cols-3 gap-3">
                    <input placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
                    <input placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
                    <input placeholder="Postal Code" value={newAddr.postal_code} onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
                  </div>
                  <button onClick={() => addAddressMutation.mutate()} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                    Save Address
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(addresses || []).map((addr) => {
                  const selected = (step === 1 ? shippingId : billingId) === addr.id;
                  return (
                    <button
                      key={addr.id}
                      onClick={() => (step === 1 ? setShippingId(addr.id) : setBillingId(addr.id))}
                      className={`text-left p-4 rounded-xl border text-sm ${
                        selected ? 'border-brand-600 bg-brand-50/40 ring-1 ring-brand-600' : 'border-slate-200'
                      }`}
                    >
                      <div className="font-semibold text-slate-900">{addr.label} · {addr.full_name}</div>
                      <p className="text-xs text-slate-600 mt-1">{addr.address_line_1}, {addr.city}, {addr.state} - {addr.postal_code}</p>
                      <p className="text-xs text-slate-500 mt-1">{addr.phone}</p>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(step - 1)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium">Back</button>
                <button
                  disabled={step === 1 ? !shippingId : !billingId}
                  onClick={() => setStep(step + 1)}
                  className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2"><Truck className="w-5 h-5 text-brand-600" /> 4. Select Delivery Method</h2>
              {[
                { id: 'STANDARD', title: 'Standard Delivery (3-5 days)', desc: 'Free above free-shipping threshold' },
                { id: 'EXPRESS', title: 'Express Delivery (1-2 days)', desc: 'Priority air dispatch' },
                { id: 'SAME_DAY', title: 'Same-Day Delivery', desc: 'Available in metro fulfillment hubs' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setDeliveryMethod(m.id)}
                  className={`w-full text-left p-4 rounded-xl border ${
                    deliveryMethod === m.id ? 'border-brand-600 bg-brand-50/40 ring-1 ring-brand-600' : 'border-slate-200'
                  }`}
                >
                  <div className="font-semibold text-sm text-slate-900">{m.title}</div>
                  <p className="text-xs text-slate-500">{m.desc}</p>
                </button>
              ))}
              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm">Back</button>
                <button onClick={() => setStep(4)} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">Continue</button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">5. Apply Coupon</h2>
              <div className="flex gap-2">
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code (e.g. WELCOME10)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase"
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(3)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm">Back</button>
                <button onClick={() => setStep(5)} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">Continue to Payment</button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2"><CreditCard className="w-5 h-5 text-brand-600" /> 6. Select Payment Method</h2>
              {[
                { id: 'MOCK_UPI', title: 'Mock UPI Payment', desc: 'Instant local UPI simulation' },
                { id: 'MOCK_CARD', title: 'Mock Credit / Debit Card', desc: 'Simulated card authorization (no real card details stored)' },
                { id: 'MOCK_NETBANKING', title: 'Mock Online Banking', desc: 'Simulated netbanking portal' },
                { id: 'COD', title: 'Cash on Delivery (COD)', desc: 'Pay in cash or UPI upon delivery' },
              ].map((pm) => (
                <button
                  key={pm.id}
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`w-full text-left p-4 rounded-xl border ${
                    paymentMethod === pm.id ? 'border-brand-600 bg-brand-50/40 ring-1 ring-brand-600' : 'border-slate-200'
                  }`}
                >
                  <div className="font-semibold text-sm text-slate-900">{pm.title}</div>
                  <p className="text-xs text-slate-500">{pm.desc}</p>
                </button>
              ))}
              <div className="flex gap-3">
                <button onClick={() => setStep(4)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm">Back</button>
                <button onClick={() => setStep(6)} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">Review Order</button>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">7. Final Review & Place Order</h2>
              <p className="text-sm text-slate-600">
                Delivery: <span className="font-semibold">{deliveryMethod}</span> · Payment: <span className="font-semibold">{paymentMethod}</span>
              </p>
              <textarea
                rows={2}
                placeholder="Optional delivery instructions..."
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="flex gap-3">
                <button onClick={() => setStep(5)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm">Back</button>
                <button
                  disabled={!shippingId || placeOrderMutation.isPending}
                  onClick={() => placeOrderMutation.mutate()}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
                >
                  {placeOrderMutation.isPending ? 'Placing Order...' : `Place Order (${formatCurrency(preview.total_amount)})`}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-3 text-sm">
          <h3 className="font-bold text-base text-slate-900">Backend Verified Summary</h3>
          <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatCurrency(preview.subtotal)}</span></div>
          <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{formatCurrency(preview.discount_amount)}</span></div>
          <div className="flex justify-between text-slate-600"><span>Tax (GST)</span><span>{formatCurrency(preview.tax_amount)}</span></div>
          <div className="flex justify-between text-slate-600"><span>Shipping</span><span>{formatCurrency(preview.shipping_amount)}</span></div>
          <div className="flex justify-between font-bold text-base text-slate-900 border-t pt-3">
            <span>Grand Total</span>
            <span>{formatCurrency(preview.total_amount)}</span>
          </div>
          <div className="pt-3 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> Atomic PostgreSQL stock reservation & price validation
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaymentPage() {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: payment, isLoading, refetch } = useQuery({
    queryKey: ['payment', paymentId],
    queryFn: async () => (await apiClient.get(`/payments/${paymentId}`)).data.data,
    enabled: Boolean(paymentId),
  });

  const payMutation = useMutation({
    mutationFn: (outcome: 'SUCCESS' | 'FAILED') => {
      const endpoint = payment?.status === 'FAILED' ? `/payments/${paymentId}/retry` : `/payments/${paymentId}/mock-pay`;
      return apiClient.post(endpoint, { simulate_outcome: outcome });
    },
    onSuccess: (res) => {
      const p = res.data.data;
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (p.status === 'SUCCESS') {
        showToast('Payment successful!', 'success');
        navigate(`/order-confirmation/${p.order_id}`);
      } else {
        showToast('Simulated payment failed. You may retry or cancel.', 'error');
        refetch();
      }
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const cancelMutation = useMutation({
    mutationFn: () => apiClient.post(`/payments/${paymentId}/cancel`),
    onSuccess: () => {
      showToast('Payment cancelled', 'info');
      navigate('/orders');
    },
  });

  if (isLoading) return <Spinner label="Loading payment gateway..." />;
  if (!payment) return <EmptyState title="Payment record not found" />;

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-3">
            <CreditCard className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Local Mock Payment Gateway</h1>
          <p className="text-xs text-slate-500 mt-1">Ref: {payment.reference_id} · Order {payment.order_number}</p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Method</span><span className="font-semibold">{payment.payment_method}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="font-semibold">{payment.status}</span></div>
          <div className="flex justify-between text-base font-bold"><span>Amount Due</span><span>{formatCurrency(payment.amount)}</span></div>
        </div>

        {payment.status === 'FAILED' && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" /> {payment.failure_reason || 'Payment failed.'}
          </div>
        )}

        <div className="space-y-3">
          <button
            disabled={payMutation.isPending}
            onClick={() => payMutation.mutate('SUCCESS')}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
          >
            Simulate Payment Success
          </button>
          <button
            disabled={payMutation.isPending}
            onClick={() => payMutation.mutate('FAILED')}
            className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-sm"
          >
            Simulate Payment Failure
          </button>
          <button
            onClick={() => cancelMutation.mutate()}
            className="w-full py-2 rounded-xl border border-slate-300 text-slate-600 text-sm font-medium hover:bg-slate-50"
          >
            Cancel Payment
          </button>
        </div>
      </div>
    </div>
  );
}

export function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { data: order, isLoading } = useQuery({
    queryKey: ['order-detail', orderId],
    queryFn: async () => (await apiClient.get(`/orders/${orderId}`)).data.data,
    enabled: Boolean(orderId),
  });

  if (isLoading) return <Spinner label="Loading order confirmation..." />;
  if (!order) return <EmptyState title="Order not found" />;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-5">
        <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900">Order Confirmed!</h1>
        <p className="text-sm text-slate-600">
          Order <span className="font-bold text-slate-900">{order.order_number}</span> has been placed successfully.
        </p>
        <div className="bg-slate-50 rounded-xl p-4 text-sm text-left space-y-2 border border-slate-200">
          <div className="flex justify-between"><span>Order Status</span><span className="font-semibold">{order.status}</span></div>
          <div className="flex justify-between"><span>Payment Status</span><span className="font-semibold">{order.payment?.status}</span></div>
          <div className="flex justify-between font-bold"><span>Total Paid / Due</span><span>{formatCurrency(order.total_amount)}</span></div>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link to={`/orders/${order.id}`} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
            View Order Details
          </Link>
          <a
            href={`${ENV.API_BASE_URL}/orders/${order.id}/invoice`}
            target="_blank"
            rel="noreferrer"
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            Download PDF Invoice
          </a>
        </div>
      </div>
    </div>
  );
}
