import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck, Sparkles, Tag, Truck } from 'lucide-react';
import { apiClient } from '@/api/client';
import { ProductCard } from '@/components/common/ProductCard';
import { SkeletonGrid } from '@/components/ui/Primitives';
import type { Category, PaginatedData, ProductSummary } from '@/types';

export function HomePage() {
  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories-tree'],
    queryFn: async () => (await apiClient.get('/categories/?tree=true')).data.data,
  });

  const { data: featured, isLoading: loadingFeatured } = useQuery<PaginatedData<ProductSummary>>({
    queryKey: ['products-featured'],
    queryFn: async () => (await apiClient.get('/products/?featured=true&page_size=4')).data.data,
  });

  const { data: trending, isLoading: loadingTrending } = useQuery<PaginatedData<ProductSummary>>({
    queryKey: ['products-trending'],
    queryFn: async () => (await apiClient.get('/products/?trending=true&page_size=4')).data.data,
  });

  const { data: bestSellers } = useQuery<PaginatedData<ProductSummary>>({
    queryKey: ['products-popular'],
    queryFn: async () => (await apiClient.get('/products/?sort=popularity&page_size=4')).data.data,
  });

  const { data: latest } = useQuery<PaginatedData<ProductSummary>>({
    queryKey: ['products-latest'],
    queryFn: async () => (await apiClient.get('/products/?sort=latest&page_size=4')).data.data,
  });

  return (
    <div className="space-y-14">
      {/* Hero Banner */}
      <section className="bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-600/20 border border-brand-400/30 text-brand-200 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" /> Enterprise Collection 2026
            </span>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
              Curated Essentials for Modern Work & Living
            </h1>
            <p className="mt-4 text-slate-300 text-base md:text-lg max-w-xl">
              Discover 500+ precision-crafted products across electronics, home appliances, and lifestyle gear with instant local fulfillment.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm transition-colors"
              >
                Explore Catalog <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products?featured=true"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-200 font-semibold text-sm transition-colors"
              >
                Special Offers
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-6">
              <Truck className="w-7 h-7 text-brand-400 mb-3" />
              <h3 className="font-semibold text-white">Express Fulfillment</h3>
              <p className="text-xs text-slate-400 mt-1">Dispatched from 5 regional hubs across India.</p>
            </div>
            <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-6">
              <ShieldCheck className="w-7 h-7 text-emerald-400 mb-3" />
              <h3 className="font-semibold text-white">Verified Quality</h3>
              <p className="text-xs text-slate-400 mt-1">100% genuine brands with GST tax invoices.</p>
            </div>
            <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-6 col-span-2 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                  <Tag className="w-4 h-4" /> LIMITED TIME COUPON
                </div>
                <p className="text-white font-bold text-lg mt-1">WELCOME10 — Flat 10% Off</p>
                <p className="text-xs text-slate-400">Valid on orders above ₹499.00</p>
              </div>
              <Link to="/products" className="px-4 py-2 rounded-lg bg-white text-slate-900 text-xs font-bold hover:bg-slate-100">
                Shop Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Featured Categories</h2>
          <Link to="/products" className="text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
            Browse all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {(categories || []).slice(0, 5).map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.slug}`}
              className="bg-white rounded-xl border border-slate-200 p-5 hover:border-brand-300 hover:shadow-sm transition-all"
            >
              <h3 className="font-semibold text-slate-900 text-sm">{cat.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{cat.subcategories?.length || 0} subcategories</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / Special Offers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Featured & Special Offers</h2>
          <Link to="/products?featured=true" className="text-sm font-semibold text-brand-600">View all</Link>
        </div>
        {loadingFeatured ? (
          <SkeletonGrid count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured?.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* Trending Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Trending Now</h2>
          <Link to="/products?trending=true" className="text-sm font-semibold text-brand-600">View all</Link>
        </div>
        {loadingTrending ? (
          <SkeletonGrid count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trending?.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* Best Selling & Latest */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Best-Selling Products</h2>
          <Link to="/products?sort=popularity" className="text-sm font-semibold text-brand-600">View all</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers?.items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Latest Arrivals</h2>
          <Link to="/products?sort=latest" className="text-sm font-semibold text-brand-600">View all</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {latest?.items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
