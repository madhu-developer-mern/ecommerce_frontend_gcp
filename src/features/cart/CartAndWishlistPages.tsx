import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShoppingCart, Tag, Trash2 } from 'lucide-react';
import { apiClient, extractErrorMessage } from '@/api/client';
import { Breadcrumbs, EmptyState, Spinner } from '@/components/ui/Primitives';
import { resolveMediaUrl } from '@/config/env';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency } from '@/utils/format';
import type { CartData, ProductSummary } from '@/types';

export function CartPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [couponCode, setCouponCode] = useState('');

  const { data: cart, isLoading } = useQuery<CartData>({
    queryKey: ['cart'],
    queryFn: async () => (await apiClient.get('/cart/')).data.data,
  });

  const updateQty = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      apiClient.patch(`/cart/items/${id}`, { quantity }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const removeItem = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/cart/items/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast('Item removed', 'info');
    },
  });

  const applyCoupon = useMutation({
    mutationFn: (code: string) => apiClient.post('/cart/apply-coupon', { code }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast(res.data.message, 'success');
      setCouponCode('');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const removeCoupon = useMutation({
    mutationFn: () => apiClient.delete('/cart/coupon'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast('Coupon removed', 'info');
    },
  });

  if (isLoading) return <Spinner label="Loading cart..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Shopping Cart' }]} />
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Shopping Cart</h1>

      {!cart?.items.length ? (
        <EmptyState
          title="Your shopping cart is empty"
          description="Explore our catalog to add products to your cart."
          action={
            <Link to="/products" className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
              Continue Shopping
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cart.items.map((item) => (
              <div key={item.id} className="bg-white rounded-xl border border-slate-200 p-4 flex gap-4 items-center">
                <div className="w-20 h-20 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                  {item.image_url && (
                    <img src={resolveMediaUrl(item.image_url)} alt={item.product_name} className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <Link to={`/products/${item.product_slug}`} className="font-semibold text-slate-900 hover:text-brand-600 text-sm">
                    {item.product_name}
                  </Link>
                  <p className="text-xs text-slate-500">{item.variant_name} · SKU: {item.sku}</p>
                  <p className="text-sm font-bold text-slate-900 mt-1">{formatCurrency(item.unit_price)}</p>
                </div>
                <div className="flex items-center border border-slate-300 rounded-lg">
                  <button
                    disabled={item.quantity <= 1}
                    onClick={() => updateQty.mutate({ id: item.id, quantity: item.quantity - 1 })}
                    className="px-2.5 py-1 text-slate-600 disabled:opacity-30"
                  >
                    -
                  </button>
                  <span className="px-2.5 text-sm font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => updateQty.mutate({ id: item.id, quantity: item.quantity + 1 })}
                    className="px-2.5 py-1 text-slate-600"
                  >
                    +
                  </button>
                </div>
                <div className="text-right min-w-[90px]">
                  <div className="font-bold text-slate-900 text-sm">{formatCurrency(item.line_subtotal)}</div>
                  <button
                    onClick={() => removeItem.mutate(item.id)}
                    className="text-xs text-rose-600 hover:underline mt-1 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>

            {cart.coupon ? (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs">
                <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" /> {cart.coupon.code} applied
                </span>
                <button onClick={() => removeCoupon.mutate()} className="text-rose-600 font-semibold hover:underline">
                  Remove
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (couponCode.trim()) applyCoupon.mutate(couponCode.trim());
                }}
                className="flex gap-2"
              >
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Coupon code (e.g. WELCOME10)"
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs uppercase"
                />
                <button type="submit" className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                  Apply
                </button>
              </form>
            )}

            <div className="space-y-2 text-sm border-t border-slate-200 pt-4">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
              {Number(cart.discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span>-{formatCurrency(cart.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Estimated GST</span>
                <span>{formatCurrency(cart.tax_amount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping (Standard)</span>
                <span>{Number(cart.shipping_amount) === 0 ? 'FREE' : formatCurrency(cart.shipping_amount)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-3">
                <span>Total</span>
                <span>{formatCurrency(cart.total_amount)}</span>
              </div>
            </div>

            <button
              onClick={() => navigate(user ? '/checkout' : '/login')}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm"
            >
              {user ? 'Proceed to Checkout' : 'Sign in to Checkout'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function WishlistPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: items, isLoading } = useQuery<{ id: string; product: ProductSummary }[]>({
    queryKey: ['wishlist'],
    queryFn: async () => (await apiClient.get('/wishlist/')).data.data,
  });

  const moveToCart = useMutation({
    mutationFn: (id: string) => apiClient.post(`/wishlist/items/${id}/move-to-cart`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast('Moved to cart!', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/wishlist/items/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      showToast('Removed from wishlist', 'info');
    },
  });

  if (isLoading) return <Spinner label="Loading wishlist..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Wishlist' }]} />
      <h1 className="text-2xl font-bold text-slate-900 mb-6">My Wishlist</h1>
      {!items?.length ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save items you love for later."
          action={<Link to="/products" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Browse Products</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((w) => (
            <div key={w.id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
              <Link to={`/products/${w.product.slug}`} className="aspect-square rounded-lg bg-slate-100 overflow-hidden mb-3">
                {w.product.primary_image_url && (
                  <img src={resolveMediaUrl(w.product.primary_image_url)} alt={w.product.name} className="w-full h-full object-cover" />
                )}
              </Link>
              <Link to={`/products/${w.product.slug}`} className="font-semibold text-sm text-slate-900 line-clamp-2">
                {w.product.name}
              </Link>
              <p className="text-base font-bold text-slate-900 mt-1 mb-4">{formatCurrency(w.product.effective_price)}</p>
              <div className="mt-auto flex gap-2">
                <button
                  onClick={() => moveToCart.mutate(w.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Move to Cart
                </button>
                <button
                  onClick={() => remove.mutate(w.id)}
                  className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
