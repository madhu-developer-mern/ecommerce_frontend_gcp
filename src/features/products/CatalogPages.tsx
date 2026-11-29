import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Heart, ShoppingCart, SlidersHorizontal, Star } from 'lucide-react';
import { apiClient, extractErrorMessage } from '@/api/client';
import { ProductCard } from '@/components/common/ProductCard';
import { Breadcrumbs, EmptyState, ErrorState, Pagination, SkeletonGrid, Spinner } from '@/components/ui/Primitives';
import { resolveMediaUrl } from '@/config/env';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, formatDate } from '@/utils/format';
import type { Brand, Category, PaginatedData, ProductDetail, ProductSummary } from '@/types';

export function ProductListingPage({ mode = 'catalog' }: { mode?: 'catalog' | 'category' | 'search' }) {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') || '';
  const category = mode === 'category' && slug ? slug : searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const minRating = searchParams.get('min_rating') || '';
  const inStock = searchParams.get('in_stock') || '';
  const featured = searchParams.get('featured') || '';
  const trending = searchParams.get('trending') || '';
  const sort = searchParams.get('sort') || 'latest';
  const page = Number(searchParams.get('page') || 1);

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories-flat'],
    queryFn: async () => (await apiClient.get('/categories/')).data.data,
  });

  const { data: brands } = useQuery<Brand[]>({
    queryKey: ['brands'],
    queryFn: async () => (await apiClient.get('/brands/')).data.data,
  });

  const { data, isLoading, isError, refetch } = useQuery<PaginatedData<ProductSummary>>({
    queryKey: ['products', { q, category, brand, minPrice, maxPrice, minRating, inStock, featured, trending, sort, page }],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (q) p.set('q', q);
      if (category) p.set('category', category);
      if (brand) p.set('brand', brand);
      if (minPrice) p.set('min_price', minPrice);
      if (maxPrice) p.set('max_price', maxPrice);
      if (minRating) p.set('min_rating', minRating);
      if (inStock) p.set('in_stock', inStock);
      if (featured) p.set('featured', featured);
      if (trending) p.set('trending', trending);
      p.set('sort', sort);
      p.set('page', String(page));
      p.set('page_size', '16');
      return (await apiClient.get(`/products/?${p.toString()}`)).data.data;
    },
  });

  const updateFilter = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Products', to: '/products' },
          ...(category ? [{ label: category }] : []),
          ...(q ? [{ label: `Search: "${q}"` }] : []),
        ]}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === 'search' ? `Search Results${q ? ` for "${q}"` : ''}` : category ? `Category: ${category}` : 'All Products'}
          </h1>
          <p className="text-sm text-slate-500">{data?.meta.total || 0} products found</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium"
          >
            <option value="latest">Latest Arrivals</option>
            <option value="popularity">Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="bg-white rounded-xl border border-slate-200 p-5 h-fit space-y-5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900 flex items-center gap-2 text-sm">
              <SlidersHorizontal className="w-4 h-4" /> Filters
            </span>
            <button
              onClick={() => setSearchParams({})}
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Reset
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Search</label>
            <input
              type="text"
              value={q}
              onChange={(e) => updateFilter('q', e.target.value)}
              placeholder="Keywords..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          {mode !== 'category' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="">All Categories</option>
                {(categories || []).map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Brand</label>
            <select
              value={brand}
              onChange={(e) => updateFilter('brand', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">All Brands</option>
              {(brands || []).map((b) => (
                <option key={b.id} value={b.slug}>{b.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Price Range (₹)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => updateFilter('min_price', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => updateFilter('max_price', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Minimum Rating</label>
            <select
              value={minRating}
              onChange={(e) => updateFilter('min_rating', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">Any Rating</option>
              <option value="4">4★ & above</option>
              <option value="3">3★ & above</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={inStock === 'true'}
              onChange={(e) => updateFilter('in_stock', e.target.checked ? 'true' : '')}
              className="rounded border-slate-300 text-brand-600"
            />
            In stock only
          </label>
        </aside>

        <div className="lg:col-span-3">
          {isLoading ? (
            <SkeletonGrid count={8} />
          ) : isError ? (
            <ErrorState message="Could not load products from the backend API. Ensure the Django server is running on port 8000." onRetry={() => refetch()} />
          ) : !data?.items.length ? (
            <EmptyState title="No products match your filters" description="Try adjusting your search keywords or filters." />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {data.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination meta={data.meta} onPageChange={(pg) => updateFilter('page', String(pg))} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: product, isLoading } = useQuery<ProductDetail>({
    queryKey: ['product', idOrSlug],
    queryFn: async () => (await apiClient.get(`/products/${idOrSlug}`)).data.data,
    enabled: Boolean(idOrSlug),
  });

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedImg, setSelectedImg] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  useEffect(() => {
    if (product) {
      const def = product.variants.find((v) => v.is_default) || product.variants[0];
      if (def) setSelectedVariantId(def.id);
      if (product.images[0]) setSelectedImg(product.images[0].url);
    }
  }, [product]);

  const { data: reviewsData } = useQuery<{
    items: { id: string; author_name: string; rating: number; title: string; comment: string; is_verified_purchase: boolean; created_at: string }[];
    distribution: Record<string, number>;
  }>({
    queryKey: ['product-reviews', product?.id],
    queryFn: async () => (await apiClient.get(`/reviews/product/${product!.id}`)).data.data,
    enabled: Boolean(product?.id),
  });

  const addToCart = useMutation({
    mutationFn: () => apiClient.post('/cart/items', { variant_id: selectedVariantId, quantity: qty }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast('Added to shopping cart!', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const addToWishlist = useMutation({
    mutationFn: () => apiClient.post('/wishlist/items', { product_id: product!.id, variant_id: selectedVariantId }),
    onSuccess: () => showToast('Saved to wishlist!', 'success'),
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const submitReview = useMutation({
    mutationFn: () =>
      apiClient.post('/reviews/', {
        product_id: product!.id,
        rating: reviewForm.rating,
        title: reviewForm.title,
        comment: reviewForm.comment,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-reviews', product?.id] });
      queryClient.invalidateQueries({ queryKey: ['product', idOrSlug] });
      setReviewForm({ rating: 5, title: '', comment: '' });
      showToast('Review submitted!', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (isLoading) return <Spinner label="Loading product details..." />;
  if (!product) return <EmptyState title="Product not found" />;

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const price = activeVariant ? activeVariant.effective_price : product.effective_price;
  const basePrice = activeVariant ? activeVariant.price : product.base_price;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <Breadcrumbs
        items={[
          { label: 'Products', to: '/products' },
          { label: product.category.name, to: `/categories/${product.category.slug}` },
          { label: product.name },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 bg-white rounded-2xl border border-slate-200 p-6 md:p-8">
        <div className="space-y-4">
          <div className="aspect-square rounded-xl bg-slate-100 overflow-hidden border border-slate-200">
            {selectedImg ? (
              <img src={resolveMediaUrl(selectedImg)} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400">No Image</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImg(img.url)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 ${
                    selectedImg === img.url ? 'border-brand-600' : 'border-slate-200'
                  }`}
                >
                  <img src={resolveMediaUrl(img.url)} alt={img.alt_text} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-600 uppercase">
            <span>{product.category.name}</span>
            {product.brand && <span>· {product.brand.name}</span>}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mt-2">{product.name}</h1>
          <div className="flex items-center gap-3 mt-3 text-sm">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {Number(product.average_rating).toFixed(1)}
            </span>
            <span className="text-slate-500">{product.review_count} verified reviews</span>
            <span className="text-slate-400">|</span>
            <span className="text-slate-500">SKU: {activeVariant?.sku || product.sku}</span>
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-slate-900">{formatCurrency(price)}</span>
            {Number(price) < Number(basePrice) && (
              <span className="text-lg text-slate-400 line-through">{formatCurrency(basePrice)}</span>
            )}
            <span className="text-xs text-slate-500">(+{product.tax_rate}% GST applicable at checkout)</span>
          </div>

          <p className="mt-4 text-slate-600 text-sm leading-relaxed">{product.short_description || product.description}</p>

          {product.variants.length > 0 && (
            <div className="mt-6">
              <label className="block text-sm font-semibold text-slate-800 mb-2">Select Variant</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`text-left p-3 rounded-xl border text-xs transition-all ${
                      selectedVariantId === v.id
                        ? 'border-brand-600 bg-brand-50/50 ring-1 ring-brand-600'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-semibold text-slate-900">{v.name}</div>
                    <div className="text-slate-500 mt-0.5">
                      {[v.color, v.size, v.storage_capacity, v.material].filter(Boolean).join(' · ') || v.sku}
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="font-bold text-slate-800">{formatCurrency(v.effective_price)}</span>
                      <span className={v.in_stock ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'}>
                        {v.in_stock ? `${v.available_stock} in stock` : 'Out of stock'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center gap-3">
            <div className="flex items-center border border-slate-300 rounded-xl">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-3.5 py-2.5 text-slate-600 font-semibold">-</button>
              <span className="px-3 text-sm font-semibold">{qty}</span>
              <button onClick={() => setQty(Math.min(20, qty + 1))} className="px-3.5 py-2.5 text-slate-600 font-semibold">+</button>
            </div>
            <button
              disabled={!activeVariant?.in_stock || addToCart.isPending}
              onClick={() => addToCart.mutate()}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 text-white font-semibold text-sm"
            >
              <ShoppingCart className="w-4 h-4" />
              {activeVariant?.in_stock ? 'Add to Cart' : 'Out of Stock'}
            </button>
            {user && (
              <button
                onClick={() => addToWishlist.mutate()}
                className="p-3 rounded-xl border border-slate-300 hover:bg-rose-50 hover:text-rose-600"
                title="Save to Wishlist"
              >
                <Heart className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Description & Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-3">Product Description</h2>
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{product.description}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-3">Specifications</h2>
          <dl className="divide-y divide-slate-100 text-sm">
            {Object.entries(product.specifications || {}).map(([k, v]) => (
              <div key={k} className="py-2 flex justify-between">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-medium text-slate-900">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Reviews */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 space-y-6">
        <h2 className="text-xl font-bold text-slate-900">Customer Reviews ({product.review_count})</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const cnt = reviewsData?.distribution?.[String(star)] || 0;
              const pct = product.review_count ? Math.round((cnt / product.review_count) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs">
                  <span className="w-8 font-medium">{star}★</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-right text-slate-500">{cnt}</span>
                </div>
              );
            })}

            {user && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitReview.mutate();
                }}
                className="mt-6 pt-6 border-t border-slate-200 space-y-3"
              >
                <h3 className="font-semibold text-sm text-slate-900">Write a Verified Review</h3>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value={5}>5 Stars - Excellent</option>
                  <option value={4}>4 Stars - Very Good</option>
                  <option value={3}>3 Stars - Good</option>
                  <option value={2}>2 Stars - Fair</option>
                  <option value={1}>1 Star - Poor</option>
                </select>
                <input
                  required
                  placeholder="Review headline"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Share your experience (available after delivered order)..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <button
                  type="submit"
                  disabled={submitReview.isPending}
                  className="w-full py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                >
                  Submit Review
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-2 space-y-4">
            {!reviewsData?.items.length ? (
              <p className="text-sm text-slate-500">No reviews yet.</p>
            ) : (
              reviewsData.items.map((rev) => (
                <div key={rev.id} className="border-b border-slate-100 pb-4 last:border-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{rev.author_name}</span>
                      {rev.is_verified_purchase && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">{formatDate(rev.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1 text-amber-500 text-xs font-bold">
                    {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                    <span className="text-slate-900 ml-1">{rev.title}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {product.related_products.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-4">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {product.related_products.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
