import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractErrorMessage } from '@/api/client';
import { resolveMediaUrl } from '@/config/env';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency } from '@/utils/format';
import type { ProductSummary } from '@/types';

export function ProductCard({ product }: { product: ProductSummary }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      if (!product.default_variant_id) throw new Error('No variant available');
      return apiClient.post('/cart/items', { variant_id: product.default_variant_id, quantity: 1 });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast(`Added "${product.name}" to cart`, 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const addWishlistMutation = useMutation({
    mutationFn: async () => {
      return apiClient.post('/wishlist/items', { product_id: product.id, variant_id: product.default_variant_id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      showToast('Saved to wishlist', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const hasDiscount = product.discount_price && Number(product.discount_price) < Number(product.base_price);

  return (
    <div className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col">
      <Link to={`/products/${product.slug}`} className="relative block bg-slate-100 aspect-square overflow-hidden">
        {product.primary_image_url ? (
          <img
            src={resolveMediaUrl(product.primary_image_url)}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">No Image</div>
        )}
        {hasDiscount && (
          <span className="absolute top-3 left-3 bg-rose-600 text-white text-xs font-semibold px-2 py-0.5 rounded-md">
            SALE
          </span>
        )}
        {!product.in_stock && (
          <span className="absolute top-3 right-3 bg-slate-900/80 text-white text-xs font-medium px-2 py-0.5 rounded-md">
            Out of Stock
          </span>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
          <span>{product.category.name}</span>
          {product.brand && <span className="font-medium text-slate-700">{product.brand.name}</span>}
        </div>
        <Link to={`/products/${product.slug}`} className="font-semibold text-slate-900 hover:text-brand-600 line-clamp-2 text-sm mb-1.5">
          {product.name}
        </Link>
        <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-3">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span className="font-medium">{Number(product.average_rating).toFixed(1)}</span>
          <span className="text-slate-400">({product.review_count})</span>
        </div>

        <div className="mt-auto">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-base font-bold text-slate-900">{formatCurrency(product.effective_price)}</span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">{formatCurrency(product.base_price)}</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              disabled={!product.in_stock || addToCartMutation.isPending}
              onClick={() => addToCartMutation.mutate()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 text-white text-xs font-semibold py-2 px-3 transition-colors"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              {product.in_stock ? 'Add to Cart' : 'Unavailable'}
            </button>
            {user && (
              <button
                onClick={() => addWishlistMutation.mutate()}
                title="Add to Wishlist"
                className="p-2 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 transition-colors"
              >
                <Heart className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
